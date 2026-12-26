import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Button } from '../components/ui/Button';
import { Text } from '../components/ui/Text';
import { deleteSavedProfile, recoverWithBackup, retryProfileLoad } from '../stores/userProfileStore';
import { useTheme } from '../theme/ThemeContext';
import { Alert } from '../utils/alert';

function reportFailure(): void {
  Alert.alert('That did not work', 'Nothing was changed. Restart the app and try again.');
}

function offerDelete(): void {
  Alert.alert(
    'No copy could be made',
    'Nothing was changed. Restart the app and try again first. If that never works, you can delete the saved profile for good.',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete and set up again',
        style: 'destructive',
        onPress: () => void deleteSavedProfile().catch(reportFailure),
      },
    ],
  );
}

export function LoadErrorScreen() {
  const { colors } = useTheme();

  const confirmStartOver = () =>
    Alert.alert('Set up your profile again?', 'A copy of the unreadable profile will be kept on this device.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Set up again', style: 'destructive', onPress: () => void recoverWithBackup().catch(offerDelete) },
    ]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]} accessibilityRole="header">
        Your profile couldn't be loaded
      </Text>
      <Text style={[styles.message, { color: colors.textSecondary }]}>
        Nothing has been deleted. Trying again usually fixes this.
      </Text>
      <Button title="Try again" onPress={() => void retryProfileLoad()} style={styles.button} />
      <Button title="Set up again" variant="secondary" onPress={confirmStartOver} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  title: { fontSize: 20, fontWeight: '700', textAlign: 'center', marginBottom: 8 },
  message: { fontSize: 15, textAlign: 'center', marginBottom: 24 },
  button: { width: '100%', maxWidth: 320, marginBottom: 12 },
});
