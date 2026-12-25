import { ReactNode, useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SPACE, useTheme } from '../../theme';
import { ActionButton, ListGroup, ListRow, Row, Txt } from '../../ui';
import type { IconName } from '../../ui';
import { useTv } from '../../state/TvProvider';
import type { BtDevice } from '../../../modules/tv-bluetooth';
import { AddTvSection } from './AddTvSection';
import { PairingModal } from './PairingModal';
import { LinkInfo, useConnectionStatus, useToneColor } from './useConnectionStatus';

/**
 * Tela única de conexão: Wi-Fi e Bluetooth lado a lado, cada um com a situação, o que fazer e a lista
 * de TVs para escolher. Escolheu uma vez, fica salvo e conecta sozinho daí em diante.
 */
export function ConnectionScreen({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { overall } = useConnectionStatus();
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
        <Row style={{ paddingHorizontal: 12, paddingVertical: 6 }} gap={6}>
          <Pressable
            onPress={onClose}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Fechar"
            style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
          >
            <MaterialCommunityIcons name="arrow-left" size={28} color={t.text} />
          </Pressable>
          <Txt style={{ flex: 1, fontSize: 24, fontWeight: '800' }}>Conexão</Txt>
        </Row>

        {visible ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: SPACE.page,
              paddingBottom: insets.bottom + 40,
              gap: SPACE.section,
              width: '100%',
              maxWidth: 560,
              alignSelf: 'center',
            }}
          >
            {/* Resumo */}
            <View style={{ backgroundColor: overall.color, borderRadius: 22, padding: 18, gap: 4 }}>
              <Row gap={12}>
                <MaterialCommunityIcons name={overall.icon} size={28} color={t.onColor} />
                <Txt style={{ flex: 1, color: t.onColor, fontSize: 20, fontWeight: '800' }}>{overall.title}</Txt>
              </Row>
              <Txt style={{ color: t.onColor, fontSize: 15, opacity: 0.92 }}>{overall.sub}</Txt>
            </View>

            <WifiPart onConnected={onClose} />
            <BluetoothPart />

            <Txt style={{ color: t.dim, fontSize: 14, lineHeight: 20 }}>
              O app usa o Wi-Fi quando dá (tem todos os recursos) e passa para o Bluetooth sozinho quando o Wi-Fi cai.
              Pelo Bluetooth não dá para abrir apps nem ver o volume.
            </Txt>
          </ScrollView>
        ) : null}
      </View>
    </Modal>
  );
}

// ---------------------------------------------------------------------------------------------

function PartHeader({ icon, title, info }: { icon: IconName; title: string; info: LinkInfo }) {
  const t = useTheme();
  const toneColor = useToneColor();
  const c = toneColor(info.tone);
  return (
    <View style={{ gap: 6, marginBottom: 12 }}>
      <Row gap={10}>
        <MaterialCommunityIcons name={icon} size={24} color={t.text} />
        <Txt style={{ flex: 1, fontSize: 20, fontWeight: '800' }}>{title}</Txt>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 6,
            paddingHorizontal: 12,
            paddingVertical: 6,
            borderRadius: 14,
            backgroundColor: t.panelHi,
          }}
        >
          <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c }} />
          <Txt style={{ fontSize: 14, fontWeight: '700' }}>{info.short}</Txt>
        </View>
      </Row>
      <Txt style={{ color: t.dim, fontSize: 15, lineHeight: 21 }}>{info.detail}</Txt>
    </View>
  );
}

/** Bloco que abre e fecha (ex.: "Adicionar outra TV"). */
function Expander({
  title,
  open,
  onToggle,
  children,
}: {
  title: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  const t = useTheme();
  return (
    <View style={{ gap: 12, marginTop: 12 }}>
      <Pressable
        onPress={onToggle}
        accessibilityRole="button"
        style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}
      >
        <MaterialCommunityIcons name={open ? 'chevron-down' : 'chevron-right'} size={24} color={t.accent} />
        <Txt style={{ fontSize: 16, fontWeight: '800', color: t.accent }}>{title}</Txt>
      </Pressable>
      {open ? children : null}
    </View>
  );
}

// ---------------------------------------------------------------------------------------------

