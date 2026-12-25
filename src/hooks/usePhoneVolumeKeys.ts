import { useEffect, useRef } from 'react';
import { VolumeManager } from 'react-native-volume-manager';

const toNum = (r: any): number => (typeof r === 'number' ? r : (r?.volume ?? 0.5));

/**
 * Usa os botões de volume do celular para controlar a TV.
 * O volume do celular é mantido no meio; cada mudança vira "volume +" ou "volume -" na TV.
 */
export function usePhoneVolumeKeys(enabled: boolean, up: () => void, down: () => void) {
  const upRef = useRef(up);
  const downRef = useRef(down);
  useEffect(() => {
    upRef.current = up;
    downRef.current = down;
  });

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    let anchor = 0.5;
    let sub: { remove: () => void } | undefined;

    (async () => {
      try {
        await Promise.resolve(VolumeManager.showNativeVolumeUI({ enabled: false }));
        await VolumeManager.setVolume(0.5, { showUI: false });
        anchor = toNum(await VolumeManager.getVolume());
      } catch {}
      if (cancelled) return;
      sub = VolumeManager.addVolumeListener(async (r: any) => {
        const v = toNum(r);
        if (Math.abs(v - anchor) < 0.02) return;
        if (v > anchor) upRef.current();
        else downRef.current();
        try {
          await VolumeManager.setVolume(anchor, { showUI: false });
        } catch {}
      });
    })();

    return () => {
      cancelled = true;
      sub?.remove();
      Promise.resolve(VolumeManager.showNativeVolumeUI({ enabled: true })).catch(() => {});
    };
  }, [enabled]);
}
