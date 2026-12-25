import React, { createContext, useContext } from 'react';
import { usePersisted } from './usePersisted';
import { DEFAULT_APPS, DEFAULT_CHANNELS } from '../config/defaults';
import type { AppShortcut, Channel, Slot } from '../types';

export const SLOT_COUNT = 4;

type Ctx = {
  channels: Channel[];
  setChannels: (fn: (p: Channel[]) => Channel[]) => void;
  apps: AppShortcut[];
  setApps: (fn: (p: AppShortcut[]) => AppShortcut[]) => void;
  /** Último canal sintonizado (usado pelas setas ◀ ▶ de canal). */
  lastChannel: string | null;
  markUsed: (id: string) => void;
  /** Atalhos fixos da tela inicial, na ordem que você escolheu. */
  slots: Slot[];
  setSlot: (index: number, slot: Slot) => void;
};

const DataCtx = createContext<Ctx | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  // Chaves "v2": recomeça com os canais novos (só números, sem ".1").
  const [channels, setChannels] = usePersisted<Channel[]>('channels.v2', DEFAULT_CHANNELS);
  const [apps, setApps] = usePersisted<AppShortcut[]>('apps.v2', DEFAULT_APPS);
  const [lastChannel, setLastChannel] = usePersisted<string | null>('lastChannel', null);
  const [slots, setSlots] = usePersisted<Slot[]>('homeSlots', Array(SLOT_COUNT).fill(null));

  const markUsed = (id: string) => setLastChannel(id);
  const setSlot = (index: number, slot: Slot) =>
    setSlots((p) => {
      const copy = Array.from({ length: SLOT_COUNT }, (_, i) => p[i] ?? null);
      copy[index] = slot;
      return copy;
    });

  return (
    <DataCtx.Provider value={{ channels, setChannels, apps, setApps, lastChannel, markUsed, slots, setSlot }}>
      {children}
    </DataCtx.Provider>
  );
}

export function useData(): Ctx {
  const c = useContext(DataCtx);
  if (!c) throw new Error('useData fora do DataProvider');
  return c;
}
