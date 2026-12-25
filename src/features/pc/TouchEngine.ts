import type { HidKey } from '../../core/bluetooth/hidKeys';
import { MOD, PC } from '../../core/bluetooth/pcKeys';
import type { Zone } from './layout';

/** Para onde vão os comandos (Bluetooth) e os avisos para a tela. */
export type Output = {
  key: (k: HidKey) => void;
  /** Modificadores presos agora (0 = nenhum). */
  hold: (mods: number) => void;
  move: (dx: number, dy: number, wheel: number) => void;
  buttons: (mask: number) => void;
  go: (to: 'mouse' | 'keyboard') => void;
  toggleSymbols: () => void;
  /** Mudou o que aparece apertado ou marcado. */
  changed: (view: BoardView) => void;
};

/** O que a tela precisa desenhar: áreas com dedo em cima e modificadores marcados. */
export type BoardView = { pressed: string[]; armed: number; capsLock: boolean };

type Finger = {
  zone: Zone;
  x: number;
  y: number;
  startX: number;
  startY: number;
  startAt: number;
  at: number;
  moved: boolean;
  /** Modificador: já estava marcado quando o dedo encostou / foi usado enquanto o dedo segurava. */
  wasArmed?: boolean;
  used?: boolean;
  /** Alt+Tab: a lista de janelas está aberta (dedo segurando). */
  listOpen?: boolean;
  timer?: ReturnType<typeof setTimeout>;
  repeat?: ReturnType<typeof setInterval>;
};

const TAP_MS = 220;
const TAP_SLOP = 8;
const MOVE_SLOP = 3;
const HOLD_MS = 350;
const REPEAT_MS = 70;
const DOUBLE_MS = 350;
/** Quanto o dedo anda (dp) para cada passo da roda e para cada janela da lista. */
const WHEEL_STEP = 16;
const WINDOW_STEP = 44;
/** Folga em volta das teclas: tocar no vão entre duas conta para a mais próxima. */
const HIT_SLOP = 9;

/**
 * Lê os toques do modo PC, dedo por dedo. O que vale é ONDE O DEDO ENCOSTOU: quem começou no
 * touchpad continua sendo mouse até soltar, mesmo passando por cima das teclas (e vice-versa).
 *
 * Existe porque, no Android, o React Native entrega todos os dedos ao componente do primeiro dedo:
 * com botões comuns não daria para digitar com os dois polegares nem clicar e arrastar.
 * Não conhece React nem o desenho da tela: recebe as áreas prontas (`zones`).
 */
export class TouchEngine {
  private zones: Zone[] = [];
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
  private shiftAt = 0;
  private releaseTimer?: ReturnType<typeof setTimeout>;

  setZones(zones: Zone[]) {
    this.zones = zones;
  }

  setOutput(out: Output) {
    this.out = out;
  }

  private changed() {
    this.out?.changed({
      pressed: Array.from(this.fingers.values(), (f) => f.zone.id),
      armed: this.armed,
      capsLock: this.capsLock,
    });
  }

  // ---------- Dedos ----------

