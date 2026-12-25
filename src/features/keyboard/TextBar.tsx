import { useEffect, useRef, useState } from 'react';
import { Keyboard, Pressable, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { typeableOnPc } from '../../core/bluetooth/pcKeys';
import { useTv } from '../../state/TvProvider';
import { TextField, Txt } from '../../ui';
import { TvButton } from '../common/TvButton';
import { KEY } from '../../core/protocol/keycodes';

import { sleep } from '../../utils/sleep';

/**
 * Barra de texto que espelha na TV o que você digita no celular.
 * Como fazem os outros controles: letras novas vão pelo modo de texto da TV (que *insere*
 * no cursor), o que foi apagado vai como tecla Apagar, e o Enter é uma tecla separada.
 */
export function TextBar() {
  const t = useTheme();
  const { keyboard, closeKeyboard, sendText, sendKey, canControl, link, device } = useTv();
  const pc = device === 'pc';
  // A barra é recriada a cada abertura (key = keyboard.seq): começa com o que já está escrito na TV.
  const [text, setText] = useState(keyboard.initial);
  const sent = useRef(keyboard.initial); // o que a TV já tem no campo (pelo que enviamos)
  const latest = useRef(keyboard.initial); // o que está no campo agora (o Apagar repete enquanto segura)
  const queue = useRef<Promise<void>>(Promise.resolve());
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const connected = canControl;

  useEffect(() => () => timer.current && clearTimeout(timer.current), []);

  /** Leva a TV de `sent` até `target`: apaga o que mudou e insere o resto. Em fila, na ordem. */
  const sync = (value: string) => {
    const target = pc ? typeableOnPc(value) : value;
    queue.current = queue.current.then(async () => {
      const before = sent.current;
      let same = 0;
      while (same < before.length && same < target.length && before[same] === target[same]) same++;
      const dels = before.length - same;
      for (let i = 0; i < dels; i++) {
        sendKey(KEY.DEL);
        await sleep(35);
      }
      const add = target.slice(same);
      if (add) sendText(add);
      sent.current = target;
      if (dels || add) await sleep(60);
    });
    return queue.current;
  };

  const change = (v: string) => {
    latest.current = v;
    setText(v);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => sync(v), 120);
  };

  /** Envia o que ainda estiver pendente e espera terminar. */
  const flush = () => {
    if (timer.current) clearTimeout(timer.current);
    return sync(text);
  };

  const close = () => {
    flush();
    Keyboard.dismiss();
    closeKeyboard();
  };

  const enter = async () => {
    Keyboard.dismiss();
    closeKeyboard();
    await flush();
    await sleep(150);
    // Nesta TV o Enter comum só pula para o botão do microfone.
    // O Enter do teclado numérico costuma ser tratado como "pesquisar".
    sendKey(KEY.NUMPAD_ENTER);
  };

  /** PC: apaga a última letra do campo; com o campo vazio, manda a tecla Apagar de verdade. */
  const eraseOne = () => {
    if (timer.current) clearTimeout(timer.current);
    if (!latest.current) {
      queue.current = queue.current.then(() => sendKey(KEY.DEL));
      return;
    }
    latest.current = Array.from(latest.current).slice(0, -1).join('');
    setText(latest.current);
    sync(latest.current);
  };

  /** PC: Enter e continua escrevendo (a linha enviada já não é mais do campo). */
  const enterPc = async () => {
    if (timer.current) clearTimeout(timer.current);
    const line = latest.current;
    latest.current = '';
    setText('');
    await sync(line);
    sent.current = '';
    sendKey(KEY.ENTER);
  };

  const clearAll = () => {
    if (timer.current) clearTimeout(timer.current);
    latest.current = '';
    setText('');
    sync('');
  };

  return (
    <View
      style={{
        marginHorizontal: 12,
        marginBottom: 10,
        borderRadius: 26,
        backgroundColor: t.accent,
        padding: 12,
        gap: 10,
        elevation: 8,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        <View
          style={{
            width: 40,
            height: 40,
            borderRadius: 20,
            backgroundColor: 'rgba(255,255,255,0.2)',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <MaterialCommunityIcons name="keyboard-outline" size={24} color={t.onColor} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt style={{ color: t.onColor, fontSize: 20, fontWeight: '800' }}>
            {pc ? 'Escrevendo no PC' : 'Escrevendo na TV'}
          </Txt>
          <Txt style={{ color: t.onColor, fontSize: 14, opacity: 0.9 }}>
            {!connected
              ? pc
                ? 'PC desconectado'
                : 'TV desconectada'
              : pc
                ? 'Com ç e acentos (teclado ABNT2)'
                : link === 'bluetooth'
                  ? 'Pelo Bluetooth: acentos saem sem acento'
                  : 'O que você digitar aparece na TV'}
          </Txt>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Fechar teclado"
          onPress={close}
          hitSlop={8}
          style={({ pressed }) => ({
            flexDirection: 'row',
            alignItems: 'center',
            gap: 4,
            paddingHorizontal: 12,
            height: 40,
            borderRadius: 20,
            backgroundColor: pressed ? 'rgba(255,255,255,0.35)' : 'rgba(255,255,255,0.2)',
          })}
        >
          <Txt style={{ color: t.onColor, fontSize: 15, fontWeight: '800' }}>Fechar</Txt>
          <MaterialCommunityIcons name="close" size={20} color={t.onColor} />
        </Pressable>
      </View>
      <TextField
        value={text}
        onChangeText={change}
        autoFocus
        placeholder="Escreva aqui"
        autoCorrect={false}
        autoCapitalize="none"
        // Sem correção automática: o teclado do celular não fica "trocando" palavras, o que bagunçaria a TV.
        autoComplete="off"
        returnKeyType={pc ? 'send' : 'search'}
        onSubmitEditing={pc ? enterPc : enter}
        blurOnSubmit={false}
        style={{ borderRadius: 16, borderWidth: 0, fontSize: 20 }}
      />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        {pc ? (
          <>
            <TvButton
              flex={1}
              height={52}
              color={t.orange}
              icon="backspace-outline"
              label="Apagar"
              fontSize={16}
              repeat
              onPress={eraseOne}
            />
            <TvButton
              flex={1}
              height={52}
              color={t.green}
              icon="keyboard-return"
              label="Enter"
              fontSize={16}
              onPress={enterPc}
            />
          </>
        ) : (
          <>
            <TvButton
              flex={1}
              height={52}
              color={t.red}
              icon="eraser"
              label="Apagar tudo"
              fontSize={16}
              onPress={clearAll}
            />
            <TvButton
              flex={1}
              height={52}
              color={t.green}
              icon="magnify"
              label="Buscar"
              fontSize={16}
              onPress={enter}
            />
          </>
        )}
      </View>
    </View>
  );
}
