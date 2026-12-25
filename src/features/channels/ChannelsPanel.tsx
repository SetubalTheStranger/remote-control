import { useState } from 'react';
import { View } from 'react-native';
import { AddTile, Grid, Section, Tile, useContentWidth } from '../../ui';
import { useTv } from '../../state/TvProvider';
import { useData } from '../../state/DataProvider';
import { CHANNEL_BRANDS } from '../../config/brands';
import { moveItem, newId, upsert } from '../../utils/list';
import type { Channel } from '../../types';
import { EditItemModal } from '../common/EditItemModal';

/** Canais salvos. Toque troca de canal; segurar edita. */
export function ChannelsPanel() {
  const { tuneChannel, canControl } = useTv();
  const { channels, setChannels, markUsed } = useData();
  const content = useContentWidth();
  const [editing, setEditing] = useState<Channel | 'new' | null>(null);
  const [tuning, setTuning] = useState<string | null>(null);
  const tile = (content - 12) / 2;
  const connected = canControl;
  const current = editing && editing !== 'new' ? editing : null;

  const tune = (c: Channel) => {
    if (!connected || tuning) return;
    setTuning(c.id);
    markUsed(c.id);
    // Só fecha o menu depois que terminou de trocar.
    tuneChannel(c.number, c.name).finally(() => setTuning(null));
  };

  return (
    <View>
      <Section icon="television-classic" hint={tuning ? 'Sintonizando…' : 'Toque para assistir. Segure para editar.'}>
        Canais salvos
      </Section>
      <Grid cols={2} gap={12}>
        {channels.map((c) => (
          <Tile
            key={c.id}
            width={tile}
            brand={c.brand}
            name={c.name}
            sub={`Canal ${c.number}`}
            active={tuning === c.id}
            dimmed={!connected}
            onPress={() => tune(c)}
            onLongPress={() => setEditing(c)}
          />
        ))}
        <AddTile width={tile} label="Adicionar canal" onPress={() => setEditing('new')} />
      </Grid>

      <EditItemModal
        visible={editing !== null}
        title={current ? 'Editar canal' : 'Novo canal'}
        fields={[
          { key: 'name', label: 'Nome', placeholder: 'Globo' },
          {
            key: 'number',
            label: 'Número',
            placeholder: '30.1',
            digits: 6,
            hint: 'Pode ser 5 ou 5.1, 30.1, 2.2… Para canais .1 o app digita só o número, e a TV completa sozinha.',
          },
        ]}
        initial={current ? { name: current.name, number: current.number } : { name: '', number: '' }}
        brands={CHANNEL_BRANDS}
        initialBrand={current?.brand ?? 'outro'}
        onClose={() => setEditing(null)}
        onMove={current ? (d) => setChannels((p) => moveItem(p, current.id, d)) : undefined}
        onDelete={
          current
            ? () => {
                setChannels((p) => p.filter((c) => c.id !== current.id));
                setEditing(null);
              }
            : undefined
        }
        onSave={(v, brand) => {
          setChannels((p) =>
            upsert(p, { id: current?.id ?? newId(), name: v.name.trim(), number: v.number.trim(), brand })
          );
          setEditing(null);
        }}
      />
    </View>
  );
}
