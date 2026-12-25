import { KEY } from '../../core/protocol/keycodes';
import type { RemoteConnection } from '../../core/tv/RemoteConnection';

import { sleep } from '../../utils/sleep';

export type TunerDeps = {
  conn: RemoteConnection;
  getCurrentApp: () => string | null;
  getLiveTvApp: () => string | null;
  setLiveTvApp: (pkg: string) => void;
  waitForAppChange: (from: string | null, ms: number) => Promise<string | null>;
  showNotice: (text: string, ms?: number) => void;
  hideNotice: () => void;
};

/** Último canal pedido: tocar no mesmo canal de novo em até 15 s ativa o "caminho completo". */
const lastTune = { number: '', at: 0 };

/** Teclas para digitar o canal: "30.1" ou "30" -> 3, 0 (a TV completa o .1). "2.2" -> 2, ponto, 2. */
export function channelKeys(number: string): number[] {
  const [main, sub] = number.split('.');
  const digits = (main ?? '').replace(/\D/g, '');
  const subDigits = (sub ?? '').replace(/\D/g, '');
  const keys = [...digits].map((d) => KEY.D0 + Number(d));
  if (subDigits && subDigits !== '1') keys.push(KEY.PERIOD, ...[...subDigits].map((d) => KEY.D0 + Number(d)));
  return keys;
}

/**
 * Troca de canal "inteligente".
 * 1) Se a TV já está na TV ao vivo, digita o número direto.
 * 2) Senão, aperta TV e espera a TV avisar que abriu a TV ao vivo antes de digitar.
 * 3) No segundo toque no mesmo canal (sinal de que não mudou), passa antes pela tela inicial
 *    — nesta TV isso "acorda" a TV ao vivo quando ela para de aceitar números.
 * O app não tem como saber se o canal mudou: a TV não informa o canal atual.
 */
export async function tuneChannel(deps: TunerDeps, number: string, label?: string) {
  const { conn: c } = deps;
  const now = Date.now();
  const again = lastTune.number === number && now - lastTune.at < 15000;
  lastTune.number = number;
  lastTune.at = now;

  const typeNumber = async () => {
    for (const code of channelKeys(number)) {
      c.sendKey(code);
      await sleep(350);
    }
    await sleep(500);
    c.sendKey(KEY.ENTER);
  };

  const name = label ?? `canal ${number}`;
  deps.showNotice(again ? `Tentando de novo pelo caminho completo: ${name}…` : `Trocando para ${name}…`, 8000);

  // 1) Já está na TV ao vivo.
  const current = deps.getCurrentApp();
  const live = deps.getLiveTvApp();
  if (!again && current && live && current === live) {
    await typeNumber();
    deps.hideNotice();
    return;
  }

  // 3) Segundo toque: passa pela tela inicial.
  if (again) {
    const from = deps.getCurrentApp();
    c.sendKey(KEY.HOME);
    if (!(await deps.waitForAppChange(from, 3000))) await sleep(800);
    await sleep(500);
  }

  // 2) Abre a TV ao vivo e espera a TV avisar que abriu.
  const before = deps.getCurrentApp();
  c.sendKey(KEY.TV);
  const opened = await deps.waitForAppChange(before, before ? 4000 : 2500);
  if (opened) {
    deps.setLiveTvApp(opened);
    await sleep(2000); // a TV ao vivo abre antes de o sintonizador ficar pronto
  } else if (before) {
    deps.setLiveTvApp(before); // nada mudou: provavelmente já estava na TV ao vivo
    await sleep(500);
  } else {
    await sleep(1500); // a TV nunca informou o app: espera um tempo fixo
  }
  await typeNumber();
  deps.hideNotice();
}
