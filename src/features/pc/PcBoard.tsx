import { memo, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, GestureResponderEvent, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { shade, useTheme } from '../../theme';
import type { Theme } from '../../theme/theme';
import { Txt } from '../../ui';
import { useTv } from '../../state/TvProvider';
import { MOD } from '../../core/bluetooth/pcKeys';
import { keyboardLayout, mouseLayout, type Zone, type ZoneColor } from './layout';
import { TouchEngine, type BoardView } from './TouchEngine';

export type PcMode = 'mouse' | 'keyboard';

/**
 * Superfície do modo PC (mouse em pé ou teclado deitado). É UM componente só recebendo todos os
 * toques; as teclas são apenas desenho. Quem decide o que cada dedo faz é o `TouchEngine`.
 */
export function PcBoard({ mode, onMode }: { mode: PcMode; onMode: (m: PcMode) => void }) {
  const t = useTheme();
  const { bluetooth, canControl, showNotice } = useTv();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [symbols, setSymbols] = useState(false);
  const [view, setView] = useState<BoardView>({ pressed: [], armed: 0, capsLock: false });
  const origin = useRef({ x: 0, y: 0 });

  const [engine] = useState(() => new TouchEngine());
  useEffect(() => {
    engine.setOutput({
      key: (k) => {
        if (!canControl) showNotice('PC desconectado. Volte ao mouse e toque no topo para conectar.');
        bluetooth.sendHid(k);
      },
      hold: bluetooth.holdModifiers,
      move: bluetooth.mouseMove,
      buttons: bluetooth.mouseButtons,
      go: onMode,
      toggleSymbols: () => setSymbols((s) => !s),
      changed: setView,
    });
  }, [engine, bluetooth, canControl, onMode, showNotice]);

  const zones = useMemo(() => {
    if (!size.w || !size.h) return [];
    if (mode === 'mouse') return mouseLayout(size.w, size.h);
    // Enquanto a tela ainda está girando, não desenha o teclado espremido.
    return size.w > size.h ? keyboardLayout(size.w, size.h, symbols) : [];
  }, [size, mode, symbols]);
  useEffect(() => {
    engine.setZones(zones);
  }, [engine, zones]);

  // Saiu da tela, foi para o fundo ou caiu a conexão: solta tudo.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s !== 'active') engine.cancelAll();
    });
    return () => {
      sub.remove();
      engine.cancelAll();
    };
  }, [engine]);
  useEffect(() => {
    if (!canControl) engine.cancelAll();
  }, [engine, canControl]);

  // Usa pageX/pageY: quando o dedo sai da área, o Android passa a medir locationX por outra view.
  const each = (e: GestureResponderEvent, fn: (id: number, x: number, y: number) => void) => {
    for (const p of e.nativeEvent.changedTouches)
      fn(Number(p.identifier), p.pageX - origin.current.x, p.pageY - origin.current.y);
  };
  const activeIds = (e: GestureResponderEvent) => Array.from(e.nativeEvent.touches, (p) => Number(p.identifier));

  const caps = view.capsLock || (view.armed & MOD.SHIFT) !== 0;
  return (
    <View
      style={{ flex: 1 }}
      pointerEvents="box-only"
      onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      onTouchStart={(e) => {
        const now = Date.now();
        const { touches, pageX, pageY, locationX, locationY } = e.nativeEvent;
        // Primeiro dedo: aqui as duas medidas valem, e a diferença é o canto desta área na tela.
        if (touches.length === 1) origin.current = { x: pageX - locationX, y: pageY - locationY };
        engine.keepOnly(activeIds(e), now);
        each(e, (id, x, y) => {
          const zone = engine.down(id, x, y, now);
          if (zone && zone.action.type !== 'pad' && zone.action.type !== 'scroll')
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        });
      }}
      onTouchMove={(e) => each(e, (id, x, y) => engine.move(id, x, y, Date.now()))}
      onTouchEnd={(e) => {
        const now = Date.now();
        each(e, (id, x, y) => {
          engine.move(id, x, y, now);
          engine.up(id, now);
        });
      }}
      onTouchCancel={() => engine.cancelAll()}
    >
      {zones.map((z) => (
        <ZoneView
          key={z.id}
          zone={z}
          theme={t}
          dimmed={!canControl && z.action.type !== 'go'}
          pressed={view.pressed.includes(z.id)}
          marked={z.action.type === 'mod' ? (view.armed & z.action.bit) !== 0 || (z.id === 'shift' && caps) : false}
          label={z.action.type === 'key' && z.action.letter && caps ? z.label?.toUpperCase() : z.label}
          status={
            z.action.type !== 'pad'
              ? undefined
              : !canControl
                ? 'Sem conexão'
                : mode === 'keyboard'
                  ? (bluetooth.saved.name ?? 'PC')
                  : undefined
          }
          hint={
            z.action.type === 'pad' && mode === 'mouse' ? 'Arraste para mover o mouse\nToque para clicar' : undefined
          }
        />
      ))}
    </View>
  );
}

