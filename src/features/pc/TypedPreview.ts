import type { HidKey } from '../../core/bluetooth/hidKeys';
import { charFor, MOD, PC } from '../../core/bluetooth/pcKeys';

/** Acentos que esperam a próxima letra e o sinal que se junta a ela. */
const DEAD: Record<string, string> = {
  '´': '\u0301',
  '`': '\u0300',
  '~': '\u0303',
  '^': '\u0302',
  '¨': '\u0308',
};
/** Quanto do fim do texto guardar. */
const MAX = 400;

/**
 * Prévia do que está sendo escrito, para dar para digitar olhando só para o touchpad.
 * O PC não conta ao celular o que há na tela dele: isto é montado com as teclas enviadas. Por isso,
 * quando o cursor de texto pode ter ido para outro lugar (clique, setas, Enter, atalho), recomeça.
 */
export class TypedPreview {
  text = '';
  private dead = '';
  private mods = 0;

  hold(mods: number) {
    this.mods = mods;
  }

  clear() {
    this.text = '';
    this.dead = '';
  }

  key(k: HidKey) {
    if ('cc' in k) return; // som, play…
    if (k.kb === PC.DELETE.kb) return;
    const stroke = { kb: k.kb, mod: (k.mod ?? 0) | this.mods };
    if (k.kb === PC.BACKSPACE.kb && !(stroke.mod & ~MOD.SHIFT)) {
      if (this.dead) this.dead = '';
      else this.text = Array.from(this.text).slice(0, -1).join('');
      return;
    }
    const c = charFor(stroke);
    if (c === null) return this.clear();
    if (this.dead) {
      const accent = this.dead;
      this.dead = '';
      if (c === ' ' || c === accent) return this.add(accent);
      const joined = (c + DEAD[accent]).normalize('NFC');
      return this.add(joined.length === 1 ? joined : accent + c);
    }
    if (c in DEAD) this.dead = c;
    else this.add(c);
  }

  /** O que mostrar: o texto e, se houver, o acento esperando a letra. */
  get shown(): string {
    return this.text + this.dead;
  }

  private add(c: string) {
    this.text = (this.text + c).slice(-MAX);
  }
}
