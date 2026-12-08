/**
 * Isolated REST communication layer for the wallet backend.
 *
 * The public function never throws: every outcome (success or failure) is
 * returned as a discriminated union so the UI can map it to a Hebrew message.
 */
import { getNetworkStateAsync } from 'expo-network';

import { API_CONFIG } from '../config/appConfig';
import { MESSAGES, withStatusCode } from '../config/messages';
import type {
  AddToWalletRequest,
  AddToWalletResponse,
  ApiConfig,
  ApiResult,
  AppError,
} from '../types';
import { appendQueryParam, isSecureUrl, isValidUrl, joinUrl } from '../utils/url';

export type WalletPassResult = ApiResult<AddToWalletResponse, AppError>;

type JsonObject = Record<string, unknown>;

/** Internal marker used to tell our own timeout apart from other abort reasons. */
class RequestTimeoutError extends Error {
  constructor(timeoutMs: number) {
    super(`Request timed out after ${timeoutMs}ms`);
    this.name = 'RequestTimeoutError';
  }
}

function isJsonObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Runtime guard for the server response.
 * Accepts `{ "<urlField>": "https://..." }` and, for robustness, the same shape
 * nested under a top-level `data` object (`{ "data": { "url": "https://..." } }`).
 */
export function extractWalletUrl(payload: unknown, urlField: string): string | null {
  if (!isJsonObject(payload)) {
    return null;
  }
  const candidates: unknown[] = [payload[urlField]];
  const nested = payload.data;
  if (isJsonObject(nested)) {
    candidates.push(nested[urlField]);
  }
  for (const candidate of candidates) {
    if (typeof candidate === 'string') {
      const trimmed = candidate.trim();
      if (isSecureUrl(trimmed)) {
        return trimmed;
      }
    }
  }
  return null;
}

/** Maps an HTTP error status to a user-facing error. */
function mapHttpStatusToError(status: number): AppError {
  if (status >= 500) {
    const message =
      status === 502 || status === 503 || status === 504
        ? MESSAGES.errors.serverUnavailable
        : MESSAGES.errors.serverGeneric;
    return { kind: 'SERVER_ERROR', status, message: withStatusCode(message, status) };
  }

  let message: string;
  switch (status) {
    case 400:
      message = MESSAGES.errors.badRequest;
      break;
    case 401:
    case 403:
      message = MESSAGES.errors.unauthorized;
      break;
    case 404:
      message = MESSAGES.errors.notFound;
      break;
    case 408:
      return { kind: 'TIMEOUT', status, message: MESSAGES.errors.timeout };
    case 409:
      message = MESSAGES.errors.conflict;
      break;
    case 422:
      message = MESSAGES.errors.unprocessable;
      break;
    case 429:
      message = MESSAGES.errors.tooManyRequests;
      break;
    default:
      message = MESSAGES.errors.clientGeneric;
      break;
  }
  return { kind: 'CLIENT_ERROR', status, message: withStatusCode(message, status) };
}

function describeUnknownError(error: unknown): string {
  if (error instanceof Error) {
    return `${error.name}: ${error.message}`;
  }
  return String(error);
}

/**
 * Returns true only when the OS positively reports that there is no connectivity.
 * Unknown / undetermined states are treated as "maybe online" so the request is attempted.
 */
async function isDefinitelyOffline(): Promise<boolean> {
  try {
    const state = await getNetworkStateAsync();
    return state.isConnected === false || state.isInternetReachable === false;
  } catch {
    return false;
  }
}

interface PreparedRequest {
  url: string;
  init: RequestInit;
}

