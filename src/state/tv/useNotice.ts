import { useCallback, useRef, useState } from 'react';

/** Aviso rápido na tela (ex.: "Trocando para Globo…") que some sozinho. */
export function useNotice() {
  const [notice, setNotice] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const showNotice = useCallback((text: string, ms = 4000) => {
    if (timer.current) clearTimeout(timer.current);
    setNotice(text);
    timer.current = setTimeout(() => setNotice(null), ms);
  }, []);

  const hideNotice = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    setNotice(null);
  }, []);

  return { notice, showNotice, hideNotice };
}
