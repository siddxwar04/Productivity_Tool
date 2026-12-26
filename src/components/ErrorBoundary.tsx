import React from 'react';
import { Appearance, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { darkColors, lightColors } from '../theme/colors';

interface State {
  failed: boolean;
}

/** Shows a way back when a screen crashes, instead of a blank app. */
export class ErrorBoundary extends React.Component<React.PropsWithChildren, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error): void {
    console.error('[ErrorBoundary]', error);
  }

  render(): React.ReactNode {
    if (!this.state.failed) return this.props.children;
    const colors = Appearance.getColorScheme() === 'dark' ? darkColors : lightColors;
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
          This screen ran into a problem
        </Text>
        <Text style={[styles.message, { color: colors.textSecondary }]}>
          Your saved data has not been changed. Try opening the screen again.
        </Text>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => this.setState({ failed: false })}
          style={[styles.button, { backgroundColor: lightColors.primary }]}
        >
          <Text style={styles.buttonText}>Try again</Text>
        </TouchableOpacity>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  title: { fontSize: 20, fontWeight: '700', textAlign: 'center', marginBottom: 8 },
  message: { fontSize: 15, textAlign: 'center', marginBottom: 24 },
  button: { paddingVertical: 14, paddingHorizontal: 28, borderRadius: 12 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '600' },
});
