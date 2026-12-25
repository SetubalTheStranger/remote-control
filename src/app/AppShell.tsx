import { ReactNode, useCallback, useEffect, useState } from 'react';
import { BackHandler, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTv } from '../state/TvProvider';
import { useTabBarHidden } from '../ui';
import { useTheme } from '../theme';
import { PcKeyboardScreen, PcMouseScreen } from '../features/pc/PcScreen';
import { RemoteScreen } from '../features/remote/RemoteScreen';
import { ChannelsScreen } from '../features/channels/ChannelsScreen';
import { AppsScreen } from '../features/apps/AppsScreen';
import { SettingsScreen } from '../features/settings/SettingsScreen';
import { TextBar } from '../features/keyboard/TextBar';
import { ConnectionScreen } from '../features/connection/ConnectionScreen';
import { DeviceSwitch } from './DeviceSwitch';
import { Header } from './Header';
import { Intro } from './Intro';
import { Notice } from './Notice';
import { Tab, TabBar } from './TabBar';

/** Estrutura da tela: topo (status), barra de texto, a aba aberta, aviso flutuante e a barra de abas. */
export function AppShell() {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const { keyboard, device } = useTv();
  const pc = device === 'pc';
  const barHidden = useTabBarHidden();
  const [openTab, setTabState] = useState<Tab>('remote');
  // O modo PC é uma tela só (mouse ou teclado), sem abas.
  const tab = pc ? 'remote' : openTab;
  const [pcKeyboard, setPcKeyboard] = useState(false);
  const showMouse = useCallback(() => setPcKeyboard(false), []);
  const [visited, setVisited] = useState<Record<Tab, boolean>>({
    remote: true,
    channels: false,
    apps: false,
    settings: false,
  });
  const setTab = (next: Tab) => {
    setVisited((v) => (v[next] ? v : { ...v, [next]: true }));
    setTabState(next);
  };
  const [intro, setIntro] = useState(true);
  const [connection, setConnection] = useState(false);

  // Botão "voltar" do Android: de qualquer aba, volta para o Controle (no Controle, sai do app).
  useEffect(() => {
    if (tab === 'remote') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      setTab('remote');
      return true;
    });
    return () => sub.remove();
  }, [tab]);

  if (pc && pcKeyboard)
    return (
      <View style={{ flex: 1, backgroundColor: t.bg }}>
        <PcKeyboardScreen onMouse={showMouse} />
        <Notice />
      </View>
    );

  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: insets.top }}>
      <StatusBar style={t.dark ? 'light' : 'dark'} />
      <Header onOpenConnection={() => setConnection(true)} />
      <DeviceSwitch />
      {keyboard.open ? <TextBar key={keyboard.seq} /> : null}
      <View style={{ flex: 1 }}>
        {/* Abas já abertas continuam montadas (só escondidas): trocar de aba fica instantâneo. */}
        <TabPane show={tab === 'remote'} visited={visited.remote}>
          {pc ? <PcMouseScreen onKeyboard={() => setPcKeyboard(true)} /> : <RemoteScreen />}
        </TabPane>
        <TabPane show={tab === 'channels'} visited={visited.channels}>
          <ChannelsScreen />
        </TabPane>
        <TabPane show={tab === 'apps'} visited={visited.apps}>
          <AppsScreen />
        </TabPane>
        <TabPane show={tab === 'settings'} visited={visited.settings}>
          <SettingsScreen onOpenConnection={() => setConnection(true)} />
        </TabPane>
        {/* Teclado aberto: escurece o resto (mas os botões continuam funcionando). */}
        {keyboard.open ? (
          <View
            pointerEvents="none"
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: t.backdrop,
              opacity: 0.55,
            }}
          />
        ) : null}
      </View>
      {barHidden || pc ? null : <TabBar tab={tab} onChange={setTab} />}
      <Notice />
      <ConnectionScreen visible={connection} onClose={() => setConnection(false)} />
      {intro ? <Intro onDone={() => setIntro(false)} /> : null}
    </View>
  );
}

/** Uma aba: só monta na primeira visita; depois fica escondida quando não está aberta. */
function TabPane({ show, visited, children }: { show: boolean; visited: boolean; children: ReactNode }) {
  if (!visited) return null;
  return <View style={{ flex: 1, display: show ? 'flex' : 'none' }}>{children}</View>;
}
