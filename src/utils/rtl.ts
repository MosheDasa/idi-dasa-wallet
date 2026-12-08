/**
 * RTL (right-to-left) helpers for Hebrew.
 *
 * RTL is enforced on three levels so the UI is correct from the very first launch:
 * 1. Natively, through the `expo-localization` config plugin (`forcesRTL` in app.json).
 * 2. At runtime, through I18nManager.allowRTL / forceRTL (persisted for the next launches).
 * 3. In styles: the root view uses `direction: 'rtl'`, which makes Yoga lay out the whole
 *    tree right-to-left immediately, even if I18nManager has not applied RTL yet
 *    (I18nManager changes only take effect after an app restart).
 */
import { I18nManager, Platform, type TextStyle, type ViewStyle } from 'react-native';

/** Enables and forces RTL layout. Must run before the first render. */
export function initializeRtl(): void {
  if (Platform.OS === 'web') {
    return;
  }
  I18nManager.allowRTL(true);
  I18nManager.swapLeftAndRightInRTL(true);
  if (!I18nManager.isRTL) {
    I18nManager.forceRTL(true);
  }
}

/** Root container style: forces right-to-left layout for the whole subtree. */
export const RTL_ROOT: ViewStyle = { direction: 'rtl' };

/**
 * Inside an RTL layout React Native resolves `textAlign: 'left'` to the paragraph START
 * edge, which is the visual RIGHT side (see the Expo localization guide and
 * TextLayoutManager in React Native). Because the root view forces RTL, 'left' always
 * renders text aligned to the right.
 */
export const TEXT_ALIGN_START: NonNullable<TextStyle['textAlign']> = 'left';

/** Hebrew paragraph: right-to-left writing direction, aligned to the right. */
export const RTL_TEXT: TextStyle = {
  writingDirection: 'rtl',
  textAlign: TEXT_ALIGN_START,
};

/** Centered Hebrew text (titles, toasts). */
export const RTL_TEXT_CENTER: TextStyle = {
  writingDirection: 'rtl',
  textAlign: 'center',
};

/**
 * Numeric input: digits keep their natural left-to-right order.
 * On Android, TextInput maps 'right' to an absolute Gravity.RIGHT, so the digits sit
 * next to the Hebrew label on the right side while still being written LTR.
 */
export const LTR_DIGITS_INPUT: TextStyle = {
  writingDirection: 'ltr',
  textAlign: 'right',
};
