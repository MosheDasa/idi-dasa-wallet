/**
 * Opens external URLs (Google Wallet "save" links) on the device.
 *
 * `Linking.canOpenURL` is intentionally NOT used: on Android 11+ it returns
 * false for external https links unless matching <queries> entries are declared
 * in the manifest, which would wrongly block valid Google Wallet links.
 * Instead, `Linking.openURL` is called directly and failures are caught.
 */
import { Linking } from 'react-native';

import { MESSAGES } from '../config/messages';
import type { ApiResult, AppError } from '../types';
import { isValidUrl } from '../utils/url';

export type OpenUrlResult = ApiResult<true, AppError>;

export async function openWalletUrl(url: string): Promise<OpenUrlResult> {
  console.log('[linking] Attempting to open URL in browser:', url);

  if (!isValidUrl(url, { requireHttps: false })) {
    const error: AppError = {
      kind: 'INVALID_RESPONSE',
      message: MESSAGES.errors.missingUrl,
      details: `Refusing to open an invalid URL: ${url}`,
    };
    console.error('[linking] Invalid URL:', error);
    return { ok: false, error };
  }

  try {
    const returnValue: unknown = await Linking.openURL(url);
    console.log('[linking] Browser opened successfully. Return value:', returnValue);
    return { ok: true, data: true };
  } catch (error: unknown) {
    const appError: AppError = {
      kind: 'OPEN_URL_FAILED',
      message: MESSAGES.errors.openUrlFailed,
      details: error instanceof Error ? `${error.name}: ${error.message}` : String(error),
    };
    console.error('[linking] Failed to open URL in browser:', appError, error);
    return { ok: false, error: appError };
  }
}
