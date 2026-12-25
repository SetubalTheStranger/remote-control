import type { HidKey } from '../../core/bluetooth/hidKeys';
import { MOD, strokeFor } from '../../core/bluetooth/pcKeys';
import type { Device } from '../../types';
import type { Zone } from './layout';

/** Páginas do modo PC, uma embaixo da outra. */
export type Page = 0 | 1;
export const MOUSE_PAGE: Page = 0;
export const KEYBOARD_PAGE: Page = 1;

/** Para onde vão os comandos (Bluetooth) e os avisos para a tela. */
export type Output = {
  key: (k: HidKey) => void;
  /** Modificadores presos agora (0 = nenhum). */
  hold: (mods: number) => void;
  move: (dx: number, dy: number, wheel: number) => void;
  buttons: (mask: number) => void;
  toggleSymbols: () => void;
  device: (d: Device) => void;
  connection: () => void;
  /** Vibração curta: a tecla segurada fez efeito. */
  tick: () => void;
  /** A página está sendo arrastada (dp; negativo = para cima). */
  drag: (offset: number) => void;
  /** Soltou: encaixa nesta página. */
  snap: (page: Page) => void;
  /** Mudou o que aparece apertado ou marcado. */
  changed: (view: BoardView) => void;
};

/** O que a tela precisa desenhar: áreas com dedo em cima e modificadores marcados. */
export type BoardView = { pressed: string[]; armed: number; capsLock: boolean };

/**
 * - `pending`: encostou e ainda não fez nada (pode virar toque, segurar ou arrasto de página).
 * - `done`: já fez efeito.
 * - `drag`: está arrastando a página.
 */
type Phase = 'pending' | 'done' | 'drag';

type Finger = {
  zone: Zone;
  phase: Phase;
  x: number;
  y: number;
  startX: number;
  startY: number;
  startAt: number;
  at: number;
  /** Velocidade vertical (dp/ms). */
  speed: number;
  moved: boolean;
  /** Modificador: já estava marcado quando o dedo encostou / foi usado enquanto o dedo segurava. */
  wasArmed?: boolean;
  used?: boolean;
  timer?: ReturnType<typeof setTimeout>;
  repeat?: ReturnType<typeof setInterval>;
};

const TAP_MS = 220;
const TAP_SLOP = 8;
const MOVE_SLOP = 3;
const HOLD_MS = 350;
const REPEAT_MS = 70;
const DOUBLE_MS = 350;
/** Ctrl, Alt e Shift: passou disso com o dedo parado, já valem (antes, pode ser um arrasto). */
const MOD_MS = 150;
/** Depois de um toque no touchpad, tempo para encostar de novo e arrastar com o botão apertado. */
const TAP_DRAG_MS = 170;
/** Quanto o dedo anda (dp) para cada passo da roda. */
const WHEEL_STEP = 16;
const SCROLL_TAP = 3;
const SCROLL_HOLD_MS = 250;
const SCROLL_REPEAT_MS = 55;
/** Folga em volta das teclas: tocar no vão entre duas conta para a mais próxima. */
const HIT_SLOP = 9;
/** Botões (menos teclas de escrever): soltar longe deles cancela. */
const CANCEL_SLOP = 24;
/**
 * Arrasto de página: quanto andar para começar e, depois disso, para trocar.
 * No teclado é bem mais comprido, para um escorregão digitando não trocar de tela.
 */
const PAGE_START = [14, 34] as const;
const PAGE_TURN = [60, 86] as const;
const FLICK_SPEED = 0.6;

/**
 * Lê os toques do modo PC, dedo por dedo. O que vale é ONDE O DEDO ENCOSTOU: quem começou no
 * touchpad continua sendo mouse até soltar, mesmo passando por cima das teclas (e vice-versa).
 *
 * Fora do touchpad, nada dispara ao encostar: só ao soltar, ao segurar ou quando outro dedo encosta
 * (para manter a ordem de quem digita rápido). Assim, arrastar em cima dos botões troca de página
 * sem apertar nenhum.
 *
 * Existe porque, no Android, o React Native entrega todos os dedos ao componente do primeiro dedo:
 * com botões comuns não daria para digitar com os dois polegares nem clicar e arrastar.
 * Não conhece React nem o desenho da tela: recebe as áreas prontas de cada página.
 */
export class TouchEngine {
  private pages: Zone[][] = [[], []];
  private page: Page = MOUSE_PAGE;
  private out: Output | null = null;
  /** Modificadores marcados (Ctrl, Alt, Shift). */
  private armed = 0;
  /** Shift travado (dois toques rápidos): só vale para letras. */
  private capsLock = false;

