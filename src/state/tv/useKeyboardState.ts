import { useCallback, useRef, useState } from 'react';

export type KeyboardState = { open: boolean; initial: string; seq: number };

/**
 * Estado da barra de texto ("Escrevendo na TV").
 * `seq` muda a cada abertura, para a barra recomeçar com o texto que já está na TV.
 */
export function useKeyboardState() {
  const [keyboard, setKeyboard] = useState<KeyboardState>({ open: false, initial: '', seq: 0 });
  const closedAt = useRef(0);

  const openKeyboard = useCallback(
    (initial = '') => setKeyboard((k) => (k.open ? k : { open: true, initial, seq: k.seq + 1 })),
    []
  );

  const closeKeyboard = useCallback(() => {
    closedAt.current = Date.now();
    setKeyboard((k) => ({ ...k, open: false }));
  }, []);

  /** A TV confirma cada edição com o mesmo aviso de "abrir teclado": logo após fechar, ignora. */
  const canAutoOpen = useCallback(() => Date.now() - closedAt.current > 2500, []);

  return { keyboard, openKeyboard, closeKeyboard, canAutoOpen };
}
