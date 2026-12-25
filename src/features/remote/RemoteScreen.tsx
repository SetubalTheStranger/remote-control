import { View } from 'react-native';
import { Row, Screen, Section } from '../../ui';
import { useTheme } from '../../theme';
import { useTv } from '../../state/TvProvider';
import { KEY } from '../../core/protocol/keycodes';
import { TopActions } from './TopActions';
import { DPad } from './DPad';
import { Rocker } from './Rocker';
import { MediaControls } from './MediaControls';
import { NumberPad } from '../channels/NumberPad';
import { ShortcutsBar } from './ShortcutsBar';
import { useTuning } from './useTuning';

/** Aba Controle: TV ao vivo, cruz de navegação, volume e canal, vídeo e atalhos. */
export function RemoteScreen() {
  const t = useTheme();
  const { sendKey, volume } = useTv();
  const { tuning, tune, step, last } = useTuning();

  return (
    <Screen>
      <TopActions />
      <DPad />
      <Row gap={12} style={{ alignItems: 'stretch' }}>
        <Rocker
          title="Volume"
          value={volume ? String(volume.level) : '–'}
          repeat
          up={{ icon: 'plus', color: t.green, onPress: () => sendKey(KEY.VOL_UP), a11y: 'Aumentar volume' }}
          down={{ icon: 'minus', color: t.red, onPress: () => sendKey(KEY.VOL_DOWN), a11y: 'Diminuir volume' }}
        />
        <Rocker
          title="Canal"
          value={tuning ? 'Trocando…' : (last?.name ?? '–')}
          up={{ icon: 'chevron-up', onPress: () => step(1), a11y: 'Próximo canal' }}
          down={{ icon: 'chevron-down', onPress: () => step(-1), a11y: 'Canal anterior' }}
        />
      </Row>
      <View>
        <Section icon="dialpad">Números</Section>
        <NumberPad />
      </View>
      <MediaControls />
      <ShortcutsBar tuning={tuning} onTune={tune} />
    </Screen>
  );
}
