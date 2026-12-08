/**
 * Validation helpers for Israeli ID numbers (מספר תעודת זהות).
 */
import { MESSAGES } from '../config/messages';
import type { IdValidationOptions, IdValidationResult } from '../types';

/** Maximum number of digits in an Israeli ID number. */
export const ID_MAX_LENGTH = 9;

const DIGITS_ONLY_PATTERN = /^\d+$/;
const NON_DIGIT_PATTERN = /\D/g;
const ALL_ZEROS_PATTERN = /^0+$/;

/**
 * Removes every non-digit character and truncates the value to 9 digits.
 * Used on every keystroke / paste in the input field.
 */
export function sanitizeIdInput(raw: string): string {
  return raw.replace(NON_DIGIT_PATTERN, '').slice(0, ID_MAX_LENGTH);
}

/** True when the value is a non-empty string made of digits only. */
export function isDigitsOnly(value: string): boolean {
  return DIGITS_ONLY_PATTERN.test(value);
}

/**
 * Israeli ID check-digit algorithm (Luhn variant).
 * IDs shorter than 9 digits are left-padded with zeros, as officially specified.
 * The caller is responsible for making sure the value contains 1-9 digits.
 */
export function hasValidIsraeliCheckDigit(id: string): boolean {
  const padded = id.padStart(ID_MAX_LENGTH, '0');
  let sum = 0;
  for (let index = 0; index < ID_MAX_LENGTH; index += 1) {
    const digit = Number(padded.charAt(index));
    const weighted = digit * ((index % 2) + 1);
    sum += weighted > 9 ? weighted - 9 : weighted;
  }
  return sum % 10 === 0;
}

/**
 * Full validation of the ID field.
 * - required
 * - digits only
 * - up to 9 digits
 * - not all zeros
 * - Israeli check digit (only when options.enforceChecksum is true)
 */
export function validateIsraeliId(
  value: string,
  options: IdValidationOptions,
): IdValidationResult {
  const trimmed = value.trim();

  if (trimmed.length === 0) {
    return { isValid: false, errorMessage: MESSAGES.validation.required };
  }
  if (!isDigitsOnly(trimmed)) {
    return { isValid: false, errorMessage: MESSAGES.validation.digitsOnly };
  }
  if (trimmed.length > ID_MAX_LENGTH) {
    return { isValid: false, errorMessage: MESSAGES.validation.tooLong };
  }
  if (ALL_ZEROS_PATTERN.test(trimmed)) {
    return { isValid: false, errorMessage: MESSAGES.validation.allZeros };
  }
  if (options.enforceChecksum && !hasValidIsraeliCheckDigit(trimmed)) {
    return { isValid: false, errorMessage: MESSAGES.validation.checksum };
  }
  return { isValid: true, errorMessage: null };
}
