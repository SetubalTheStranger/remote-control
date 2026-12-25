import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';

/** Tema escolhido pela pessoa: seguir o celular, sempre escuro ou sempre claro. */
export type ThemeMode = 'system' | 'dark' | 'light';

/** Cor de destaque do app (botões principais, seleção, setas). */
export type Accent = 'blue' | 'green' | 'purple' | 'pink' | 'orange' | 'red' | 'teal';

const MODE_KEY = '@tcl:theme.v1';
const ACCENT_KEY = '@tcl:accent.v1';
const ACCENTS: Accent[] = ['blue', 'green', 'purple', 'pink', 'orange', 'red', 'teal'];

type Ctx = {
  mode: ThemeMode;
  setMode: (m: ThemeMode) => void;
  accent: Accent;
  setAccent: (a: Accent) => void;
};
export const ThemeModeContext = createContext<Ctx>({
  mode: 'system',
  setMode: () => {},
  accent: 'blue',
  setAccent: () => {},
});

/** Guarda as escolhas de aparência (ficam salvas no celular). */
export function ThemeModeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('system');
  const [accent, setAccentState] = useState<Accent>('blue');

  useEffect(() => {
    AsyncStorage.multiGet([MODE_KEY, ACCENT_KEY])
      .then(([[, m], [, a]]) => {
        if (m === 'dark' || m === 'light' || m === 'system') setModeState(m);
        if (a && (ACCENTS as string[]).includes(a)) setAccentState(a as Accent);
      })
      .catch(() => {});
  }, []);

  const setMode = (m: ThemeMode) => {
    setModeState(m);
    AsyncStorage.setItem(MODE_KEY, m).catch(() => {});
  };
  const setAccent = (a: Accent) => {
    setAccentState(a);
    AsyncStorage.setItem(ACCENT_KEY, a).catch(() => {});
  };

  return <ThemeModeContext.Provider value={{ mode, setMode, accent, setAccent }}>{children}</ThemeModeContext.Provider>;
}

export function useThemeMode() {
  return useContext(ThemeModeContext);
}
