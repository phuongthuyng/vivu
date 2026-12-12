import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';
import { C } from '@/constants/theme';

const icons = {
  index: { sf: 'house.fill', src: require('@/assets/images/tabIcons/home.png') },
  trips: { sf: 'suitcase.fill', src: require('@/assets/images/tabIcons/trips.png') },
  account: { sf: 'person.crop.circle', src: require('@/assets/images/tabIcons/account.png') },
} as const;

/** Native tab bar (UITabBar / Material bottom navigation). Figma: Bottom Navigation component. */
export default function TabsLayout() {
  return (
    <NativeTabs backgroundColor={C.surface} indicatorColor={C.brandSubtle} labelStyle={{ selected: { color: C.inkBrand } }}>
      {(['index', 'trips', 'account'] as const).map((name) => (
        <NativeTabs.Trigger key={name} name={name}>
          <NativeTabs.Trigger.Label>{name === 'index' ? 'Trang chủ' : name === 'trips' ? 'Chuyến đi' : 'Tài khoản'}</NativeTabs.Trigger.Label>
          {Platform.OS === 'ios' ? (
            <NativeTabs.Trigger.Icon sf={icons[name].sf} />
          ) : (
            <NativeTabs.Trigger.Icon src={icons[name].src} renderingMode="template" />
          )}
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
