/**
 * Central application configuration.
 *
 * All server settings can be overridden without touching the code by defining
 * EXPO_PUBLIC_* environment variables (in a local `.env` file, in the shell, or
 * in the `env` section of the relevant profile in eas.json). Expo inlines these
 * values into the JS bundle at build time.
 *
 * NOTE: Expo only inlines variables that are accessed with the full, static
 * `process.env.EXPO_PUBLIC_NAME` syntax, so do not refactor these reads into
 * dynamic lookups such as `process.env[name]`.
 */
import type { ApiConfig, HttpMethod, ValidationConfig } from '../types';

/** Default server address. Replace it here, or set EXPO_PUBLIC_API_BASE_URL. */
export const DEFAULT_API_BASE_URL = 'http://ut555.relay.yashir.co.il';

/** Default endpoint path. Replace it here, or set EXPO_PUBLIC_API_ENDPOINT. */
export const DEFAULT_API_ENDPOINT = '/ms/rest/digitalwallet/api/action/pass-packages';

/** Default HTTP method. Replace it here, or set EXPO_PUBLIC_API_METHOD (POST | GET). */
export const DEFAULT_API_METHOD: HttpMethod = 'GET';

/** Default query parameter name for GET requests. Replace it here, or set EXPO_PUBLIC_API_QUERY_PARAM. */
export const DEFAULT_QUERY_PARAM_NAME = 'clientId';

/** Hard request timeout: 15 seconds. */
export const REQUEST_TIMEOUT_MS = 15_000;

/** Name of the field in the server JSON response that holds the Google Wallet URL. */
export const DEFAULT_RESPONSE_URL_FIELD = 'url';

function readString(value: string | undefined, fallback: string): string {
  if (typeof value !== 'string') {
    return fallback;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : fallback;
}

function readHttpMethod(value: string | undefined, fallback: HttpMethod): HttpMethod {
  const normalized = readString(value, fallback).toUpperCase();
  if (normalized === 'GET' || normalized === 'POST') {
    return normalized;
  }
  return fallback;
}

function readBoolean(value: string | undefined, fallback: boolean): boolean {
  const normalized = readString(value, String(fallback)).toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') {
    return true;
  }
  if (normalized === 'false' || normalized === '0' || normalized === 'no') {
    return false;
  }
  return fallback;
}

/** REST endpoint configuration used by the service layer. */
export const API_CONFIG: Readonly<ApiConfig> = Object.freeze({
  baseUrl: readString(process.env.EXPO_PUBLIC_API_BASE_URL, DEFAULT_API_BASE_URL),
  endpointPath: readString(process.env.EXPO_PUBLIC_API_ENDPOINT, DEFAULT_API_ENDPOINT),
  method: readHttpMethod(process.env.EXPO_PUBLIC_API_METHOD, DEFAULT_API_METHOD),
  queryParamName: readString(process.env.EXPO_PUBLIC_API_QUERY_PARAM, DEFAULT_QUERY_PARAM_NAME),
  timeoutMs: REQUEST_TIMEOUT_MS,
  responseUrlField: DEFAULT_RESPONSE_URL_FIELD,
});

/**
 * Validation configuration.
 * Set EXPO_PUBLIC_ENFORCE_ID_CHECKSUM=false to disable the Israeli check-digit test
 * (for example when testing against a staging server with fake ID numbers).
 */
export const VALIDATION_CONFIG: Readonly<ValidationConfig> = Object.freeze({
  enforceIdChecksum: readBoolean(process.env.EXPO_PUBLIC_ENFORCE_ID_CHECKSUM, true),
});
