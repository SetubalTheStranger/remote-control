import type { IconName } from '../../ui';
import type { Device } from '../../types';
import type { HidKey } from '../../core/bluetooth/hidKeys';
import { MOD, PC, strokeFor } from '../../core/bluetooth/pcKeys';

/** O que acontece ao tocar numa área da superfície do modo PC. */
export type Action =
  | { type: 'key'; key: HidKey; repeat?: boolean; letter?: boolean }
  | { type: 'mod'; bit: number }
  | { type: 'symbols' }
  | { type: 'click'; button: number }
  | { type: 'pad' }
  | { type: 'scroll'; dir: 1 | -1 }
  | { type: 'device'; to: Device }
  | { type: 'connection' };

export type ZoneColor =
  'neutral' | 'panel' | 'purple' | 'blue' | 'pink' | 'green' | 'red' | 'orange' | 'teal' | 'yellow' | 'slate';

/** Uma área da tela (tecla, botão, touchpad), em dp a partir do canto da página. */
export type Zone = {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  color: ZoneColor;
  action: Action;
  label?: string;
  icon?: IconName;
  /** Ícone em cima e texto embaixo. */
  stacked?: boolean;
  font?: number;
  /** Tecla colada nas vizinhas (teclado). Sem isso, botão arredondado como os da TV. */
  flat?: boolean;
  /** Tecla de escrever: vale onde o dedo encostou, mesmo que escorregue. */
  char?: boolean;
  /** Segurar envia esta outra tecla; `hint` é o que aparece no canto. */
  hold?: HidKey;
  hint?: string;
  /** Nome para o leitor de tela, quando o rótulo não basta. */
  a11y?: string;
};

type Cell = Omit<Zone, 'x' | 'y' | 'w' | 'h'> & { flex?: number };
type Box = { x: number; y: number; w: number; h: number };

/** Distribui as células numa linha, na proporção de `flex`. */
function row(box: Box, gap: number, cells: Cell[]): Zone[] {
  const total = cells.reduce((n, c) => n + (c.flex ?? 1), 0);
  const unit = (box.w - gap * (cells.length - 1)) / total;
  let x = box.x;
  return cells.map(({ flex = 1, ...cell }) => {
    const zone = { ...cell, x, y: box.y, w: unit * flex, h: box.h };
    x += zone.w + gap;
    return zone;
  });
}

/** Linhas de mesma altura, uma embaixo da outra. */
function rows(box: Box, gap: number, lines: Cell[][]): Zone[] {
  const h = (box.h - gap * (lines.length - 1)) / lines.length;
  return lines.flatMap((cells, i) => row({ ...box, y: box.y + i * (h + gap), h }, gap, cells));
}

const key = (id: string, k: HidKey, color: ZoneColor, extra: Partial<Cell> = {}, repeat = false): Cell => ({
  id,
  color,
  action: { type: 'key', key: k, repeat },
  ...extra,
});

/** Ícone em cima, nome embaixo. */
const named = (icon: IconName, label: string, a11y?: string): Partial<Cell> => ({
  icon,
  label,
  stacked: true,
  font: 12,
  a11y,
});

// ---------- O que aparece nas duas páginas (cada cor tem um significado, igual na TV) ----------

const menu = key('menu', PC.MENU, 'purple', named('apps', 'Menu', 'Menu do PC'));
const back = key('pageBack', PC.PAGE_BACK, 'orange', named('arrow-left', 'Voltar', 'Voltar a página'));
const scrollUp: Cell = {
  id: 'scrollUp',
  icon: 'mouse-move-up',
  color: 'teal',
  a11y: 'Rolar para cima',
  action: { type: 'scroll', dir: 1 },
};
const scrollDown: Cell = {
  id: 'scrollDown',
  icon: 'mouse-move-down',
  color: 'teal',
  a11y: 'Rolar para baixo',
  action: { type: 'scroll', dir: -1 },
};
const rightClick: Cell = {
  id: 'right',
  label: 'Direito',
  color: 'pink',
  font: 16,
  a11y: 'Clique direito',
  action: { type: 'click', button: 2 },
};
const touchpad: Cell = { id: 'pad', color: 'panel', action: { type: 'pad' }, a11y: 'Touchpad' };

