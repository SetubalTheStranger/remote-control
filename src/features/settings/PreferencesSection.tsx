import { useState } from 'react';
import { Switch, View } from 'react-native';
import { useTheme } from '../../theme';
import { Card, Row, TextField, Txt } from '../../ui';
import { useTv } from '../../state/TvProvider';

/** Nome deste celular (como a TV o reconhece) e botões de volume do celular. */
export function PreferencesSection() {
  const t = useTheme();
  const { prefs, setPrefs } = useTv();

  return (
    <View style={{ gap: 14 }}>
      <Card style={{ padding: 16, gap: 12 }}>
        <Txt style={{ fontSize: 18, fontWeight: '700' }}>Nome deste celular</Txt>
        <Txt style={{ color: t.dim, fontSize: 16, lineHeight: 22 }}>
          É assim que a TV reconhece este celular. Cada celular da casa precisa de um nome diferente. Se mudar o nome,
          toque em “Parear de novo”.
        </Txt>
        <NameField key={prefs.deviceName} saved={prefs.deviceName} onSave={(deviceName) => setPrefs({ deviceName })} />
      </Card>
      <Card style={{ padding: 18 }}>
        <Row gap={12}>
          <View style={{ flex: 1 }}>
            <Txt style={{ fontSize: 18, fontWeight: '700' }}>Botões de volume do celular</Txt>
            <Txt style={{ color: t.dim, fontSize: 16, lineHeight: 22 }}>
              Com o app aberto, os botões de volume do celular controlam a TV.
            </Txt>
          </View>
          <Switch
            value={prefs.volumeKeys}
            onValueChange={(v) => setPrefs({ volumeKeys: v })}
            trackColor={{ true: t.green, false: t.border }}
            thumbColor={t.onColor}
          />
        </Row>
      </Card>
    </View>
  );
}

/** Campo do nome: recriado quando o nome salvo muda (ex.: primeiro nome automático). */
function NameField({ saved, onSave }: { saved: string; onSave: (name: string) => void }) {
  const [name, setName] = useState(saved);
  return (
    <TextField
      value={name}
      onChangeText={setName}
      onEndEditing={() => name.trim() && onSave(name.trim().slice(0, 60))}
      placeholder="Controle TCL – Victor"
    />
  );
}
