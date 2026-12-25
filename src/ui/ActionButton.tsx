import { Pressable } from 'react-native';
import { useTheme } from '../theme';
import { Txt } from './Txt';

type Variant = 'outline' | 'primary' | 'danger' | 'chip' | 'link';

type Props = {
  label: string;
  onPress: () => void;
  variant?: Variant;
  disabled?: boolean;
  flex?: number;
  /** Botão grande (ex.: Confirmar do pareamento). */
  large?: boolean;
};

/** Botões de diálogo e de lista: Salvar, Cancelar, Excluir, Conectar, Parear… */
export function ActionButton({ label, onPress, variant = 'outline', disabled, flex, large }: Props) {
  const t = useTheme();
  const bg = variant === 'primary' ? t.green : variant === 'chip' ? t.panelHi : 'transparent';
  const border =
    variant === 'primary' ? t.green : variant === 'danger' ? t.red : variant === 'link' ? 'transparent' : t.border;
  const fg = variant === 'primary' ? t.onColor : variant === 'danger' ? t.red : variant === 'link' ? t.dim : t.text;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        flex,
        alignItems: 'center',
        justifyContent: 'center',
        paddingHorizontal: variant === 'chip' ? 14 : 18,
        paddingVertical: large ? 16 : variant === 'chip' ? 12 : 14,
        minHeight: 48,
        borderRadius: large ? 16 : 14,
        borderWidth: 1,
        borderColor: border,
        backgroundColor: bg,
        opacity: disabled ? 0.4 : pressed ? 0.75 : 1,
      })}
    >
      <Txt
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.7}
        style={{ color: fg, fontSize: large ? 19 : 16, fontWeight: variant === 'link' ? '600' : '700' }}
      >
        {label}
      </Txt>
    </Pressable>
  );
}
