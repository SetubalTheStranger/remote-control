import { memo, useState } from 'react';
import { View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { shade } from '../../theme';
import type { Theme } from '../../theme/theme';
import { FadeColor, OnlineDot, Txt } from '../../ui';
import type { IconName } from '../../ui';
import type { Zone, ZoneColor } from './layout';

/** O que aparece dentro do touchpad. */
export type PadInfo = {
  /** Nome do PC conectado. */
  name?: string;
  /** O que está sendo escrito (só para olhar). */
  typed?: string;
  title?: string;
  sub?: string;
};

type Status = { title: string; sub: string; color: string; icon: IconName };

type Props = {
  zone: Zone;
  theme: Theme;
  pressed: boolean;
  marked: boolean;
  dimmed: boolean;
  label?: string;
  /** Som desligado: o botão fica vermelho. */
  off: boolean;
  /** Aba TV | PC: este aparelho está conectado agora. */
  online: boolean;
  status?: Status;
  pad?: PadInfo;
};

function fill(t: Theme, c: ZoneColor): string {
  return c === 'neutral' ? t.panelHi : c === 'panel' ? t.panel : t[c];
}

/** Espessura da linha entre as teclas coladas. */
const LINE = 1.5;

/** Só o desenho de uma área (os toques ficam com a superfície inteira). */
export const ZoneView = memo(function ZoneView(props: Props) {
  const { zone, pad, status } = props;
  if (pad) return <Pad {...props} pad={pad} />;
  if (status) return <Connection {...props} status={status} />;
  if (zone.action.type === 'device') return <Segment {...props} />;
  return zone.flat ? <FlatKey {...props} /> : <RoundButton {...props} />;
});

/** Tecla colada nas vizinhas, separada só por uma linha fina. */
function FlatKey({ zone: z, theme: t, pressed, marked, dimmed, label }: Props) {
  const base = marked ? t.accent : fill(t, z.color);
  const fg = z.color === 'neutral' && !marked ? t.text : t.onColor;
  return (
    <View
      accessible
      accessibilityLabel={z.a11y ?? label}
      style={{
        position: 'absolute',
        left: z.x,
        top: z.y,
        width: z.w - LINE,
        height: z.h - LINE,
        backgroundColor: pressed ? shade(base, t.dark ? 0.28 : -0.2) : base,
        opacity: dimmed ? 0.45 : 1,
      }}
    >
      <Face zone={z} label={label} color={fg} />
      {z.hint ? (
        <Txt
          style={{ position: 'absolute', top: 2, right: 7, color: fg, opacity: 0.7, fontSize: 14, fontWeight: '700' }}
        >
          {z.hint}
        </Txt>
      ) : null}
    </View>
  );
}

/** Botão arredondado com "base" mais escura, igual aos da TV. Afunda ao apertar. */
function RoundButton({ zone: z, theme: t, pressed, dimmed, label, off }: Props) {
  const base = off ? t.red : fill(t, z.color);
  const neutral = z.color === 'neutral' || z.color === 'panel';
  const radius = Math.min(18, z.h * 0.28);
  return (
    <View
      accessible
      accessibilityLabel={z.a11y ?? label}
      style={{
        position: 'absolute',
        left: z.x,
        top: z.y + (pressed ? 3 : 0),
        width: z.w,
        height: z.h - (pressed ? 3 : 0),
        borderRadius: radius,
        backgroundColor: fill(t, z.color),
        borderWidth: neutral ? 1 : 0,
        borderColor: t.border,
        borderBottomWidth: pressed ? 1 : 4,
        borderBottomColor: shade(base, neutral && !t.dark ? -0.14 : -0.34),
        opacity: dimmed ? 0.45 : pressed ? 0.85 : 1,
        overflow: 'hidden',
      }}
    >
      {z.id === 'mute' ? <FadeColor color={t.red} on={off} /> : null}
      <Face
        zone={off ? { ...z, icon: 'volume-off' } : z}
        label={off ? 'Sem som' : label}
        color={neutral ? t.text : t.onColor}
      />
    </View>
  );
}

function Face({ zone: z, label, color }: { zone: Zone; label?: string; color: string }) {
  return (
    <View
      style={{
        flex: 1,
        alignItems: 'center',
        justifyContent: 'center',
        flexDirection: z.stacked ? 'column' : 'row',
        gap: z.stacked ? 1 : 8,
        paddingHorizontal: 2,
      }}
    >
      {z.icon ? <MaterialCommunityIcons name={z.icon} size={z.stacked ? 24 : label ? 20 : 30} color={color} /> : null}
      {label ? (
        <Txt
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.6}
          style={{ color, fontSize: z.font ?? 22, fontWeight: '700' }}
        >
          {label}
        </Txt>
      ) : null}
    </View>
  );
}

