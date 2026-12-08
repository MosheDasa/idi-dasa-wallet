/**
 * Accessible Hebrew notifications built on top of the Ant Design Toast.
 */
import { Toast } from '@ant-design/react-native';
import { AccessibilityInfo, StyleSheet, Text } from 'react-native';

import { COLORS } from '../config/theme';
import { RTL_TEXT_CENTER } from './rtl';

export type NotifyKind = 'success' | 'fail' | 'offline' | 'info';

/** Default toast durations, in seconds. */
const DURATION_SECONDS: Readonly<Record<NotifyKind, number>> = Object.freeze({
  success: 2.5,
  info: 2.5,
  fail: 4,
  offline: 4,
});

/**
 * Shows a Toast with an RTL Hebrew message and announces it to screen readers
 * (TalkBack / VoiceOver).
 */
export function notify(kind: NotifyKind, message: string, durationSeconds?: number): void {
  const content = (
    <Text
      style={styles.text}
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
    >
      {message}
    </Text>
  );

  Toast.removeAll();
  Toast.show({
    content,
    icon: kind === 'info' ? undefined : kind,
    duration: durationSeconds ?? DURATION_SECONDS[kind],
    mask: false,
    stackable: false,
    position: 'center',
  });

  AccessibilityInfo.announceForAccessibility(message);
}

const styles = StyleSheet.create({
  text: {
    ...RTL_TEXT_CENTER,
    color: COLORS.white,
    fontSize: 15,
    lineHeight: 22,
    maxWidth: 280,
  },
});
