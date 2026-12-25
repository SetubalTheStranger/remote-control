import { Platform } from 'react-native';

/** Modelo do celular (ex.: "moto g54"), para o nome padrão. */
export function phoneModel(): string {
  const c: any = Platform.constants;
  return String(c?.Model || c?.Brand || 'Android').trim();
}

/** Nome padrão: único por celular, para a TV não confundir dois celulares. */
export function defaultDeviceName(): string {
  const tag = Math.random().toString(16).slice(2, 6).toUpperCase();
  return `Controle – ${phoneModel()} ${tag}`.slice(0, 60);
}
