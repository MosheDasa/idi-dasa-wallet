/**
 * Types describing the REST contract between the app and the wallet backend.
 */

/** HTTP methods supported by the wallet endpoint. */
export type HttpMethod = 'GET' | 'POST';

/** Body sent to the server when the request method is POST. */
export interface AddToWalletRequest {
  /** Israeli ID number, digits only (up to 9 digits). */
  idNumber: string;
}

/** Validated server response, after the runtime guard has approved it. */
export interface AddToWalletResponse {
  /** Secure (https) URL that adds the pass to Google Wallet. */
  url: string;
}

/** Central configuration of the REST endpoint. */
export interface ApiConfig {
  /** Server base URL, e.g. https://api.example.com */
  baseUrl: string;
  /** Endpoint path appended to the base URL, e.g. /api/wallet/pass */
  endpointPath: string;
  /** HTTP method used for the request. */
  method: HttpMethod;
  /** Query parameter name used for the ID number when method is GET. */
  queryParamName: string;
  /** Hard timeout for the whole request (including reading the body), in milliseconds. */
  timeoutMs: number;
  /** Name of the URL field in the JSON returned by the server. */
  responseUrlField: string;
}

/** Configuration of the ID validation rules. */
export interface ValidationConfig {
  /** When false, the Israeli check-digit test is skipped (useful for testing with fake IDs). */
  enforceIdChecksum: boolean;
}

/** Discriminated union returned by the service layer. The service never throws. */
export type ApiResult<TData, TError> =
  | { ok: true; data: TData }
  | { ok: false; error: TError };
