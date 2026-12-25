import { View } from 'react-native';
import { Screen, Section } from '../../ui';
import { NumberPad } from './NumberPad';
import { ChannelsPanel } from './ChannelsPanel';

/** Aba Canais: digitar o número direto e os canais salvos. */
export function ChannelsScreen() {
  return (
    <Screen>
      <View>
        <Section icon="dialpad" hint="Digite o número e toque em OK. Funciona com a TV já na TV ao vivo.">
          Digitar canal
        </Section>
        <NumberPad />
      </View>
      <ChannelsPanel />
    </Screen>
  );
}
