import { useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { ThemeModeContext } from './ThemeMode';
import type { Accent } from './ThemeMode';

export type Theme = {
  dark: boolean;
  bg: string;
  panel: string;
  panelHi: string;
  border: string;
  text: string;
  dim: string;
  gray: string;
  green: string;
  red: string;
  blue: string;
  yellow: string;
  orange: string;
  purple: string;
  slate: string;
  pink: string;
  teal: string;
  /** Cor de destaque escolhida em Ajustes → Aparência. */
  accent: string;
  onColor: string;
  backdrop: string;
};

// Escuro: grafite. Claro: cinza suave (nada de branco puro, que cansa a vista).
const dark: Theme = {
  dark: true,
  bg: '#121316',
  panel: '#1D1E22',
  panelHi: '#292B30',
  border: '#36383E',
  text: '#E6E6E9',
  dim: '#A3A5AD',
  gray: '#72747C',
  green: '#22A355',
  red: '#D6404A',
  blue: '#2F6FE0',
  yellow: '#C9971C',
  orange: '#D9731F',
  purple: '#7A55D1',
  slate: '#5A5E69',
  pink: '#B8327E',
  teal: '#1F9A9A',
  accent: '#2F6FE0',
  onColor: '#F2F2F4',
  backdrop: 'rgba(0,0,0,0.7)',
};

const light: Theme = {
  dark: false,
  bg: '#D5D7DC',
  panel: '#E3E4E8',
  panelHi: '#C9CBD1',
  border: '#B4B7BE',
  text: '#1B1C20',
  dim: '#464851',
  gray: '#6A6C75',
  green: '#1E8F4A',
  red: '#C7343E',
  blue: '#2459C4',
  yellow: '#A87C10',
  orange: '#C2631A',
  purple: '#6644BF',
  slate: '#4F535D',
  pink: '#A82A70',
  teal: '#178585',
  accent: '#2459C4',
  onColor: '#F2F2F4',
  backdrop: 'rgba(20,20,24,0.55)',
};

/** Tema atual: o escolhido em Ajustes → Aparência, ou o do celular. */
export function useTheme(): Theme {
  const { mode, accent } = useContext(ThemeModeContext);
  const system = useColorScheme();
  const scheme = mode === 'system' ? system : mode;
  return useMemo(() => {
    const base = scheme === 'light' ? light : dark;
    return { ...base, accent: base[accent satisfies Accent] };
  }, [scheme, accent]);
}

/** Limite de ampliação da fonte do sistema, para os textos não estourarem os botões. */
export const FONT_MAX = 1.15;

/** Espaçamentos padrão (para a tela "respirar" igual em todo lugar). */
export const SPACE = {
  /** Margem lateral das telas. */
  page: 20,
  /** Entre blocos de uma tela. */
  section: 24,
  /** Entre itens de um bloco. */
  item: 12,
  /** Altura da barra de abas flutuante + folga (as telas reservam esse espaço embaixo). */
  tabBar: 100,
} as const;
