import { View } from 'react-native';
import { useTheme } from '../../theme';
import { useContentWidth } from '../../ui';
import type { IconName } from '../../ui';
import { useTv } from '../../state/TvProvider';
import { KEY } from '../../core/protocol/keycodes';
import { TvButton } from '../common/TvButton';

/**
 * Cruz de navegação: setas azuis e OK verde no meio.
 * Nos cantos, botões coloridos (cada um com uma cor só dele): Mudo, Início, Voltar e Ajustes da TV.
 */
export function DPad() {
  const t = useTheme();
  const { sendKey, volume } = useTv();
  const content = useContentWidth();
  const gap = 12;
  const pad = Math.min(content, 360);
  // Arredonda para baixo: com frações, a soma das 3 colunas podia passar da largura e quebrar a grade.
  const cell = Math.floor((pad - gap * 2) / 3);
  const arrow = { width: cell, height: cell, color: t.accent, iconSize: cell * 0.7, repeat: true } as const;
  const row = { flexDirection: 'row', gap } as const;

  // Três linhas fixas (em vez de quebra automática), para a cruz nunca se desmontar.
  return (
    <View style={{ alignSelf: 'center', gap }}>
      <View style={row}>
        <Corner
          size={cell}
          color={t.yellow}
          litColor={t.red}
          lit={volume?.muted}
          icon={volume?.muted ? 'volume-off' : 'volume-mute'}
          label={volume?.muted ? 'Sem som' : 'Mudo'}
          onPress={() => sendKey(KEY.MUTE)}
        />
        <TvButton {...arrow} icon="chevron-up" onPress={() => sendKey(KEY.UP)} a11y="Cima" />
        <Corner size={cell} color={t.purple} icon="home" label="Início" onPress={() => sendKey(KEY.HOME)} />
      </View>
      <View style={row}>
        <TvButton {...arrow} icon="chevron-left" onPress={() => sendKey(KEY.LEFT)} a11y="Esquerda" />
        <TvButton
          width={cell}
          height={cell}
          color={t.green}
          label="OK"
          fontSize={cell * 0.32}
          onPress={() => sendKey(KEY.OK)}
        />
        <TvButton {...arrow} icon="chevron-right" onPress={() => sendKey(KEY.RIGHT)} a11y="Direita" />
      </View>
      <View style={row}>
        <Corner size={cell} color={t.orange} icon="arrow-left" label="Voltar" onPress={() => sendKey(KEY.BACK)} />
        <TvButton {...arrow} icon="chevron-down" onPress={() => sendKey(KEY.DOWN)} a11y="Baixo" />
        <Corner
          size={cell}
          color={t.slate}
          icon="cog"
          label="Ajustes"
          onPress={() => sendKey(KEY.SETTINGS)}
          a11y="Configurações da TV"
        />
      </View>
    </View>
  );
}

/** Botão de canto: um pouco menor que as setas, colorido, com ícone e nome. */
function Corner({
  size,
  color,
  litColor,
  lit,
  icon,
  label,
  onPress,
  a11y,
}: {
  size: number;
  color: string;
  litColor?: string;
  lit?: boolean;
  icon: IconName;
  label: string;
  onPress: () => void;
  a11y?: string;
}) {
  const inner = size * 0.84;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <TvButton
        width={inner}
        height={inner}
        color={color}
        litColor={litColor}
        lit={lit}
        stacked
        icon={icon}
        iconSize={inner * 0.36}
        label={label}
        fontSize={Math.min(15, inner * 0.16)}
        onPress={onPress}
        a11y={a11y ?? label}
      />
    </View>
  );
}
