import { useEffect } from 'react';
import { BackHandler, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { PcBoard } from './PcBoard';

/** Mouse, com o celular em pé (embaixo do topo e da escolha TV | PC). */
export function PcMouseScreen({ onKeyboard }: { onKeyboard: () => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flex: 1,
        width: '100%',
        maxWidth: 560,
        alignSelf: 'center',
        paddingHorizontal: 18,
        paddingBottom: Math.max(insets.bottom, 8) + 10,
      }}
    >
      <PcBoard mode="mouse" onMode={(m) => m === 'keyboard' && onKeyboard()} />
    </View>
  );
}

/** Teclado com o mouse no meio, em tela cheia e com o celular deitado. */
export function PcKeyboardScreen({ onMouse }: { onMouse: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();

  // Deita ao abrir e volta a ficar em pé ao fechar.
  useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {});
    return () => {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
    };
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onMouse();
      return true;
    });
    return () => sub.remove();
  }, [onMouse]);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: t.bg,
        paddingTop: Math.max(insets.top, 10),
        paddingBottom: Math.max(insets.bottom, 10),
        paddingLeft: Math.max(insets.left, 14),
        paddingRight: Math.max(insets.right, 14),
      }}
    >
      <StatusBar hidden />
      <PcBoard mode="keyboard" onMode={(m) => m === 'mouse' && onMouse()} />
    </View>
  );
}
