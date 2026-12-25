import { ScrollView, useWindowDimensions, View } from 'react-native';
import { useTheme } from '../../theme';
import { ActionButton, Grid, Row, Sheet, Tile, Txt } from '../../ui';
import { useData } from '../../state/DataProvider';
import type { Slot } from '../../types';

type Props = {
  visible: boolean;
  current: Slot;
  onPick: (slot: Slot) => void;
  onClose: () => void;
};

/** Lista para escolher o que fica num atalho da tela inicial (canal ou app). */
export function SlotPicker({ visible, current, onPick, onClose }: Props) {
  const t = useTheme();
  const { channels, apps } = useData();
  const { width } = useWindowDimensions();
  const tile = (width - 40 - 20) / 3;
  const isCurrent = (kind: 'channel' | 'app', id: string) => current?.kind === kind && current.id === id;

  const footer = (
    <Row gap={10}>
      {current ? <ActionButton variant="danger" label="Deixar vazio" onPress={() => onPick(null)} /> : null}
      <View style={{ flex: 1 }} />
      <ActionButton label="Cancelar" onPress={onClose} />
    </Row>
  );

  return (
    <Sheet
      visible={visible}
      onClose={onClose}
      title="Escolha o atalho"
      subtitle="Ele fica fixo neste espaço da tela inicial."
      footer={footer}
    >
      <ScrollView>
        {channels.length ? (
          <Txt style={{ color: t.dim, fontSize: 15, fontWeight: '700', marginBottom: 8 }}>Canais</Txt>
        ) : null}
        <Grid cols={3} gap={10}>
          {channels.map((c) => (
            <Tile
              key={c.id}
              compact
              width={tile}
              brand={c.brand}
              name={c.name}
              sub={`Canal ${c.number}`}
              active={isCurrent('channel', c.id)}
              onPress={() => onPick({ kind: 'channel', id: c.id })}
              a11y={`Colocar ${c.name} neste atalho`}
            />
          ))}
        </Grid>
        {apps.length ? (
          <Txt style={{ color: t.dim, fontSize: 15, fontWeight: '700', marginTop: 16, marginBottom: 8 }}>Apps</Txt>
        ) : null}
        <Grid cols={3} gap={10}>
          {apps.map((a) => (
            <Tile
              key={a.id}
              compact
              width={tile}
              brand={a.brand}
              name={a.name}
              active={isCurrent('app', a.id)}
              onPress={() => onPick({ kind: 'app', id: a.id })}
              a11y={`Colocar ${a.name} neste atalho`}
            />
          ))}
        </Grid>
        {!channels.length && !apps.length ? (
          <Txt style={{ color: t.dim, fontSize: 16 }}>Cadastre canais ou apps no Menu primeiro.</Txt>
        ) : null}
      </ScrollView>
    </Sheet>
  );
}