function WifiPart({ onConnected }: { onConnected: () => void }) {
  const t = useTheme();
  const { wifi } = useConnectionStatus();
  const { tvs, activeTv, state, connect, disconnect, forgetTv, addTv } = useTv();
  const [adding, setAdding] = useState(tvs.length === 0);
  const [options, setOptions] = useState<string | null>(null);
  const [pairing, setPairing] = useState<{ host: string; name: string } | null>(null);

  return (
    <View>
      <PartHeader icon="wifi" title="Wi-Fi" info={wifi} />

      {tvs.length ? (
        <ListGroup>
          {tvs.map((tv) => {
            const active = activeTv?.id === tv.id;
            const st = active ? state : 'disconnected';
            return (
              <View key={tv.id}>
                <ListRow
                  icon="television"
                  color={st === 'connected' ? t.green : st === 'connecting' ? t.yellow : t.slate}
                  title={tv.name}
                  value={st === 'connected' ? 'Conectada' : st === 'connecting' ? 'Conectando…' : 'Toque para conectar'}
                  onPress={() => (st === 'disconnected' ? connect(tv) : setOptions(options === tv.id ? null : tv.id))}
                  right={
                    <Pressable
                      onPress={() => setOptions(options === tv.id ? null : tv.id)}
                      hitSlop={10}
                      accessibilityLabel={`Opções de ${tv.name}`}
                    >
                      <MaterialCommunityIcons name="dots-vertical" size={24} color={t.gray} />
                    </Pressable>
                  }
                />
                {options === tv.id ? (
                  <Row gap={8} style={{ paddingHorizontal: 16, paddingBottom: 14, flexWrap: 'wrap' }}>
                    {st !== 'disconnected' ? (
                      <ActionButton variant="chip" label="Desconectar" onPress={disconnect} />
                    ) : null}
                    <ActionButton
                      variant="chip"
                      label="Parear de novo"
                      onPress={() => setPairing({ host: tv.host, name: tv.name })}
                    />
                    <ActionButton variant="danger" label="Esquecer" onPress={() => forgetTv(tv.id)} />
                  </Row>
                ) : null}
              </View>
            );
          })}
        </ListGroup>
      ) : null}

      <Expander title="Adicionar TV pelo Wi-Fi" open={adding} onToggle={() => setAdding((v) => !v)}>
        <AddTvSection autoScan={tvs.length === 0} onPair={(f) => setPairing({ host: f.host, name: f.name })} />
      </Expander>

      {pairing ? (
        <PairingModal
          key={pairing.host}
          host={pairing.host}
          onCancel={() => setPairing(null)}
          onDone={() => {
            addTv({ id: pairing.host, name: pairing.name, host: pairing.host });
            setPairing(null);
            onConnected();
          }}
        />
      ) : null}
    </View>
  );
}

// ---------------------------------------------------------------------------------------------

function BluetoothPart() {
  const t = useTheme();
  const { bt: info } = useConnectionStatus();
  const { bluetooth: bt } = useTv();
  const [devices, setDevices] = useState<BtDevice[] | null>(null);
  const [help, setHelp] = useState(false);
  const { listPaired, status, available } = bt;

  const load = useCallback(
    () =>
      listPaired().then((list) =>
        setDevices([...list].sort((a, b) => Number(b.isTv) - Number(a.isTv) || a.name.localeCompare(b.name)))
      ),
    [listPaired]
  );

  // Recarrega a lista ao abrir e sempre que o Bluetooth muda de situação (ex.: foi ligado).
  useEffect(() => {
    if (!available) return;
    let alive = true;
    listPaired().then((list) => {
      if (alive) setDevices([...list].sort((a, b) => Number(b.isTv) - Number(a.isTv) || a.name.localeCompare(b.name)));
    });
    return () => {
      alive = false;
    };
  }, [available, status, listPaired]);

  return (
    <View>
      <PartHeader icon="bluetooth" title="Bluetooth" info={info} />

      {status === 'bluetooth_off' ? (
        <ActionButton variant="primary" label="Ligar o Bluetooth do celular" onPress={bt.openBluetoothSettings} />
      ) : null}
      {status === 'no_permission' ? <ActionButton variant="primary" label="Permitir" onPress={bt.retry} /> : null}

      {available && status !== 'bluetooth_off' && status !== 'no_permission' ? (
        devices === null ? (
          <ActivityIndicator color={t.accent} />
        ) : devices.length === 0 ? (
          <Txt style={{ color: t.dim, fontSize: 15 }}>Nenhum aparelho pareado ainda. Veja como parear abaixo.</Txt>
        ) : (
          <ListGroup>
            {devices.map((d) => {
              const chosen = d.address === bt.saved.address;
              return (
                <ListRow
                  key={d.address}
                  icon={d.isTv ? 'television' : 'bluetooth'}
                  color={chosen ? (bt.connected ? t.green : t.yellow) : t.slate}
                  title={d.name}
                  value={chosen ? (bt.connected ? 'Conectada' : 'Conectando…') : d.isTv ? 'TV' : undefined}
                  onPress={() => bt.chooseTv(d)}
                  right={
                    <MaterialCommunityIcons
                      name={chosen ? 'radiobox-marked' : 'radiobox-blank'}
                      size={26}
                      color={chosen ? t.accent : t.gray}
                    />
                  }
                />
              );
            })}
          </ListGroup>
        )
      ) : null}

      {available ? (
        <Expander title="A TV não está na lista? Parear" open={help} onToggle={() => setHelp((v) => !v)}>
          <Txt style={{ color: t.dim, fontSize: 15, lineHeight: 22 }}>
            1. Na TV: Configurações → Controles remotos e acessórios → Adicionar acessório (dá para chegar lá pelo Wi-Fi
            com este app).
          </Txt>
          <Txt style={{ color: t.dim, fontSize: 15, lineHeight: 22 }}>
            2. Toque em “Deixar visível” e escolha o celular na TV. Se não aparecer, pareie pela tela de Bluetooth do
            celular.
          </Txt>
          <Txt style={{ color: t.dim, fontSize: 15, lineHeight: 22 }}>3. Volte aqui e toque na TV na lista.</Txt>
          <Row gap={8}>
            <ActionButton label="Deixar visível" onPress={bt.makeDiscoverable} flex={1} />
            <ActionButton label="Bluetooth do celular" onPress={bt.openBluetoothSettings} flex={1} />
          </Row>
          <ActionButton variant="chip" label="Atualizar lista" onPress={load} />
        </Expander>
      ) : null}
    </View>
  );
}
