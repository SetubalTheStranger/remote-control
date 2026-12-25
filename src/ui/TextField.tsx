import { StyleProp, TextInput, TextInputProps, TextStyle } from 'react-native';
import { FONT_MAX, useTheme } from '../theme';

type Props = TextInputProps & {
  /** Texto grande e em negrito (números, códigos). */
  big?: boolean;
  style?: StyleProp<TextStyle>;
};

/** Campo de texto no padrão do app (cores do tema e fonte com limite de ampliação). */
export function TextField({ big, style, ...props }: Props) {
  const t = useTheme();
  return (
    <TextInput
      placeholderTextColor={t.gray}
      maxFontSizeMultiplier={FONT_MAX}
      {...props}
      style={[
        {
          backgroundColor: t.bg,
          color: t.text,
          borderRadius: 14,
          paddingHorizontal: 16,
          paddingVertical: 13,
          fontSize: big ? 26 : 19,
          fontWeight: big ? '800' : '400',
          borderWidth: 1,
          borderColor: t.border,
        },
        style,
      ]}
    />
  );
}
