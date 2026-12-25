import { useTheme } from '../../theme';
import { Card, Grid } from '../../ui';
import { useTv } from '../../state/TvProvider';
import { KEY } from '../../core/protocol/keycodes';
import { TvButton } from '../common/TvButton';

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'OK'];

/** Teclado numérico estilo telefone para digitar o canal direto na TV. */
export function NumberPad() {
  const t = useTheme();
  const { sendKey } = useTv();
  const codeOf = (k: string) => (k === 'OK' ? KEY.ENTER : k === '.' ? KEY.PERIOD : KEY.D0 + Number(k));
  return (
    <Card>
      <Grid cols={3} gap={10}>
        {KEYS.map((k) => (
          <TvButton
            key={k}
            height={62}
            label={k}
            fontSize={k === 'OK' ? 20 : 26}
            color={k === 'OK' ? t.green : undefined}
            onPress={() => sendKey(codeOf(k))}
            a11y={k === 'OK' ? 'Confirmar canal' : k === '.' ? 'Ponto' : `Número ${k}`}
          />
        ))}
      </Grid>
    </Card>
  );
}
