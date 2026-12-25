import { View } from 'react-native';

/** Bolinha verde: este aparelho está conectado agora. */
export function OnlineDot() {
  return (
    <View accessibilityLabel="Conectado" style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: '#6FE39B' }} />
  );
}
