import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { ImeInfo, RemoteConnection, VolumeInfo } from '../core/tv/RemoteConnection';
import { getClientCert } from '../core/tv/certificate';
import { defaultDeviceName } from '../core/tv/identity';
import { DIR, KEY } from '../core/protocol/keycodes';
import { usePhoneVolumeKeys } from '../hooks/usePhoneVolumeKeys';
import { NetProblem, netProblem, useNetwork } from '../hooks/useNetwork';
import type { Device, Prefs, SavedTv } from '../types';
import { usePersisted } from './usePersisted';
import { useNotice } from './tv/useNotice';
import { KeyboardState, useKeyboardState } from './tv/useKeyboardState';
import { useAppTracker } from './tv/useAppTracker';
import { channelKeys, tuneChannel as runTune } from './tv/channelTuner';
import { BluetoothApi, useBluetooth } from './bluetooth/useBluetooth';
import { sleep } from '../utils/sleep';

export type ConnState = 'disconnected' | 'connecting' | 'connected';
/** Por onde os comandos estão indo agora. */
export type Link = 'wifi' | 'bluetooth' | null;

type Ctx = {
  /** O que o app controla agora: a TV (Wi-Fi ou Bluetooth) ou o PC (só Bluetooth). */
  device: Device;
  setDevice: (d: Device) => void;
  // TVs e conexão
  tvs: SavedTv[];
  activeTv: SavedTv | null;
  state: ConnState;
  connect: (tv: SavedTv) => void;
  disconnect: () => void;
  addTv: (tv: SavedTv) => void;
  renameTv: (id: string, name: string) => void;
  forgetTv: (id: string) => void;
  /** Tentativas seguidas de conexão que falharam (para sugerir parear de novo). */
  fails: number;
  /** Última mensagem de erro da conexão. */
  lastError: string | null;
  /** Problema na rede do celular (sem Wi-Fi, dados móveis, outro Wi-Fi). */
  netProblem: NetProblem;
  // Preferências deste celular
  prefs: Prefs;
  setPrefs: (p: Partial<Prefs>) => void;
  // Bluetooth (reserva quando o Wi-Fi não funciona)
  bluetooth: BluetoothApi;
  /** Por onde os comandos estão indo agora: Wi-Fi se estiver conectado; senão, Bluetooth. */
  link: Link;
  /** Dá para mandar comandos agora (por Wi-Fi ou Bluetooth). */
  canControl: boolean;
  /**
   * O Bluetooth está com o outro aparelho (TV ou PC) e a tela aberta não tem conexão: chamar isto traz
   * ele para cá. `null` quando não é o caso.
   */
  wake: (() => void) | null;
  /** Mudo do PC. O PC não informa: é contado pelos toques no botão. */
  pcMuted: boolean;
  setPcMuted: React.Dispatch<React.SetStateAction<boolean>>;
  // Comandos
  volume: VolumeInfo | null;
  sendKey: (code: number, dir?: number) => void;
  launchApp: (link: string) => void;
  tuneChannel: (number: string, label?: string) => Promise<void>;
  /** Insere texto no campo da TV, na posição do cursor. */
  sendText: (text: string) => void;
  // Aviso rápido na tela
  notice: string | null;
  showNotice: (text: string, ms?: number) => void;
  // Barra de texto (abre sozinha quando a TV pede um texto)
  keyboard: KeyboardState;
  openKeyboard: (initial?: string) => void;
  closeKeyboard: () => void;
};

const TvCtx = createContext<Ctx | null>(null);

/** Espera crescente entre tentativas de reconexão: não fica "martelando" a TV. */
const BACKOFF_MS = [3000, 4000, 8000, 15000, 30000];

