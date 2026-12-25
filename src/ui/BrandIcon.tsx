import { Image, View } from 'react-native';
import { FontAwesome5, MaterialCommunityIcons } from '@expo/vector-icons';
import { LOGOS } from '../config/logos';
import { BRANDS } from '../config/brands';
import { useTheme } from '../theme';
import { Txt } from './Txt';

/** Logo da marca (se existir em assets/logos) ou um quadrado com a cor e o nome da marca. */
export function BrandIcon({ brand, name, size = 56 }: { brand?: string; name?: string; size?: number }) {
  const t = useTheme();
  const b = brand ? BRANDS[brand] : undefined;
  const img = brand ? LOGOS[brand] : undefined;
  const radius = size * 0.24;

  if (img) {
    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: '#DCDDE1',
          alignItems: 'center',
          justifyContent: 'center',
          padding: size * 0.1,
          overflow: 'hidden',
        }}
      >
        <Image source={img} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
      </View>
    );
  }

  const text = brand === 'outro' || !b?.text ? (name ?? '?').slice(0, 2) : b.text;
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        backgroundColor: b?.color ?? t.panelHi,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {b?.fa ? (
        <FontAwesome5 name={b.fa as any} brand size={size * 0.5} color="#F2F2F4" />
      ) : brand === 'outro' && !name ? (
        <MaterialCommunityIcons name="television-classic" size={size * 0.5} color="#F2F2F4" />
      ) : (
        <Txt style={{ color: '#F2F2F4', fontWeight: '800', fontSize: size * (text.length > 3 ? 0.26 : 0.34) }}>
          {text}
        </Txt>
      )}
    </View>
  );
}
