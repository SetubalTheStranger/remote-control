import { useEffect, useState } from 'react';
import { AppState } from 'react-native';
import * as Network from 'expo-network';

export type Net = { type: Network.NetworkStateType | null; connected: boolean; ip: string | null };

/**
 * Problema de rede que impede (ou provavelmente impede) falar com a TV.
 * - off: Wi-Fi desligado / sem rede      - cellular: só dados móveis
 * - otherWifi: Wi-Fi com endereço de outra rede (aviso; ainda tenta conectar)
 */
export type NetProblem = 'off' | 'cellular' | 'otherWifi' | null;

/** Acompanha a rede do celular (tipo de conexão e endereço IP). */
export function useNetwork(): Net {
  const [net, setNet] = useState<Net>({ type: null, connected: true, ip: null });

  useEffect(() => {
    let alive = true;
    const refresh = async () => {
      try {
        const s = await Network.getNetworkStateAsync();
        let ip: string | null = null;
        try {
          ip = await Network.getIpAddressAsync();
        } catch {}
        if (alive)
          setNet({ type: s.type ?? null, connected: s.isConnected !== false, ip: ip && ip !== '0.0.0.0' ? ip : null });
      } catch {}
    };
    refresh();
    const sub = Network.addNetworkStateListener(() => refresh());
    const app = AppState.addEventListener('change', (st) => st === 'active' && refresh());
    const timer = setInterval(refresh, 10000);
    return () => {
      alive = false;
      sub.remove();
      app.remove();
      clearInterval(timer);
    };
  }, []);

  return net;
}

const prefix = (ip: string) => ip.split('.').slice(0, 3).join('.');
const isIpv4 = (s?: string | null) => !!s && /^\d+\.\d+\.\d+\.\d+$/.test(s);

/** Descobre se a rede atual atrapalha falar com a TV no endereço `tvHost`. */
export function netProblem(net: Net, tvHost?: string | null): NetProblem {
  if (net.type === null) return null; // ainda não sabemos
  if (net.type === Network.NetworkStateType.CELLULAR) return 'cellular';
  if (net.type === Network.NetworkStateType.NONE || !net.connected) return 'off';
  if (
    net.type === Network.NetworkStateType.WIFI &&
    isIpv4(net.ip) &&
    isIpv4(tvHost) &&
    prefix(net.ip!) !== prefix(tvHost!)
  )
    return 'otherWifi';
  return null;
}
