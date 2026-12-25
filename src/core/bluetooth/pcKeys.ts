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
  COPY: { kb: 0x06, mod: MOD.CTRL },
  PASTE: { kb: 0x19, mod: MOD.CTRL },
  NEW_TAB: { kb: 0x17, mod: MOD.CTRL },
  CLOSE_TAB: { kb: 0x1a, mod: MOD.CTRL },
  HOME: { kb: 0x4a },
  END: { kb: 0x4d },
  PAGE_UP: { kb: 0x4b },
  PAGE_DOWN: { kb: 0x4e },
  PRINT: { kb: 0x46 },
  F2: { kb: 0x3b },
  F4: { kb: 0x3d },
  F5: { kb: 0x3e },
  F11: { kb: 0x44 }, // tela cheia do navegador
  F12: { kb: 0x45 },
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
  '¨': { kb: 0x23, mod: S }, // tecla morta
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

const TYPED = new Map<string, string>(Object.entries(SYMBOLS).map(([c, k]) => [`${k.kb}:${k.mod ?? 0}`, c]));

/** O contrário de `strokeFor`: o que esta tecla escreve no PC, ou `null` se não escreve nada. */
export function charFor({ kb, mod = 0 }: Stroke): string | null {
  if (mod & ~(MOD.SHIFT | MOD.ALT_GR)) return null; // atalho (Ctrl+C…)
  if (kb === PC.SPACE.kb) return ' ';
  if (kb >= 0x04 && kb <= 0x1d && !(mod & MOD.ALT_GR)) {
    const c = String.fromCharCode(97 + kb - 0x04);
    return mod & MOD.SHIFT ? c.toUpperCase() : c;
  }
  if (kb >= 0x1e && kb <= 0x27 && !mod) return String((kb - 0x1d) % 10);
  const c = TYPED.get(`${kb}:${mod}`);
  if (c) return c;
  // Shift + tecla que não tem símbolo próprio: ç → Ç; o resto fica como é.
  return TYPED.get(`${kb}:${mod & ~MOD.SHIFT}`)?.toUpperCase() ?? null;
}
