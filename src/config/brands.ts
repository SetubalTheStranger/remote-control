/**
 * Marcas conhecidas (canais e apps): cor e texto do quadrado mostrado quando não há logo.
 * Logos de verdade: salve o PNG em assets/logos/<marca>.png e rode `npm run logos`.
 */
export type Brand = { label: string; color: string; text?: string; fa?: string };

export const BRANDS: Record<string, Brand> = {
  globo: { label: 'Globo', color: '#0B5CD5', text: 'globo' },
  sbt: { label: 'SBT', color: '#2748A8', text: 'SBT' },
  record: { label: 'Record', color: '#D7262D', text: 'R' },
  band: { label: 'Band', color: '#1E8E4E', text: 'band' },
  redetv: { label: 'RedeTV!', color: '#E8501C', text: 'Rede' },
  netflix: { label: 'Netflix', color: '#B20710', text: 'N' },
  youtube: { label: 'YouTube', color: '#D91C1C', fa: 'youtube' },
  outro: { label: 'Outro', color: '#5B5F6B' },
};

export const CHANNEL_BRANDS = ['globo', 'sbt', 'record', 'band', 'redetv', 'outro'];
export const APP_BRANDS = ['netflix', 'youtube', 'outro'];
