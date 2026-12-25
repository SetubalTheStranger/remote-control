import Zeroconf from 'react-native-zeroconf';

export type FoundTv = { name: string; host: string };

/** Procura TVs Android/Google TV na rede (serviço mDNS _androidtvremote2._tcp). Devolve uma função para parar. */
export function scanTvs(onFound: (tv: FoundTv) => void, ms = 8000): () => void {
  const zc = new Zeroconf();
  const seen = new Set<string>();
  zc.on('resolved', (svc: any) => {
    const ipv4 = (svc.addresses as string[] | undefined)?.find((a) => /^\d+\.\d+\.\d+\.\d+$/.test(a));
    const host = ipv4 ?? svc.host;
    if (!host || seen.has(host)) return;
    seen.add(host);
    onFound({ name: svc.name ?? host, host });
  });
  zc.on('error', () => {});
  zc.scan('androidtvremote2', 'tcp', 'local.');
  const timer = setTimeout(() => zc.stop(), ms);
  return () => {
    clearTimeout(timer);
    try {
      zc.stop();
      zc.removeAllListeners();
    } catch {}
  };
}
