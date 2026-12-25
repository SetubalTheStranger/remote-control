import type { HidKey } from './hidKeys';

/** Teclas modificadoras (bits do primeiro byte do relatório de teclado). */
const MOD = { SHIFT: 0x02, ALT: 0x04, SUPER: 0x08, ALT_GR: 0x40 } as const;

/** Teclas e atalhos do modo PC (Windows e Linux). */
export const PC = {
  MENU: { kb: 0, mod: MOD.SUPER }, // só a tecla Windows/Super
  DESKTOP: { kb: 0x07, mod: MOD.SUPER }, // Super + D
  ESC: { kb: 0x29 },
  ENTER: { kb: 0x28 },
  FULLSCREEN: { kb: 0x44 }, // F11 (janela do navegador)
  VIDEO_FULLSCREEN: { kb: 0x09 }, // F (YouTube, Netflix)
  UP: { kb: 0x52 },
  DOWN: { kb: 0x51 },
  LEFT: { kb: 0x50 },
  RIGHT: { kb: 0x4f },
  PAGE_UP: { kb: 0x4b },
  PAGE_DOWN: { kb: 0x4e },
  TAB: { kb: 0x2b },
  ALT_TAB: { kb: 0x2b, mod: MOD.ALT },
  BACKSPACE: { kb: 0x2a },
  CLOSE_WINDOW: { kb: 0x3d, mod: MOD.ALT }, // Alt + F4
  VOL_UP: { cc: 0xe9 },
  VOL_DOWN: { cc: 0xea },
  MUTE: { cc: 0xe2 },
  PLAY_PAUSE: { cc: 0xcd },
} as const satisfies Record<string, HidKey>;

type Stroke = { kb: number; mod?: number };

// ---------- Texto no teclado brasileiro (ABNT2) ----------

const S = MOD.SHIFT;
const PLAIN: Record<string, Stroke> = {
  ' ': { kb: 0x2c },
  '\n': { kb: 0x28 },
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
  Ç: { kb: 0x33, mod: S },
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
};

/** Teclas mortas: o acento é apertado antes da letra. */
const DEAD: Record<string, Stroke> = {
  '\u0301': { kb: 0x2f }, // agudo
  '\u0300': { kb: 0x2f, mod: S }, // crase
  '\u0303': { kb: 0x34 }, // til
  '\u0302': { kb: 0x34, mod: S }, // circunflexo
  '\u0308': { kb: 0x23, mod: S }, // trema
};
/** Acento sozinho = tecla morta + espaço. */
const ALONE: Record<string, string> = { '´': '\u0301', '`': '\u0300', '~': '\u0303', '^': '\u0302', '¨': '\u0308' };

function basic(c: string): Stroke | null {
  if (c >= 'a' && c <= 'z') return { kb: 0x04 + c.charCodeAt(0) - 97 };
  if (c >= 'A' && c <= 'Z') return { kb: 0x04 + c.charCodeAt(0) - 65, mod: S };
  if (c >= '0' && c <= '9') return { kb: c === '0' ? 0x27 : 0x1d + Number(c) };
  return PLAIN[c] ?? null;
}

/** Teclas para escrever um caractere num PC com teclado ABNT2 (vazio = não dá para digitar). */
export function abnt2ForChar(ch: string): Stroke[] {
  const one = basic(ch);
  if (one) return [one];
  if (ALONE[ch]) return [DEAD[ALONE[ch]], { kb: 0x2c }];
  const parts = Array.from(ch.normalize('NFD'));
  const letter = basic(parts[0]);
  const accent = parts.length === 2 ? DEAD[parts[1]] : undefined;
  // Só vogais e "n": o PC não junta os outros pares, e sairia o acento solto.
  return letter && accent && /[aeioun]/i.test(parts[0]) ? [accent, letter] : [];
}

/** Só o que dá para digitar no PC (tira emojis etc.), para o Apagar contar certo. */
export function typeableOnPc(text: string): string {
  return Array.from(text.normalize('NFC'))
    .filter((c) => abnt2ForChar(c).length > 0)
    .join('');
}
