import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme } from '../../theme';
import { ActionButton, Card, Row, TextField, Txt } from '../../ui';
import { FoundTv, scanTvs } from '../../core/tv/discovery';

const SCAN_MS = 8000;

/** Procurar TVs na rede (mDNS) ou informar o IP manualmente. */
export function AddTvSection({ autoScan, onPair }: { autoScan: boolean; onPair: (tv: FoundTv) => void }) {
  const t = useTheme();
  const [found, setFound] = useState<FoundTv[]>([]);
  const [scanning, setScanning] = useState(autoScan);
  const [ip, setIp] = useState('');
  const stopScan = useRef<(() => void) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const validIp = /^\d{1,3}(\.\d{1,3}){3}$/.test(ip.trim());

  /** Liga a busca na rede; as TVs encontradas chegam aos poucos. */
  const runScan = () => {
    stopScan.current?.();
    if (timer.current) clearTimeout(timer.current);
    stopScan.current = scanTvs((f) => setFound((p) => (p.some((x) => x.host === f.host) ? p : [...p, f])), SCAN_MS);
    timer.current = setTimeout(() => setScanning(false), SCAN_MS);
  };

  const startScan = () => {
    setFound([]);
    setScanning(true);
    runScan();
  };

  useEffect(() => {
    if (autoScan) runScan();
    return () => {
      stopScan.current?.();
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- busca automática só ao abrir a tela
  }, []);

  return (
    <View style={{ gap: 14 }}>
      <Pressable
        accessibilityRole="button"
        onPress={startScan}
        disabled={scanning}
        style={{
          flexDirection: 'row',
          gap: 10,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: t.accent,
          borderRadius: 18,
          paddingVertical: 16,
        }}
      >
        {scanning ? (
          <ActivityIndicator color={t.onColor} />
        ) : (
          <MaterialCommunityIcons name="wifi" size={24} color={t.onColor} />
        )}
        <Txt style={{ color: t.onColor, fontWeight: '800', fontSize: 18 }}>
          {scanning ? 'Procurando na rede…' : 'Procurar TVs na rede'}
        </Txt>
      </Pressable>

      {found.map((f) => (
        <Pressable
          key={f.host}
          onPress={() => onPair(f)}
          accessibilityRole="button"
          accessibilityLabel={`Parear com ${f.name}`}
        >
          <Card style={{ padding: 16 }}>
            <Row gap={12}>
              <MaterialCommunityIcons name="television" size={24} color={t.text} />
              <View style={{ flex: 1 }}>
                <Txt style={{ fontSize: 19, fontWeight: '700' }}>{f.name}</Txt>
                <Txt style={{ color: t.dim, fontSize: 16 }}>{f.host}</Txt>
              </View>
              <Txt style={{ fontSize: 16, fontWeight: '700' }}>Parear</Txt>
            </Row>
          </Card>
        </Pressable>
      ))}
      {!scanning && found.length === 0 ? (
        <Txt style={{ color: t.dim, fontSize: 16, lineHeight: 22 }}>
          Nenhuma TV encontrada? Confirme que o celular e a TV estão no mesmo Wi-Fi, ou digite o IP abaixo.
        </Txt>
      ) : null}

      <Txt style={{ color: t.dim, fontSize: 16 }}>Ou informe o IP da TV (Configurações da TV › Rede):</Txt>
      <Row gap={12}>
        <TextField
          value={ip}
          onChangeText={setIp}
          placeholder="192.168.0.20"
          keyboardType="decimal-pad"
          style={{ flex: 1, minWidth: 0, backgroundColor: t.panel }}
        />
        <ActionButton
          variant="chip"
          label="Parear"
          disabled={!validIp}
          onPress={() => onPair({ host: ip.trim(), name: 'TV' })}
        />
      </Row>
    </View>
  );
}
