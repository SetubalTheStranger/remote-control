import type { HidKey } from './hidKeys';

/** Teclas modificadoras (bits do primeiro byte do relatório de teclado). */
export const MOD = { CTRL: 0x01, SHIFT: 0x02, ALT: 0x04, SUPER: 0x08, ALT_GR: 0x40 } as const;

/** Tecla de teclado, com os modificadores que ela já leva junto. */
export type Stroke = { kb: number; mod?: number };

/** Teclas e atalhos do modo PC (Windows e Linux). */
export const PC = {
  MENU: { kb: 0, mod: MOD.SUPER }, // só a tecla Windows/Super
  ESC: { kb: 0x29 },
  TAB: { kb: 0x2b },
  ENTER: { kb: 0x28 },
  SPACE: { kb: 0x2c },
  BACKSPACE: { kb: 0x2a },
  DELETE: { kb: 0x4c },
  UP: { kb: 0x52 },
  DOWN: { kb: 0x51 },
  LEFT: { kb: 0x50 },
  RIGHT: { kb: 0x4f },
  PAGE_BACK: { kb: 0x50, mod: MOD.ALT }, // Alt + ←: volta a página do navegador
  ALT_TAB: { kb: 0x2b, mod: MOD.ALT },
  MUTE: { cc: 0xe2 },
  PLAY_PAUSE: { cc: 0xcd },
} as const satisfies Record<string, HidKey>;

const S = MOD.SHIFT;

/** Símbolos na posição do teclado brasileiro (ABNT2). */
const SYMBOLS: Record<string, Stroke> = {
  "'": { kb: 0x35 },
  '"': { kb: 0x35, mod: S },
  '!': { kb: 0x1e, mod: S },
  '@': { kb: 0x1f, mod: S },
  '#': { kb: 0x20, mod: S },
  $: { kb: 0x21, mod: S },
  '%': { kb: 0x22, mod: S },
  '&': { kb: 0x24, mod: S },
  '*': { kb: 0x25, mod: S },
  '(': { kb: 0x26, mod: S },
  ')': { kb: 0x27, mod: S },
  '-': { kb: 0x2d },
  _: { kb: 0x2d, mod: S },
  '=': { kb: 0x2e },
  '+': { kb: 0x2e, mod: S },
  '[': { kb: 0x30 },
  '{': { kb: 0x30, mod: S },
  ']': { kb: 0x31 },
  '}': { kb: 0x31, mod: S },
  ç: { kb: 0x33 },
  '\\': { kb: 0x64 },
  '|': { kb: 0x64, mod: S },
  ',': { kb: 0x36 },
  '<': { kb: 0x36, mod: S },
  '.': { kb: 0x37 },
  '>': { kb: 0x37, mod: S },
  ';': { kb: 0x38 },
  ':': { kb: 0x38, mod: S },
  // A tecla "/ ?" do ABNT2 (0x87) passa do limite do nosso descritor HID (0x65).
  '/': { kb: 0x54 }, // barra do teclado numérico
  '?': { kb: 0x1a, mod: MOD.ALT_GR }, // AltGr + W
  // Teclas mortas: o acento sai junto com a próxima letra.
  '´': { kb: 0x2f },
  '`': { kb: 0x2f, mod: S },
  '~': { kb: 0x34 },
  '^': { kb: 0x34, mod: S },
};

/** Tecla que escreve este caractere (letra minúscula, número ou símbolo) num PC com teclado ABNT2. */
export function strokeFor(c: string): Stroke {
  if (c >= 'a' && c <= 'z') return { kb: 0x04 + c.charCodeAt(0) - 97 };
  if (c >= '0' && c <= '9') return { kb: c === '0' ? 0x27 : 0x1d + Number(c) };
  const s = SYMBOLS[c];
  if (!s) throw new Error(`Sem tecla para "${c}"`);
  return s;
}
