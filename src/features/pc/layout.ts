import type { IconName } from '../../ui';
import type { HidKey } from '../../core/bluetooth/hidKeys';
import { MOD, PC, strokeFor } from '../../core/bluetooth/pcKeys';

/** O que acontece ao encostar numa área da superfície do modo PC. */
export type Action =
  | { type: 'key'; key: HidKey; repeat?: boolean; letter?: boolean }
  | { type: 'mod'; bit: number }
  | { type: 'altTab' }
  | { type: 'symbols' }
  | { type: 'click'; button: number }
  | { type: 'go'; to: 'mouse' | 'keyboard' }
  | { type: 'pad' }
  | { type: 'scroll' };

export type ZoneColor =
  'neutral' | 'panel' | 'purple' | 'blue' | 'pink' | 'green' | 'red' | 'orange' | 'teal' | 'yellow' | 'slate';

/** Uma área da tela (tecla, botão, touchpad), em dp a partir do canto da superfície. */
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

const VOWELS = 'aeiou';
/** Letras, números e símbolos: vogais em amarelo e números em roxo, para achar mais rápido. */
const chars = (text: string): Cell[] =>
  Array.from(text).map((c) => {
    const letter = /[a-zç]/.test(c);
    const color = VOWELS.includes(c) ? 'yellow' : /\d/.test(c) ? 'purple' : 'neutral';
    return { id: `c${c}`, label: c, color, action: { type: 'key', key: strokeFor(c), letter } };
  });

const mod = (label: string, bit: number, extra: Partial<Cell> = {}): Cell => ({
  id: `m${bit}`,
  label,
  color: 'slate',
  font: 13,
  action: { type: 'mod', bit },
  ...extra,
});

const click = (label: string, button: number, flex = 1): Cell => ({
  id: `b${button}`,
  label,
  color: 'pink',
  flex,
  font: 17,
  a11y: `Clique ${label.toLowerCase()}`,
  action: { type: 'click', button },
});

const altTab = (label: string, extra: Partial<Cell> = {}): Cell => ({
  id: 'altTab',
  label,
  icon: 'window-restore',
  stacked: true,
  color: 'purple',
  a11y: 'Trocar de janela (segure para ver a lista)',
  action: { type: 'altTab' },
  ...extra,
});

/** Touchpad com a faixa de rolar na borda direita. */
function pad(box: Box, strip: number): Zone[] {
  return [
    { id: 'pad', color: 'panel', action: { type: 'pad' }, a11y: 'Touchpad', ...box },
    {
      id: 'scroll',
      color: 'neutral',
      action: { type: 'scroll' },
      a11y: 'Rolar a página',
      x: box.x + box.w - strip - 8,
      y: box.y + 12,
      w: strip,
      h: box.h - 24,
    },
  ];
}

/** Tela do mouse (em pé): botões em cima, touchpad no meio, cliques embaixo. */
export function mouseLayout(w: number, h: number): Zone[] {
  const gap = 10;
  const btn = Math.max(54, Math.min(70, h * 0.11));
  const clicks = Math.max(64, Math.min(92, h * 0.15));
  const top = { stacked: true, font: 13 } as const;
  const padTop = (btn + gap) * 2 + 2;
  return [
    ...rows({ x: 0, y: 0, w, h: btn * 2 + gap }, gap, [
      [
        {
          id: 'go',
          label: 'Teclado',
          icon: 'keyboard-outline',
          color: 'purple',
          action: { type: 'go', to: 'keyboard' },
          ...top,
        },
        key('menu', PC.MENU, 'purple', { label: 'Menu', icon: 'apps', a11y: 'Menu do PC', ...top }),
        altTab('Janelas', top),
        key('esc', PC.ESC, 'orange', { label: 'Esc', icon: 'keyboard-esc', ...top }),
      ],
      [
        key('back10', PC.LEFT, 'teal', { label: '-10s', icon: 'rewind', a11y: 'Voltar o vídeo', ...top }, true),
        key('play', PC.PLAY_PAUSE, 'green', { label: 'Play', icon: 'play-pause', a11y: 'Tocar ou pausar', ...top }),
        key('fwd10', PC.RIGHT, 'teal', { label: '+10s', icon: 'fast-forward', a11y: 'Avançar o vídeo', ...top }, true),
        key('mute', PC.MUTE, 'yellow', { label: 'Mudo', icon: 'volume-mute', ...top }),
      ],
    ]),
    ...pad({ x: 0, y: padTop, w, h: h - padTop - clicks - 12 }, 40),
    ...row({ x: 0, y: h - clicks, w, h: clicks }, 12, [click('Esquerdo', 1), click('Direito', 2)]),
  ];
}

