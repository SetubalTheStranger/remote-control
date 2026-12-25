import { useCallback, useEffect, useRef } from 'react';
import { usePersisted } from '../usePersisted';

/**
 * Acompanha qual app está aberto na TV (a TV avisa a cada troca) e lembra qual é o app da TV ao vivo.
 * Usado pela troca de canal para saber se já está na TV ao vivo e para esperar ela abrir.
 */
export function useAppTracker() {
  const currentApp = useRef<string | null>(null);
  const waiters = useRef(new Set<(pkg: string) => void>());
  const [liveTvApp, setLiveTvApp] = usePersisted<string | null>('liveTvApp', null);
  const liveTv = useRef<string | null>(liveTvApp);
  useEffect(() => {
    liveTv.current = liveTvApp;
  }, [liveTvApp]);

  /** Chamado pela conexão quando a TV informa o app em foco. */
  const onApp = useCallback((pkg: string) => {
    currentApp.current = pkg;
    waiters.current.forEach((fn) => fn(pkg));
  }, []);

  /** Espera a TV avisar que mudou de app (diferente de `from`). Devolve o app novo, ou null no tempo limite. */
  const waitForAppChange = useCallback(
    (from: string | null, ms: number) =>
      new Promise<string | null>((resolve) => {
        const done = (v: string | null) => {
          clearTimeout(timer);
          waiters.current.delete(listener);
          resolve(v);
        };
        const listener = (pkg: string) => {
          if (pkg !== from) done(pkg);
        };
        const timer = setTimeout(() => done(null), ms);
        waiters.current.add(listener);
      }),
    []
  );

  return {
    onApp,
    waitForAppChange,
    getCurrentApp: () => currentApp.current,
    getLiveTvApp: () => liveTv.current,
    setLiveTvApp,
  };
}
