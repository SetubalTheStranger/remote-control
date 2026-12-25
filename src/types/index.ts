export type SavedTv = { id: string; name: string; host: string };
export type Channel = { id: string; name: string; number: string; brand?: string };
export type AppShortcut = { id: string; name: string; link: string; brand?: string };
/** O que o app está controlando agora. */
export type Device = 'tv' | 'pc';
/** deviceName = como este celular aparece para a TV (cada celular com o seu). */
/** Por onde mandar os comandos: automático (Wi-Fi e, sem ele, Bluetooth), só Wi-Fi ou só Bluetooth. */
export type LinkMode = 'auto' | 'wifi' | 'bluetooth';
export type Prefs = {
  volumeKeys: boolean;
  deviceName: string;
  linkMode?: LinkMode;
  /** Nome da pessoa (perfil em Ajustes). */
  userName?: string;
};
/** Atalho fixo da tela inicial: um canal ou um app (ou vazio). */
export type Slot = { kind: 'channel' | 'app'; id: string } | null;