function prepareRequest(idNumber: string, config: ApiConfig): PreparedRequest {
  const endpointUrl = joinUrl(config.baseUrl, config.endpointPath);
  const headers: Record<string, string> = { Accept: 'application/json' };
  const payload: AddToWalletRequest = { idNumber };

  if (config.method === 'GET') {
    return {
      url: appendQueryParam(endpointUrl, config.queryParamName, payload.idNumber),
      init: { method: 'GET', headers },
    };
  }

  return {
    url: endpointUrl,
    init: {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  };
}

/**
 * Builds the full service URL with the ID number query parameter for opening in the browser.
 */
export function buildWalletServiceUrl(
  idNumber: string,
  config: ApiConfig = API_CONFIG,
): ApiResult<string, AppError> {
  const endpointUrl = joinUrl(config.baseUrl, config.endpointPath);
  if (!isValidUrl(endpointUrl, { requireHttps: false })) {
    const error: AppError = {
      kind: 'INVALID_CONFIG',
      message: MESSAGES.errors.invalidConfig,
      details: `Invalid endpoint URL: ${endpointUrl}`,
    };
    console.error('[wallet] Failed to build service URL:', error);
    return { ok: false, error };
  }

  const fullUrl = appendQueryParam(endpointUrl, config.queryParamName, idNumber);
  console.log('[wallet] Built service URL:', fullUrl);
  return { ok: true, data: fullUrl };
}

/**
 * Requests a Google Wallet "save" URL for the given ID number.
 * Enforces a hard timeout (config.timeoutMs) covering both the request and reading the body.
 */
export async function requestWalletPassUrl(
  idNumber: string,
  config: ApiConfig = API_CONFIG,
): Promise<WalletPassResult> {
  const endpointUrl = joinUrl(config.baseUrl, config.endpointPath);
  if (!isValidUrl(endpointUrl, { requireHttps: false })) {
    return {
      ok: false,
      error: {
        kind: 'INVALID_CONFIG',
        message: MESSAGES.errors.invalidConfig,
        details: `Invalid endpoint URL: ${endpointUrl}`,
      },
    };
  }

  if (await isDefinitelyOffline()) {
    return { ok: false, error: { kind: 'OFFLINE', message: MESSAGES.errors.offline } };
  }

  const { url, init } = prepareRequest(idNumber, config);
  const controller = new AbortController();
  let timedOut = false;
  const timeoutHandle = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, config.timeoutMs);

  try {
    const response = await fetch(url, { ...init, signal: controller.signal });
    const rawBody = await response.text();

    if (timedOut) {
      throw new RequestTimeoutError(config.timeoutMs);
    }

    if (!response.ok) {
      return {
        ok: false,
        error: { ...mapHttpStatusToError(response.status), details: rawBody.slice(0, 500) },
      };
    }

    let payload: unknown;
    try {
      payload = JSON.parse(rawBody) as unknown;
    } catch (parseError: unknown) {
      return {
        ok: false,
        error: {
          kind: 'INVALID_JSON',
          status: response.status,
          message: MESSAGES.errors.invalidJson,
          details: describeUnknownError(parseError),
        },
      };
    }

    const walletUrl = extractWalletUrl(payload, config.responseUrlField);
    if (walletUrl === null) {
      return {
        ok: false,
        error: {
          kind: 'INVALID_RESPONSE',
          status: response.status,
          message: MESSAGES.errors.missingUrl,
          details: `Field "${config.responseUrlField}" is missing or is not a secure https URL`,
        },
      };
    }

    return { ok: true, data: { url: walletUrl } };
  } catch (error: unknown) {
    if (timedOut || error instanceof RequestTimeoutError) {
      return {
        ok: false,
        error: {
          kind: 'TIMEOUT',
          message: MESSAGES.errors.timeout,
          details: describeUnknownError(error),
        },
      };
    }

    // fetch rejects with a TypeError ("Network request failed") on connectivity problems:
    // no internet, DNS failure, refused connection, TLS failure, etc.
    const offline = await isDefinitelyOffline();
    if (offline) {
      return { ok: false, error: { kind: 'OFFLINE', message: MESSAGES.errors.offline } };
    }
    if (error instanceof TypeError) {
      return {
        ok: false,
        error: {
          kind: 'NETWORK',
          message: MESSAGES.errors.network,
          details: describeUnknownError(error),
        },
      };
    }
    return {
      ok: false,
      error: {
        kind: 'UNKNOWN',
        message: MESSAGES.errors.unknown,
        details: describeUnknownError(error),
      },
    };
  } finally {
    clearTimeout(timeoutHandle);
  }
}
