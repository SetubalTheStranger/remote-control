import { Children, ReactNode } from 'react';
import { View } from 'react-native';

/** Grade com N itens por linha, todos do mesmo tamanho e em ordem (esquerda → direita). */
export function Grid({ cols, gap = 12, children }: { cols: number; gap?: number; children: ReactNode }) {
  const items = Children.toArray(children);
  const rows: ReactNode[][] = [];
  for (let i = 0; i < items.length; i += cols) rows.push(items.slice(i, i + cols));
  return (
    <View style={{ gap }}>
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row', gap }}>
          {row.map((item, c) => (
            <View key={c} style={{ flex: 1 }}>
              {item}
            </View>
          ))}
          {Array.from({ length: cols - row.length }, (_, k) => (
            <View key={`vazio-${k}`} style={{ flex: 1 }} />
          ))}
        </View>
      ))}
    </View>
  );
}
