/**
 * Error types used across the networking and linking layers.
 */

/** Every failure category the app knows how to explain to the user. */
export type AppErrorKind =
  | 'OFFLINE'
  | 'NETWORK'
  | 'TIMEOUT'
  | 'CLIENT_ERROR'
  | 'SERVER_ERROR'
  | 'INVALID_JSON'
  | 'INVALID_RESPONSE'
  | 'INVALID_CONFIG'
  | 'OPEN_URL_FAILED'
  | 'UNKNOWN';

/** Normalized, user-presentable error. */
export interface AppError {
  kind: AppErrorKind;
  /** Hebrew message, ready to be displayed to the user. */
  message: string;
  /** HTTP status code, when the error originated from an HTTP response. */
  status?: number;
  /** Technical details for logging only (never shown to the user). */
  details?: string;
}
