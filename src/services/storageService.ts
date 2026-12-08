/**
 * Local persistence for the user's ID number so it does not need to be re-entered
 * on every app launch.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

import { sanitizeIdInput } from '../utils/idValidation';

const SAVED_ID_STORAGE_KEY = '@idi_dasa_wallet/id_number';

export async function loadSavedIdNumber(): Promise<string | null> {
  try {
    const raw = await AsyncStorage.getItem(SAVED_ID_STORAGE_KEY);
    if (raw === null) {
      console.log('[storage] No saved ID number found');
      return null;
    }
    const sanitized = sanitizeIdInput(raw);
    console.log('[storage] Loaded saved ID number:', sanitized);
    return sanitized.length > 0 ? sanitized : null;
  } catch (error: unknown) {
    console.error('[storage] Failed to load saved ID number:', error);
    return null;
  }
}

export async function saveIdNumber(idNumber: string): Promise<void> {
  try {
    const sanitized = sanitizeIdInput(idNumber);
    if (sanitized.length === 0) {
      await AsyncStorage.removeItem(SAVED_ID_STORAGE_KEY);
      console.log('[storage] Cleared saved ID number');
      return;
    }
    await AsyncStorage.setItem(SAVED_ID_STORAGE_KEY, sanitized);
    console.log('[storage] Saved ID number:', sanitized);
  } catch (error: unknown) {
    console.error('[storage] Failed to save ID number:', error);
  }
}
