import { StyleProp, Text, TextProps, TextStyle } from 'react-native';
import { FONT_MAX, useTheme } from '../theme';

/** Texto com limite de ampliação, para não estourar os botões em celulares com fonte grande. */
export function Txt({ style, ...p }: TextProps & { style?: StyleProp<TextStyle> }) {
  const t = useTheme();
  return <Text maxFontSizeMultiplier={FONT_MAX} {...p} style={[{ color: t.text, fontSize: 17 }, style]} />;
}
