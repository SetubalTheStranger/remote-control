import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, View } from 'react-native';
import { PairingSession } from '../../core/tv/PairingSession';
import { resetClientCert } from '../../core/tv/certificate';
import { friendlyError } from '../../core/tv/errors';
import { useTv } from '../../state/TvProvider';
import { useTheme } from '../../theme';
import { APP_NAME } from '../../config/app';
import { ActionButton, Card, TextField, Txt } from '../../ui';

type Props = { host: string; onDone: () => void; onCancel: () => void };

/**
 * Pareamento com a TV: conecta, a TV mostra um código de 6 caracteres, você digita e confirma.
 * Todo pareamento cria um certificado novo para este celular.
 */
export function PairingModal({ host, onDone, onCancel }: Props) {
  const [step, setStep] = useState<'prep' | 'code' | 'verify' | 'error'>('prep');
  const [error, setError] = useState('');
  const [code, setCode] = useState('');
  const t = useTheme();
  const centered = { color: t.dim, fontSize: 17, lineHeight: 24, textAlign: 'center' as const };
  const { prefs } = useTv();
  const session = useRef(new PairingSession(host));

  useEffect(() => {
    let alive = true;
    const sess = session.current;
    (async () => {
      try {
        // Todo pareamento usa um certificado novo (evita a TV recusar um certificado antigo).
        await resetClientCert();
        await sess.begin(prefs.deviceName || APP_NAME);
        if (alive) setStep('code');
      } catch (e: any) {
        if (alive) {
          setError(friendlyError(e?.message ?? String(e)));
          setStep('error');
        }
      }
    })();
    return () => {
      alive = false;
      sess.cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- o pareamento começa uma vez, ao abrir
  }, []);

  const confirm = async () => {
    setStep('verify');
    setError('');
    try {
      await session.current.finish(code.trim().toUpperCase());
      onDone();
    } catch (e: any) {
      setError(friendlyError(e?.message ?? String(e)));
      setStep('code');
    }
  };

  return (
    <Modal transparent animationType="fade" onRequestClose={onCancel}>
      <View
        style={{ flex: 1, backgroundColor: t.backdrop, alignItems: 'center', justifyContent: 'center', padding: 20 }}
      >
        <Card style={{ width: '100%', padding: 22, gap: 14 }}>
          <Txt style={{ fontSize: 22, fontWeight: '800' }}>Parear com a TV</Txt>
          {step === 'prep' || step === 'verify' ? (
            <View style={{ alignItems: 'center', gap: 14, paddingVertical: 12 }}>
              <ActivityIndicator color={t.text} />
              <Txt style={centered}>
                {step === 'prep'
                  ? 'Conectando à TV… O app cria um certificado de segurança novo, o que pode levar até 1 minuto.'
                  : 'Verificando o código…'}
              </Txt>
            </View>
          ) : null}
          {step === 'code' ? (
            <>
              <Txt style={centered}>Digite o código de 6 caracteres que apareceu na tela da TV.</Txt>
              <TextField
                big
                value={code}
                onChangeText={(v) => setCode(v.replace(/[^0-9a-fA-F]/g, '').slice(0, 6))}
                autoCapitalize="characters"
                autoCorrect={false}
                maxLength={6}
                placeholder="A1B2C3"
                style={{ fontSize: 34, letterSpacing: 8, textAlign: 'center', paddingVertical: 16 }}
              />
              {error ? <Txt style={{ color: t.red, fontSize: 16, textAlign: 'center' }}>{error}</Txt> : null}
              <ActionButton large variant="primary" label="Confirmar" disabled={code.length !== 6} onPress={confirm} />
            </>
          ) : null}
          {step === 'error' ? <Txt style={{ color: t.red, fontSize: 16, textAlign: 'center' }}>{error}</Txt> : null}
          <ActionButton variant="link" label={step === 'error' ? 'Fechar' : 'Cancelar'} onPress={onCancel} />
        </Card>
      </View>
    </Modal>
  );
}
