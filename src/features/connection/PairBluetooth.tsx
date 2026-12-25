import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useTheme } from '../../theme';
import { ActionButton, Card, Row, Txt } from '../../ui';
import { useTv } from '../../state/TvProvider';
import { PAIRING_MS } from '../../state/bluetooth/useBluetooth';
import type { BtDevice } from '../../../modules/tv-bluetooth';

/** Tempo para o aparelho novo ler a "ficha" do teclado antes de o app chamar. */
const SETTLE_S = 10;

/**
 * Parear um aparelho novo por Bluetooth. Enquanto esta tela está aberta, a reconexão automática fica
 * pausada: chamar o PC a cada 3 s, bem quando ele lê a "ficha" do teclado, atrapalhava o pareamento.
 */
export function PairBluetooth({ onDone }: { onDone: () => void }) {
  const t = useTheme();
  const { bluetooth, device } = useTv();
  const { startPairing, stopPairing, listPaired, chooseDevice, makeDiscoverable } = bluetooth;
  const [visibleFor, setVisibleFor] = useState(0);
  const [found, setFound] = useState<BtDevice | null>(null);
  const [settle, setSettle] = useState(SETTLE_S);
  const known = useRef<Set<string> | null>(null);
  const pc = device === 'pc';

  // Pausa a reconexão ao abrir; ao sair, volta tudo como era.
  useEffect(() => {
    startPairing();
    return stopPairing;
  }, [startPairing, stopPairing]);

  // Descobre sozinho o aparelho que acabou de ser pareado.
  useEffect(() => {
    if (found) return;
    let alive = true;
    const look = async () => {
      const list = await listPaired();
      if (!alive) return;
      if (!known.current) known.current = new Set(list.map((d) => d.address));
      const fresh = list.find((d) => !known.current?.has(d.address));
      if (fresh) setFound(fresh);
    };
    look();
    const timer = setInterval(look, 2000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [found, listPaired]);

  const counting = visibleFor > 0;
  useEffect(() => {
    if (!counting) return;
    const timer = setInterval(() => setVisibleFor((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(timer);
  }, [counting]);

  useEffect(() => {
    if (!found) return;
    const timer = setTimeout(() => {
      if (settle > 0) setSettle(settle - 1);
      else {
        chooseDevice(found);
        onDone();
      }
    }, 1000);
    return () => clearTimeout(timer);
  }, [found, settle, chooseDevice, onDone]);

  const show = () => {
    startPairing(); // recomeça a pausa, se os 2 minutos já tinham acabado
    makeDiscoverable();
    setVisibleFor(PAIRING_MS / 1000);
  };

  const steps = [
    'Toque em “Deixar visível” e aceite o aviso.',
    pc
      ? 'No PC, abra as configurações de Bluetooth e escolha este celular.'
      : 'Na TV: Configurações → Controles remotos e acessórios → Adicionar acessório. Escolha este celular.',
    'Confirme o código nos dois.',
  ];

  if (found)
    return (
      <Card style={{ padding: 24, gap: 14, alignItems: 'center' }}>
        <ActivityIndicator size="large" color={t.accent} />
        <Txt style={{ fontSize: 20, fontWeight: '800', textAlign: 'center' }}>Pareou com {found.name}</Txt>
        <Txt style={{ color: t.dim, fontSize: 16, lineHeight: 22, textAlign: 'center' }}>
          Conectando em {settle} s. Fique nesta tela.
        </Txt>
      </Card>
    );

  return (
    <View style={{ gap: 20 }}>
      <Card style={{ padding: 18, gap: 18 }}>
        {steps.map((text, i) => (
          <Row key={text} gap={14}>
            <View
              style={{
                width: 34,
                height: 34,
                borderRadius: 17,
                backgroundColor: t.accent,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Txt style={{ color: t.onColor, fontSize: 17, fontWeight: '800' }}>{i + 1}</Txt>
            </View>
            <Txt style={{ flex: 1, fontSize: 16, lineHeight: 22 }}>{text}</Txt>
          </Row>
        ))}
      </Card>
      <ActionButton
        large
        variant={counting ? 'chip' : 'primary'}
        label={counting ? 'Deixar visível de novo' : 'Deixar visível'}
        onPress={show}
      />
      {counting ? (
        <Row gap={12} style={{ justifyContent: 'center' }}>
          <ActivityIndicator color={t.accent} />
          <Txt style={{ fontSize: 16, fontWeight: '700' }}>
            Esperando… {Math.floor(visibleFor / 60)}:{String(visibleFor % 60).padStart(2, '0')}
          </Txt>
        </Row>
      ) : null}
      <Txt style={{ color: t.dim, fontSize: 15, lineHeight: 21 }}>
        Fique com o app aberto até o fim. Já tinha pareado antes? Esqueça o aparelho nos dois lados primeiro.
      </Txt>
    </View>
  );
}