// ---------- Página 1: mouse ----------

/** Mouse: TV | PC e conexão em cima, touchpad no meio, botões nas laterais. */
export function mouseLayout(w: number, h: number): Zone[] {
  const gap = 8;
  const m = 8;
  const top = Math.max(40, Math.min(48, h * 0.12));
  const side = Math.max(150, Math.min(210, w * 0.22));
  const body = { y: m + top + gap, h: h - m * 2 - top - gap };
  const rightX = w - m - side;
  const padX = m + side + gap;
  const seg = Math.max(210, side + 50);
  const right = { x: rightX, w: side };
  const line = (body.h - gap * 3) / 4;
  const at = (i: number) => ({ y: body.y + i * (line + gap), h: line });

  return [
    ...row({ x: m, y: m, w: seg, h: top }, 0, [
      { id: 'tv', label: 'TV', icon: 'television', color: 'panel', font: 16, action: { type: 'device', to: 'tv' } },
      { id: 'pc', label: 'PC', icon: 'laptop', color: 'blue', font: 16, action: { type: 'device', to: 'pc' } },
    ]),
    {
      id: 'connection',
      color: 'blue',
      action: { type: 'connection' },
      x: m + seg + gap,
      y: m,
      w: w - m * 2 - seg - gap,
      h: top,
    },
    ...rows({ x: m, w: side, ...body }, gap, [
      [menu, key('full', PC.F11, 'slate', named('fullscreen', 'Tela cheia'))],
      [back, key('esc', PC.ESC, 'slate', named('keyboard-esc', 'Esc'))],
      [
        key('copy', PC.COPY, 'slate', named('content-copy', 'Copiar')),
        key('paste', PC.PASTE, 'slate', named('content-paste', 'Colar')),
      ],
      [
        key('newTab', PC.NEW_TAB, 'slate', named('tab-plus', 'Nova aba')),
        key('closeTab', PC.CLOSE_TAB, 'red', named('tab-remove', 'Fechar aba')),
      ],
    ]),
    { ...touchpad, x: padX, w: rightX - gap - padX, ...body },
    ...row({ ...right, ...at(0) }, gap, [scrollUp, scrollDown]),
    ...row({ ...right, ...at(1) }, gap, [rightClick]),
    ...row({ ...right, ...at(2) }, gap, [
      key('rewind', PC.LEFT, 'blue', { icon: 'rewind', a11y: 'Voltar o vídeo' }, true),
      key('forward', PC.RIGHT, 'blue', { icon: 'fast-forward', a11y: 'Avançar o vídeo' }, true),
    ]),
    ...row({ ...right, ...at(3) }, gap, [
      key('play', PC.PLAY_PAUSE, 'green', { icon: 'play', a11y: 'Tocar ou pausar' }),
      key('mute', PC.MUTE, 'yellow', named('volume-high', 'Som', 'Ligar ou desligar o som')),
    ]),
  ];
}

// ---------- Página 2: teclado ----------

const VOWELS = 'aeiou';
/** Segurar a tecla escreve este outro símbolo. */
const HOLD: Record<string, string> = {
  '1': '!',
  '2': '@',
  '3': '#',
  '4': '$',
  '5': '%',
  '6': '¨',
  '7': '&',
  '8': '*',
  '9': '(',
  '0': ')',
  q: '/',
  c: 'ç',
  h: '-',
  j: '_',
  k: '=',
  l: '+',
  b: '"',
  n: "'",
  ',': ';',
  '.': ':',
  '´': '`',
  '~': '^',
};

/** Letras, números e símbolos. As vogais ficam em amarelo, para achar mais rápido. */
const chars = (text: string): Cell[] =>
  Array.from(text).map((c) => {
    const hint = HOLD[c];
    return {
      id: `c${c}`,
      label: c,
      char: true,
      color: VOWELS.includes(c) ? 'yellow' : 'neutral',
      action: { type: 'key', key: strokeFor(c), letter: /[a-z]/.test(c) },
      hint,
      hold: hint ? strokeFor(hint) : undefined,
    };
  });

const accent = (c: string): Cell => ({ ...chars(c)[0], color: 'slate', a11y: `Acento ${c}` });