/** Estado da conexão com a TV e todos os comandos enviados a ela. */
export function TvProvider({ children }: { children: React.ReactNode }) {
  // ---- Dados salvos (chaves "v2/v3": identidade própria por celular) ----
  const [tvs, setTvs, tvsLoaded] = usePersisted<SavedTv[]>('tvs.v2', []);
  const [activeId, setActiveId, idLoaded] = usePersisted<string | null>('activeTvId.v2', null);
  const [prefs, setPrefsState, prefsLoaded] = usePersisted<Prefs>('prefs.v3', { volumeKeys: true, deviceName: '' });
  const prefsRef = useRef(prefs);
  useEffect(() => {
    prefsRef.current = prefs;
  }, [prefs]);

  // Primeira vez: dá a este celular um nome próprio.
  useEffect(() => {
    if (prefsLoaded && !prefs.deviceName) setPrefsState((p) => ({ ...p, deviceName: defaultDeviceName() }));
  }, [prefsLoaded, prefs.deviceName, setPrefsState]);

  // ---- Partes separadas ----
  const { notice, showNotice, hideNotice } = useNotice();
  const { keyboard, openKeyboard, closeKeyboard, canAutoOpen } = useKeyboardState();
  const apps = useAppTracker();
  const [device, setDeviceState] = usePersisted<Device>('device.v1', 'tv');
  const deviceRef = useRef(device);
  useEffect(() => {
    deviceRef.current = device;
  }, [device]);
  const setDevice = useCallback(
    (d: Device) => {
      closeKeyboard();
      setDeviceState(d);
    },
    [closeKeyboard, setDeviceState]
  );
  const bt = useBluetooth(device);
  const btRef = useRef(bt);
  useEffect(() => {
    btRef.current = bt;
  }, [bt]);

  // ---- Conexão ----
  const [state, setState] = useState<ConnState>('disconnected');
  const [volume, setVolume] = useState<VolumeInfo | null>(null);
  const [fails, setFails] = useState(0);
  const failsRef = useRef(0);
  const [lastError, setLastError] = useState<string | null>(null);
  const conn = useRef<RemoteConnection | null>(null);
  const want = useRef<SavedTv | null>(null); // TV que queremos manter conectada
  const retry = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const blockedRef = useRef(false); // sem Wi-Fi / só dados móveis: nem tenta

  const activeTv = tvs.find((t) => t.id === activeId) ?? null;
  const clearRetry = () => retry.current && clearTimeout(retry.current);
  const backoff = () => BACKOFF_MS[Math.min(failsRef.current, BACKOFF_MS.length - 1)];
  /** Agenda uma nova tentativa (via ref, porque `open` chama a si mesma). */
  const openRef = useRef<(tv: SavedTv) => void>(() => {});
  const scheduleRetry = (tv: SavedTv) => {
    retry.current = setTimeout(() => openRef.current(tv), backoff());
  };

  // Estável de propósito ([]): usa só refs e funções estáveis; recriá-la reabriria conexões.
  const open = useCallback(async (tv: SavedTv) => {
    clearRetry();
    want.current = tv;
    conn.current?.close();
    conn.current = null;
    setState('connecting');
    if (blockedRef.current) return; // volta a tentar sozinho quando o Wi-Fi voltar

    const c = new RemoteConnection();
    c.onVolume = setVolume;
    c.onApp = apps.onApp;
    c.onIme = (info: ImeInfo) => {
      if (deviceRef.current === 'tv' && canAutoOpen()) openKeyboard(info.value);
    };
    c.onClose = () => {
      if (conn.current !== c) return;
      conn.current = null;
      setVolume(null);
      if (want.current?.id === tv.id) {
        setState('connecting');
        scheduleRetry(tv);
      } else setState('disconnected');
    };
    try {
      const cert = await getClientCert();
      await c.connect(tv.host, cert, prefsRef.current.deviceName || undefined);
      if (want.current?.id !== tv.id) {
        c.close();
        return;
      }
      conn.current = c;
      failsRef.current = 0;
      setFails(0);
      setLastError(null);
      setState('connected');
    } catch (e: any) {
      c.close();
      failsRef.current += 1;
      setFails(failsRef.current);
      setLastError(String(e?.message ?? e));
      if (want.current?.id === tv.id) {
        setState('connecting');
        scheduleRetry(tv);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- ver comentário acima
  }, []);
  useEffect(() => {
    openRef.current = open;
  }, [open]);

  const disconnect = useCallback(() => {
    want.current = null;
    clearRetry();
    conn.current?.close();
    conn.current = null;
    setVolume(null);
    setState('disconnected');
  }, []);

  // Rede do celular: sem Wi-Fi ou só dados móveis → pausa as tentativas e avisa.
  const net = useNetwork();
  const problem: NetProblem = netProblem(net, activeTv?.host);
  useEffect(() => {
    const blocked = problem === 'off' || problem === 'cellular';
    const was = blockedRef.current;
    blockedRef.current = blocked;
    if (blocked) {
      clearRetry();
      // O celular saiu do Wi-Fi: a conexão com a TV não serve mais. Derruba na hora (antes o
      // topo continuava "Conectado" até o tempo limite).
      if (conn.current) {
        conn.current.close();
        conn.current = null;
        setVolume(null);
        if (want.current) setState('connecting');
      }
    } else if (was && want.current && !conn.current) {
      failsRef.current = 0;
      setFails(0);
      open(want.current);
    }
  }, [problem, open]);

  // Reconecta sozinho na última TV ao abrir o app.
  useEffect(() => {
    if (tvsLoaded && idLoaded && activeTv && !want.current) open(activeTv);
  }, [tvsLoaded, idLoaded, activeTv, open]);

  // Fecha a conexão em segundo plano e volta ao reabrir.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        if (want.current && !conn.current) open(want.current);
      } else if (s === 'background') {
        clearRetry();
        conn.current?.close();
        conn.current = null;
        setVolume(null);
        if (want.current) setState('connecting');
      }
    });
    return () => sub.remove();
  }, [open]);

  // ---- Comandos: Wi-Fi primeiro; sem ele, Bluetooth ----
  // Sempre automático: Wi-Fi tem prioridade (mais recursos); sem ele, Bluetooth.
  // No modo PC, só Bluetooth: o Wi-Fi é da TV (e continua conectado, para a troca ser rápida).
  const link: Link = device === 'tv' && state === 'connected' ? 'wifi' : bt.connected ? 'bluetooth' : null;
  const canControl = link !== null;

  // Trocar de tela não derruba o outro aparelho; só o primeiro toque num botão daqui. Na TV, espera a
  // primeira tentativa pelo Wi-Fi: se ele voltar, não precisa tirar o Bluetooth do PC.
  const canWake =
    !canControl && bt.idle && bt.saved.address !== null && !(device === 'tv' && state === 'connecting' && fails === 0);
  const { claim } = bt;
  const wake = useMemo(
    () =>
      canWake
        ? () => {
            claim();
            if (device === 'tv') showNotice('Conectando à TV…'); // no PC, a faixa do topo já mostra
          }
        : null,
    [canWake, claim, device, showNotice]
  );
  const [pcMuted, setPcMuted] = useState(false);

  /** Conexão Wi-Fi utilizável agora. */
  const wifi = useCallback(() => (deviceRef.current === 'tv' ? conn.current : null), []);
  /** Bluetooth utilizável agora (nulo se desconectado). */
  const blue = useCallback(() => (btRef.current.connected ? btRef.current : null), []);

  const sendKey = useCallback(
    (code: number, dir: number = DIR.SHORT) => {
      const w = wifi();
      if (w) return w.sendKey(code, dir);
      const b = blue();
      if (b && dir === DIR.SHORT && !b.sendKey(code)) showNotice('Esse botão não funciona pelo Bluetooth');
    },
    [showNotice, wifi, blue]
  );
  const launchApp = useCallback(
    (link: string) => {
      const w = wifi();
      if (w) return w.launchApp(link);
      if (blue()) showNotice('Abrir apps só funciona pelo Wi-Fi');
    },
    [showNotice, wifi, blue]
  );
  const sendText = useCallback(
    (text: string) => {
      const w = wifi();
      if (w) return w.sendText(text);
      blue()?.sendText(text);
    },
    [wifi, blue]
  );
  const tuneChannel = useCallback(async (number: string, label?: string) => {
    const c = wifi();
    if (c) {
      await runTune({ conn: c, ...apps, showNotice, hideNotice }, number, label);
      return;
    }
    // Bluetooth: só digita o número (a TV precisa já estar na TV ao vivo).
    const b = blue();
    if (!b) return;
    showNotice(`Canal ${label ?? number}`, 2500);
    for (const k of channelKeys(number)) {
      b.sendKey(k);
      await sleep(350);
    }
    b.sendKey(KEY.ENTER);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tudo aqui é estável (refs e useCallback)
  }, []);

  usePhoneVolumeKeys(
    prefs.volumeKeys && canControl,
    () => sendKey(KEY.VOL_UP),
    () => sendKey(KEY.VOL_DOWN)
  );

  const value: Ctx = useMemo(
    () => ({
      device,
      setDevice,
      tvs,
      activeTv,
      state,
      connect: (tv) => {
        setActiveId(tv.id);
        open(tv);
      },
      disconnect,
      addTv: (tv) => {
        setTvs((prev) => [...prev.filter((t) => t.id !== tv.id), tv]);
        setActiveId(tv.id);
        open(tv);
      },
      renameTv: (id, name) => setTvs((prev) => prev.map((t) => (t.id === id ? { ...t, name } : t))),
      forgetTv: (id) => {
        setTvs((prev) => prev.filter((t) => t.id !== id));
        if (activeId === id) {
          disconnect();
          setActiveId(null);
        }
      },
      fails,
      lastError,
      netProblem: problem,
      prefs,
      setPrefs: (p) => setPrefsState((prev) => ({ ...prev, ...p })),
      bluetooth: bt,
      link,
      canControl,
      wake,
      pcMuted,
      setPcMuted,
      volume,
      sendKey,
      launchApp,
      tuneChannel,
      sendText,
      notice,
      showNotice,
      keyboard,
      openKeyboard,
      closeKeyboard,
    }),
    [
      device,
      setDevice,
      tvs,
      activeTv,
      activeId,
      state,
      volume,
      prefs,
      bt,
      link,
      canControl,
      wake,
      pcMuted,
      open,
      disconnect,
      sendKey,
      launchApp,
      tuneChannel,
      sendText,
      notice,
      showNotice,
      fails,
      lastError,
      problem,
      keyboard,
      openKeyboard,
      closeKeyboard,
      setTvs,
      setActiveId,
      setPrefsState,
    ]
  );

  return <TvCtx.Provider value={value}>{children}</TvCtx.Provider>;
}

export function useTv(): Ctx {
  const c = useContext(TvCtx);
  if (!c) throw new Error('useTv fora do TvProvider');
  return c;
}
