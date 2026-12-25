import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useTheme } from '../../theme';
import { ActionButton, BrandIcon, Row, Sheet, TextField, Txt } from '../../ui';
import { BRANDS } from '../../config/brands';

export type FieldDef = {
  key: string;
  label: string;
  placeholder?: string;
  hint?: string;
  /** Só números (ex.: número do canal), com até um ponto: 30.1. O valor é o tamanho máximo. */
  digits?: number;
  keyboardType?: 'default' | 'url';
};

type Props = {
  visible: boolean;
  title: string;
  fields: FieldDef[];
  initial: Record<string, string>;
  brands: string[];
  initialBrand?: string;
  onSave: (values: Record<string, string>, brand?: string) => void;
  onDelete?: () => void;
  onMove?: (delta: number) => void;
  onClose: () => void;
};

/** Mantém só números e um ponto (vírgula vira ponto). */
export function onlyChannel(v: string, max: number) {
  const clean = v.replace(',', '.').replace(/[^\d.]/g, '');
  const [a, ...rest] = clean.split('.');
  return (rest.length ? `${a}.${rest.join('')}` : a).slice(0, max);
}

/** Formulário de canal/app: campos, escolha de ícone, mover, excluir e salvar. */
export function EditItemModal(props: Props) {
  // O formulário só existe enquanto está aberto: cada abertura começa com os valores atuais.
  return props.visible ? <EditItemForm {...props} /> : null;
}

function EditItemForm({
  visible,
  title,
  fields,
  initial,
  brands,
  initialBrand,
  onSave,
  onDelete,
  onMove,
  onClose,
}: Props) {
  const t = useTheme();
  const [values, setValues] = useState<Record<string, string>>(initial);
  const [brand, setBrand] = useState<string | undefined>(initialBrand);

  const valid = fields.every((f) => (values[f.key] ?? '').trim().length > 0);

  const footer = (
    <View style={{ gap: 10 }}>
      {onMove ? (
        <Row gap={10}>
          <ActionButton flex={1} label="◀ Mover antes" onPress={() => onMove(-1)} />
          <ActionButton flex={1} label="Mover depois ▶" onPress={() => onMove(1)} />
        </Row>
      ) : null}
      <Row gap={10}>
        {onDelete ? <ActionButton variant="danger" label="Excluir" onPress={onDelete} /> : null}
        <View style={{ flex: 1 }} />
        <ActionButton label="Cancelar" onPress={onClose} />
        <ActionButton variant="primary" label="Salvar" disabled={!valid} onPress={() => onSave(values, brand)} />
      </Row>
    </View>
  );

  return (
    <Sheet visible={visible} onClose={onClose} title={title} footer={footer}>
      <ScrollView keyboardShouldPersistTaps="handled">
        {fields.map((f) => (
          <View key={f.key} style={{ marginBottom: 14 }}>
            <Txt style={{ color: t.dim, fontSize: 16, fontWeight: '700', marginBottom: 6 }}>{f.label}</Txt>
            <TextField
              big={!!f.digits}
              value={values[f.key] ?? ''}
              onChangeText={(v) => setValues((p) => ({ ...p, [f.key]: f.digits ? onlyChannel(v, f.digits) : v }))}
              placeholder={f.placeholder}
              keyboardType={f.digits ? 'decimal-pad' : (f.keyboardType ?? 'default')}
              maxLength={f.digits}
              autoCapitalize="none"
            />
            {f.hint ? <Txt style={{ color: t.dim, fontSize: 14, marginTop: 6 }}>{f.hint}</Txt> : null}
          </View>
        ))}
        <Txt style={{ color: t.dim, fontSize: 16, fontWeight: '700', marginBottom: 8 }}>Ícone</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 8 }}>
          {brands.map((b) => (
            <Pressable
              key={b}
              accessibilityLabel={BRANDS[b]?.label ?? b}
              onPress={() => setBrand(b)}
              style={{
                padding: 4,
                borderRadius: 16,
                borderWidth: 3,
                borderColor: brand === b ? t.accent : 'transparent',
              }}
            >
              <BrandIcon brand={b} size={52} />
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </Sheet>
  );
}
