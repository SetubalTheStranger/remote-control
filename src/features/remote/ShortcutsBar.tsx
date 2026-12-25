import { useState } from 'react';
import { View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { AddTile, Grid, Section, Tile, useContentWidth } from '../../ui';
import { useTv } from '../../state/TvProvider';
import { SLOT_COUNT, useData } from '../../state/DataProvider';
import type { Channel, Slot } from '../../types';
import { SlotPicker } from './SlotPicker';

type Props = { tuning: string | null; onTune: (c: Channel) => void };

/** Os 4 atalhos fixos da tela inicial (canais ou apps escolhidos por você). */
export function ShortcutsBar({ tuning, onTune }: Props) {
  const { canControl, link, launchApp } = useTv();
  const { channels, apps, slots, setSlot } = useData();
  const content = useContentWidth();
  const [picking, setPicking] = useState<number | null>(null);
  const tile = (content - 10 * 3) / SLOT_COUNT;
  const connected = canControl;

  const resolve = (slot: Slot) =>
    !slot
      ? null
      : slot.kind === 'channel'
        ? (channels.find((c) => c.id === slot.id) ?? null)
        : (apps.find((a) => a.id === slot.id) ?? null);

  const open = (slot: Slot) => {
    if (!slot || !connected) return;
    if (slot.kind === 'channel') {
      const c = channels.find((x) => x.id === slot.id);
      if (c) onTune(c);
    } else {
      const a = apps.find((x) => x.id === slot.id);
      if (a) {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        launchApp(a.link);
      }
    }
  };

  return (
    <View>
      <Section icon="star-outline" hint={tuning ? 'Sintonizando…' : 'Toque para abrir. Segure para trocar.'}>
        Atalhos
      </Section>
      <Grid cols={SLOT_COUNT} gap={10}>
        {Array.from({ length: SLOT_COUNT }, (_, i) => {
          const slot = slots[i] ?? null;
          const item = resolve(slot);
          if (!item) return <AddTile key={i} compact width={tile} label="Escolher" onPress={() => setPicking(i)} />;
          return (
            <Tile
              key={i}
              compact
              width={tile}
              brand={item.brand}
              name={item.name}
              active={slot?.kind === 'channel' && tuning === slot.id}
              // Apps só abrem pelo Wi-Fi.
              dimmed={!connected || (slot?.kind === 'app' && link !== 'wifi')}
              onPress={() => open(slot)}
              onLongPress={() => setPicking(i)}
              a11y={`Abrir ${item.name}. Segure para trocar`}
            />
          );
        })}
      </Grid>

      <SlotPicker
        visible={picking !== null}
        current={picking !== null ? (slots[picking] ?? null) : null}
        onPick={(slot) => {
          if (picking !== null) setSlot(picking, slot);
          setPicking(null);
        }}
        onClose={() => setPicking(null)}
      />
    </View>
  );
}
