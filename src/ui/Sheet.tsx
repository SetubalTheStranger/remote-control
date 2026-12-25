import { ReactNode, useEffect } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  useWindowDimensions,
  View,
  useAnimatedValue,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../theme';
import { Txt } from './Txt';

type Props = {
  visible: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  /** Altura fixa como fração da tela (ex.: 0.82). Sem isso, a altura acompanha o conteúdo. */
  height?: number;
  /** Mostra o "X" no canto. */
  closeButton?: boolean;
  /** Rodapé fixo (botões). */
  footer?: ReactNode;
  children: ReactNode;
};

/** Painel que sobe de baixo (menu, edição, escolha de atalho), com fundo escurecido que fecha ao tocar. */
export function Sheet({ visible, onClose, title, subtitle, height, closeButton, footer, children }: Props) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { height: screen } = useWindowDimensions();
  const slide = useAnimatedValue(0);

  useEffect(() => {
    if (!visible) return;
    slide.setValue(0);
    Animated.spring(slide, { toValue: 1, useNativeDriver: true, speed: 16, bounciness: 4 }).start();
  }, [visible, slide]);

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1, backgroundColor: t.backdrop, justifyContent: 'flex-end' }}
      >
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Fechar" />
        <Animated.View
          style={{
            height: height ? screen * height : undefined,
            maxHeight: '92%',
            backgroundColor: t.panel,
            borderTopLeftRadius: 28,
            borderTopRightRadius: 28,
            borderWidth: 1,
            borderColor: t.border,
            paddingHorizontal: 20,
            paddingBottom: insets.bottom + 16,
            transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [screen * 0.4, 0] }) }],
          }}
        >
          <View style={{ alignItems: 'center', paddingVertical: 10 }}>
            <View style={{ width: 48, height: 5, borderRadius: 3, backgroundColor: t.border }} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: subtitle ? 4 : 14 }}>
            <Txt style={{ flex: 1, fontSize: 23, fontWeight: '800' }}>{title}</Txt>
            {closeButton ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Fechar"
                onPress={onClose}
                hitSlop={10}
                style={{
                  width: 46,
                  height: 46,
                  borderRadius: 23,
                  backgroundColor: t.panelHi,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: t.border,
                }}
              >
                <MaterialCommunityIcons name="close" size={26} color={t.text} />
              </Pressable>
            ) : null}
          </View>
          {subtitle ? <Txt style={{ color: t.dim, fontSize: 16, marginBottom: 14 }}>{subtitle}</Txt> : null}
          <View style={{ flexShrink: 1, flexGrow: height ? 1 : 0 }}>{children}</View>
          {footer ? <View style={{ marginTop: 14 }}>{footer}</View> : null}
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
