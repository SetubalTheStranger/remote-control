import TcpSocket from 'react-native-tcp-socket';
import { Buffer } from 'buffer';
import { Bytes, FrameReader, frame } from '../protocol/protobuf';
import { ClientCert, PubKey, parsePeerCert } from './certificate';

type Waiter = { resolve: (f: Bytes) => void; reject: (e: Error) => void; timer: ReturnType<typeof setTimeout> };

/** Conexão TLS com certificado de cliente, trocando mensagens protobuf com prefixo de tamanho. */
export class TlsChannel {
  private reader = new FrameReader();
  private queue: Bytes[] = [];
  private waiter?: Waiter;
  private onFrame?: (f: Bytes) => void;
  onClose?: (e?: Error) => void;
  private closed = false;

  private constructor(private socket: any) {}

  static connect(host: string, port: number, cert: ClientCert, timeoutMs = 8000): Promise<TlsChannel> {
    return new Promise((resolve, reject) => {
      let settled = false;
      const fail = (e: Error) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try {
          socket.destroy();
        } catch {}
        reject(e);
      };
      const timer = setTimeout(() => fail(new Error('Tempo esgotado ao conectar na TV')), timeoutMs);
      const socket: any = TcpSocket.connectTLS(
        { host, port, cert: cert.cert, key: cert.key, rejectUnauthorized: false } as any,
        () => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          resolve(ch);
        }
      );
      const ch = new TlsChannel(socket);
      socket.on('data', (d: any) => ch.handleData(d));
      socket.on('error', (e: any) => {
        const err = e instanceof Error ? e : new Error(String(e));
        fail(err);
        ch.handleClose(err);
      });
      socket.on('close', () => ch.handleClose());
    });
  }

  private handleData(d: any) {
    const bytes = typeof d === 'string' ? new Uint8Array(Buffer.from(d, 'binary')) : new Uint8Array(d);
    for (const f of this.reader.push(bytes)) this.dispatch(f);
  }

  private dispatch(f: Bytes) {
    if (this.onFrame) return this.onFrame(f);
    if (this.waiter) {
      const w = this.waiter;
      this.waiter = undefined;
      clearTimeout(w.timer);
      return w.resolve(f);
    }
    this.queue.push(f);
  }

  private handleClose(e?: Error) {
    if (this.closed) return;
    this.closed = true;
    if (this.waiter) {
      const w = this.waiter;
      this.waiter = undefined;
      clearTimeout(w.timer);
      w.reject(e ?? new Error('Conexão encerrada'));
    }
    this.onClose?.(e);
  }

  /** Recebe todas as mensagens daqui em diante (inclusive as que já chegaram). */
  listen(fn: (f: Bytes) => void) {
    this.onFrame = fn;
    while (this.queue.length) fn(this.queue.shift()!);
  }

  next(timeoutMs = 10000): Promise<Bytes> {
    const q = this.queue.shift();
    if (q) return Promise.resolve(q);
    if (this.closed) return Promise.reject(new Error('Conexão encerrada'));
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.waiter = undefined;
        reject(new Error('A TV não respondeu'));
      }, timeoutMs);
      this.waiter = { resolve, reject, timer };
    });
  }

  send(payload: Bytes) {
    if (this.closed) return;
    this.socket.write(Buffer.from(frame(payload)));
  }

  async serverPublicKey(): Promise<PubKey> {
    const c = await Promise.resolve(this.socket.getPeerCertificate?.());
    if (!c) {
      throw new Error('Esta versão do react-native-tcp-socket não entrega o certificado da TV (getPeerCertificate).');
    }
    return parsePeerCert(c);
  }

  close() {
    this.onClose = undefined;
    this.closed = true;
    try {
      this.socket.destroy();
    } catch {}
  }
}