  private fingers = new Map<number, Finger>();
  private buttonMask = 0;
  private restX = 0;
  private restY = 0;
  private restWheel = 0;
  private padMax = 0;
  private padMoved = false;
  /** Toque no touchpad com o botão esquerdo ainda apertado, esperando virar arrasto (ou soltar). */
  private tapTimer?: ReturnType<typeof setTimeout>;
  /** Encostou de novo logo depois do toque: arrasta com o botão apertado. */
  private tapDrag = false;
  private shiftAt = 0;
  private releaseTimer?: ReturnType<typeof setTimeout>;

  setPages(pages: Zone[][]) {
    this.pages = pages;
  }

  setPage(page: Page) {
    this.cancelAll();
    this.page = page;
  }

  setOutput(out: Output) {
    this.out = out;
  }

  private changed() {
    this.out?.changed({
      pressed: Array.from(this.fingers.values())
        .filter((f) => f.phase !== 'drag')
        .map((f) => f.zone.id),
      armed: this.armed,
      capsLock: this.capsLock,
    });
  }

  // ---------- Dedos ----------

  /** Devolve a área onde o dedo encostou (ou `null`, se não foi em nenhuma). */
  down(id: number, x: number, y: number, now: number): Zone | null {
    if (this.fingers.has(id) || this.dragging()) return null;
    const zone = this.find(x, y);
    if (!zone) return null;
    // Digitando rápido, o segundo dedo encosta antes de o primeiro soltar: a primeira tecla sai já.
    this.commit();
    const f: Finger = {
      zone,
      phase: 'pending',
      x,
      y,
      startX: x,
      startY: y,
      startAt: now,
      at: now,
      speed: 0,
      moved: false,
    };
    this.fingers.set(id, f);
    if (zone.action.type === 'pad') this.padDown(f);
    else {
      this.endTap();
      this.wait(f);
    }
    this.changed();
    return zone;
  }

  move(id: number, x: number, y: number, now: number) {
    const f = this.fingers.get(id);
    if (!f || (x === f.x && y === f.y)) return;
    const far = Math.hypot(x - f.startX, y - f.startY);
    if (!f.moved && far < MOVE_SLOP) return;
    const dx = x - f.x;
    const dy = y - f.y;
    const dt = Math.max(1, now - f.at);
    f.x = x;
    f.y = y;
    f.at = now;
    f.speed = dy / dt;
    f.moved = true;
    if (f.zone.action.type === 'pad') {
      if (far > TAP_SLOP) this.padMoved = true;
      // Dois dedos: rola como no celular (a página acompanha os dedos).
      if (this.padMax >= 2) this.wheel(dy / this.count('pad'));
      else this.moveCursor(dx, dy, Math.hypot(dx, dy) / dt);
      return;
    }
    if (f.phase === 'pending' && this.fingers.size === 1) {
      const up = Math.abs(y - f.startY);
      if (up > PAGE_START[this.page] && up > Math.abs(x - f.startX) * 1.2) {
        this.stopTimers(f);
        f.phase = 'drag';
        this.changed();
      }
    }
    if (f.phase === 'drag') this.out?.drag(this.dragOffset(f));
  }

  up(id: number, now: number) {
    const f = this.fingers.get(id);
    if (!f) return;
    this.drop(id, f);
    if (f.zone.action.type === 'pad') this.padUp(f, now);
    else if (f.phase === 'drag') this.endDrag(f, now);
    else {
      if (f.phase === 'pending' && (f.zone.char || this.inside(f.zone, f.x, f.y, CANCEL_SLOP))) this.fire(f);
      if (f.zone.action.type === 'mod' && f.phase === 'done') this.modUp(f, f.zone.action.bit, now);
    }
    this.changed();
  }

  /** Solta tudo (saiu da tela, foi para o fundo, toque cancelado): nada pode ficar preso no PC. */
  cancelAll() {
    const dragging = this.dragging();
    for (const [id, f] of [...this.fingers]) this.drop(id, f);
    clearTimeout(this.releaseTimer);
    clearTimeout(this.tapTimer);
    this.releaseTimer = undefined;
    this.tapTimer = undefined;
    this.tapDrag = false;
    this.buttonMask = 0;
    this.armed = 0;
    this.out?.buttons(0);
    this.out?.hold(0);
    if (dragging) this.out?.snap(this.page);
    this.changed();
  }

