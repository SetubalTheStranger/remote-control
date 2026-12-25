import { useTheme } from '../../theme';
import type { IconName } from '../../ui';
import { useTv } from '../../state/TvProvider';
import { friendlyError } from '../../core/tv/errors';

/** Situação resumida de um caminho (Wi-Fi ou Bluetooth). */
export type Tone = 'ok' | 'busy' | 'warn' | 'off';
export type LinkInfo = {
  /** Curto, para o topo: "Conectado", "Dados móveis"… */
  short: string;
  /** Frase explicando o que está acontecendo e o que fazer. */
  detail: string;
  tone: Tone;
};

type Overall = { title: string; sub: string; color: string; icon: IconName };

/**
 * Junta o estado do Wi-Fi e do Bluetooth num texto só, usado pelo topo e pela tela de Conexão.
 * Fica tudo aqui para as duas telas dizerem sempre a mesma coisa.
 */
export function useConnectionStatus() {
  const t = useTheme();
  const { state, activeTv, netProblem, fails, lastError, link, bluetooth: bt, device, wake } = useTv();
  const pc = device === 'pc';
  const the = pc ? 'o PC' : 'a TV';

  // ---- Wi-Fi ----
  const stuck = !netProblem && state === 'connecting' && fails >= 3;
  const wifi: LinkInfo =
    state === 'connected'
      ? { short: 'Conectado', detail: `Conectado à ${activeTv?.name ?? 'TV'}.`, tone: 'ok' }
      : netProblem === 'off'
        ? { short: 'Desligado', detail: 'O Wi-Fi do celular está desligado.', tone: 'off' }
        : netProblem === 'cellular'
          ? { short: 'Dados móveis', detail: 'Você está nos dados móveis. Conecte no Wi-Fi de casa.', tone: 'warn' }
          : netProblem === 'otherWifi'
            ? { short: 'Outra rede', detail: 'O celular está em outro Wi-Fi. Use o mesmo da TV.', tone: 'warn' }
            : !activeTv
              ? { short: 'Sem TV', detail: 'Nenhuma TV pareada pelo Wi-Fi ainda.', tone: 'off' }
              : stuck
                ? {
                    short: 'Não conecta',
                    detail: lastError ? friendlyError(lastError) : 'A TV não respondeu. Tente parear de novo.',
                    tone: 'warn',
                  }
                : state === 'connecting'
                  ? { short: 'Conectando…', detail: `Conectando à ${activeTv.name}…`, tone: 'busy' }
                  : { short: 'Desconectado', detail: 'Toque na TV abaixo para conectar.', tone: 'off' };

  // ---- Bluetooth ----
  const s = bt.status;
  const btInfo: LinkInfo = !bt.available
    ? { short: 'Indisponível', detail: 'O Bluetooth precisa do app atualizado (build novo).', tone: 'off' }
    : bt.connected
      ? { short: 'Conectado', detail: `Conectado: ${bt.saved.name ?? (pc ? 'PC' : 'TV')}.`, tone: 'ok' }
      : s === 'bluetooth_off'
        ? { short: 'Desligado', detail: 'O Bluetooth do celular está desligado.', tone: 'off' }
        : s === 'no_permission'
          ? { short: 'Sem permissão', detail: 'Falta a permissão “Dispositivos próximos”.', tone: 'warn' }
          : s === 'unsupported' || s === 'unsupported_android' || s === 'no_bluetooth'
            ? { short: 'Sem suporte', detail: 'Este celular não permite virar controle Bluetooth.', tone: 'off' }
            : !bt.saved.address
              ? { short: pc ? 'Escolha o PC' : 'Escolha a TV', detail: `Escolha ${the} na lista abaixo.`, tone: 'warn' }
              : bt.idle
                ? {
                    short: 'Em espera',
                    detail: `O Bluetooth está com ${pc ? 'a TV' : 'o PC'}. Toque em “Usar agora” para trocar.`,
                    tone: 'off',
                  }
                : {
                    short: 'Conectando…',
                    detail: `Procurando ${bt.saved.name ?? the}… Precisa estar ligad${pc ? 'o' : 'a'} e por perto.`,
                    tone: 'busy',
                  };

  // ---- Resumo (topo) ----
  const wifiDown = netProblem === 'off' || netProblem === 'cellular';
  const btDown = btInfo.tone === 'off' || btInfo.tone === 'warn';
  const pcOverall: Overall = bt.connected
    ? { title: 'PC conectado', sub: bt.saved.name ?? 'Bluetooth', color: t.blue, icon: 'laptop' }
    : wake
      ? { title: 'PC desconectado', sub: 'Toque no touchpad para usar', color: t.slate, icon: 'laptop' }
      : btInfo.tone === 'busy'
        ? { title: 'Conectando ao PC…', sub: bt.saved.name ?? 'Bluetooth', color: t.yellow, icon: 'progress-clock' }
        : { title: 'PC sem conexão', sub: btInfo.detail, color: t.orange, icon: 'link-variant-off' };
  const tvOverall: Overall =
    link === 'wifi'
      ? { title: 'Conectado pelo Wi-Fi', sub: activeTv?.name ?? 'TV', color: t.green, icon: 'wifi' }
      : link === 'bluetooth'
        ? { title: 'Conectado pelo Bluetooth', sub: bt.saved.name ?? 'TV', color: t.blue, icon: 'bluetooth' }
        : wifiDown && s === 'bluetooth_off'
          ? { title: 'Sem conexão', sub: 'Ligue o Wi-Fi ou o Bluetooth', color: t.orange, icon: 'link-variant-off' }
          : wake
            ? { title: 'Sem conexão', sub: 'Aperte um botão', color: t.slate, icon: 'television' }
            : wifi.tone === 'busy' || btInfo.tone === 'busy'
              ? { title: 'Conectando…', sub: 'Toque para ver os detalhes', color: t.yellow, icon: 'progress-clock' }
              : wifiDown && btDown
                ? { title: 'Sem conexão', sub: btInfo.detail, color: t.orange, icon: 'link-variant-off' }
                : { title: 'Sem conexão', sub: 'Toque para conectar', color: t.gray, icon: 'link-variant-off' };

  return { wifi, bt: btInfo, overall: pc ? pcOverall : tvOverall, stuck };
}

/** Cor de cada situação. */
export function useToneColor() {
  const t = useTheme();
  return (tone: Tone) => (tone === 'ok' ? t.green : tone === 'busy' ? t.yellow : tone === 'warn' ? t.orange : t.gray);
}
