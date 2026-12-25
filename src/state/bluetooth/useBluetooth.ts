import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, PermissionsAndroid, Platform } from 'react-native';
import { TvBluetooth, type BtDevice, type BtStatus } from '../../../modules/tv-bluetooth';
import { hidForChar, hidForKey } from '../../core/bluetooth/hidKeys';
import { usePersisted } from '../usePersisted';

/** O que fica salvo: qual TV usar pelo Bluetooth. (`enabled` é de versões antigas e não é mais usado.) */
export type BtSaved = { enabled?: boolean; address: string | null; name: string | null };

export type BluetoothApi = {
  /** O app instalado tem o código nativo do Bluetooth (build novo). */
  available: boolean;
  status: BtStatus;
  connected: boolean;
  saved: BtSaved;
  /** Tenta ligar de novo (pede a permissão "Dispositivos próximos" se precisar). */
  retry: () => Promise<void>;
  listPaired: () => Promise<BtDevice[]>;
  chooseTv: (device: BtDevice) => void;
  reconnect: () => void;
  openBluetoothSettings: () => void;
  makeDiscoverable: () => void;
  /** Envia uma tecla. Devolve `false` se não está conectado ou se a tecla não existe no Bluetooth. */
  sendKey: (code: number) => boolean;
  /** Digita um texto como teclado americano (acentos são removidos). */
  sendText: (text: string) => void;
};

const NONE: BtSaved = { address: null, name: null };

async function ensurePermission(): Promise<boolean> {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 31) return true;
  const P = PermissionsAndroid.PERMISSIONS;
  const res = await PermissionsAndroid.requestMultiple([P.BLUETOOTH_CONNECT, P.BLUETOOTH_ADVERTISE]);
  return res[P.BLUETOOTH_CONNECT] === PermissionsAndroid.RESULTS.GRANTED;
}

/**
 * Celular como teclado/controle Bluetooth da TV. Fica sempre pronto (sem botão de liga/desliga):
 * se o Wi-Fi cair, os comandos passam a ir pelo Bluetooth na hora. Se o Bluetooth do celular
 * estiver desligado, só avisa.
 */
export function useBluetooth(): BluetoothApi {
  const [saved, setSaved, loaded] = usePersisted<BtSaved>('bluetooth.v1', NONE);
  const [status, setStatus] = useState<BtStatus>(() => TvBluetooth?.getStatus().status ?? 'off');
  const statusRef = useRef(status);
  const savedRef = useRef(saved);
  useEffect(() => {
    statusRef.current = status;
    savedRef.current = saved;
  }, [status, saved]);

  // Avisos do código nativo.
  useEffect(() => {
    if (!TvBluetooth) return;
    const sub = TvBluetooth.addListener('onStatus', (e) => setStatus(e.status));
    return () => sub.remove();
  }, []);

  /** Registra o celular como teclado e conecta na TV escolhida. */
  const bringUp = useCallback(
    async (s: BtSaved) => {
      if (!TvBluetooth) return;
      if (!(await ensurePermission())) {
        setStatus('no_permission');
        return;
      }
      const r = await TvBluetooth.start();
      if (r !== 'ok') {
        setStatus(r);
        return;
      }
      if (s.address) {
        await TvBluetooth.connect(s.address);
        return;
      }
      // Ainda sem TV escolhida: se só existe uma TV pareada no Bluetooth do celular, usa ela.
      const tvs = (await TvBluetooth.pairedDevices()).filter((d) => d.isTv);
      if (tvs.length === 1) {
        setSaved({ address: tvs[0].address, name: tvs[0].name });
        await TvBluetooth.connect(tvs[0].address);
      }
    },
    [setSaved]
  );

  // Ao abrir o app: já deixa o Bluetooth pronto.
  useEffect(() => {
    if (loaded) bringUp(savedRef.current);
  }, [loaded, bringUp]);

  // Vigia: enquanto não conectou, tenta de novo a cada 3 s.
  // - "ready" (registrado, sem a TV): pede a conexão de novo (a TV nem sempre aceita na primeira).
  // - "off" (o registro caiu): registra de novo.
  // - "bluetooth_off": quando a pessoa ligar o Bluetooth, conecta sozinho.
  useEffect(() => {
    if (!TvBluetooth || !loaded) return;
    if (status !== 'ready' && status !== 'off' && status !== 'bluetooth_off') return;
    const timer = setInterval(() => {
      const s = savedRef.current;
      const st = statusRef.current;
      // Bluetooth do celular desligado: confere se a pessoa ligou (pela barra de notificações não há aviso).
      if (st === 'bluetooth_off') {
        if (TvBluetooth?.availability() === 'ok') bringUp(s);
      } else if (st === 'off') bringUp(s);
      else if (s.address) TvBluetooth?.connect(s.address);
    }, 3000);
    return () => clearInterval(timer);
  }, [loaded, status, bringUp]);

  // Ao voltar para o app (ex.: depois de ligar o Bluetooth ou dar a permissão), tenta de novo.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') return;
      const st = statusRef.current;
      // Sem permissão: não pede de novo sozinho (o botão “Dar permissão” faz isso).
      if (st === 'no_permission' || st === 'connected' || st === 'connecting') return;
      bringUp(savedRef.current);
    });
    return () => sub.remove();
  }, [bringUp]);

  const retry = useCallback(() => bringUp(savedRef.current), [bringUp]);

  const chooseTv = useCallback(
    (d: BtDevice) => {
      const next = { address: d.address, name: d.name };
      setSaved(next);
      TvBluetooth?.disconnect().finally(() => bringUp(next));
    },
    [bringUp, setSaved]
  );

  const sendKey = useCallback((code: number) => {
    if (!TvBluetooth || statusRef.current !== 'connected') return false;
    const k = hidForKey(code);
    if (!k) return false;
    return 'cc' in k ? TvBluetooth.consumer(k.cc) : TvBluetooth.keyboard(k.mod ?? 0, k.kb);
  }, []);

  const sendText = useCallback((text: string) => {
    if (!TvBluetooth || statusRef.current !== 'connected') return;
    for (const ch of text) {
      const k = hidForChar(ch);
      if (k) TvBluetooth.keyboard(k.mod ?? 0, k.kb);
    }
  }, []);

  return useMemo(
    () => ({
      available: TvBluetooth != null,
      status,
      connected: status === 'connected',
      saved,
      retry,
      listPaired: () => TvBluetooth?.pairedDevices() ?? Promise.resolve([]),
      chooseTv,
      reconnect: retry,
      openBluetoothSettings: () => TvBluetooth?.openBluetoothSettings(),
      makeDiscoverable: () => TvBluetooth?.makeDiscoverable(),
      sendKey,
      sendText,
    }),
    [status, saved, retry, chooseTv, sendKey, sendText]
  );
}
