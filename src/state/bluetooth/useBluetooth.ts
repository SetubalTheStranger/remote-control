import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, PermissionsAndroid, Platform } from 'react-native';
import { TvBluetooth, type BtDevice, type BtStatus } from '../../../modules/tv-bluetooth';
import { hidForChar, hidForKey, type HidKey } from '../../core/bluetooth/hidKeys';
import type { Device } from '../../types';
import { usePersisted } from '../usePersisted';

/** O que fica salvo: qual aparelho (TV ou PC) usar pelo Bluetooth. (`enabled` é de versões antigas e não é mais usado.) */
export type BtSaved = { enabled?: boolean; address: string | null; name: string | null };

export type BluetoothApi = {
  /** O app instalado tem o código nativo do Bluetooth (build novo). */
  available: boolean;
  status: BtStatus;
  connected: boolean;
  /** Quem está conectado agora, seja qual for a tela aberta. */
  active: Device | null;
  /** O Bluetooth está reservado para o outro aparelho: só troca quando a pessoa pedir (`claim`). */
  idle: boolean;
  /** Passa o Bluetooth para o aparelho da tela aberta (o outro desconecta). */
  claim: () => void;
  saved: BtSaved;
  /** Tenta ligar de novo (pede a permissão "Dispositivos próximos" se precisar). */
  retry: () => Promise<void>;
  listPaired: () => Promise<BtDevice[]>;
  chooseDevice: (device: BtDevice) => void;
  /** Pareando um aparelho novo: a reconexão automática fica pausada. */
  pairing: boolean;
  startPairing: () => void;
  stopPairing: () => void;
  reconnect: () => void;
  openBluetoothSettings: () => void;
  makeDiscoverable: () => void;
  /** Envia uma tecla. Devolve `false` se não está conectado ou se a tecla não existe no Bluetooth. */
  sendKey: (code: number) => boolean;
  /** Envia um código HID direto (atalhos do modo PC). */
  sendHid: (key: HidKey) => boolean;
  /** Digita um texto como teclado americano (acentos são removidos). */
  sendText: (text: string) => void;
  /** Segura Ctrl/Alt/Shift até a próxima chamada (0 = solta). */
  holdModifiers: (mods: number) => void;
  /** Move o cursor e gira a roda (positivo = para cima). */
  mouseMove: (dx: number, dy: number, wheel: number) => void;
  /** Botões do mouse apertados: 1 = esquerdo, 2 = direito (somados). */
  mouseButtons: (buttons: number) => void;
};

const NONE: BtSaved = { address: null, name: null };
/** Segurança: a pausa do pareamento nunca passa disso (o celular também só fica visível 2 min). */
export const PAIRING_MS = 120_000;

async function ensurePermission(): Promise<boolean> {
  if (Platform.OS !== 'android' || Number(Platform.Version) < 31) return true;
  const P = PermissionsAndroid.PERMISSIONS;
  const res = await PermissionsAndroid.requestMultiple([P.BLUETOOTH_CONNECT, P.BLUETOOTH_ADVERTISE]);
  return res[P.BLUETOOTH_CONNECT] === PermissionsAndroid.RESULTS.GRANTED;
}

/**
 * Celular como teclado/controle Bluetooth da TV ou do PC (`device` = tela aberta; cada um com o seu aparelho salvo).
 * O Android só segura um aparelho por vez: `target` é o dono da conexão, e abrir a outra tela não o derruba.
 * Fica sempre pronto (sem botão de liga/desliga):
 * se o Wi-Fi cair, os comandos passam a ir pelo Bluetooth na hora. Se o Bluetooth do celular
 * estiver desligado, só avisa.
 */