  /** Dedos que o sistema já não informa mais (segurança, se algum "soltou" se perder). */
  keepOnly(ids: number[], now: number) {
    for (const id of [...this.fingers.keys()]) if (!ids.includes(id)) this.up(id, now);
  }

  // ---------- Botões e teclas ----------

  /** Dedo parado num botão: o que acontece se continuar segurando. */
  private wait(f: Finger) {
    const { action: a, hold } = f.zone;
    const after = (ms: number, run: () => void) => {
      f.timer = setTimeout(() => {
        f.phase = 'done';
        run();
      }, ms);
    };
    const held = (k: HidKey) =>
      after(HOLD_MS, () => {
        this.out?.tick();
        this.press(k);
      });
    if (hold) held(hold);
    else if (a.type === 'symbols') held(strokeFor('?'));
    else if (a.type === 'key' && a.repeat) {
      const send = () => this.press(a.key);
      after(HOLD_MS, () => {
        send();
        f.repeat = setInterval(send, REPEAT_MS);
      });
    } else if (a.type === 'scroll') {
      const send = () => this.out?.move(0, 0, a.dir);
      after(SCROLL_HOLD_MS, () => {
        send();
        f.repeat = setInterval(send, SCROLL_REPEAT_MS);
      });
    } else if (a.type === 'mod') after(MOD_MS, () => this.arm(f, a.bit));
  }

  /** O toque valeu: faz o que o botão faz. */
  private fire(f: Finger) {
    this.stopTimers(f);
    f.phase = 'done';
    const a = f.zone.action;
    if (a.type === 'key') this.press(a.key, a.letter);
    else if (a.type === 'mod') this.arm(f, a.bit);
    else if (a.type === 'click') this.click(a.button);
    else if (a.type === 'scroll') this.out?.move(0, 0, a.dir * SCROLL_TAP);
    else if (a.type === 'symbols') this.out?.toggleSymbols();
    else if (a.type === 'device') this.out?.device(a.to);
    else if (a.type === 'connection') this.out?.connection();
  }

  /** Teclas esperando soltar saem agora (outro dedo encostou). */
  private commit() {
    for (const f of this.fingers.values()) {
      const type = f.zone.action.type;
      if (f.phase === 'pending' && (type === 'key' || type === 'mod' || type === 'symbols')) this.fire(f);
    }
  }

  private press(k: HidKey, letter?: boolean) {
    this.markUsed();
    this.out?.key(letter && this.capsLock && 'kb' in k ? { ...k, mod: (k.mod ?? 0) | MOD.SHIFT } : k);
    this.releaseUnheld();
  }

  private setArmed(mods: number) {
    if (mods === this.armed) return;
    this.armed = mods;
    this.out?.hold(mods);
    this.changed();
  }

  private arm(f: Finger, bit: number) {
    f.wasArmed = (this.armed & bit) !== 0 || (bit === MOD.SHIFT && this.capsLock);
    if (bit === MOD.SHIFT) this.capsLock = false;
    this.setArmed(this.armed | bit);
  }

  /** Ctrl, Alt e Shift: um toque marca para a próxima tecla; segurando, vale enquanto segurar. */
  private modUp(f: Finger, bit: number, now: number) {
    if (f.used || f.wasArmed) {
      const doubleTap = bit === MOD.SHIFT && !f.used && now - this.shiftAt < DOUBLE_MS;
      if (doubleTap) this.capsLock = true;
      this.setArmed(this.armed & ~bit);
      this.shiftAt = 0;
    } else if (bit === MOD.SHIFT) this.shiftAt = now;
  }

  private markUsed() {
    for (const f of this.fingers.values()) if (f.zone.action.type === 'mod') f.used = true;
  }

  /** Depois da tecla, desmarca o que não está sendo segurado com o dedo. */
  private releaseUnheld() {
    let held = 0;
    for (const f of this.fingers.values()) if (f.zone.action.type === 'mod') held |= f.zone.action.bit;
    this.setArmed(this.armed & held);
  }

  /** Clique: espera ele chegar ao PC antes de soltar o Ctrl/Shift (vão por filas diferentes). */
  private releaseSoon() {
    clearTimeout(this.releaseTimer);
    this.releaseTimer = setTimeout(() => this.releaseUnheld(), 80);
  }

  // ---------- Página ----------

  private dragging(): boolean {
    for (const f of this.fingers.values()) if (f.phase === 'drag') return true;
    return false;
  }

  /** Quanto a página acompanha o dedo. Do mouse só se sobe; do teclado só se desce. */
  private dragOffset(f: Finger): number {
    const dy = f.y - f.startY;
    const start = PAGE_START[this.page];
    return this.page === MOUSE_PAGE ? Math.min(0, dy + start) : Math.max(0, dy - start);
  }

