/**
 * Types describing the state of the main screen.
 */

/**
 * - idle: waiting for user input
 * - submitting: REST request in flight
 * - opening: valid URL received, handing it over to the OS / Google Wallet
 */
export type ScreenStatus = 'idle' | 'submitting' | 'opening';

/** Result of validating the ID number field. */
export interface IdValidationResult {
  isValid: boolean;
  /** Hebrew error message, or null when the value is valid. */
  errorMessage: string | null;
}

/** Options for the ID validator. */
export interface IdValidationOptions {
  /** When false, the Israeli check-digit test is skipped. */
  enforceChecksum: boolean;
}

/** Complete state of the main screen. */
export interface HomeScreenState {
  idNumber: string;
  /** Whether the user has left the field at least once (controls error visibility). */
  touched: boolean;
  status: ScreenStatus;
}
