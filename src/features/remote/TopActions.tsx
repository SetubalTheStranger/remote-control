import { useTheme } from '../../theme';
import { Row } from '../../ui';
import { useTv } from '../../state/TvProvider';
import { KEY } from '../../core/protocol/keycodes';
import { TvButton } from '../common/TvButton';

/** Linha de cima: TV ao vivo (grande) e Teclado. */
export function TopActions() {
  const t = useTheme();
  const { sendKey, openKeyboard } = useTv();
  return (
    <Row gap={12}>
      <TvButton
        flex={1}
        height={72}
        color={t.pink}
        icon="television-classic"
        label="TV ao vivo"
        fontSize={19}
        iconSize={30}
        onPress={() => sendKey(KEY.TV)}
      />
      <TvButton
        width={104}
        height={72}
        stacked
        icon="keyboard-outline"
        iconSize={28}
        label="Teclado"
        fontSize={14}
        always
        onPress={() => openKeyboard('')}
        a11y="Abrir teclado"
      />
    </Row>
  );
}
