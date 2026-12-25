import { useState } from 'react';
import { Image, View, Pressable } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme, useThemeMode } from '../../theme';
import type { Accent, ThemeMode } from '../../theme';
import { Card, ChoiceList, Section, TextField, Txt, Grid } from '../../ui';
import { useTv } from '../../state/TvProvider';
import { APP_NAME, APP_VERSION } from '../../config/app';
import { PreferencesSection } from './PreferencesSection';

const LOGO = require('../../../assets/logo.png');

export const THEME_LABEL: Record<ThemeMode, string> = { system: 'Igual ao celular', dark: 'Escuro', light: 'Claro' };

/** Perfil: o nome da pessoa (aparece no topo dos Ajustes). */
export function ProfilePage() {
  const t = useTheme();
  const { prefs, setPrefs } = useTv();
  const [name, setName] = useState(prefs.userName ?? '');
  const save = () => setPrefs({ userName: name.trim().slice(0, 40) });
  return (
    <View>
      <Section hint="Fica só neste celular.">Seu nome</Section>
      <TextField
        value={name}
        onChangeText={setName}
        onEndEditing={save}
        onSubmitEditing={save}
        placeholder="Como você quer ser chamado?"
        autoCapitalize="words"
      />
      <Txt style={{ color: t.dim, fontSize: 14, marginTop: 10 }}>Salva sozinho quando você fecha o teclado.</Txt>
    </View>
  );
}

export const ACCENT_LABEL: Record<Accent, string> = {
  blue: 'Azul',
  green: 'Verde',
  purple: 'Roxo',
  pink: 'Rosa',
  orange: 'Laranja',
  red: 'Vermelho',
  teal: 'Turquesa',
};

/** Aparência: tema (escuro, claro ou igual ao celular) e cor de destaque do app. */
export function AppearancePage() {
  const t = useTheme();
  const { mode, setMode, accent, setAccent } = useThemeMode();
  return (
    <>
      <View>
        <Section hint="O claro é um cinza suave, sem branco forte.">Tema</Section>
        <ChoiceList
          value={mode}
          onChange={setMode}
          options={[
            {
              id: 'system',
              title: THEME_LABEL.system,
              description: 'Muda junto com o tema do celular.',
              icon: 'cellphone-cog',
              color: t.slate,
            },
            {
              id: 'dark',
              title: THEME_LABEL.dark,
              description: 'Grafite, descansa a vista.',
              icon: 'weather-night',
              color: t.purple,
            },
            {
              id: 'light',
              title: THEME_LABEL.light,
              description: 'Cinza claro.',
              icon: 'white-balance-sunny',
              color: t.yellow,
            },
          ]}
        />
      </View>

      <View>
        <Section hint="Usada nas setas, nas seleções e nos destaques.">Cor do app</Section>
        <Grid cols={4} gap={12}>
          {(Object.keys(ACCENT_LABEL) as Accent[]).map((a) => {
            const on = a === accent;
            return (
              <Pressable
                key={a}
                onPress={() => setAccent(a)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                accessibilityLabel={ACCENT_LABEL[a]}
                style={{ alignItems: 'center', gap: 6 }}
              >
                <View
                  style={{
                    width: 56,
                    height: 56,
                    borderRadius: 28,
                    backgroundColor: t[a],
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: on ? 3 : 0,
                    borderColor: t.text,
                  }}
                >
                  {on ? <MaterialCommunityIcons name="check" size={28} color={t.onColor} /> : null}
                </View>
                <Txt numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 13, fontWeight: on ? '800' : '600' }}>
                  {ACCENT_LABEL[a]}
                </Txt>
              </Pressable>
            );
          })}
        </Grid>
      </View>
    </>
  );
}

/** Este celular: nome que a TV vê e botões de volume. */
export function PhonePage() {
  return <PreferencesSection />;
}

/** Sobre o app. */
export function AboutPage() {
  const t = useTheme();
  const body = { color: t.dim, fontSize: 15, lineHeight: 22 };
  return (
    <Card style={{ padding: 18, gap: 12 }}>
      <Image source={LOGO} style={{ width: 96, height: 96, alignSelf: 'center' }} resizeMode="contain" />
      <View style={{ alignItems: 'center', gap: 2 }}>
        <Txt style={{ fontSize: 24, fontWeight: '800' }}>{APP_NAME}</Txt>
        <Txt style={{ color: t.dim, fontSize: 15, fontWeight: '700' }}>Versão {APP_VERSION}</Txt>
      </View>
      <Txt style={body}>
        Pelo Wi-Fi, o app usa o protocolo Android TV Remote (o mesmo do app Google TV): abre apps, mostra o volume,
        troca de canal sozinho e escreve na TV.
      </Txt>
      <Txt style={body}>
        Pelo Bluetooth, o celular funciona como um teclado/controle comum: navegação, volume, mídia e números.
      </Txt>
      <Txt style={body}>
        Escrever texto só funciona em campos que usam o teclado do sistema da TV. Alguns recursos dependem do modelo da
        TV.
      </Txt>
    </Card>
  );
}