/** Tela do teclado (deitada): teclado dividido nas laterais e o mouse no meio. */
export function keyboardLayout(w: number, h: number, symbols: boolean): Zone[] {
  const gap = 5;
  const col = 10;
  const side = w * 0.302;
  const mid = w - (side + col) * 2;
  const top = h * 0.152;
  const body = { y: top + 8, h: h - top - 8 };
  const midX = side + col;
  const rightX = midX + mid + col;
  const arrows = h * 0.146;
  const small = { font: 14 } as const;
  const shift = mod('Shift', MOD.SHIFT, { id: 'shift', label: undefined, icon: 'arrow-up-bold', a11y: 'Shift' });
  const accents = symbols ? ['`', '^'] : ['´', '~'];

  return [
    ...row({ x: 0, y: 0, w: side, h: top }, 6, [
      click('Esquerdo', 1, 2),
      key('menu', PC.MENU, 'purple', { label: 'Menu', icon: 'apps', stacked: true, font: 12, a11y: 'Menu do PC' }),
    ]),
    ...row({ x: midX, y: 0, w: mid, h: top }, 6, [
      key('esc', PC.ESC, 'orange', { label: 'Esc', ...small }),
      {
        id: 'go',
        label: 'Mouse',
        icon: 'mouse',
        color: 'purple',
        flex: 1.3,
        action: { type: 'go', to: 'mouse' },
        ...small,
      },
      key('tab', PC.TAB, 'slate', { label: 'Tab', ...small }, true),
    ]),
    ...row({ x: rightX, y: 0, w: side, h: top }, 6, [
      key('pageBack', PC.PAGE_BACK, 'teal', {
        label: 'Voltar',
        icon: 'arrow-left-bold',
        stacked: true,
        font: 12,
        a11y: 'Voltar a página',
      }),
      click('Direito', 2, 2),
    ]),
    ...rows({ x: 0, w: side, ...body }, gap, [
      chars('12345'),
      chars(symbols ? '!@#$%' : 'qwert'),
      chars(symbols ? '&*()_' : 'asdfg'),
      [shift, ...chars(symbols ? '-+=/' : 'zxcv')],
      [
        mod('Ctrl', MOD.CTRL),
        mod('Alt', MOD.ALT),
        {
          id: 'symbols',
          label: symbols ? 'abc' : '?#',
          color: 'slate',
          font: 13,
          action: { type: 'symbols' },
          a11y: 'Símbolos',
        },
        key('space', PC.SPACE, 'neutral', { label: 'espaço', flex: 2.1, font: 13 }, true),
      ],
    ]),
    ...pad({ x: midX, y: body.y, w: mid, h: body.h - arrows - 6 }, 38),
    ...row({ x: midX, y: h - arrows, w: mid, h: arrows }, 6, [
      key('left', PC.LEFT, 'blue', { icon: 'chevron-left', a11y: 'Esquerda' }, true),
      key('up', PC.UP, 'blue', { icon: 'chevron-up', a11y: 'Cima' }, true),
      key('down', PC.DOWN, 'blue', { icon: 'chevron-down', a11y: 'Baixo' }, true),
      key('right', PC.RIGHT, 'blue', { icon: 'chevron-right', a11y: 'Direita' }, true),
    ]),
    ...rows({ x: rightX, w: side, ...body }, gap, [
      chars('67890'),
      chars(symbols ? '?"\':;' : 'yuiop'),
      chars(symbols ? '[]{}\\' : 'hjklç'),
      [
        ...(symbols
          ? [...chars('<>|'), key('delete', PC.DELETE, 'neutral', { label: 'Del', font: 13 }, true)]
          : chars('bnm,')),
        key('backspace', PC.BACKSPACE, 'red', { icon: 'backspace', a11y: 'Apagar' }, true),
      ],
      [
        altTab('Alt+Tab', { flex: 1.5, font: 11 }),
        ...accents.map((c): Cell => key(`a${c}`, strokeFor(c), 'teal', { label: c, flex: 0.75, a11y: `Acento ${c}` })),
        { ...chars('.')[0], flex: 0.75 },
        key('enter', PC.ENTER, 'green', { label: 'Enter', flex: 1.5, font: 15 }),
      ],
    ]),
  ];
}