  private endDrag(f: Finger, now: number) {
    const offset = Math.abs(this.dragOffset(f));
    // Puxão rápido no mouse também troca; no teclado, só a distância vale.
    const speed = now - f.at > 80 ? 0 : -f.speed;
    const flick = this.page === MOUSE_PAGE && offset > 20 && speed > FLICK_SPEED;
    if (offset > PAGE_TURN[this.page] || flick) {
      this.setArmed(0);
      this.page = this.page === MOUSE_PAGE ? KEYBOARD_PAGE : MOUSE_PAGE;
    }
    this.out?.snap(this.page);
  }

  // ---------- Touchpad ----------

  private padDown(f: Finger) {
    f.phase = 'done';
    const n = this.count('pad');
    if (n === 1) {
      this.padMax = 0;
      this.padMoved = false;
      // Encostou logo depois do toque: o botão continua apertado enquanto o dedo arrasta.
      if (this.tapTimer) {
        clearTimeout(this.tapTimer);
        this.tapTimer = undefined;
        this.tapDrag = true;
      }
    }
    this.padMax = Math.max(this.padMax, n);
  }

  private padUp(f: Finger, now: number) {
    if (this.count('pad') > 0) return;
    const tap = now - f.startAt < TAP_MS && !this.padMoved && this.padMax <= 2;
    if (this.tapDrag) {
      this.tapDrag = false;
      this.setButtons(0);
      this.releaseSoon();
    }
    if (!tap) return;
    if (this.padMax === 2) this.click(2);
    else this.startTap();
  }

  /** Toque: aperta o esquerdo e solta em seguida, a não ser que o dedo volte para arrastar. */
  private startTap() {
    this.markUsed();
    this.setButtons(1);
    this.tapTimer = setTimeout(() => this.endTap(), TAP_DRAG_MS);
  }

  private endTap() {
    if (!this.tapTimer) return;
    clearTimeout(this.tapTimer);
    this.tapTimer = undefined;
    this.setButtons(0);
    this.releaseSoon();
  }

  private click(button: number) {
    this.endTap();
    this.markUsed();
    this.setButtons(button);
    this.setButtons(0);
    this.releaseSoon();
  }

  private setButtons(mask: number) {
    if (mask === this.buttonMask) return;
    this.buttonMask = mask;
    this.out?.buttons(mask);
  }

  /** Cursor: devagar é preciso, rápido atravessa a tela. Guarda a fração que não coube. */
  private moveCursor(dx: number, dy: number, speed: number) {
    const gain = 1.3 + Math.min(2.5, speed * 1.8);
    const x = dx * gain + this.restX;
    const y = dy * gain + this.restY;
    const ix = Math.trunc(x);
    const iy = Math.trunc(y);
    this.restX = x - ix;
    this.restY = y - iy;
    if (ix || iy) this.out?.move(ix, iy, 0);
  }

  private wheel(amount: number) {
    const w = amount / WHEEL_STEP + this.restWheel;
    const steps = Math.trunc(w);
    this.restWheel = w - steps;
    if (steps) this.out?.move(0, 0, steps);
  }

  // ---------- Partes ----------

  private stopTimers(f: Finger) {
    clearTimeout(f.timer);
    clearInterval(f.repeat);
  }

  private drop(id: number, f: Finger) {
    this.stopTimers(f);
    this.fingers.delete(id);
  }

  private count(type: string): number {
    let n = 0;
    for (const f of this.fingers.values()) if (f.zone.action.type === type) n++;
    return n;
  }

  private inside(z: Zone, x: number, y: number, slop: number): boolean {
    return x >= z.x - slop && x <= z.x + z.w + slop && y >= z.y - slop && y <= z.y + z.h + slop;
  }

  /** Área sob o ponto (a última da lista fica por cima) ou, no vão, a mais próxima. */
  private find(x: number, y: number): Zone | null {
    const zones = this.pages[this.page];
    for (let i = zones.length - 1; i >= 0; i--) if (this.inside(zones[i], x, y, 0)) return zones[i];
    let best: Zone | null = null;
    let bestDist = HIT_SLOP;
    for (const z of zones) {
      const dx = Math.max(z.x - x, 0, x - z.x - z.w);
      const dy = Math.max(z.y - y, 0, y - z.y - z.h);
      const dist = Math.hypot(dx, dy);
      if (dist <= bestDist) {
        best = z;
        bestDist = dist;
      }
    }
    return best;
  }
}