const mod = (label: string, bit: number): Cell => ({
  id: `m${bit}`,
  label,
  color: 'slate',
  font: 14,
  action: { type: 'mod', bit },
});

/** Tecla de PC só com o nome (Home, F5…). */
const fn = (label: string, k: HidKey, repeat = false): Cell => key(label, k, 'slate', { label, font: 13 }, repeat);

/** Teclado dividido nas laterais, com o mouse no meio. Teclas coladas: a tela inteira aproveitada. */
export function keyboardLayout(w: number, h: number, symbols: boolean): Zone[] {
  const side = w * 0.31;
  const mid = w - side * 2;
  const rightX = side + mid;
  const line = h / 6;
  const left = { x: 0, w: side };
  const right = { x: rightX, w: side };
  const top = { y: 0, h: line };
  const body = { y: line, h: line * 5 };
  const click = mid * 0.4;
  const shift: Cell = {
    id: 'shift',
    icon: 'arrow-up-bold',
    color: 'slate',
    a11y: 'Shift',
    action: { type: 'mod', bit: MOD.SHIFT },
  };
  const backspace = key('backspace', PC.BACKSPACE, 'red', { icon: 'backspace', a11y: 'Apagar' }, true);

  const zones: Zone[] = [
    ...row({ ...left, ...top }, 0, [
      menu,
      key('esc', PC.ESC, 'slate', { label: 'Esc', font: 15 }),
      key('tab', PC.TAB, 'slate', { label: 'Tab', font: 15 }, true),
      key('delete', PC.DELETE, 'red', { label: 'Del', font: 15 }, true),
    ]),
    ...row({ ...right, ...top }, 0, [back, { ...scrollUp, flex: 2 }, { ...scrollDown, flex: 2 }]),
    ...rows({ ...left, ...body }, 0, [
      chars('12345'),
      chars(symbols ? '[]{}\\' : 'qwert'),
      chars(symbols ? '<>|/?' : 'asdfg'),
      [shift, ...chars(symbols ? '"\';:' : 'zxcv')],
      [
        mod('Ctrl', MOD.CTRL),
        mod('Alt', MOD.ALT),
        {
          id: 'symbols',
          label: symbols ? 'abc' : '?#',
          hint: symbols ? undefined : '?',
          color: 'slate',
          font: 15,
          action: { type: 'symbols' },
          a11y: symbols ? 'Letras' : 'Símbolos',
        },
        key('space', PC.SPACE, 'neutral', { label: 'espaço', flex: 2, font: 14, char: true }, true),
      ],
    ]),
    { ...touchpad, x: side, y: 0, w: mid, h: line * 5 },
    { ...rightClick, x: side + mid - click, y: line * 4, w: click, h: line },
    ...row({ x: side, w: mid, y: line * 5, h: line }, 0, [
      key('left', PC.LEFT, 'blue', { icon: 'chevron-left', a11y: 'Esquerda' }, true),
      key('up', PC.UP, 'blue', { icon: 'chevron-up', a11y: 'Cima' }, true),
      key('down', PC.DOWN, 'blue', { icon: 'chevron-down', a11y: 'Baixo' }, true),
      key('rightKey', PC.RIGHT, 'blue', { icon: 'chevron-right', a11y: 'Direita' }, true),
    ]),
    ...rows({ ...right, ...body }, 0, [
      chars('67890'),
      symbols
        ? [
            fn('Home', PC.HOME),
            fn('End', PC.END),
            fn('PgUp', PC.PAGE_UP, true),
            fn('PgDn', PC.PAGE_DOWN, true),
            fn('Print', PC.PRINT),
          ]
        : chars('yuiop'),
      [...chars(symbols ? '-_=+' : 'hjkl'), backspace],
      symbols
        ? [fn('F2', PC.F2), fn('F4', PC.F4), fn('F5', PC.F5), fn('F11', PC.F11), fn('F12', PC.F12)]
        : chars('bnm,.'),
      [accent('´'), accent('~'), key('enter', PC.ENTER, 'green', { label: 'Enter', flex: 3, font: 17 })],
    ]),
  ];
  return zones.map((z) => ({ ...z, flat: true }));
}
