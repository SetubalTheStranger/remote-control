import { useEffect } from 'react';
import { Animated, Easing, Image, StyleSheet, useAnimatedValue } from 'react-native';
import { useTheme } from '../theme';
import { Txt } from '../ui';
import { APP_NAME } from '../config/app';

const LOGO = require('../../assets/logo.png');

/** Logo do app (o mesmo desenho do ícone). */
export function AppLogo({ size = 120 }: { size?: number }) {
  return (
    <Image source={LOGO} style={{ width: size, height: size }} resizeMode="contain" accessibilityIgnoresInvertColors />
  );
}

/** Animação de abertura: logo cresce, ondas saem dela, e a tela some. */
export function Intro({ onDone }: { onDone: () => void }) {
  const t = useTheme();
  const scale = useAnimatedValue(0.6);
  const show = useAnimatedValue(0);
  const wave = useAnimatedValue(0);
  const out = useAnimatedValue(1);

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 9, bounciness: 12 }),
        Animated.timing(show, { toValue: 1, duration: 350, useNativeDriver: true }),
      ]),
      Animated.timing(wave, { toValue: 1, duration: 650, easing: Easing.out(Easing.quad), useNativeDriver: true }),
      Animated.timing(out, { toValue: 0, duration: 300, useNativeDriver: true }),
    ]).start(() => onDone());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a abertura roda uma vez só, ao montar
  }, []);

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        StyleSheet.absoluteFill,
        { backgroundColor: t.bg, alignItems: 'center', justifyContent: 'center', opacity: out },
      ]}
    >
      <Animated.View
        style={{
          position: 'absolute',
          width: 140,
          height: 140,
          borderRadius: 70,
          borderWidth: 3,
          borderColor: '#3D7BEB',
          opacity: wave.interpolate({ inputRange: [0, 1], outputRange: [0.7, 0] }),
          transform: [{ scale: wave.interpolate({ inputRange: [0, 1], outputRange: [1, 2.4] }) }],
        }}
      />
      <Animated.View style={{ alignItems: 'center', gap: 18, opacity: show, transform: [{ scale }] }}>
        <AppLogo size={130} />
        <Txt style={{ fontSize: 26, fontWeight: '800' }}>{APP_NAME}</Txt>
      </Animated.View>
    </Animated.View>
  );
}
