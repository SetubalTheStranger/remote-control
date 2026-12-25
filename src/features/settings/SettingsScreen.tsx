import { useEffect, useState } from 'react';
import { BackHandler, Pressable, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTheme, useThemeMode } from '../../theme';
import { ListGroup, ListRow, Screen, Section, Txt } from '../../ui';
import { useTv } from '../../state/TvProvider';
import { APP_VERSION } from '../../config/app';
import { useConnectionStatus } from '../connection/useConnectionStatus';
import { SubPage } from './SubPage';
import { ACCENT_LABEL, AboutPage, AppearancePage, PhonePage, ProfilePage, THEME_LABEL } from './SettingsPages';

type Page = 'profile' | 'appearance' | 'phone' | 'about';

const TITLES: Record<Page, string> = {
  profile: 'Perfil',
  appearance: 'Aparência',
  phone: 'Este celular',
  about: 'Sobre',
};

/** Aba Ajustes: perfil no topo e listas que abrem páginas. A conexão abre a tela única de Conexão. */
export function SettingsScreen({ onOpenConnection }: { onOpenConnection: () => void }) {
  const [page, setPage] = useState<Page | null>(null);

  // Botão "voltar" do Android fecha a página aberta antes de sair dos Ajustes.
  useEffect(() => {
    if (!page) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setPage(null);
      return true;
    });
    return () => sub.remove();
  }, [page]);

  return (
    <>
      {page ? (
        <SubPage title={TITLES[page]} onBack={() => setPage(null)}>
          {page === 'profile' ? <ProfilePage /> : null}
          {page === 'appearance' ? <AppearancePage /> : null}
          {page === 'phone' ? <PhonePage /> : null}
          {page === 'about' ? <AboutPage /> : null}
        </SubPage>
      ) : (
        <SettingsHome onOpen={setPage} onOpenConnection={onOpenConnection} />
      )}
    </>
  );
}

/** Página inicial dos Ajustes: cartão de perfil + grupos de opções. */
function SettingsHome({ onOpen, onOpenConnection }: { onOpen: (p: Page) => void; onOpenConnection: () => void }) {
  const t = useTheme();
  const { mode, accent } = useThemeMode();
  const { prefs } = useTv();
  const { wifi, bt } = useConnectionStatus();
  const name = prefs.userName?.trim();
  return (
    <Screen>
      <Txt style={{ fontSize: 30, fontWeight: '800', marginTop: 4 }}>Ajustes</Txt>

      <Pressable
        onPress={() => onOpen('profile')}
        accessibilityRole="button"
        accessibilityLabel="Editar perfil"
        style={({ pressed }) => ({
          flexDirection: 'row',
          alignItems: 'center',
          gap: 16,
          padding: 18,
          borderRadius: 24,
          backgroundColor: pressed ? t.panelHi : t.panel,
          borderWidth: 1,
          borderColor: t.border,
        })}
      >
        <View
          style={{
            width: 64,
            height: 64,
            borderRadius: 32,
            backgroundColor: t.blue,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {name ? (
            <Txt style={{ color: t.onColor, fontSize: 28, fontWeight: '800' }}>{name[0].toUpperCase()}</Txt>
          ) : (
            <MaterialCommunityIcons name="account" size={36} color={t.onColor} />
          )}
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt numberOfLines={1} adjustsFontSizeToFit style={{ fontSize: 22, fontWeight: '800' }}>
            {name || 'Seu nome'}
          </Txt>
          <Txt style={{ color: t.dim, fontSize: 14 }}>Toque para editar o perfil</Txt>
        </View>
        <MaterialCommunityIcons name="chevron-right" size={28} color={t.gray} />
      </Pressable>

      <View>
        <Section>Conexão</Section>
        <ListGroup>
          <ListRow
            icon="connection"
            color={t.green}
            title="Wi-Fi e Bluetooth"
            value={`Wi-Fi: ${wifi.short} · Bluetooth: ${bt.short}`}
            chevron
            onPress={onOpenConnection}
          />
        </ListGroup>
      </View>

      <View>
        <Section>Preferências</Section>
        <ListGroup>
          <ListRow
            icon="palette-outline"
            color={t.pink}
            title="Aparência"
            value={`${THEME_LABEL[mode]} · ${ACCENT_LABEL[accent]}`}
            chevron
            onPress={() => onOpen('appearance')}
          />
          <ListRow
            icon="cellphone"
            color={t.orange}
            title="Este celular"
            value={prefs.deviceName || 'Nome e botões de volume'}
            chevron
            onPress={() => onOpen('phone')}
          />
        </ListGroup>
      </View>

      <View>
        <Section>Mais</Section>
        <ListGroup>
          <ListRow
            icon="information-outline"
            color={t.slate}
            title="Sobre"
            value={`Versão ${APP_VERSION} · como o app funciona`}
            chevron
            onPress={() => onOpen('about')}
          />
        </ListGroup>
      </View>
    </Screen>
  );
}
