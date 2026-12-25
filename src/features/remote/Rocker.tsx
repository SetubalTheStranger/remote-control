import { View } from 'react-native';
import { useTheme } from '../../theme';
import { Card, Txt } from '../../ui';
import type { IconName } from '../../ui';
import { TvButton } from '../common/TvButton';

type Props = {
  title: string;
  value: string;
  up: { icon: IconName; color?: string; onPress: () => void; a11y: string };
  down: { icon: IconName; color?: string; onPress: () => void; a11y: string };
  /** Segurar repete (volume). */
  repeat?: boolean;
};

/** Botão "gangorra" vertical: sobe em cima, desce embaixo e o valor no meio (volume, canal). */
export function Rocker({ title, value, up, down, repeat }: Props) {
  const t = useTheme();
  return (
    <Card style={{ flex: 1, padding: 10, gap: 10 }}>
      <TvButton
        height={68}
        color={up.color ?? t.panelHi}
        icon={up.icon}
        iconSize={36}
        repeat={repeat}
        onPress={up.onPress}
        a11y={up.a11y}
      />
      <View style={{ alignItems: 'center', paddingVertical: 2 }}>
        <Txt style={{ color: t.dim, fontSize: 14, fontWeight: '700' }}>{title}</Txt>
        <Txt numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6} style={{ fontSize: 22, fontWeight: '800' }}>
          {value}
        </Txt>
      </View>
      <TvButton
        height={68}
        color={down.color ?? t.panelHi}
        icon={down.icon}
        iconSize={36}
        repeat={repeat}
        onPress={down.onPress}
        a11y={down.a11y}
      />
    </Card>
  );
}
