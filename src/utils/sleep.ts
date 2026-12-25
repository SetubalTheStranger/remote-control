/** Espera `ms` milissegundos. */
export const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
