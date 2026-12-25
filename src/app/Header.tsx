import { useEffect } from 'react';
import { Animated, Pressable, View, useAnimatedValue } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { shade, useTheme } from '../theme';
import { useTv } from '../state/TvProvider';
import { Txt } from '../ui';
import type { IconName } from '../ui';
import { TvButton } from '../features/common/TvButton';
import { KEY } from '../core/protocol/keycodes';
import { LinkInfo, useConnectionStatus, useToneColor } from '../features/connection/useConnectionStatus';

/**
 * Topo: cartão grande com a situação da conexão (título + TV) e, embaixo, o Wi-Fi e o Bluetooth
 * lado a lado. Tocar abre a tela de Conexão. À direita, o botão de desligar a TV.
 */
export function Header({ onOpenConnection }: { onOpenConnection: () => void }) {
  const t = useTheme();
  const { sendKey, link, device, showNotice } = useTv();
  const pc = device === 'pc';
  const power = () => sendKey(KEY.POWER);
  const { wifi, bt, overall } = useConnectionStatus();
  const busy = !link && ((!pc && wifi.tone === 'busy') || bt.tone === 'busy');
  const pulse = useAnimatedValue(1);

  // Pisca devagar enquanto conecta.
  useEffect(() => {
    if (!busy) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.7, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [busy, pulse]);

  return (
    <View style={{ flexDirection: 'row', gap: 12, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 14 }}>
      <Animated.View style={{ flex: 1, opacity: pulse }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${overall.title}. ${overall.sub}. ${pc ? '' : `Wi-Fi: ${wifi.short}. `}Bluetooth: ${bt.short}. Toque para ver a conexão`}
          onPress={onOpenConnection}
          style={({ pressed }) => ({
            backgroundColor: overall.color,
            borderRadius: 24,
            padding: 14,
            gap: 12,
            borderBottomWidth: pressed ? 0 : 4,
            borderBottomColor: shade(overall.color, -0.32),
            marginTop: pressed ? 4 : 0,
          })}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: 'rgba(255,255,255,0.2)',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <MaterialCommunityIcons name={overall.icon} size={24} color={t.onColor} />
            </View>
            <View style={{ flex: 1 }}>
              <Txt
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.7}
                style={{ color: t.onColor, fontSize: 20, fontWeight: '800' }}
              >
                {overall.title}
              </Txt>
              <Txt numberOfLines={1} style={{ color: t.onColor, fontSize: 14, opacity: 0.92 }}>
                {overall.sub}
              </Txt>
            </View>
            <MaterialCommunityIcons name="chevron-right" size={26} color={t.onColor} />
          </View>
          {pc ? null : (
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Chip icon="wifi" label="Wi-Fi" info={wifi} active={link === 'wifi'} />
              <Chip icon="bluetooth" label="Bluetooth" info={bt} active={link === 'bluetooth'} />
            </View>
          )}
        </Pressable>
      </Animated.View>
      <TvButton
        width={64}
        stretch
        color={t.red}
        icon="power"
        iconSize={30}
        // No PC, só segurando: um toque sem querer poderia desligar o computador.
        onPress={pc ? () => showNotice('Segure para desligar ou suspender o PC') : power}
        onLongPress={pc ? power : undefined}
        a11y={pc ? 'Desligar o PC (segure)' : 'Desligar a TV'}
      />
    </View>
  );
}

/** Pílula com a situação de um caminho (Wi-Fi ou Bluetooth). */
function Chip({ icon, label, info, active }: { icon: IconName; label: string; info: LinkInfo; active: boolean }) {
  const t = useTheme();
  const toneColor = useToneColor();
  return (
    <View
      style={{
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        paddingHorizontal: 10,
        paddingVertical: 8,
        borderRadius: 14,
        backgroundColor: active ? 'rgba(255,255,255,0.32)' : 'rgba(0,0,0,0.18)',
      }}
    >
      <MaterialCommunityIcons name={icon} size={18} color={t.onColor} />
      <View style={{ flex: 1 }}>
        <Txt numberOfLines={1} style={{ color: t.onColor, fontSize: 11, opacity: 0.85, fontWeight: '700' }}>
          {label}
        </Txt>
        <Txt numberOfLines={1} adjustsFontSizeToFit style={{ color: t.onColor, fontSize: 14, fontWeight: '800' }}>
          {info.short}
        </Txt>
      </View>
      <View
        style={{
          width: 10,
          height: 10,
          borderRadius: 5,
          backgroundColor: toneColor(info.tone),
          borderWidth: 1.5,
          borderColor: t.onColor,
        }}
      />
    </View>
  );
}
