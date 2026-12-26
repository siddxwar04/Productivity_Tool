import React from 'react';
import { StyleSheet } from 'react-native';
import { WebView } from 'react-native-webview';

interface Props {
  uri: string;
  onLoad: () => void;
  onError: () => void;
}

/** iOS only in practice: Android's WebView cannot draw PDFs. */
export function PdfViewer({ uri, onLoad, onError }: Props) {
  return <WebView source={{ uri }} originWhitelist={['file://*']} onLoad={onLoad} onError={onError} style={styles.fill} />;
}

const styles = StyleSheet.create({ fill: { flex: 1 } });
