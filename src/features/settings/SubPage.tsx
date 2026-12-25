import { ReactNode, useEffect } from 'react';
import { Animated, Pressable, View, useAnimatedValue, useWindowDimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { Screen, Txt, useHideTabBar } from '../../ui';

/** Página de ajustes que entra deslizando da direita, com botão de voltar. */
export function SubPage({ title, onBack, children }: { title: string; onBack: () => void; children: ReactNode }) {
  const t = useTheme();
  const { width } = useWindowDimensions();
  const x = useAnimatedValue(width);
  useHideTabBar(); // página interna: sem barra de abas, igual aos outros apps
  useEffect(() => {
    Animated.spring(x, { toValue: 0, useNativeDriver: true, speed: 20, bounciness: 0 }).start();
  }, [x]);

  return (
    <Animated.View style={{ flex: 1, backgroundColor: t.bg, transform: [{ translateX: x }] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8, paddingVertical: 6 }}>
        <Pressable
          onPress={onBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          android_ripple={{ color: t.panelHi, borderless: true, radius: 24 }}
          style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
        >
          <MaterialCommunityIcons name="arrow-left" size={28} color={t.text} />
        </Pressable>
        <Txt numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1, fontSize: 22, fontWeight: '800' }}>
          {title}
        </Txt>
      </View>
      <Screen>{children}</Screen>
    </Animated.View>
  );
}
