/**
 * Main screen: ID number input + "add to wallet" action.
 */
import { Button, Icon, InputItem, List, WhiteSpace, WingBlank } from '@ant-design/react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Linking,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { VALIDATION_CONFIG } from '../config/appConfig';
import { MESSAGES } from '../config/messages';
import { COLORS } from '../config/theme';
import { openWalletUrl } from '../services/linkingService';
import { loadSavedIdNumber, saveIdNumber } from '../services/storageService';
import { buildWalletServiceUrl } from '../services/walletService';
import type { HomeScreenState, ScreenStatus } from '../types';
import { parseWalletDeepLink } from '../utils/deepLink';
import { ID_MAX_LENGTH, sanitizeIdInput, validateIsraeliId } from '../utils/idValidation';
import { notify } from '../utils/notify';
import { LTR_DIGITS_INPUT, RTL_TEXT, RTL_TEXT_CENTER } from '../utils/rtl';

const INITIAL_STATE: HomeScreenState = {
  idNumber: '',
  touched: false,
  status: 'idle',
};

export default function HomeScreen() {
  const [state, setState] = useState<HomeScreenState>(INITIAL_STATE);
  const inFlightRef = useRef<boolean>(false);
  const isMountedRef = useRef<boolean>(true);
  const currentIdRef = useRef<string>('');

  const setStatus = useCallback((status: ScreenStatus) => {
    if (isMountedRef.current) {
      setState((previous) => ({ ...previous, status }));
    }
  }, []);

  const openWalletForId = useCallback(
    async (idToUse: string) => {
      Keyboard.dismiss();

      if (inFlightRef.current) {
        return;
      }

      const idValidation = validateIsraeliId(idToUse, {
        enforceChecksum: VALIDATION_CONFIG.enforceIdChecksum,
      });

      if (!idValidation.isValid) {
        console.warn('[wallet] Validation failed:', {
          idNumber: idToUse,
          errorMessage: idValidation.errorMessage,
        });
        if (isMountedRef.current) {
          setState((previous) => ({ ...previous, touched: true }));
        }
        notify('fail', idValidation.errorMessage ?? MESSAGES.feedback.invalidForm);
        return;
      }

      inFlightRef.current = true;
      setStatus('opening');

      try {
        await saveIdNumber(idToUse);

        console.log('[wallet] Requesting browser redirect for ID:', idToUse);
        const urlResult = buildWalletServiceUrl(idToUse);

        if (!urlResult.ok) {
          console.error('[wallet] Error building service URL:', urlResult.error);
          notify('fail', urlResult.error.message);
          return;
        }

        const openResult = await openWalletUrl(urlResult.data);
        console.log('[wallet] Service browser open result:', {
          url: urlResult.data,
          result: openResult,
        });

        if (!openResult.ok) {
          console.error('[wallet] Error opening service in browser:', openResult.error);
          notify('fail', openResult.error.message);
          return;
        }

        notify('success', MESSAGES.feedback.openingWallet);
      } catch (unexpected: unknown) {
        console.error('[wallet] Unexpected error:', unexpected);
        notify('fail', MESSAGES.errors.unknown);
      } finally {
        inFlightRef.current = false;
        setStatus('idle');
      }
    },
    [setStatus],
  );

  const handleIncomingDeepLink = useCallback(
    async (url: string, fallbackSavedId?: string | null) => {
      const parsed = parseWalletDeepLink(url);
      console.log('[deeplink] Received URL:', { url, parsed });

      if (!parsed.shouldAutoOpenWallet) {
        return;
      }

      const resolvedId =
        currentIdRef.current.length > 0
          ? currentIdRef.current
          : (fallbackSavedId ?? (await loadSavedIdNumber()) ?? '');

      if (resolvedId.length === 0) {
        console.warn('[deeplink] Wallet deep link received, but no ID number is saved in the app');
        notify('fail', MESSAGES.validation.required);
        return;
      }

      console.log('[deeplink] Auto-opening wallet with saved app ID:', resolvedId);
      await openWalletForId(resolvedId);
    },
    [openWalletForId],
  );

  useEffect(() => {
    isMountedRef.current = true;

    const initialize = async () => {
      const savedId = await loadSavedIdNumber();
      if (isMountedRef.current && savedId !== null && currentIdRef.current.length === 0) {
        currentIdRef.current = savedId;
        setState((previous) =>
          previous.idNumber.length === 0 ? { ...previous, idNumber: savedId } : previous,
        );
      }

      try {
        const initialUrl = await Linking.getInitialURL();
        if (isMountedRef.current && typeof initialUrl === 'string' && initialUrl.length > 0) {
          await handleIncomingDeepLink(initialUrl, savedId);
        }
      } catch (error: unknown) {
        console.error('[deeplink] Failed to read initial URL:', error);
      }
    };

    void initialize();

    const subscription = Linking.addEventListener('url', ({ url }) => {
      void handleIncomingDeepLink(url);
    });

    return () => {
      isMountedRef.current = false;
      subscription.remove();
    };
  }, [handleIncomingDeepLink]);

  const validation = useMemo(
    () =>
      validateIsraeliId(state.idNumber, {
        enforceChecksum: VALIDATION_CONFIG.enforceIdChecksum,
      }),
    [state.idNumber],
  );

  const isBusy = state.status !== 'idle';
  const isEmpty = state.idNumber.length === 0;
  // The error is shown once the user has left the field or has typed all 9 digits,
  // so partially typed numbers are not flagged while the user is still typing.
  const showError =
    !isEmpty && !validation.isValid && (state.touched || state.idNumber.length === ID_MAX_LENGTH);
  const errorMessage = showError ? validation.errorMessage : null;
  const isSubmitDisabled = isEmpty || !validation.isValid || isBusy;

  const handleChange = useCallback((text: string) => {
    const sanitized = sanitizeIdInput(text);
    currentIdRef.current = sanitized;
    setState((previous) => ({ ...previous, idNumber: sanitized }));
    void saveIdNumber(sanitized);
  }, []);

  const handleBlur = useCallback(() => {
    setState((previous) => (previous.touched ? previous : { ...previous, touched: true }));
  }, []);

  const handleErrorIconPress = useCallback(() => {
    if (validation.errorMessage !== null) {
      notify('fail', validation.errorMessage);
    }
  }, [validation.errorMessage]);

  const handleSubmit = useCallback(async () => {
    await openWalletForId(state.idNumber);
  }, [openWalletForId, state.idNumber]);

  const handleSubmitPress = useCallback(() => {
    void handleSubmit();
  }, [handleSubmit]);

  const renderFieldFooter = useCallback(
    () => (
      <View style={styles.footerContainer} accessibilityLiveRegion="polite">
        {errorMessage !== null ? (
          <Text
            style={styles.errorText}
            accessibilityRole="alert"
            nativeID="id-number-error"
          >
            {errorMessage}
          </Text>
        ) : (
          <Text style={styles.helperText}>{MESSAGES.idPlaceholder}</Text>
        )}
      </View>
    ),
    [errorMessage],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={['top', 'bottom', 'left', 'right']}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <Pressable style={styles.pressableArea} onPress={Keyboard.dismiss} accessible={false}>
            <WingBlank size="lg">
              <View style={styles.header}>
                <View style={styles.logoCircle} importantForAccessibility="no-hide-descendants">
                  <Icon name="wallet" size={40} color={COLORS.primary} />
                </View>
                <WhiteSpace size="lg" />
                <Text style={styles.title} accessibilityRole="header">
                  {MESSAGES.appTitle}
                </Text>
                <WhiteSpace size="sm" />
                <Text style={styles.subtitle}>{MESSAGES.appSubtitle}</Text>
              </View>

              <WhiteSpace size="xl" />
              <WhiteSpace size="lg" />

              <View style={styles.card}>
                <List style={styles.list} styles={listStyles} renderFooter={renderFieldFooter}>
                  <InputItem
                    value={state.idNumber}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    onErrorClick={handleErrorIconPress}
                    error={showError}
                    type="number-pad"
                    inputMode="numeric"
                    maxLength={ID_MAX_LENGTH}
                    clear
                    disabled={isBusy}
                    placeholder={MESSAGES.idPlaceholder}
                    labelNumber={8}
                    last
                    autoCorrect={false}
                    autoComplete="off"
                    importantForAutofill="no"
                    returnKeyType="done"
                    onSubmitEditing={handleSubmitPress}
                    style={styles.input}
                    styles={inputItemStyles}
                    accessibilityLabel={MESSAGES.idLabel}
                    accessibilityHint={MESSAGES.idAccessibilityHint}
                    accessibilityState={{ disabled: isBusy }}
                    aria-invalid={showError}
                    aria-describedby={errorMessage !== null ? 'id-number-error' : undefined}
                  >
                    {MESSAGES.idLabel}
                  </InputItem>
                </List>
              </View>

              <WhiteSpace size="xl" />

              <Button
                type="primary"
                disabled={isSubmitDisabled}
                loading={state.status === 'submitting' || state.status === 'opening'}
                onPress={handleSubmitPress}
                style={styles.submitButton}
                accessibilityRole="button"
                accessibilityLabel={MESSAGES.submitButton}
                accessibilityHint={MESSAGES.submitAccessibilityHint}
                accessibilityState={{ disabled: isSubmitDisabled, busy: isBusy }}
              >
                {MESSAGES.submitButton}
              </Button>

              <WhiteSpace size="lg" />
              <Text style={styles.note}>{MESSAGES.footerNote}</Text>
              <WhiteSpace size="xl" />
            </WingBlank>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Overrides of the Ant Design List styles: card look without the default hairlines. */
const listStyles = StyleSheet.create({
  List: {
    backgroundColor: 'transparent',
  },
  Body: {
    borderTopWidth: 0,
    backgroundColor: COLORS.surface,
    borderRadius: 12,
    overflow: 'hidden',
  },
  BodyBottomLine: {
    height: 0,
  },
});

/**
 * Overrides of the Ant Design InputItem styles. The default styles use physical
 * left/right spacing; logical start/end spacing keeps the label on the right in RTL.
 */
const inputItemStyles = StyleSheet.create({
  container: {
    marginLeft: 0,
    marginRight: 0,
    paddingRight: 0,
    paddingLeft: 0,
    paddingStart: 16,
    paddingEnd: 12,
    borderBottomWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
  },
  text: {
    ...RTL_TEXT,
    marginRight: 0,
    marginEnd: 8,
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.textPrimary,
  },
  errorIcon: {
    marginLeft: 0,
    marginStart: 8,
  },
  clear: {
    marginStart: 8,
  },
});

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingVertical: 24,
  },
  pressableArea: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
  },
  logoCircle: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: COLORS.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    ...RTL_TEXT_CENTER,
    fontSize: 30,
    fontWeight: '800',
    letterSpacing: 1,
    color: COLORS.textPrimary,
  },
  subtitle: {
    ...RTL_TEXT_CENTER,
    fontSize: 16,
    lineHeight: 24,
    color: COLORS.textSecondary,
    paddingHorizontal: 8,
  },
  card: {
    borderRadius: 12,
    backgroundColor: 'transparent',
  },
  list: {
    backgroundColor: 'transparent',
  },
  input: {
    ...LTR_DIGITS_INPUT,
    fontSize: 20,
    letterSpacing: 2,
    color: COLORS.textPrimary,
  },
  footerContainer: {
    paddingHorizontal: 4,
    paddingTop: 8,
    minHeight: 30,
  },
  errorText: {
    ...RTL_TEXT,
    color: COLORS.error,
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  helperText: {
    ...RTL_TEXT,
    color: COLORS.textMuted,
    fontSize: 13,
    lineHeight: 20,
  },
  submitButton: {
    borderRadius: 12,
  },
  note: {
    ...RTL_TEXT_CENTER,
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.textMuted,
    paddingHorizontal: 12,
  },
});
