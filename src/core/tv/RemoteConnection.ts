import { Buffer } from 'buffer';
import { TlsChannel } from './TlsChannel';
import { ClientCert } from './certificate';
import { DIR } from '../protocol/keycodes';
import { APP_NAME } from '../../config/app';
import { Bytes, fBytes, fInt, fStr, getBytes, getInt, msg, parse } from '../protocol/protobuf';

const REMOTE_PORT = 6466;
// A TV manda ping a cada 5 s quando nenhum comando é enviado. Se nada chegar nem sair
// por 11 s, a conexão morreu em silêncio (TV desligada, Wi-Fi caiu): fechamos para o app reconectar sozinho.
const IDLE_LIMIT_MS = 11000;

export type VolumeInfo = { level: number; max: number; muted: boolean };

// Recursos pedidos à TV (mesmos da biblioteca androidtvremote2):
// PING 1 + KEY 2 + IME 4 + POWER 32 + VOLUME 64 + APP_LINK 512 = 615
const FEATURES = 1 | 2 | 4 | 32 | 64 | 512;

const configureReply = (features: number, name: string) =>
  msg(
    fBytes(
      1,
      msg(
        fInt(1, features),
        fBytes(
          2,
          msg(fStr(1, name), fStr(2, 'Expo'), fInt(3, 1), fStr(4, '1'), fStr(5, 'br.controle.tcl'), fStr(6, '1.0.0'))
        )
      )
    )
  );
const setActiveReply = (features: number) => msg(fBytes(2, msg(fInt(1, features))));

const utf8 = (b?: Bytes) => (b ? Buffer.from(b).toString('utf8') : '');

/** A TV abriu um campo de texto (busca, senha…). `value` = o que já está escrito nele. */
export type ImeInfo = { value: string };

export class RemoteConnection {
  private ch?: TlsChannel;
  private lastActivity = Date.now();
  private watchdog?: ReturnType<typeof setInterval>;
  private features = FEATURES;
  private imeCounter = 0;
  private fieldCounter = 0;
  private gotInject = false;
  onIme?: (info: ImeInfo) => void;
  /** App aberto na TV agora (ex.: com.google.android.youtube.tv). */
  onApp?: (pkg: string) => void;
  onVolume?: (v: VolumeInfo) => void;
  onClose?: () => void;

  private name = APP_NAME;

  async connect(host: string, cert: ClientCert, name?: string) {
    if (name) this.name = name;
    const ch = await TlsChannel.connect(host, REMOTE_PORT, cert);
    this.ch = ch;
    await new Promise<void>((resolve, reject) => {
      let ready = false;
      let fallback: ReturnType<typeof setTimeout> | undefined;
      const timeout = setTimeout(() => {
        if (ready) return;
        ch.close();
        reject(new Error('A TV não respondeu'));
      }, 10000);
      const markReady = () => {
        if (ready) return;
        ready = true;
        clearTimeout(timeout);
        if (fallback) clearTimeout(fallback);
        this.startWatchdog();
        resolve();
      };
      ch.onClose = (e) => {
        if (!ready) {
          clearTimeout(timeout);
          if (fallback) clearTimeout(fallback);
          reject(e ?? new Error('Conexão encerrada'));
        } else this.lost();
      };
      ch.listen((f: Bytes) => {
        this.lastActivity = Date.now();
        const m = parse(f);
        if (m.has(1)) {
          const supported = getInt(parse(getBytes(m, 1) ?? new Uint8Array(0)), 1) ?? 0;
          if (supported > 0) this.features = FEATURES & supported;
          ch.send(configureReply(this.features, this.name));
        } else if (m.has(2)) {
          ch.send(setActiveReply(this.features));
          fallback = setTimeout(markReady, 2500);
        } else if (m.has(8)) {
          const val = getInt(parse(getBytes(m, 8) ?? new Uint8Array(0)), 1) ?? 0;
          ch.send(msg(fBytes(9, msg(fInt(1, val)))));
        } else if (m.has(20)) {
          // Campo/app em foco na TV. Usa os contadores como vieram, inclusive zero.
          const inject = parse(getBytes(m, 20) ?? new Uint8Array(0));
          const app = parse(getBytes(inject, 1) ?? new Uint8Array(0));
          const field = parse(getBytes(inject, 2) ?? new Uint8Array(0));
          this.imeCounter = getInt(app, 1) ?? 0;
          this.fieldCounter = getInt(field, 1) ?? 0;
          this.gotInject = true;
          const pkg = utf8(getBytes(app, 12));
          if (pkg) this.onApp?.(pkg);
        } else if (m.has(22)) {
          // A TV pediu o teclado, ou confirmou uma edição: o contador do campo muda a cada vez.
          const req = parse(getBytes(m, 22) ?? new Uint8Array(0));
          const raw = getBytes(req, 2);
          const field = raw ? parse(raw) : null;
          if (field) this.fieldCounter = getInt(field, 1) ?? this.fieldCounter;
          this.onIme?.({ value: field ? utf8(getBytes(field, 2)) : '' });
        } else if (m.has(21)) {
          // Só serve de reserva se a TV nunca mandou o 20.
          if (!this.gotInject) {
            const batch = parse(getBytes(m, 21) ?? new Uint8Array(0));
            this.imeCounter = getInt(batch, 1) ?? this.imeCounter;
            this.fieldCounter = getInt(batch, 2) ?? this.fieldCounter;
          }
        } else if (m.has(40)) markReady();
        else if (m.has(50)) {
          const v = parse(getBytes(m, 50) ?? new Uint8Array(0));
          const max = getInt(v, 6) ?? 0;
          if (max > 0) this.onVolume?.({ max, level: getInt(v, 7) ?? 0, muted: !!getInt(v, 8) });
        }
      });
    });
  }

  private startWatchdog() {
    this.lastActivity = Date.now();
    this.watchdog = setInterval(() => {
      if (Date.now() - this.lastActivity > IDLE_LIMIT_MS) {
        this.ch?.close();
        this.lost();
      }
    }, 2000);
  }

  private stopWatchdog() {
    if (this.watchdog) clearInterval(this.watchdog);
    this.watchdog = undefined;
  }

  /** Conexão caiu: avisa uma vez só. */
  private lost() {
    this.stopWatchdog();
    const cb = this.onClose;
    this.onClose = undefined;
    cb?.();
  }

  sendKey(code: number, direction: number = DIR.SHORT) {
    this.lastActivity = Date.now();
    this.ch?.send(msg(fBytes(10, msg(fInt(1, code), fInt(2, direction)))));
  }

  /** Insere `text` no campo de texto da TV, na posição do cursor (não substitui o que já existe). */
  sendText(text: string) {
    this.lastActivity = Date.now();
    const len = text.length;
    const ime = msg(fInt(1, len), fInt(2, len), fStr(3, text));
    const edit = msg(fInt(1, 1), fBytes(2, ime));
    this.ch?.send(msg(fBytes(21, msg(fInt(1, this.imeCounter), fInt(2, this.fieldCounter), fBytes(3, edit)))));
  }

  launchApp(link: string) {
    this.lastActivity = Date.now();
    this.ch?.send(msg(fBytes(90, msg(fStr(1, link)))));
  }

  close() {
    this.stopWatchdog();
    this.onClose = undefined;
    this.ch?.close();
  }
}
