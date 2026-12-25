import { useEffect } from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../theme';
import { PcBoard } from './PcBoard';

/** Modo PC: celular deitado, tela cheia, com duas páginas (mouse e teclado). */
export function PcScreen({ onOpenConnection }: { onOpenConnection: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();

  // Deita ao abrir e volta a ficar em pé ao fechar.
  useEffect(() => {
    ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.LANDSCAPE).catch(() => {});
    return () => {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP).catch(() => {});
    };
  }, []);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: t.bg,
        paddingTop: Math.max(insets.top, 4),
        paddingBottom: Math.max(insets.bottom, 4),
        paddingLeft: Math.max(insets.left, 6),
        paddingRight: Math.max(insets.right, 6),
      }}
    >
      <StatusBar hidden />
      <PcBoard onOpenConnection={onOpenConnection} />
    </View>
  );
}
