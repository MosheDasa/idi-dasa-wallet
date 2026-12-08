/**
 * Visual theme: Ant Design Mobile RN theme overrides plus the app colour palette.
 */
import type { ComponentProps } from 'react';
import type { Provider } from '@ant-design/react-native';

/** Colour palette shared by custom styles. */
export const COLORS = Object.freeze({
  primary: '#2F54EB',
  primaryPressed: '#1D39C4',
  primarySoft: '#E8EDFF',
  background: '#F4F6FB',
  surface: '#FFFFFF',
  textPrimary: '#141B34',
  textSecondary: '#5B6275',
  textMuted: '#8A90A2',
  border: '#E3E7F0',
  error: '#D93026',
  errorSoft: '#FDECEA',
  success: '#1E8E3E',
  toastBackground: 'rgba(20, 27, 52, 0.92)',
  white: '#FFFFFF',
});

/** Type of the `theme` prop accepted by the Ant Design Provider. */
export type AntTheme = NonNullable<ComponentProps<typeof Provider>['theme']>;

/** Clean, modern overrides of the default Ant Design Mobile RN theme. */
export const ANT_THEME: AntTheme = {
  brand_primary: COLORS.primary,
  brand_primary_tap: COLORS.primaryPressed,
  primary_button_fill: COLORS.primary,
  primary_button_fill_tap: COLORS.primaryPressed,
  brand_error: COLORS.error,
  brand_success: COLORS.success,
  color_text_base: COLORS.textPrimary,
  color_text_caption: COLORS.textSecondary,
  color_text_placeholder: COLORS.textMuted,
  color_icon_base: '#B4BAC9',
  fill_body: COLORS.background,
  fill_base: COLORS.surface,
  border_color_base: COLORS.border,
  border_color_thin: COLORS.border,
  toast_fill: COLORS.toastBackground,
  radius_sm: 6,
  radius_md: 12,
  radius_lg: 16,
  font_size_heading: 17,
  button_height: 52,
  button_font_size: 18,
  list_item_height: 56,
  list_item_height_sm: 48,
};
