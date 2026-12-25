import { useEffect, useState } from 'react';
import { Animated, Pressable, View, useAnimatedValue } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import type { IconName } from './Button';
import { OnlineDot } from './OnlineDot';
import { Txt } from './Txt';

type Option<T extends string> = { id: T; label: string; icon?: IconName; /** Bolinha verde. */ dot?: boolean };

const PAD = 5;
const GAP = 6;

/** Abas lado a lado (ex.: Canais | Apps). O fundo azul desliza até a selecionada. */
export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: Option<T>[];
  value: T;
  onChange: (v: T) => void;
}) {
  const t = useTheme();
  const [width, setWidth] = useState(0);
  const index = Math.max(
    0,
    options.findIndex((o) => o.id === value)
  );
  const cell = (width - 2 - PAD * 2 - GAP * (options.length - 1)) / options.length; // 2 = bordas
  const place = useAnimatedValue(index);
  useEffect(() => {
    Animated.spring(place, { toValue: index, useNativeDriver: true, speed: 20, bounciness: 4 }).start();
  }, [index, place]);

  return (
    <View
      onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
      style={{
        flexDirection: 'row',
        gap: GAP,
        padding: PAD,
        borderRadius: 20,
        backgroundColor: t.bg,
        borderWidth: 1,
        borderColor: t.border,
      }}
    >
      {width > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: PAD,
            top: PAD,
            bottom: PAD,
            width: cell,
            borderRadius: 16,
            backgroundColor: t.accent,
            transform: [{ translateX: Animated.multiply(place, cell + GAP) }],
          }}
        />
      ) : null}
      {options.map((o) => {
        const on = o.id === value;
        return (
          <Pressable
            key={o.id}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            onPress={() => onChange(o.id)}
            style={{
              flex: 1,
              flexDirection: 'row',
              gap: 6,
              paddingHorizontal: 6,
              alignItems: 'center',
              justifyContent: 'center',
              height: 50,
            }}
          >
            {o.icon ? <MaterialCommunityIcons name={o.icon} size={22} color={on ? t.onColor : t.dim} /> : null}
            <Txt
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.6}
              style={{ color: on ? t.onColor : t.dim, fontSize: 16, fontWeight: '800', flexShrink: 1 }}
            >
              {o.label}
            </Txt>
            {o.dot ? <OnlineDot /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}