function fill(t: Theme, c: ZoneColor): string {
  return c === 'neutral' ? t.panelHi : c === 'panel' ? t.panel : t[c];
}

type ZoneViewProps = {
  zone: Zone;
  theme: Theme;
  pressed: boolean;
  marked: boolean;
  dimmed: boolean;
  label?: string;
  status?: string;
  hint?: string;
};

/** Só o desenho de uma área (os toques ficam com a superfície inteira). */
const ZoneView = memo(function ZoneView({
  zone: z,
  theme: t,
  pressed,
  marked,
  dimmed,
  label,
  status,
  hint,
}: ZoneViewProps) {
  const box = { position: 'absolute', left: z.x, top: z.y, width: z.w, height: z.h } as const;
  const base = fill(t, z.color);

  if (z.action.type === 'pad')
    return (
      <View
        style={{
          ...box,
          backgroundColor: base,
          borderRadius: 24,
          borderWidth: 1,
          borderColor: pressed ? t.accent : t.border,
          alignItems: 'center',
          justifyContent: 'center',
          paddingRight: 40,
        }}
      >
        {status ? (
          <View style={{ position: 'absolute', left: 14, top: 12, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <MaterialCommunityIcons
              name={dimmed ? 'link-variant-off' : 'laptop'}
              size={18}
              color={dimmed ? t.orange : t.green}
            />
            <Txt style={{ fontSize: 13, fontWeight: '700', color: dimmed ? t.orange : t.green }}>{status}</Txt>
          </View>
        ) : null}
        {hint ? <Txt style={{ color: t.dim, fontSize: 15, lineHeight: 24, textAlign: 'center' }}>{hint}</Txt> : null}
      </View>
    );

  if (z.action.type === 'scroll')
    return (
      <View
        style={{
          ...box,
          backgroundColor: base,
          borderRadius: z.w / 2,
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingVertical: 8,
        }}
      >
        <MaterialCommunityIcons name="chevron-up" size={24} color={t.dim} />
        <View style={{ width: 6, height: '20%', borderRadius: 3, backgroundColor: pressed ? t.accent : t.gray }} />
        <MaterialCommunityIcons name="chevron-down" size={24} color={t.dim} />
      </View>
    );

  const neutral = z.color === 'neutral';
  const fg = neutral ? t.text : t.onColor;
  const lip = shade(base, neutral && !t.dark ? -0.14 : -0.34);
  return (
    <View
      accessible
      accessibilityLabel={z.a11y ?? label}
      style={{
        ...box,
        top: z.y + (pressed ? 3 : 0),
        height: z.h - (pressed ? 3 : 0),
        borderRadius: Math.min(18, z.h * 0.28),
        backgroundColor: marked ? t.accent : base,
        borderWidth: neutral ? 1 : 0,
        borderColor: t.border,
        borderBottomWidth: pressed ? 1 : 4,
        borderBottomColor: marked ? shade(t.accent, -0.34) : lip,
        opacity: dimmed ? 0.45 : pressed ? 0.8 : 1,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: z.stacked ? 'column' : 'row',
        gap: z.stacked ? 1 : 6,
        overflow: 'hidden',
      }}
    >
      {z.icon ? <MaterialCommunityIcons name={z.icon} size={z.stacked ? 24 : label ? 20 : 26} color={fg} /> : null}
      {label ? (
        <Txt
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          style={{ color: fg, fontSize: z.font ?? 20, fontWeight: '700' }}
        >
          {label}
        </Txt>
      ) : null}
    </View>
  );
});
