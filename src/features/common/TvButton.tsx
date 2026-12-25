import { Button, ButtonProps } from '../../ui';
import { useTv } from '../../state/TvProvider';

type Props = Omit<ButtonProps, 'disabled'> & {
  /** Funciona mesmo sem TV conectada (ex.: abrir menu, teclado, configurações). */
  always?: boolean;
};

/** Botão de controle da TV: fica apagado enquanto não há conexão (nem Wi-Fi nem Bluetooth). */
export function TvButton({ always, ...props }: Props) {
  const { canControl } = useTv();
  return <Button {...props} disabled={!always && !canControl} />;
}
