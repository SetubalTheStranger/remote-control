import { Button, ButtonProps } from '../../ui';
import { useTv } from '../../state/TvProvider';

type Props = Omit<ButtonProps, 'disabled'> & {
  /** Funciona mesmo sem TV conectada (ex.: abrir menu, teclado, configurações). */
  always?: boolean;
};

/**
 * Botão de controle da TV: fica apagado enquanto não há conexão (nem Wi-Fi nem Bluetooth).
 * Se o Bluetooth está com o PC, o primeiro toque traz ele de volta para a TV.
 */
export function TvButton({ always, ...props }: Props) {
  const { canControl, wake } = useTv();
  if (!always && wake) return <Button {...props} onPress={wake} onLongPress={undefined} repeat={false} />;
  return <Button {...props} disabled={!always && !canControl} />;
}
