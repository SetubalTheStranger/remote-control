import { ComponentProps, ReactNode, useEffect, useRef } from 'react';
import { Animated, Pressable, StyleProp, ViewStyle, useAnimatedValue } from 'react-native';
import * as Haptics from 'expo-haptics';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { shade, useTheme } from '../theme';
import { FadeColor } from './FadeColor';
import { Txt } from './Txt';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export type ButtonProps = {
  icon?: IconName;
  label?: string;
  /** Cor de fundo (ex.: t.green). Sem cor = painel neutro. */
  color?: string;
  /** Cor que aparece suavemente por cima enquanto `lit` (ex.: vermelho no mudo). */
  litColor?: string;
  lit?: boolean;
  height?: number;
  width?: number | `${number}%`;
  flex?: number;
  iconSize?: number;
  fontSize?: number;
  /** Ícone em cima e texto embaixo. */
  stacked?: boolean;
  /** Repete enquanto segura (setas, volume). Um toque normal dispara uma vez. */
  repeat?: boolean;
  /** Botão apagado e sem resposta ao toque. */
  disabled?: boolean;
  /** Ocupa toda a altura disponível (ignora `height`). */
  stretch?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  style?: StyleProp<ViewStyle>;
  children?: ReactNode;
  a11y?: string;
};

/**
 * Botão quadrado-arredondado, grande, com vibração no toque e "base" mais escura (sensação de botão físico).
 * Componente puro: não sabe nada da TV. Para botões que dependem da conexão, use `TvButton`.
 */
export function Button({
  icon,
  label,
  color,
  litColor,
  lit = false,
  height = 64,
  width,
  flex,
  iconSize,
  fontSize = 17,
  stacked,
  repeat,
  disabled,
  stretch,
  onPress,
  onLongPress,
  style,
  children,
  a11y,
}: ButtonProps) {
  const t = useTheme();
  const loop = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const stop = () => {
    if (loop.current) clearInterval(loop.current);
    loop.current = undefined;
  };
  useEffect(() => stop, []);

  // Cinzas do tema contam como botão neutro (texto escuro no tema claro).
  const neutral = !color || color === t.panel || color === t.panelHi;
  const fg = neutral ? t.text : t.onColor;
  const base = color ?? t.panel;
  // "Base" mais escura embaixo: dá a sensação de botão físico.
  const lip = !neutral
    ? shade(lit && litColor ? litColor : base, -0.32)
    : t.dark
      ? shade(base, -0.35)
      : shade(base, -0.14);
  const press = useAnimatedValue(0);
  const spring = (to: number) =>
    Animated.spring(press, { toValue: to, useNativeDriver: true, speed: 40, bounciness: to ? 0 : 8 }).start();
  const radius = Math.min(22, height * 0.3);

  return (
    <Animated.View
      style={[
        {
          height: stretch ? undefined : height,
          alignSelf: stretch ? 'stretch' : undefined,
          width,
          flex,
          opacity: disabled ? 0.38 : 1,
          transform: [{ scale: press.interpolate({ inputRange: [0, 1], outputRange: [1, 0.94] }) }],
        },
        style,
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={a11y ?? label}
        disabled={disabled}
        // Dispara só ao soltar o dedo: se você arrastar a tela, o toque é cancelado.
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onPress();
        }}
        // Segurar: repete (setas, volume) ou ação alternativa.
        delayLongPress={400}
        onLongPress={
          onLongPress ??
          (repeat
            ? () => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                onPress();
                loop.current = setInterval(onPress, 110);
              }
            : undefined)
        }
        onPressIn={() => spring(1)}
        onPressOut={() => {
          stop();
          spring(0);
        }}
        style={({ pressed }) => ({
          flex: 1,
          borderRadius: radius,
          backgroundColor: base,
          borderWidth: neutral ? 1 : 0,
          borderColor: t.border,
          borderBottomWidth: pressed ? (neutral ? 1 : 0) : 4,
          borderBottomColor: lip,
          marginTop: pressed ? 3 : 0,
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: stacked ? 'column' : 'row',
          gap: stacked ? 2 : 8,
          paddingHorizontal: 10,
        })}
      >
        {litColor ? <FadeColor color={litColor} on={lit} radius={radius} /> : null}
        {icon ? <MaterialCommunityIcons name={icon} size={iconSize ?? Math.min(height * 0.45, 34)} color={fg} /> : null}
        {label ? (
          <Txt
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
            style={{ color: fg, fontWeight: '800', fontSize, letterSpacing: 0.2, flexShrink: 1 }}
          >
            {label}
          </Txt>
        ) : null}
        {children}
      </Pressable>
    </Animated.View>
  );
}
