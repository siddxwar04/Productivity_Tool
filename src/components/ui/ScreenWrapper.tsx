import React from 'react';
import { KeyboardAvoidingView, ScrollView, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTheme } from '../../theme/ThemeContext';
import { SPACE } from '../../theme/tokens';

/** For the four tabs, where the tab bar already covers the bottom edge. */
export const TAB_EDGES: ScreenWrapperProps['edges'] = ['top', 'left', 'right'];

interface ScreenWrapperProps {
  children: React.ReactNode;
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
  edges?: ('top' | 'bottom' | 'left' | 'right')[];
}

export function ScreenWrapper({ children, scroll = true, style, edges = ['top', 'bottom', 'left', 'right'] }: ScreenWrapperProps) {
  const { colors } = useTheme();
  return (
    // Outermost, so its height is measured against the whole screen.
    <KeyboardAvoidingView behavior="padding" style={[styles.flex, { backgroundColor: colors.background }]}>
      <SafeAreaView style={styles.flex} edges={edges}>
        {scroll ? (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={[styles.content, style]}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[styles.flex, styles.content, style]}>{children}</View>
        )}
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  // Centred column on tablets and desktop browsers.
  content: { width: '100%', maxWidth: 640, alignSelf: 'center', padding: SPACE.gutter, paddingBottom: 48 },
});
