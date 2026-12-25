import { useState } from 'react';
import * as Haptics from 'expo-haptics';
import { useTv } from '../../state/TvProvider';
import { useData } from '../../state/DataProvider';
import type { Channel } from '../../types';

/** Troca de canal a partir da tela do controle, guardando qual canal está sendo sintonizado. */
export function useTuning() {
  const { tuneChannel, canControl } = useTv();
  const { channels, lastChannel, markUsed } = useData();
  const [tuning, setTuning] = useState<string | null>(null);

  const tune = (c: Channel) => {
    if (!canControl || tuning) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setTuning(c.id);
    markUsed(c.id);
    tuneChannel(c.number, c.name).finally(() => setTuning(null));
  };

  // CH+/CH- não funcionam nesta TV: as setas andam pela lista de canais salvos.
  const last = channels.find((c) => c.id === lastChannel);
  const step = (dir: number) => {
    if (!channels.length) return;
    const i = last ? channels.indexOf(last) : -1;
    const next =
      i < 0 ? channels[dir > 0 ? 0 : channels.length - 1] : channels[(i + dir + channels.length) % channels.length];
    tune(next);
  };

  return { tuning, tune, step, last };
}
