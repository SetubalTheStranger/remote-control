import { useEffect } from 'react';
import { Animated, StyleSheet, useAnimatedValue } from 'react-native';

/** Segunda cor de um botão, que aparece e some suavemente por cima da primeira (ex.: Mudo). */
export function FadeColor({ color, on, radius = 0 }: { color: string; on: boolean; radius?: number }) {
  const show = useAnimatedValue(on ? 1 : 0);
  useEffect(() => {
    Animated.timing(show, { toValue: on ? 1 : 0, duration: 220, useNativeDriver: true }).start();
  }, [on, show]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: color, borderRadius: radius, opacity: show }]}
    />
  );
}
