/** Move o item `id` uma posição para trás (-1) ou para frente (+1). Devolve a mesma lista se não der. */
export function moveItem<T extends { id: string }>(list: T[], id: string, delta: number): T[] {
  const i = list.findIndex((x) => x.id === id);
  const j = i + delta;
  if (i < 0 || j < 0 || j >= list.length) return list;
  const copy = [...list];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}

/** Substitui o item com o mesmo id, ou acrescenta no fim se for novo. */
export function upsert<T extends { id: string }>(list: T[], item: T): T[] {
  return list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];
}

/** Id simples para itens criados pelo usuário. */
export const newId = () => String(Date.now());
