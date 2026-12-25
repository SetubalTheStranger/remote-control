import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, AppState, BackHandler, GestureResponderEvent, View, useAnimatedValue } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '../../theme';
import { useTv } from '../../state/TvProvider';
import { MOD, PC } from '../../core/bluetooth/pcKeys';
import { useConnectionStatus } from '../connection/useConnectionStatus';
import { keyboardLayout, mouseLayout } from './layout';
import { KEYBOARD_PAGE, MOUSE_PAGE, TouchEngine, type BoardView, type Page } from './TouchEngine';
import { TypedPreview } from './TypedPreview';
import { ZoneView, type PadInfo } from './ZoneView';

/**
 * Superfície do modo PC: duas páginas, uma embaixo da outra (mouse e teclado). Arrastar em cima dos
 * botões leva de uma para a outra. É UM componente só recebendo todos os toques; as teclas são apenas
 * desenho. Quem decide o que cada dedo faz é o `TouchEngine`.
 */
export function PcBoard({ onOpenConnection }: { onOpenConnection: () => void }) {
  const t = useTheme();
  const { state, bluetooth, canControl, wake, setDevice, showNotice, pcMuted, setPcMuted } = useTv();
  const { overall } = useConnectionStatus();
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [page, setPage] = useState<Page>(MOUSE_PAGE);
  const [symbols, setSymbols] = useState(false);
  const [typed, setTyped] = useState('');
  const [view, setView] = useState<BoardView>({ pressed: [], armed: 0, capsLock: false });
  const origin = useRef({ x: 0, y: 0 });
  const slide = useAnimatedValue(0);

  const [engine] = useState(() => new TouchEngine());
  const [preview] = useState(() => new TypedPreview());

  useEffect(() => {
    // Sem conexão, tocar é o pedido para usar o PC (ou para escolher um).
    const ask = () => {
      if (wake) wake();
      else if (bluetooth.status === 'ready' || bluetooth.status === 'connecting' || bluetooth.status === 'connected') {
        if (bluetooth.saved.address) showNotice('Conectando ao PC…');
        else onOpenConnection();
      } else onOpenConnection();
    };
    engine.setOutput({
      key: (k) => {
        if (!canControl) return ask();
        bluetooth.sendHid(k);
        if (k === PC.MUTE) setPcMuted((m) => !m);
        preview.key(k);
        setTyped(preview.shown);
      },
      hold: (mods) => {
        preview.hold(mods);
        bluetooth.holdModifiers(mods);
      },
      move: bluetooth.mouseMove,
      buttons: (mask) => {
        if (mask && !canControl) return ask();
        bluetooth.mouseButtons(mask);
        if (!mask) return;
        preview.clear(); // clicou: pode ser outro campo
        setTyped('');
      },
      toggleSymbols: () => setSymbols((s) => !s),
      device: setDevice,
      connection: onOpenConnection,
      tick: () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
      drag: (offset) => slide.setValue(offset - page * size.h),
      snap: (to) => {
        setPage(to);
        Animated.spring(slide, { toValue: -to * size.h, useNativeDriver: true, speed: 18, bounciness: 0 }).start();
      },
      changed: setView,
    });
  }, [
    engine,
    preview,
    bluetooth,
    canControl,
    wake,
    setDevice,
    showNotice,
    setPcMuted,
    onOpenConnection,
    slide,
    page,
    size,
  ]);

  // Enquanto a tela ainda está girando, não desenha o teclado espremido.
  const ready = size.w > size.h && size.h > 0;
  const pages = useMemo(
    () => (ready ? [mouseLayout(size.w, size.h), keyboardLayout(size.w, size.h, symbols)] : [[], []]),
    [ready, size, symbols]
  );
  useEffect(() => {
    engine.setPages(pages);
  }, [engine, pages]);

  // Botão "voltar" do Android: do teclado, volta para o mouse.
  useEffect(() => {
    if (page !== KEYBOARD_PAGE) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      engine.setPage(MOUSE_PAGE);
      setPage(MOUSE_PAGE);
      Animated.spring(slide, { toValue: 0, useNativeDriver: true, speed: 18, bounciness: 0 }).start();
      return true;
    });
    return () => sub.remove();
  }, [engine, page, slide]);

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
  const pad = (of: Page): PadInfo => {
    if (canControl) return of === KEYBOARD_PAGE ? { name: bluetooth.saved.name ?? 'PC', typed } : {};
    if (wake)
      return {
        title: 'Toque para usar o PC',
        sub: bluetooth.active === 'tv' ? 'A TV continua conectada até lá' : undefined,
      };
    return { title: overall.title, sub: bluetooth.saved.address ? undefined : 'Toque para escolher' };
  };

  return (
    <View
      style={{ flex: 1, overflow: 'hidden' }}
      pointerEvents="box-only"
      onLayout={(e) => {
        const { width: w, height: h } = e.nativeEvent.layout;
        if (w === size.w && h === size.h) return;
        setSize({ w, h });
        slide.setValue(-page * h);
      }}
      onTouchStart={(e) => {
        const now = Date.now();
        const { touches, pageX, pageY, locationX, locationY } = e.nativeEvent;
        // Primeiro dedo: aqui as duas medidas valem, e a diferença é o canto desta área na tela.
        if (touches.length === 1) origin.current = { x: pageX - locationX, y: pageY - locationY };
        engine.keepOnly(activeIds(e), now);
        each(e, (id, x, y) => {
          const zone = engine.down(id, x, y, now);
          if (zone && zone.action.type !== 'pad') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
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
      <Animated.View style={{ height: size.h * 2, transform: [{ translateY: slide }] }}>
        {pages.map((zones, i) => (
          <View
            key={i}
            style={{
              position: 'absolute',
              top: i * size.h,
              left: 0,
              right: 0,
              height: size.h,
              backgroundColor: i === KEYBOARD_PAGE ? '#000000' : t.bg,
            }}
          >
            {zones.map((z) => (
              <ZoneView
                key={z.id}
                zone={z}
                theme={t}
                dimmed={!canControl && z.action.type !== 'device' && z.action.type !== 'connection'}
                pressed={i === page && view.pressed.includes(z.id)}
                marked={
                  z.action.type === 'mod' ? (view.armed & z.action.bit) !== 0 || (z.id === 'shift' && caps) : false
                }
                label={z.action.type === 'key' && z.action.letter && caps ? z.label?.toUpperCase() : z.label}
                online={z.id === 'tv' ? state === 'connected' || bluetooth.active === 'tv' : bluetooth.active === 'pc'}
                off={z.id === 'mute' && pcMuted}
                status={z.action.type === 'connection' ? overall : undefined}
                pad={z.action.type === 'pad' ? pad(i === KEYBOARD_PAGE ? KEYBOARD_PAGE : MOUSE_PAGE) : undefined}
              />
            ))}
          </View>
        ))}
      </Animated.View>
    </View>
  );
}
