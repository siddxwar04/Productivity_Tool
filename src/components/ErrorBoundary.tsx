import React from 'react';
import { Appearance, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSettingsStore } from '../stores/settingsStore';
import { darkColors, lightColors } from '../theme/colors';
import { RADIUS, SPACE, TOUCH, TYPE } from '../theme/tokens';

interface State {
  failed: boolean;
}

function prefersDark(): boolean {
  const { appearance } = useSettingsStore.getState();
  if (appearance === 'light' || appearance === 'dark') return appearance === 'dark';
  return Appearance.getColorScheme() === 'dark';
}

interface Props extends React.PropsWithChildren {
  /** Shown as "Go back" when there is somewhere to go back to. */
  onLeave?: () => void;
}

/**
 * Shows a way back when a screen crashes, instead of a blank app.
 * Uses system text and plain colours, because the theme or fonts may be what failed.
 */
export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error): void {
    console.error('[ErrorBoundary]', error);
  }

  render(): React.ReactNode {
    if (!this.state.failed) return this.props.children;
    const colors = prefersDark() ? darkColors : lightColors;
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.content}>
          <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
            This screen ran into a problem
          </Text>
          <Text style={[styles.message, { color: colors.textSecondary }]}>
            Your saved data has not been changed. Try opening the screen again. If that doesn't help, close Nexara and
            reopen it.
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => this.setState({ failed: false })}
            activeOpacity={0.75}
            style={[styles.button, { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.buttonText, { color: colors.onPrimary }]}>Try again</Text>
          </TouchableOpacity>
          {this.props.onLeave && (
            <TouchableOpacity accessibilityRole="button" onPress={this.props.onLeave} style={styles.button}>
              <Text style={[styles.buttonText, { color: colors.text }]}>Go back</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: SPACE.gutter },
  content: { width: '100%', maxWidth: 420 },
  title: { fontSize: TYPE.title, fontWeight: '700' },
  message: { fontSize: TYPE.body, lineHeight: 22, marginTop: SPACE.sm, marginBottom: SPACE.gutter },
  button: { minHeight: TOUCH, borderRadius: RADIUS.control, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 16, fontWeight: '600' },
});
