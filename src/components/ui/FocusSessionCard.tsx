import React from 'react';
import { StyleSheet, TouchableOpacity, View } from 'react-native';
import { Text } from './Text';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useCountdown } from '../../hooks/useCountdown';
import { formatClock, remainingMs } from '../../services/focus/focusTimer';
import { useFocusSessionStore } from '../../stores/focusSessionStore';
import { useTheme } from '../../theme/ThemeContext';

/** Points back to a session that is running or paused. Renders nothing otherwise. */
export function FocusSessionCard({ onOpen }: { onOpen: () => void }) {
  const { colors } = useTheme();
  const timer = useFocusSessionStore((s) => s.timer);
  useCountdown(timer.endsAt);

  if (timer.status === 'idle') return null;
  const kind = timer.phase === 'work' ? 'Focus session' : 'Break';
  const running = timer.status === 'running';

  return (
    <TouchableOpacity
      onPress={onOpen}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={`${kind} ${running ? 'running' : 'paused'}. Open timer`}
      style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.primary }]}
    >
      <Ionicons name={running ? 'timer-outline' : 'pause-circle-outline'} size={24} color={colors.primary} />
      <View style={styles.text}>
        <Text style={[styles.title, { color: colors.text }]}>
          {kind} {running ? 'running' : 'paused'}
        </Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          {formatClock(remainingMs(timer, Date.now()))} left
        </Text>
      </View>
      <Text style={[styles.action, { color: colors.primary }]}>{running ? 'Return' : 'Resume'}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 16,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 16,
  },
  text: { flex: 1 },
  title: { fontSize: 15, fontWeight: '700' },
  sub: { fontSize: 13, marginTop: 2, fontVariant: ['tabular-nums'] },
  action: { fontSize: 14, fontWeight: '700' },
});
