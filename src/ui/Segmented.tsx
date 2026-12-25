import { Pressable, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import type { IconName } from './Button';
import { Txt } from './Txt';

type Option<T extends string> = { id: T; label: string; icon?: IconName };

/** Abas lado a lado (ex.: Canais | Apps). A selecionada fica azul. */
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
  return (
    <View
      style={{
        flexDirection: 'row',
        gap: 6,
        padding: 5,
        borderRadius: 20,
        backgroundColor: t.bg,
        borderWidth: 1,
        borderColor: t.border,
      }}
    >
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
              borderRadius: 16,
              backgroundColor: on ? t.accent : 'transparent',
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
          </Pressable>
        );
      })}
    </View>
  );
}
