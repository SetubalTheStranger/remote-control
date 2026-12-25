import { useEffect, useState } from 'react';
import { Animated, Easing, useAnimatedValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTv } from '../state/TvProvider';
import { useTheme } from '../theme';
import { Txt } from '../ui';

/** Aviso rápido na parte de baixo (ex.: "Trocando para Globo…"). */
export function Notice() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { notice, device } = useTv();
  const show = useAnimatedValue(0);
  const [text, setText] = useState<string | null>(null);

  // Guarda o último texto para ele continuar visível enquanto o aviso some.
  if (notice && notice !== text) setText(notice);

  useEffect(() => {
    Animated.timing(show, {
      toValue: notice ? 1 : 0,
      duration: 220,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished && !notice) setText(null);
    });
  }, [notice, show]);

  if (!text) return null;
  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 16,
        right: 16,
        // Acima da barra de abas flutuante.
        bottom: Math.max(insets.bottom, 8) + (device === 'pc' ? 8 : 96),
        opacity: show,
        transform: [{ translateY: show.interpolate({ inputRange: [0, 1], outputRange: [30, 0] }) }],
        backgroundColor: t.accent,
        borderRadius: 20,
        paddingVertical: 14,
        paddingHorizontal: 18,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        elevation: 12,
      }}
    >
      <MaterialCommunityIcons name={device === 'pc' ? 'laptop' : 'television-classic'} size={24} color={t.onColor} />
      <Txt style={{ flex: 1, color: t.onColor, fontSize: 17, fontWeight: '700' }}>{text}</Txt>
    </Animated.View>
  );
}
