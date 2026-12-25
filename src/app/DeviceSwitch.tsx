import { View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { Segmented } from '../ui';
import { useTv } from '../state/TvProvider';

/** Escolha do que controlar: TV ou PC. */
export function DeviceSwitch({ inset = true }: { inset?: boolean }) {
  const { device, setDevice } = useTv();
  return (
    <View style={inset ? { paddingHorizontal: 20, paddingBottom: 14 } : undefined}>
      <Segmented
        options={[
          { id: 'tv', label: 'TV', icon: 'television' },
          { id: 'pc', label: 'PC', icon: 'laptop' },
        ]}
        value={device}
        onChange={(d) => {
          if (d === device) return;
          Haptics.selectionAsync();
          setDevice(d);
        }}
      />
    </View>
  );
}