/** Metade da escolha TV | PC (igual à da tela da TV). */
function Segment({ zone: z, theme: t, pressed, label, online }: Props) {
  const left = z.id === 'tv';
  const on = !left; // esta tela só existe no modo PC
  const fg = on ? t.onColor : t.dim;
  return (
    <View
      accessible
      accessibilityRole="tab"
      accessibilityState={{ selected: on }}
      accessibilityLabel={label}
      style={{
        position: 'absolute',
        left: z.x,
        top: z.y,
        width: z.w,
        height: z.h,
        padding: 4,
        borderColor: t.border,
        borderWidth: 1,
        borderLeftWidth: left ? 1 : 0,
        borderRightWidth: left ? 0 : 1,
        borderTopLeftRadius: left ? 16 : 0,
        borderBottomLeftRadius: left ? 16 : 0,
        borderTopRightRadius: left ? 0 : 16,
        borderBottomRightRadius: left ? 0 : 16,
      }}
    >
      <View
        style={{
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          borderRadius: 12,
          backgroundColor: on ? t.accent : pressed ? t.panelHi : 'transparent',
        }}
      >
        {z.icon ? <MaterialCommunityIcons name={z.icon} size={20} color={fg} /> : null}
        <Txt style={{ color: fg, fontSize: z.font, fontWeight: '800' }}>{label}</Txt>
        {online ? <OnlineDot /> : null}
      </View>
    </View>
  );
}

/** Faixa do topo: situação da conexão. */
function Connection({ zone: z, theme: t, pressed, status }: Props & { status: Status }) {
  return (
    <View
      accessible
      accessibilityLabel={`${status.title}. ${status.sub}. Toque para ver a conexão`}
      style={{
        position: 'absolute',
        left: z.x,
        top: z.y,
        width: z.w,
        height: z.h,
        borderRadius: 14,
        backgroundColor: status.color,
        opacity: pressed ? 0.8 : 1,
        borderBottomWidth: 4,
        borderBottomColor: shade(status.color, -0.32),
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingHorizontal: 14,
      }}
    >
      <MaterialCommunityIcons name={status.icon} size={22} color={t.onColor} />
      <Txt numberOfLines={1} style={{ color: t.onColor, fontSize: 16, fontWeight: '800' }}>
        {status.title}
      </Txt>
      <Txt numberOfLines={1} style={{ flex: 1, color: t.onColor, fontSize: 14, opacity: 0.92 }}>
        {status.sub}
      </Txt>
      <MaterialCommunityIcons name="chevron-right" size={24} color={t.onColor} />
    </View>
  );
}

function Pad({ zone: z, theme: t, pressed, pad }: Props & { pad: PadInfo }) {
  const line = z.flat ? LINE : 0;
  return (
    <View
      style={{
        position: 'absolute',
        left: z.x,
        top: z.y,
        width: z.w - line,
        height: z.h - line,
        backgroundColor: t.panel,
        borderRadius: z.flat ? 0 : 22,
        borderWidth: z.flat ? 0 : 1,
        borderColor: pressed ? t.accent : t.border,
        overflow: 'hidden',
      }}
    >
      {pad.name ? (
        <View style={{ position: 'absolute', left: 12, top: 8, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <MaterialCommunityIcons name="laptop" size={17} color={t.green} />
          <Txt style={{ fontSize: 13, fontWeight: '700', color: t.green }}>{pad.name}</Txt>
        </View>
      ) : null}
      {pad.typed ? <Typed text={pad.typed} theme={t} height={(z.h * 4) / 5 - 40} /> : null}
      {pad.title ? (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4, padding: 12 }}>
          <MaterialCommunityIcons name="laptop" size={44} color={t.dim} />
          <Txt style={{ fontSize: 19, fontWeight: '800', textAlign: 'center' }}>{pad.title}</Txt>
          {pad.sub ? <Txt style={{ color: t.dim, fontSize: 14, textAlign: 'center' }}>{pad.sub}</Txt> : null}
        </View>
      ) : null}
    </View>
  );
}

/** O que está sendo escrito: começa em cima e desce. Quando enche, as linhas antigas sobem. */
function Typed({ text, theme: t, height }: { text: string; theme: Theme; height: number }) {
  const [full, setFull] = useState(0);
  return (
    <View style={{ position: 'absolute', left: 14, right: 14, top: 32, height, overflow: 'hidden' }}>
      <View
        onLayout={(e) => setFull(e.nativeEvent.layout.height)}
        style={{ position: 'absolute', left: 0, right: 0, top: Math.min(0, height - full) }}
      >
        <Txt style={{ color: t.text, fontSize: 17, lineHeight: 24 }}>
          {text}
          <Txt style={{ color: t.accent, fontSize: 17 }}>|</Txt>
        </Txt>
      </View>
    </View>
  );
}
