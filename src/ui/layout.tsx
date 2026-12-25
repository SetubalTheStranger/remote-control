import { ReactNode } from 'react';
import { StyleProp, TextStyle, View, ViewStyle } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import type { IconName } from './Button';
import { Txt } from './Txt';

/** Cartão arredondado (volume, canal, barra de texto). */
export function Card({
  children,
  style,
  accent,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  accent?: string;
}) {
  const t = useTheme();
  return (
    <View
      style={[
        {
          backgroundColor: t.panel,
          borderRadius: 24,
          padding: 14,
          borderWidth: accent ? 2 : 1,
          borderColor: accent ?? t.border,
          elevation: t.dark ? 0 : 2,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

/** Título de seção, com ícone opcional e uma linha de explicação embaixo. */
export function Section({
  children,
  icon,
  hint,
  style,
}: {
  children: ReactNode;
  icon?: IconName;
  hint?: string;
  style?: StyleProp<TextStyle>;
}) {
  const t = useTheme();
  return (
    <View style={{ marginBottom: 12, gap: 4 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {icon ? <MaterialCommunityIcons name={icon} size={20} color={t.dim} /> : null}
        <Txt numberOfLines={1} style={[{ fontSize: 18, fontWeight: '800', flexShrink: 1 }, style]}>
          {children}
        </Txt>
      </View>
      {hint ? <Txt style={{ color: t.dim, fontSize: 14, lineHeight: 20 }}>{hint}</Txt> : null}
    </View>
  );
}

/** Linha horizontal com espaçamento. */
export function Row({
  children,
  gap = 12,
  style,
}: {
  children: ReactNode;
  gap?: number;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[{ flexDirection: 'row', alignItems: 'center', gap }, style]}>{children}</View>;
}
