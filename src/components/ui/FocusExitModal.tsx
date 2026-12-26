import React from 'react';
import { Modal, View, StyleSheet } from 'react-native';
import { Text } from './Text';
import * as Haptics from 'expo-haptics';
import { useDialogLabel } from '../../hooks/useDialogLabel';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../theme/ThemeContext';
import { Button } from './Button';
import { useFocusLockStore } from '../../stores/focusLockStore';
import { HEADING } from '../../utils/typography';

export function FocusExitModal() {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const showExitModal = useFocusLockStore((s) => s.showExitModal);
  const sessionLabel = useFocusLockStore((s) => s.sessionLabel);
  const keepFocusing = useFocusLockStore((s) => s.keepFocusing);
  const confirmEndSession = useFocusLockStore((s) => s.confirmEndSession);
  const dialogRef = useDialogLabel('End this session?', showExitModal);

  return (
    <Modal
      visible={showExitModal}
      transparent
      animationType={reducedMotion ? 'none' : 'fade'}
      onRequestClose={keepFocusing}
    >
      <View ref={dialogRef} style={[styles.overlay, { backgroundColor: colors.overlay }]}>
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">End this session?</Text>
          <Text style={[styles.message, { color: colors.textSecondary }]}>
            {sessionLabel}: the time so far won't be counted if you stop now.
          </Text>
          <View style={styles.actions}>
            <Button title="Keep going" onPress={keepFocusing} />
            <Button
              title="End session"
              onPress={() => {
                void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                confirmEndSession();
              }}
              variant="ghost"
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  card: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 14,
    borderWidth: 1,
    padding: 24,
  },
  title: { fontSize: 22, marginBottom: 8, ...HEADING },
  message: { fontSize: 15, lineHeight: 22, marginBottom: 20 },
  actions: { gap: 4 },
});
