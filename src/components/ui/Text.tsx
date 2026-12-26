import React from 'react';
import {
  StyleProp,
  StyleSheet,
  Text as NativeText,
  TextInput as NativeTextInput,
  TextInputProps,
  TextProps,
  TextStyle,
} from 'react-native';
import { bodyFontForWeight } from '../../utils/typography';

/**
 * Each DM Sans weight is its own font file, so `fontWeight` has to choose the
 * family. Leaving it set as well makes the system embolden an already bold font.
 */
function withFont(style: StyleProp<TextStyle>): TextStyle {
  const flat = StyleSheet.flatten(style) ?? {};
  const isHeading = flat.fontFamily?.startsWith('SpaceGrotesk');
  return {
    ...flat,
    fontFamily: isHeading ? flat.fontFamily : bodyFontForWeight(flat.fontWeight),
    fontWeight: 'normal',
  };
}

export function Text({ style, ...props }: TextProps) {
  return <NativeText {...props} style={withFont(style)} />;
}

export function TextInput({
  style,
  ref,
  ...props
}: TextInputProps & { ref?: React.Ref<NativeTextInput> }) {
  return <NativeTextInput {...props} ref={ref} style={withFont(style)} />;
}
