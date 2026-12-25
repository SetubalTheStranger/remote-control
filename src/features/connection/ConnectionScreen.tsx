import { ReactNode, useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SPACE, useTheme } from '../../theme';
import { ActionButton, ListGroup, ListRow, Row, Section, Txt } from '../../ui';
import type { IconName } from '../../ui';
import { useTv } from '../../state/TvProvider';
import type { BtDevice } from '../../../modules/tv-bluetooth';
import { DeviceSwitch } from '../../app/DeviceSwitch';
import { AddTvSection } from './AddTvSection';
import { PairBluetooth } from './PairBluetooth';
import { PairingModal } from './PairingModal';
import { useConnectionStatus } from './useConnectionStatus';

/**
 * Tela de conexão. Primeiro a pergunta "TV ou PC?", depois um cartão dizendo como está e, embaixo,
 * só o que serve para o aparelho escolhido. Escolheu uma vez, fica salvo e conecta sozinho.
 */
export function ConnectionScreen({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      {visible ? <ConnectionBody onClose={onClose} /> : null}
    </Modal>
  );
}

function ConnectionBody({ onClose }: { onClose: () => void }) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { device, bluetooth } = useTv();
  const { overall } = useConnectionStatus();
  const [pairing, setPairing] = useState(false);
  const back = pairing ? () => setPairing(false) : onClose;

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <Row style={{ paddingHorizontal: 12, paddingVertical: 6 }} gap={6}>
        <Pressable
          onPress={back}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Voltar"
          style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}
        >
          <MaterialCommunityIcons name="arrow-left" size={28} color={t.text} />
        </Pressable>
        <Txt style={{ flex: 1, fontSize: 24, fontWeight: '800' }}>
          {!pairing ? 'Conexão' : device === 'pc' ? 'Parear novo PC' : 'Parear TV por Bluetooth'}
        </Txt>
      </Row>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingHorizontal: SPACE.page,
          paddingTop: 4,
          paddingBottom: insets.bottom + 40,
          gap: SPACE.section,
          width: '100%',
          maxWidth: 560,
          alignSelf: 'center',
        }}
      >
        {pairing ? (
          <PairBluetooth onDone={() => setPairing(false)} />
        ) : (
          <>
            <DeviceSwitch inset={false} />
            <View style={{ backgroundColor: overall.color, borderRadius: 22, padding: 18 }}>
              <Row gap={14}>
                <MaterialCommunityIcons name={overall.icon} size={32} color={t.onColor} />
                <View style={{ flex: 1 }}>
                  <Txt style={{ color: t.onColor, fontSize: 20, fontWeight: '800' }}>{overall.title}</Txt>
                  <Txt style={{ color: t.onColor, fontSize: 15 }}>{overall.sub}</Txt>
                </View>
              </Row>
            </View>
            {device === 'pc' ? (
              <BluetoothPart onPair={() => setPairing(true)} />
            ) : (
              <>
                <WifiPart onConnected={onClose} />
                <Expander
                  key={String(bluetooth.available)}
                  icon="bluetooth"
                  title="Bluetooth da TV (reserva)"
                  hint="Assume sozinho quando o Wi-Fi cai."
                >
                  <BluetoothPart onPair={() => setPairing(true)} />
                </Expander>
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

/** Bloco que abre e fecha: esconde o que se usa pouco. */
function Expander({
  icon,
  title,
  hint,
  startOpen = false,
  children,
}: {
  icon: IconName;
  title: string;
  hint?: string;
  startOpen?: boolean;
  children: ReactNode;
}) {
  const t = useTheme();
  const [open, setOpen] = useState(startOpen);
  return (
    <View style={{ gap: 14 }}>
      <ListGroup>
        <ListRow
          icon={icon}
          color={t.slate}
          title={title}
          value={hint}
          onPress={() => setOpen((v) => !v)}
          right={<MaterialCommunityIcons name={open ? 'chevron-up' : 'chevron-down'} size={26} color={t.gray} />}
        />
      </ListGroup>
      {open ? children : null}
    </View>
  );
}

// ---------------------------------------------------------------------------------------------

function WifiPart({ onConnected }: { onConnected: () => void }) {
  const t = useTheme();
  const { wifi } = useConnectionStatus();
  const { tvs, activeTv, state, connect, disconnect, forgetTv, addTv } = useTv();
  const [options, setOptions] = useState<string | null>(null);
  const [pairing, setPairing] = useState<{ host: string; name: string } | null>(null);

  return (
    <View style={{ gap: 14 }}>
      <Section icon="wifi" hint={wifi.tone === 'ok' ? undefined : wifi.detail} style={{ fontSize: 18 }}>
        Minhas TVs
      </Section>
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

      <Expander
        key={tvs.length ? 'some' : 'none'}
        icon="plus"
        title={tvs.length ? 'Adicionar outra TV' : 'Adicionar TV'}
        startOpen={tvs.length === 0}
      >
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

/** Aparelho Bluetooth em uso (TV ou PC). A lista para trocar só aparece quando precisa. */
function BluetoothPart({ onPair }: { onPair: () => void }) {
  const t = useTheme();
  const { bt: info } = useConnectionStatus();
  const { bluetooth: bt, device } = useTv();
  const pc = device === 'pc';
  const [devices, setDevices] = useState<BtDevice[] | null>(null);
  const [changing, setChanging] = useState(false);
  const { listPaired, status, available, saved } = bt;

  // Recarrega a lista ao abrir e sempre que o Bluetooth muda de situação (ex.: foi ligado).
  useEffect(() => {
    if (!available) return;
    let alive = true;
    listPaired().then((list) => {
      if (!alive) return;
      // Primeiro o que combina com o modo: TVs no modo TV; o resto no modo PC.
      const rank = (d: BtDevice) => (d.isTv === pc ? 1 : 0);
      setDevices([...list].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name)));
    });
    return () => {
      alive = false;
    };
  }, [available, status, listPaired, pc]);

  if (status === 'bluetooth_off')
    return (
      <ActionButton large variant="primary" label="Ligar o Bluetooth do celular" onPress={bt.openBluetoothSettings} />
    );
  if (status === 'no_permission')
    return <ActionButton large variant="primary" label="Permitir o Bluetooth" onPress={bt.retry} />;
  if (!available || status === 'unsupported' || status === 'unsupported_android' || status === 'no_bluetooth')
    return <Txt style={{ color: t.dim, fontSize: 15, lineHeight: 21 }}>{info.detail}</Txt>;

  const choosing = changing || !saved.address;
  return (
    <View style={{ gap: 14 }}>
      {saved.address ? (
        <ListGroup>
          <ListRow
            icon={pc ? 'laptop' : 'television'}
            color={bt.connected ? t.green : bt.idle ? t.slate : t.yellow}
            title={saved.name ?? saved.address}
            value={info.short}
            onPress={() => setChanging((v) => !v)}
            right={
              <Txt style={{ color: t.accent, fontSize: 15, fontWeight: '800' }}>{changing ? 'Fechar' : 'Trocar'}</Txt>
            }
          />
        </ListGroup>
      ) : null}

      {bt.idle && saved.address ? (
        <ActionButton large variant="primary" label={pc ? 'Usar o PC agora' : 'Usar a TV agora'} onPress={bt.claim} />
      ) : null}

      {choosing ? (
        <View>
          <Section
            icon="bluetooth"
            hint={`Toque ${pc ? 'no seu PC' : 'na sua TV'}. Se não estiver aqui, pareie abaixo.`}
          >
            Já pareados com o celular
          </Section>
          {devices === null ? (
            <ActivityIndicator color={t.accent} />
          ) : devices.length === 0 ? (
            <Txt style={{ color: t.dim, fontSize: 15 }}>Nenhum aparelho pareado ainda.</Txt>
          ) : (
            <ListGroup>
              {devices
                .filter((d) => d.address !== saved.address)
                .map((d) => (
                  <ListRow
                    key={d.address}
                    icon="bluetooth"
                    color={t.slate}
                    title={d.name}
                    onPress={() => {
                      setChanging(false);
                      bt.chooseDevice(d);
                    }}
                    chevron
                  />
                ))}
            </ListGroup>
          )}
        </View>
      ) : null}

      <ActionButton
        large
        variant={saved.address ? 'chip' : 'primary'}
        label={pc ? 'Parear novo PC' : 'Parear TV por Bluetooth'}
        onPress={onPair}
      />
    </View>
  );
}
