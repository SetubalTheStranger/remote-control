import type { AppShortcut, Channel } from '../types';

// Números como você digita no controle (a TV completa o ".1" sozinha).
// Band e RedeTV variam de cidade para cidade: confira e edite segurando o canal.
export const DEFAULT_CHANNELS: Channel[] = [
  { id: 'globo', name: 'Globo', number: '5', brand: 'globo' },
  { id: 'sbt', name: 'SBT', number: '4', brand: 'sbt' },
  { id: 'record', name: 'Record', number: '7', brand: 'record' },
  { id: 'band', name: 'Band', number: '13', brand: 'band' },
  { id: 'redetv', name: 'RedeTV!', number: '9', brand: 'redetv' },
];

export const DEFAULT_APPS: AppShortcut[] = [
  { id: 'netflix', name: 'Netflix', link: 'https://www.netflix.com/title', brand: 'netflix' },
  { id: 'youtube', name: 'YouTube', link: 'https://www.youtube.com', brand: 'youtube' },
];
