import { Children, ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import type { IconName } from './Button';
import { Txt } from './Txt';

/** Grupo de linhas dentro de um cartão, com divisórias finas entre elas (estilo lista de ajustes). */
export function ListGroup({ children }: { children: ReactNode }) {
  const t = useTheme();
  const items = Children.toArray(children);
  return (
    <View
      style={{
        backgroundColor: t.panel,
        borderRadius: 20,
        borderWidth: 1,
        borderColor: t.border,
        overflow: 'hidden',
      }}
    >
      {items.map((child, i) => (
        <View key={i}>
          {i > 0 ? <View style={{ height: 1, backgroundColor: t.border, marginLeft: 72 }} /> : null}
          {child}
        </View>
      ))}
    </View>
  );
}

type RowProps = {
  icon: IconName;
  /** Cor do quadradinho do ícone. */
  color: string;
  title: string;
  /** Texto à direita/abaixo (valor atual), ex.: "Escuro". */
  value?: string;
  /** Mostra a seta ">" (linha que abre outra página). */
  chevron?: boolean;
  /** Elemento à direita no lugar da seta (ex.: um Switch ou um círculo de escolha). */
  right?: ReactNode;
  onPress?: () => void;
};

/** Linha de lista: ícone colorido, título, valor e seta. */
export function ListRow({ icon, color, title, value, chevron, right, onPress }: RowProps) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={value ? `${title}: ${value}` : title}
      onPress={onPress}
      disabled={!onPress}
      android_ripple={{ color: t.panelHi }}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
        paddingHorizontal: 16,
        paddingVertical: 14,
        minHeight: 68,
        backgroundColor: pressed ? t.panelHi : 'transparent',
      })}
    >
      <View
        style={{
          width: 42,
          height: 42,
          borderRadius: 12,
          backgroundColor: color,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <MaterialCommunityIcons name={icon} size={24} color={t.onColor} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ fontSize: 17, fontWeight: '700' }}>
          {title}
        </Txt>
        {value ? (
          <Txt numberOfLines={2} style={{ fontSize: 14, color: t.dim }}>
            {value}
          </Txt>
        ) : null}
      </View>
      {right ?? (chevron ? <MaterialCommunityIcons name="chevron-right" size={26} color={t.gray} /> : null)}
    </Pressable>
  );
}

/** Lista de escolha única (rádio): uma linha por opção, com descrição. */
export function ChoiceList<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { id: T; title: string; description?: string; icon: IconName; color: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const t = useTheme();
  return (
    <ListGroup>
      {options.map((o) => {
        const on = o.id === value;
        return (
          <ListRow
            key={o.id}
            icon={o.icon}
            color={o.color}
            title={o.title}
            value={o.description}
            onPress={() => onChange(o.id)}
            right={
              <MaterialCommunityIcons
                name={on ? 'radiobox-marked' : 'radiobox-blank'}
                size={26}
                color={on ? t.accent : t.gray}
              />
            }
          />
        );
      })}
    </ListGroup>
  );
}