export function useBluetooth(device: Device): BluetoothApi {
  const [savedTv, setSavedTv, tvLoaded] = usePersisted<BtSaved>('bluetooth.v1', NONE);
  const [savedPc, setSavedPc, pcLoaded] = usePersisted<BtSaved>('bluetoothPc.v1', NONE);
  const [target, setTarget, targetLoaded] = usePersisted<Device>('bluetoothTarget.v1', 'tv');
  const loaded = tvLoaded && pcLoaded && targetLoaded;
  const saved = device === 'pc' ? savedPc : savedTv;
  /** O aparelho que o app mantém conectado. */
  const wanted = target === 'pc' ? savedPc : savedTv;
  const [status, setStatus] = useState<BtStatus>(() => TvBluetooth?.getStatus().status ?? 'off');
  const [host, setHost] = useState<string | null>(() => TvBluetooth?.getStatus().address ?? null);
  // Só vale como conectado se for o aparelho escolhido (a TV pode se conectar sozinha enquanto o dono é o PC).
  const rightHost = wanted.address ? host === wanted.address : target === 'tv' && host !== savedPc.address;
  const active = status === 'connected' && rightHost ? target : null;
  const connected = active === device;
  const idle = target !== device;
  const connectedRef = useRef(connected);
  const targetRef = useRef(target);
  const [pairing, setPairing] = useState(false);
  const pairingRef = useRef(false);
  const statusRef = useRef(status);
  const wantedRef = useRef(wanted);
  useEffect(() => {
    statusRef.current = status;
    wantedRef.current = wanted;
    connectedRef.current = connected;
    targetRef.current = target;
  }, [status, wanted, connected, target]);

  // Avisos do código nativo.
  useEffect(() => {
    if (!TvBluetooth) return;
    const sub = TvBluetooth.addListener('onStatus', (e) => {
      setStatus(e.status);
      setHost(e.address);
    });
    return () => sub.remove();
  }, []);

  /** Registra o celular como teclado e conecta no aparelho escolhido (pareando, só registra). */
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
      if (pairingRef.current) return;
      if (s.address) {
        await TvBluetooth.connect(s.address);
        return;
      }
      if (targetRef.current === 'pc') return; // o PC é sempre escolhido pela pessoa
      // Ainda sem TV escolhida: se só existe uma TV pareada no Bluetooth do celular, usa ela.
      const tvs = (await TvBluetooth.pairedDevices()).filter((d) => d.isTv);
      if (tvs.length === 1) {
        setSavedTv({ address: tvs[0].address, name: tvs[0].name });
        await TvBluetooth.connect(tvs[0].address);
      }
    },
    [setSavedTv]
  );

  // Ao abrir o app: já deixa o Bluetooth pronto.
  useEffect(() => {
    if (loaded) bringUp(wantedRef.current);
  }, [loaded, bringUp]);

  // O dono mudou (ou conectou um aparelho que não é o escolhido): solta um e chama o outro.
  const wrongHost = loaded && status === 'connected' && !rightHost && !pairing;
  useEffect(() => {
    if (wrongHost) TvBluetooth?.disconnect().finally(() => bringUp(wantedRef.current));
  }, [wrongHost, bringUp]);

  // Vigia: enquanto não conectou, tenta de novo a cada 3 s.
  // - "ready" (registrado, sem a TV): pede a conexão de novo (a TV nem sempre aceita na primeira).
  // - "off" (o registro caiu): registra de novo.
  // - "bluetooth_off": quando a pessoa ligar o Bluetooth, conecta sozinho.
  useEffect(() => {
    if (!TvBluetooth || !loaded) return;
    if (status !== 'ready' && status !== 'off' && status !== 'bluetooth_off') return;
    const timer = setInterval(() => {
      const s = wantedRef.current;
      const st = statusRef.current;
      // Bluetooth do celular desligado: confere se a pessoa ligou (pela barra de notificações não há aviso).
      if (st === 'bluetooth_off') {
        if (TvBluetooth?.availability() === 'ok') bringUp(s);
      } else if (st === 'off') bringUp(s);
      else if (s.address && !pairingRef.current) TvBluetooth?.connect(s.address);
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
      bringUp(wantedRef.current);
    });
    return () => sub.remove();
  }, [bringUp]);

  const retry = useCallback(() => bringUp(wantedRef.current), [bringUp]);

  const claim = useCallback(() => {
    if (targetRef.current === device) return;
    setTarget(device);
    targetRef.current = device;
    wantedRef.current = saved;
    // Conectado no outro: quem solta e chama é o efeito do `wrongHost` (uma vez só).
    if (statusRef.current !== 'connected') TvBluetooth?.disconnect().finally(() => bringUp(saved));
  }, [bringUp, device, saved, setTarget]);

  const stopPairing = useCallback(() => {
    if (!pairingRef.current) return;
    pairingRef.current = false;
    setPairing(false);
    bringUp(wantedRef.current);
  }, [bringUp]);

  /** Solta o aparelho atual e para de chamá-lo, para o novo conseguir ler a "ficha" do teclado. */
  const startPairing = useCallback(() => {
    pairingRef.current = true;
    setPairing(true);
    TvBluetooth?.disconnect().finally(() => bringUp(wantedRef.current));
  }, [bringUp]);

  // A pausa nunca fica ligada por esquecimento.
  useEffect(() => {
    if (!pairing) return;
    const timer = setTimeout(stopPairing, PAIRING_MS);
    return () => clearTimeout(timer);
  }, [pairing, stopPairing]);

  const chooseDevice = useCallback(
    (d: BtDevice) => {
      const next = { address: d.address, name: d.name };
      pairingRef.current = false;
      setPairing(false);
      const [setThis, setOther] = device === 'pc' ? [setSavedPc, setSavedTv] : [setSavedTv, setSavedPc];
      setThis(next);
      setTarget(device);
      targetRef.current = device;
      wantedRef.current = next;
      // O mesmo aparelho não pode ser TV e PC ao mesmo tempo.
      setOther((o) => (o.address === d.address ? NONE : o));
      TvBluetooth?.disconnect().finally(() => bringUp(next));
    },
    [bringUp, device, setSavedPc, setSavedTv, setTarget]
  );

  const sendHid = useCallback((k: HidKey) => {
    if (!TvBluetooth || !connectedRef.current) return false;
    return 'cc' in k ? TvBluetooth.consumer(k.cc) : TvBluetooth.keyboard(k.mod ?? 0, k.kb);
  }, []);

  const sendKey = useCallback(
    (code: number) => {
      const k = hidForKey(code);
      return k ? sendHid(k) : false;
    },
    [sendHid]
  );

  const sendText = useCallback(
    (text: string) => {
      for (const ch of text) {
        const k = hidForChar(ch);
        if (k) sendHid(k);
      }
    },
    [sendHid]
  );

  // Modo PC: modificadores presos e mouse. Sem conexão, não fazem nada.
  const holdModifiers = useCallback((mods: number) => {
    if (connectedRef.current) TvBluetooth?.holdModifiers(mods);
  }, []);
  const mouseMove = useCallback((dx: number, dy: number, wheel: number) => {
    if (connectedRef.current) TvBluetooth?.mouseMove(dx, dy, wheel);
  }, []);
  const mouseButtons = useCallback((buttons: number) => {
    if (connectedRef.current) TvBluetooth?.mouseButtons(buttons);
  }, []);

  return useMemo(
    () => ({
      available: TvBluetooth != null,
      status,
      connected,
      active,
      idle,
      claim,
      saved,
      retry,
      listPaired: () => TvBluetooth?.pairedDevices() ?? Promise.resolve([]),
      chooseDevice,
      pairing,
      startPairing,
      stopPairing,
      reconnect: retry,
      openBluetoothSettings: () => TvBluetooth?.openBluetoothSettings(),
      makeDiscoverable: () => TvBluetooth?.makeDiscoverable(),
      sendKey,
      sendHid,
      sendText,
      holdModifiers,
      mouseMove,
      mouseButtons,
    }),
    [
      status,
      connected,
      active,
      idle,
      claim,
      saved,
      retry,
      chooseDevice,
      pairing,
      startPairing,
      stopPairing,
      sendKey,
      sendHid,
      sendText,
      holdModifiers,
      mouseMove,
      mouseButtons,
    ]
  );
}
