import { Pressable } from 'react-native';
import * as Haptics from 'expo-haptics';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { shade, useTheme } from '../theme';
import { BrandIcon } from './BrandIcon';
import { Txt } from './Txt';

type TileProps = {
  /** Largura aproximada do quadrado: define o tamanho do logo. */
  width: number;
  brand?: string;
  name: string;
  sub?: string;
  /** Destacado (borda azul), ex.: canal sendo sintonizado. */
  active?: boolean;
  /** Apagado, ex.: TV desconectada. */
  dimmed?: boolean;
  /** Versão menor (atalhos da tela inicial, listas de escolha). */
  compact?: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  a11y?: string;
};

/** Quadrado com logo + nome (canais e apps), com "base" mais escura de botão físico. */
export function Tile({ width, brand, name, sub, active, dimmed, compact, onPress, onLongPress, a11y }: TileProps) {
  const t = useTheme();
  const lip = active ? shade(t.accent, -0.3) : t.dark ? shade(t.panel, -0.35) : shade(t.panel, -0.14);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={a11y ?? (sub ? `${name}, ${sub}` : name)}
      accessibilityHint={onLongPress ? 'Segure para editar' : undefined}
      onPress={() => {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        onPress();
      }}
      onLongPress={onLongPress}
      style={({ pressed }) => ({
        alignSelf: 'stretch',
        alignItems: 'center',
        justifyContent: 'center',
        gap: compact ? 6 : 8,
        paddingVertical: compact ? 10 : 16,
        aspectRatio: compact ? 0.82 : undefined,
        borderRadius: compact ? 18 : 24,
        backgroundColor: active ? t.panelHi : t.panel,
        borderWidth: active ? 2 : 1,
        borderColor: active ? t.accent : t.border,
        borderBottomWidth: pressed ? (active ? 2 : 1) : 4,
        borderBottomColor: lip,
        marginTop: pressed ? 3 : 0,
        opacity: dimmed ? 0.4 : 1,
      })}
    >
      <BrandIcon brand={brand} name={name} size={width * (compact ? 0.55 : 0.46)} />
      <Txt
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.65}
        style={{ fontSize: compact ? 15 : 19, fontWeight: '800', maxWidth: '90%' }}
      >
        {name}
      </Txt>
      {sub ? (
        <Txt
          numberOfLines={1}
          adjustsFontSizeToFit
          style={{ fontSize: compact ? 13 : 16, color: t.dim, fontWeight: '600' }}
        >
          {sub}
        </Txt>
      ) : null}
    </Pressable>
  );
}

/** Quadrado tracejado de "Adicionar" / "Escolher". */
export function AddTile({
  width,
  label,
  compact,
  onPress,
}: {
  width: number;
  label: string;
  compact?: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        alignSelf: 'stretch',
        minHeight: compact ? undefined : width * 0.9,
        aspectRatio: compact ? 0.82 : undefined,
        alignItems: 'center',
        justifyContent: 'center',
        gap: compact ? 4 : 6,
        borderRadius: compact ? 18 : 22,
        borderWidth: 2,
        borderStyle: 'dashed',
        borderColor: t.border,
        opacity: pressed ? 0.7 : 1,
      })}
    >
      <MaterialCommunityIcons name="plus" size={compact ? 30 : 40} color={t.dim} />
      <Txt
        numberOfLines={1}
        adjustsFontSizeToFit
        style={{ color: t.dim, fontSize: compact ? 13 : 17, fontWeight: '700' }}
      >
        {label}
      </Txt>
    </Pressable>
  );
}
