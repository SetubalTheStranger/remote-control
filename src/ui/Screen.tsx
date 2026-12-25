import { ReactNode, useEffect } from 'react';
import { Animated, ScrollView, useAnimatedValue, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SPACE } from '../theme';
import { useTabBarHidden } from './TabBarVisibility';

/** Largura máxima do conteúdo (em tablets e celulares deitados o conteúdo fica centralizado). */
const MAX_WIDTH = 560;

/** Largura útil do conteúdo de uma `Screen` (já sem as margens). Use para calcular tamanhos. */
export function useContentWidth(): number {
  const { width } = useWindowDimensions();
  return Math.min(width, MAX_WIDTH) - SPACE.page * 2;
}

/** Página rolável com margens padrão, conteúdo centralizado em telas largas e entrada suave. */
export function Screen({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  // Espaço da barra de abas flutuante + a margem dela + a área do sistema (gestos/botões).
  const barHidden = useTabBarHidden();
  const bottom = Math.max(insets.bottom, 8) + 8 + (barHidden ? 24 : SPACE.tabBar);
  const enter = useAnimatedValue(0);
  useEffect(() => {
    Animated.timing(enter, { toValue: 1, duration: 220, useNativeDriver: true }).start();
  }, [enter]);

  return (
    <Animated.View
      style={{
        flex: 1,
        opacity: enter,
        transform: [{ translateY: enter.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
      }}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: SPACE.page,
          paddingTop: 8,
          paddingBottom: bottom,
          gap: SPACE.section,
          width: '100%',
          maxWidth: MAX_WIDTH,
          alignSelf: 'center',
        }}
      >
        {children}
      </ScrollView>
    </Animated.View>
  );
}
