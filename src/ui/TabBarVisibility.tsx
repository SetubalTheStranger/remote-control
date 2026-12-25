import { createContext, ReactNode, useContext, useEffect, useState } from 'react';

type Ctx = { hidden: boolean; hide: () => () => void };
const TabBarCtx = createContext<Ctx>({ hidden: false, hide: () => () => {} });

/** Controla se a barra de abas aparece. Páginas internas (com seta de voltar) escondem a barra. */
export function TabBarVisibilityProvider({ children }: { children: ReactNode }) {
  const [count, setCount] = useState(0);
  const hide = () => {
    setCount((c) => c + 1);
    return () => setCount((c) => c - 1);
  };
  return <TabBarCtx.Provider value={{ hidden: count > 0, hide }}>{children}</TabBarCtx.Provider>;
}

/** A barra de abas está escondida agora? */
export function useTabBarHidden() {
  return useContext(TabBarCtx).hidden;
}

/** Esconde a barra de abas enquanto o componente estiver na tela. */
export function useHideTabBar() {
  const { hide } = useContext(TabBarCtx);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- só ao montar/desmontar a página
  useEffect(() => hide(), []);
}
