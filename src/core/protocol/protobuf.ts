import { Buffer } from 'buffer';

export type Bytes = Uint8Array;

export const concat = (parts: Bytes[]): Bytes => {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
};

export function varint(n: number): Bytes {
  const out: number[] = [];
  let v = n;
  while (v > 0x7f) {
    out.push((v % 128) | 0x80);
    v = Math.floor(v / 128);
  }
  out.push(v);
  return Uint8Array.from(out);
}

// Construtores de campos (wire types 0 e 2)
export const fInt = (num: number, value: number): Bytes => concat([varint(num * 8), varint(value)]);
export const fBytes = (num: number, value: Bytes): Bytes => concat([varint(num * 8 + 2), varint(value.length), value]);
export const fStr = (num: number, value: string): Bytes => fBytes(num, new Uint8Array(Buffer.from(value, 'utf8')));
export const msg = (...fields: Bytes[]): Bytes => concat(fields);

/** Mensagem com prefixo de tamanho (varint), como a TV espera. */
export const frame = (payload: Bytes): Bytes => concat([varint(payload.length), payload]);

export type Parsed = Map<number, (number | Bytes)[]>;

export function parse(buf: Bytes): Parsed {
  const out: Parsed = new Map();
  let i = 0;
  const readVarint = () => {
    let r = 0;
    let mul = 1;
    while (i < buf.length) {
      const b = buf[i++];
      r += (b & 0x7f) * mul;
      if (!(b & 0x80)) break;
      mul *= 128;
    }
    return r;
  };
  while (i < buf.length) {
    const tag = readVarint();
    const num = Math.floor(tag / 8);
    const wire = tag % 8;
    let val: number | Bytes;
    if (wire === 0) val = readVarint();
    else if (wire === 2) {
      const len = readVarint();
      val = buf.subarray(i, i + len);
      i += len;
    } else if (wire === 1) {
      val = buf.subarray(i, i + 8);
      i += 8;
    } else if (wire === 5) {
      val = buf.subarray(i, i + 4);
      i += 4;
    } else break;
    const list = out.get(num) ?? [];
    list.push(val);
    out.set(num, list);
  }
  return out;
}

export const getInt = (m: Parsed, n: number): number | undefined => {
  const v = m.get(n)?.[0];
  return typeof v === 'number' ? v : undefined;
};
export const getBytes = (m: Parsed, n: number): Bytes | undefined => {
  const v = m.get(n)?.[0];
  return typeof v === 'number' ? undefined : v;
};

/** Junta pedaços recebidos pelo socket e devolve as mensagens completas. */
export class FrameReader {
  private buf: Bytes = new Uint8Array(0);

  push(chunk: Bytes): Bytes[] {
    this.buf = concat([this.buf, chunk]);
    const frames: Bytes[] = [];
    for (;;) {
      let i = 0;
      let len = 0;
      let mul = 1;
      let ok = false;
      while (i < this.buf.length) {
        const b = this.buf[i++];
        len += (b & 0x7f) * mul;
        if (!(b & 0x80)) {
          ok = true;
          break;
        }
        mul *= 128;
      }
      if (!ok || this.buf.length < i + len) break;
      frames.push(this.buf.slice(i, i + len));
      this.buf = this.buf.slice(i + len);
    }
    return frames;
  }
}
