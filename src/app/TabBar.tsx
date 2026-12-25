import { useEffect, useState } from 'react';
import { Animated, Pressable, View, useAnimatedValue } from 'react-native';
import * as Haptics from 'expo-haptics';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme';
import { Txt } from '../ui';
import type { IconName } from '../ui';

export type Tab = 'remote' | 'channels' | 'apps' | 'settings';

type ColorKey = 'accent' | 'pink' | 'orange' | 'purple';

/** Cada aba tem a sua cor (a do Controle segue a cor escolhida para o app). */
const TABS: { id: Tab; label: string; icon: IconName; iconOn: IconName; color: ColorKey }[] = [
  { id: 'remote', label: 'Controle', icon: 'remote-tv', iconOn: 'remote-tv', color: 'accent' },
  { id: 'channels', label: 'Canais', icon: 'television-classic', iconOn: 'television-classic', color: 'pink' },
  { id: 'apps', label: 'Apps', icon: 'view-grid-outline', iconOn: 'view-grid', color: 'orange' },
  { id: 'settings', label: 'Ajustes', icon: 'account-circle-outline', iconOn: 'account-circle', color: 'purple' },
];

/**
 * Barra de navegação flutuante (pílula arredondada, solta da borda), no estilo dos apps atuais.
 * Cada aba ocupa a mesma fatia; um destaque arredondado desliza até a aba aberta.
 */

export function TabBar({ tab, onChange, only }: { tab: Tab; onChange: (t: Tab) => void; only?: Tab[] }) {
  const tabs = only ? TABS.filter((x) => only.includes(x.id)) : TABS;
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const [width, setWidth] = useState(0);
  const index = tabs.findIndex((x) => x.id === tab);
  const pad = 6;
  const slot = (width - pad * 2) / tabs.length;
  const x = useAnimatedValue(0);

  useEffect(() => {
    Animated.spring(x, { toValue: index * slot, useNativeDriver: true, speed: 20, bounciness: 7 }).start();
  }, [index, slot, x]);

  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(insets.bottom, 8) + 8, alignItems: 'center' }}
    >
      <View
        style={{
          width: '100%',
          maxWidth: 520,
          paddingHorizontal: 16,
        }}
      >
        <View
          accessibilityRole="tablist"
          onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
          style={{
            flexDirection: 'row',
            padding: pad,
            borderRadius: 36,
            backgroundColor: t.panel,
            borderWidth: 1,
            borderColor: t.border,
            // Sombra: a barra "flutua" sobre o conteúdo.
            elevation: 14,
            shadowColor: '#000',
            shadowOpacity: 0.35,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 6 },
          }}
        >
          {width > 0 ? (
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: pad,
                bottom: pad,
                left: pad,
                width: slot,
                borderRadius: 30,
                backgroundColor: t[tabs[index].color],
                transform: [{ translateX: x }],
              }}
            />
          ) : null}

          {tabs.map((it) => {
            const on = it.id === tab;
            const color = on ? t.onColor : t[it.color];
            return (
              <Pressable
                key={it.id}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
                accessibilityLabel={it.label}
                onPress={() => {
                  if (on) return;
                  Haptics.selectionAsync();
                  onChange(it.id);
                }}
                style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, paddingVertical: 9 }}
              >
                <MaterialCommunityIcons name={on ? it.iconOn : it.icon} size={25} color={color} />
                <Txt
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{ fontSize: 12, fontWeight: on ? '800' : '600', color: on ? t.onColor : t.dim }}
                >
                  {it.label}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}
