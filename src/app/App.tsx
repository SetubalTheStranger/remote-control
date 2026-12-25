import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ThemeModeProvider } from '../theme';
import { TabBarVisibilityProvider } from '../ui';
import { TvProvider } from '../state/TvProvider';
import { DataProvider } from '../state/DataProvider';
import { AppShell } from './AppShell';

/** Raiz do app: provedores de estado + a tela. */
export default function App() {
  return (
    <SafeAreaProvider>
      <ThemeModeProvider>
        <TvProvider>
          <DataProvider>
            <TabBarVisibilityProvider>
              <AppShell />
            </TabBarVisibilityProvider>
          </DataProvider>
        </TvProvider>
      </ThemeModeProvider>
    </SafeAreaProvider>
  );
}
