import { useTheme } from '../../theme';
import { Row } from '../../ui';
import { useTv } from '../../state/TvProvider';
import { KEY } from '../../core/protocol/keycodes';
import { TvButton } from '../common/TvButton';

/** Controles de vídeo: voltar, tocar/pausar, avançar. */
export function MediaControls() {
  const t = useTheme();
  const { sendKey } = useTv();
  return (
    <Row gap={12}>
      <TvButton
        flex={1}
        height={60}
        color={t.panelHi}
        icon="rewind"
        iconSize={32}
        onPress={() => sendKey(KEY.REWIND)}
        a11y="Voltar o vídeo"
      />
      <TvButton
        flex={1.3}
        height={60}
        color={t.panelHi}
        icon="play-pause"
        iconSize={36}
        onPress={() => sendKey(KEY.PLAY_PAUSE)}
        a11y="Tocar ou pausar"
      />
      <TvButton
        flex={1}
        height={60}
        color={t.panelHi}
        icon="fast-forward"
        iconSize={32}
        onPress={() => sendKey(KEY.FORWARD)}
        a11y="Avançar o vídeo"
      />
    </Row>
  );
}