  /** Devolve a área onde o dedo encostou (ou `null`, se não foi em nenhuma). */
  down(id: number, x: number, y: number, now: number): Zone | null {
    if (this.fingers.has(id)) return null;
    const zone = this.find(x, y);
    if (!zone) return null;
    const f: Finger = { zone, x, y, startX: x, startY: y, startAt: now, at: now, moved: false };
    this.fingers.set(id, f);
    const a = zone.action;
    if (a.type === 'key') {
      const send = () => this.press(a.key, a.letter);
      send();
      if (a.repeat) {
        f.timer = setTimeout(() => {
          f.repeat = setInterval(send, REPEAT_MS);
        }, HOLD_MS);
      }
    } else if (a.type === 'mod') {
      f.wasArmed = (this.armed & a.bit) !== 0 || (a.bit === MOD.SHIFT && this.capsLock);
      this.capsLock = a.bit === MOD.SHIFT ? false : this.capsLock;
      this.setArmed(this.armed | a.bit);
    } else if (a.type === 'click') {
      this.markUsed();
      this.setButtons(this.buttonMask | a.button);
    } else if (a.type === 'altTab') {
      f.timer = setTimeout(() => {
        f.listOpen = true;
        f.startX = f.x;
        this.out?.hold(this.armed | MOD.ALT);
        this.out?.key(PC.TAB);
      }, HOLD_MS);
    } else if (a.type === 'symbols') {
      this.out?.toggleSymbols();
    } else if (a.type === 'pad') {
      const n = this.count('pad');
      if (n === 1) {
        this.padMax = 0;
        this.padMoved = false;
      }
      this.padMax = Math.max(this.padMax, n);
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
    f.moved = true;
    const type = f.zone.action.type;
    if (type === 'pad') {
      if (far > TAP_SLOP) this.padMoved = true;
      // Dois dedos: rola como no celular (a página acompanha os dedos).
      if (this.padMax >= 2) this.wheel(dy / this.count('pad'));
      else this.moveCursor(dx, dy, Math.hypot(dx, dy) / dt);
    } else if (type === 'scroll') {
      this.wheel(-dy); // barra de rolar: dedo para baixo, página para baixo
    } else if (type === 'altTab' && f.listOpen) {
      while (Math.abs(f.x - f.startX) >= WINDOW_STEP) {
        const right = f.x > f.startX;
        f.startX += right ? WINDOW_STEP : -WINDOW_STEP;
        this.out?.key(right ? PC.TAB : { ...PC.TAB, mod: MOD.SHIFT });
      }
    }
  }

  up(id: number, now: number) {
    const f = this.fingers.get(id);
    if (!f) return;
    this.drop(id, f);
    const a = f.zone.action;
    const quick = now - f.startAt < TAP_MS;
    const stayed = Math.hypot(f.x - f.startX, f.y - f.startY) < TAP_SLOP;
    if (a.type === 'mod') this.modUp(f, a.bit, now);
    else if (a.type === 'click') {
      this.setButtons(this.buttonMask & ~a.button);
      this.releaseSoon();
    } else if (a.type === 'altTab') {
      if (f.listOpen) this.out?.hold(this.armed);
      else this.out?.key(PC.ALT_TAB);
    } else if (a.type === 'go') {
      if (this.inside(f.zone, f.x, f.y, HIT_SLOP)) this.out?.go(a.to);
    } else if (a.type === 'scroll') {
      if (quick && stayed) this.out?.move(0, 0, f.y < f.zone.y + f.zone.h / 2 ? 3 : -3);
    } else if (a.type === 'pad' && this.count('pad') === 0) {
      if (quick && !this.padMoved && !this.buttonMask && this.padMax <= 2) {
        this.markUsed();
        this.setButtons(this.padMax === 2 ? 2 : 1);
        this.setButtons(0);
        this.releaseSoon();
      }
    }
    this.changed();
  }

  /** Solta tudo (saiu da tela, foi para o fundo, toque cancelado): nada pode ficar preso no PC. */
  cancelAll() {
    for (const [id, f] of [...this.fingers]) this.drop(id, f);
    if (this.releaseTimer) clearTimeout(this.releaseTimer);
    this.releaseTimer = undefined;
    this.buttonMask = 0;
    this.armed = 0;
    this.out?.buttons(0);
    this.out?.hold(0);
    this.changed();
  }

  /** Dedos que o sistema já não informa mais (segurança, se algum "soltou" se perder). */
  keepOnly(ids: number[], now: number) {
    for (const id of [...this.fingers.keys()]) if (!ids.includes(id)) this.up(id, now);
  }

  // ---------- Partes ----------

  private drop(id: number, f: Finger) {
    if (f.timer) clearTimeout(f.timer);
    if (f.repeat) clearInterval(f.repeat);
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
    for (let i = this.zones.length - 1; i >= 0; i--) if (this.inside(this.zones[i], x, y, 0)) return this.zones[i];
    let best: Zone | null = null;
    let bestDist = HIT_SLOP;
    for (const z of this.zones) {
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
    if (this.releaseTimer) clearTimeout(this.releaseTimer);
    this.releaseTimer = setTimeout(() => this.releaseUnheld(), 80);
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
}
