import forge from 'node-forge';
import { TlsChannel } from './TlsChannel';
import { ClientCert, PubKey, clientPublicKey, getClientCert } from './certificate';
import { Bytes, fBytes, fInt, fStr, getInt, msg, parse } from '../protocol/protobuf';

const PAIRING_PORT = 6467;

const hexToBytes = (h: string): Bytes => {
  const s = h.length % 2 ? '0' + h : h;
  return Uint8Array.from((s.match(/../g) ?? []).map((x) => parseInt(x, 16)));
};
const toBinary = (b: Bytes) => Array.from(b, (x) => String.fromCharCode(x)).join('');

function pairingSecret(client: PubKey, server: PubKey, code: string): Bytes {
  const codeBytes = hexToBytes(code);
  const md = forge.md.sha256.create();
  for (const part of [client.n, client.e, server.n, server.e]) md.update(toBinary(hexToBytes(part)));
  md.update(toBinary(codeBytes.slice(1)));
  const digest = Uint8Array.from(md.digest().getBytes(), (c) => c.charCodeAt(0));
  if (digest[0] !== codeBytes[0]) throw new Error('Código incorreto. Confira o que aparece na TV.');
  return digest;
}

const HEX_6 = msg(fInt(1, 3), fInt(2, 6)); // codificação hexadecimal, 6 símbolos
const wrap = (...fields: Bytes[]) => msg(fInt(1, 2), fInt(2, 200), ...fields);

/** Pareamento: begin() faz a TV mostrar um código; finish(código) conclui. */
export class PairingSession {
  private ch?: TlsChannel;
  private cert?: ClientCert;
  private serverKey?: PubKey;

  constructor(private host: string) {}

  async begin(clientName: string) {
    this.cert = await getClientCert();
    this.ch = await TlsChannel.connect(this.host, PAIRING_PORT, this.cert, 15000);
    this.serverKey = await this.ch.serverPublicKey();
    await this.exchange(wrap(fBytes(10, msg(fStr(1, 'androidtv-remote'), fStr(2, clientName)))), 11);
    await this.exchange(wrap(fBytes(20, msg(fBytes(1, HEX_6), fInt(3, 1)))), 20);
    await this.exchange(wrap(fBytes(30, msg(fBytes(1, HEX_6), fInt(2, 1)))), 31);
  }

  async finish(code: string) {
    if (!this.ch || !this.cert || !this.serverKey) throw new Error('Pareamento não iniciado');
    if (!/^[0-9A-F]{6}$/.test(code)) throw new Error('O código tem 6 caracteres (0-9 e A-F).');
    const secret = pairingSecret(clientPublicKey(this.cert), this.serverKey, code);
    await this.exchange(wrap(fBytes(40, msg(fBytes(1, secret)))), 41);
    this.ch.close();
  }

  cancel() {
    this.ch?.close();
  }

  private async exchange(payload: Bytes, expectField: number) {
    this.ch!.send(payload);
    const reply = parse(await this.ch!.next(12000));
    const status = getInt(reply, 2);
    if (status !== 200 || !reply.has(expectField)) {
      throw new Error(`A TV recusou o pareamento (status ${status ?? '?'}).`);
    }
  }
}
