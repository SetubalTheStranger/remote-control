// Códigos de tecla do Android (KeyEvent.KEYCODE_*) usados no protocolo Android TV Remote.
export const KEY = {
  BACK: 4,
  HOME: 3,
  UP: 19,
  DOWN: 20,
  LEFT: 21,
  RIGHT: 22,
  OK: 23,
  D0: 7, // D0..D9 = 7..16
  VOL_UP: 24,
  VOL_DOWN: 25,
  POWER: 26,
  SEARCH: 84,
  MENU: 82,
  ENTER: 66,
  DEL: 67,
  PERIOD: 56,
  SHIFT: 59,
  MUTE: 164,
  CH_UP: 166,
  CH_DOWN: 167,
  TV: 170,
  PLAY_PAUSE: 85,
  REWIND: 89,
  FORWARD: 90,
  SETTINGS: 176,
  APP_SWITCH: 187,
  NUMPAD_ENTER: 160,
} as const;

/** Direção do toque: segurar (início/fim) ou toque curto. */
export const DIR = { START_LONG: 1, END_LONG: 2, SHORT: 3 } as const;
