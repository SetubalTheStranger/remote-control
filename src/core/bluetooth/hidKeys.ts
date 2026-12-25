import { KEY } from '../protocol/keycodes';

/**
 * Tradução das teclas do app (códigos de tecla do Android) para códigos HID, que é o que um
 * teclado/controle Bluetooth de verdade envia. A TV converte de volta pelo mapa padrão do Android.
 *
 * - `kb`: página 0x07 (teclado comum)
 * - `cc`: página 0x0C (Consumer Control: teclas de mídia e de controle remoto)
 */
export type HidKey = { kb: number; mod?: number } | { cc: number };

export const SHIFT = 0x02;

const DIGIT_USAGE = [0x27, 0x1e, 0x1f, 0x20, 0x21, 0x22, 0x23, 0x24, 0x25, 0x26]; // 0, 1…9

const MAP: Record<number, HidKey> = {
  // Navegação (teclado)
  [KEY.UP]: { kb: 0x52 },
  [KEY.DOWN]: { kb: 0x51 },
  [KEY.LEFT]: { kb: 0x50 },
  [KEY.RIGHT]: { kb: 0x4f },
  [KEY.OK]: { kb: 0x28 }, // Enter funciona como "OK" na TV
  [KEY.ENTER]: { kb: 0x28 },
  [KEY.NUMPAD_ENTER]: { kb: 0x58 },
  [KEY.DEL]: { kb: 0x2a }, // Backspace
  [KEY.PERIOD]: { kb: 0x37 },
  // Controle remoto (Consumer Control)
  [KEY.HOME]: { cc: 0x223 }, // AC Home
  [KEY.BACK]: { cc: 0x224 }, // AC Back
  [KEY.VOL_UP]: { cc: 0xe9 },
  [KEY.VOL_DOWN]: { cc: 0xea },
  [KEY.MUTE]: { cc: 0xe2 },
  [KEY.POWER]: { cc: 0x30 },
  [KEY.MENU]: { cc: 0x40 },
  [KEY.SEARCH]: { cc: 0x221 }, // AC Search
  [KEY.PLAY_PAUSE]: { cc: 0xcd },
  [KEY.REWIND]: { cc: 0xb4 },
  [KEY.FORWARD]: { cc: 0xb3 },
  [KEY.CH_UP]: { cc: 0x9c },
  [KEY.CH_DOWN]: { cc: 0x9d },
  [KEY.TV]: { cc: 0x89 }, // Media Select TV
};
for (let d = 0; d <= 9; d++) MAP[KEY.D0 + d] = { kb: DIGIT_USAGE[d] };

/** Código HID para uma tecla do app, ou `null` se ela não existe num controle Bluetooth. */
export function hidForKey(code: number): HidKey | null {
  return MAP[code] ?? null;
}

// ---------- Texto (layout de teclado americano, o padrão da TV) ----------

const SYMBOLS: Record<string, HidKey> = {
  ' ': { kb: 0x2c },
  '\n': { kb: 0x28 },
  '-': { kb: 0x2d },
  '=': { kb: 0x2e },
  '[': { kb: 0x2f },
  ']': { kb: 0x30 },
  '\\': { kb: 0x31 },
  ';': { kb: 0x33 },
  "'": { kb: 0x34 },
  '`': { kb: 0x35 },
  ',': { kb: 0x36 },
  '.': { kb: 0x37 },
  '/': { kb: 0x38 },
  '!': { kb: 0x1e, mod: SHIFT },
  '@': { kb: 0x1f, mod: SHIFT },
  '#': { kb: 0x20, mod: SHIFT },
  $: { kb: 0x21, mod: SHIFT },
  '%': { kb: 0x22, mod: SHIFT },
  '^': { kb: 0x23, mod: SHIFT },
  '&': { kb: 0x24, mod: SHIFT },
  '*': { kb: 0x25, mod: SHIFT },
  '(': { kb: 0x26, mod: SHIFT },
  ')': { kb: 0x27, mod: SHIFT },
  _: { kb: 0x2d, mod: SHIFT },
  '+': { kb: 0x2e, mod: SHIFT },
  '{': { kb: 0x2f, mod: SHIFT },
  '}': { kb: 0x30, mod: SHIFT },
  '|': { kb: 0x31, mod: SHIFT },
  ':': { kb: 0x33, mod: SHIFT },
  '"': { kb: 0x34, mod: SHIFT },
  '~': { kb: 0x35, mod: SHIFT },
  '<': { kb: 0x36, mod: SHIFT },
  '>': { kb: 0x37, mod: SHIFT },
  '?': { kb: 0x38, mod: SHIFT },
};

/** Tira acentos (á → a, ç → c): um teclado americano não tem essas teclas. */
export function stripAccents(text: string): string {
  return text.normalize('NFD').replace(/[̀-ͯ]/g, '');
}

/** Teclas para escrever um caractere, ou `null` se não dá para digitar. */
export function hidForChar(ch: string): { kb: number; mod?: number } | null {
  const c = stripAccents(ch);
  if (c.length !== 1) return null;
  if (c >= 'a' && c <= 'z') return { kb: 0x04 + c.charCodeAt(0) - 97 };
  if (c >= 'A' && c <= 'Z') return { kb: 0x04 + c.charCodeAt(0) - 65, mod: SHIFT };
  if (c >= '0' && c <= '9') return { kb: DIGIT_USAGE[c.charCodeAt(0) - 48] };
  const s = SYMBOLS[c];
  return s && 'kb' in s ? s : null;
}
