import { useState } from 'react';
import { View } from 'react-native';
import { SPACE } from '../../theme';
import { AddTile, Grid, Section, Tile, useContentWidth } from '../../ui';
import { useTv } from '../../state/TvProvider';
import { useData } from '../../state/DataProvider';
import { APP_BRANDS } from '../../config/brands';
import { KEY } from '../../core/protocol/keycodes';
import { moveItem, newId, upsert } from '../../utils/list';
import type { AppShortcut } from '../../types';
import { TvButton } from '../common/TvButton';
import { EditItemModal } from '../common/EditItemModal';

/** Apps salvos e "Apps abertos". Toque abre na TV; segurar edita. */
export function AppsPanel() {
  const { launchApp, link, sendKey } = useTv();
  const { apps, setApps } = useData();
  const content = useContentWidth();
  const [editing, setEditing] = useState<AppShortcut | 'new' | null>(null);
  const [opening, setOpening] = useState<string | null>(null);
  const tile = (content - 12) / 2;
  // Abrir app por link só existe no Wi-Fi.
  const connected = link === 'wifi';
  const current = editing && editing !== 'new' ? editing : null;

  const openApp = (a: AppShortcut) => {
    if (!connected || opening) return;
    setOpening(a.id);
    launchApp(a.link);
    // Dá tempo de ver que abriu antes de fechar o menu.
    setTimeout(() => setOpening(null), 1200);
  };

  return (
    <View style={{ gap: SPACE.section }}>
      <View>
        <Section
          icon="apps"
          hint={
            link === 'bluetooth'
              ? 'Pelo Bluetooth não dá para abrir apps. Use o Wi-Fi.'
              : 'Toque para abrir na TV. Segure para editar.'
          }
        >
          Seus apps
        </Section>
        <Grid cols={2} gap={12}>
          {apps.map((a) => (
            <Tile
              key={a.id}
              width={tile}
              brand={a.brand}
              name={a.name}
              dimmed={!connected}
              active={opening === a.id}
              onPress={() => openApp(a)}
              onLongPress={() => setEditing(a)}
            />
          ))}
          <AddTile width={tile} label="Adicionar app" onPress={() => setEditing('new')} />
        </Grid>
      </View>

      <View>
        <Section icon="view-carousel-outline" hint="Mostra os apps abertos na TV, se o modelo tiver essa tela.">
          Apps abertos
        </Section>
        <TvButton
          height={60}
          icon="view-carousel-outline"
          label="Ver apps abertos"
          fontSize={18}
          onPress={() => sendKey(KEY.APP_SWITCH)}
          a11y="Ver apps abertos na TV"
        />
      </View>

      <EditItemModal
        visible={editing !== null}
        title={current ? 'Editar aplicativo' : 'Novo aplicativo'}
        fields={[
          { key: 'name', label: 'Nome', placeholder: 'Netflix' },
          { key: 'link', label: 'Link de abertura', placeholder: 'https://www.netflix.com/title', keyboardType: 'url' },
        ]}
        initial={current ? { name: current.name, link: current.link } : { name: '', link: '' }}
        brands={APP_BRANDS}
        initialBrand={current?.brand ?? 'outro'}
        onClose={() => setEditing(null)}
        onMove={current ? (d) => setApps((p) => moveItem(p, current.id, d)) : undefined}
        onDelete={
          current
            ? () => {
                setApps((p) => p.filter((a) => a.id !== current.id));
                setEditing(null);
              }
            : undefined
        }
        onSave={(v, brand) => {
          setApps((p) => upsert(p, { id: current?.id ?? newId(), name: v.name.trim(), link: v.link.trim(), brand }));
          setEditing(null);
        }}
      />
    </View>
  );
}
