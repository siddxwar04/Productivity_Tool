import React, { useEffect, useRef } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';

/** On web, hidden tabs stay on the page. This keeps the Tab key from walking through them. */
export function InertWhenHidden({ children }: React.PropsWithChildren) {
  const isFocused = useIsFocused();
  const ref = useRef<View>(null);

  useEffect(() => {
    if (Platform.OS === 'web' && ref.current) (ref.current as unknown as HTMLElement).inert = !isFocused;
  }, [isFocused]);

  return (
    <View ref={ref} style={styles.fill}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
