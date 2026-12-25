import { View } from 'react-native';
import { useTheme } from '../../theme';
import { Row, Screen, Section, useContentWidth } from '../../ui';
import type { IconName } from '../../ui';
import { useTv } from '../../state/TvProvider';
import { PC } from '../../core/bluetooth/pcKeys';
import type { HidKey } from '../../core/bluetooth/hidKeys';
import { TvButton } from '../common/TvButton';
import { Rocker } from '../remote/Rocker';

/** Aba Controle no modo PC: o celular é um teclado Bluetooth (Windows ou Linux). */
export function PcScreen() {
  const t = useTheme();
  const { bluetooth, openKeyboard, showNotice } = useTv();
  const press = (key: HidKey) => () => {
    bluetooth.sendHid(key);
  };
  const media = { flex: 1, height: 60, color: t.panelHi, iconSize: 32 } as const;
  const shortcut = { flex: 1, height: 72, stacked: true, iconSize: 26, fontSize: 13 } as const;

  return (
    <Screen>
      <Row gap={12}>
        <TvButton
          flex={1}
          height={72}
          color={t.pink}
          icon="apps"
          label="Menu do PC"
          fontSize={18}
          iconSize={28}
          onPress={press(PC.MENU)}
        />
        <TvButton
          width={104}
          height={72}
          stacked
          icon="keyboard-outline"
          iconSize={28}
          label="Teclado"
          fontSize={14}
          onPress={() => openKeyboard('')}
          a11y="Abrir teclado"
        />
      </Row>

      <PcPad press={press} />

      <Row gap={12} style={{ alignItems: 'stretch' }}>
        <Rocker
          title="Som do PC"
          value="Volume"
          repeat
          up={{ icon: 'plus', color: t.green, onPress: press(PC.VOL_UP), a11y: 'Aumentar volume' }}
          down={{ icon: 'minus', color: t.red, onPress: press(PC.VOL_DOWN), a11y: 'Diminuir volume' }}
        />
        <Rocker
          title="Rolar"
          value="Página"
          repeat
          up={{ icon: 'chevron-up', onPress: press(PC.PAGE_UP), a11y: 'Subir a página' }}
          down={{ icon: 'chevron-down', onPress: press(PC.PAGE_DOWN), a11y: 'Descer a página' }}
        />
      </Row>

      <View>
        <Section icon="play-circle-outline">Vídeo</Section>
        <Row gap={12}>
          <TvButton {...media} icon="rewind" onPress={press(PC.LEFT)} a11y="Voltar o vídeo" />
          <TvButton {...media} icon="play-pause" onPress={press(PC.PLAY_PAUSE)} a11y="Tocar ou pausar" />
          <TvButton {...media} icon="fast-forward" onPress={press(PC.RIGHT)} a11y="Avançar o vídeo" />
          <TvButton
            {...media}
            icon="arrow-expand-all"
            iconSize={26}
            onPress={press(PC.VIDEO_FULLSCREEN)}
            a11y="Vídeo em tela cheia (tecla F)"
          />
        </Row>
      </View>

      <View>
        <Section icon="lightning-bolt-outline">Atalhos</Section>
        <Row gap={10}>
          <TvButton {...shortcut} icon="window-restore" label="Alt+Tab" onPress={press(PC.ALT_TAB)} />
          <TvButton {...shortcut} icon="keyboard-tab" label="Tab" onPress={press(PC.TAB)} />
          <TvButton {...shortcut} icon="backspace-outline" label="Apagar" repeat onPress={press(PC.BACKSPACE)} />
          <TvButton
            {...shortcut}
            icon="window-close"
            label="Fechar"
            // Só segurando, para não fechar a janela sem querer.
            onPress={() => showNotice('Segure para fechar a janela')}
            onLongPress={press(PC.CLOSE_WINDOW)}
            a11y="Fechar a janela (segure)"
          />
        </Row>
      </View>
    </Screen>
  );
}

/** Setas e OK, no mesmo formato da cruz da TV. */
function PcPad({ press }: { press: (key: HidKey) => () => void }) {
  const t = useTheme();
  const gap = 12;
  const cell = Math.floor((Math.min(useContentWidth(), 360) - gap * 2) / 3);
  const inner = cell * 0.84;
  const row = { flexDirection: 'row', gap } as const;

  const arrow = (icon: IconName, key: HidKey, a11y: string) => (
    <TvButton
      width={cell}
      height={cell}
      color={t.accent}
      icon={icon}
      iconSize={cell * 0.7}
      repeat
      onPress={press(key)}
      a11y={a11y}
    />
  );
  const corner = (icon: IconName, key: HidKey, label: string, color: string) => (
    <View style={{ width: cell, height: cell, alignItems: 'center', justifyContent: 'center' }}>
      <TvButton
        width={inner}
        height={inner}
        color={color}
        stacked
        icon={icon}
        iconSize={inner * 0.36}
        label={label}
        fontSize={Math.min(15, inner * 0.16)}
        onPress={press(key)}
      />
    </View>
  );

  return (
    <View style={{ alignSelf: 'center', gap }}>
      <View style={row}>
        {corner('volume-mute', PC.MUTE, 'Mudo', t.yellow)}
        {arrow('chevron-up', PC.UP, 'Cima')}
        {corner('monitor', PC.DESKTOP, 'Desktop', t.purple)}
      </View>
      <View style={row}>
        {arrow('chevron-left', PC.LEFT, 'Esquerda')}
        <TvButton
          width={cell}
          height={cell}
          color={t.green}
          label="OK"
          fontSize={cell * 0.32}
          onPress={press(PC.ENTER)}
        />
        {arrow('chevron-right', PC.RIGHT, 'Direita')}
      </View>
      <View style={row}>
        {corner('keyboard-esc', PC.ESC, 'Esc', t.orange)}
        {arrow('chevron-down', PC.DOWN, 'Baixo')}
        {corner('fullscreen', PC.FULLSCREEN, 'Tela cheia', t.slate)}
      </View>
    </View>
  );
}
