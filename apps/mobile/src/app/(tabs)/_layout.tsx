import { NativeTabs } from 'expo-router/native-tabs';
import { Platform } from 'react-native';
import { C } from '@/constants/theme';

const icons = {
  index: { sf: 'house.fill', src: require('@/assets/images/tabIcons/home.png'), label: 'Trang chủ' },
  explore: { sf: 'safari', src: require('@/assets/images/tabIcons/explore.png'), label: 'Khám phá' },
  trips: { sf: 'suitcase.fill', src: require('@/assets/images/tabIcons/trips.png'), label: 'Chuyến đi' },
  saved: { sf: 'heart', src: require('@/assets/images/tabIcons/saved.png'), label: 'Đã lưu' },
  account: { sf: 'person.crop.circle', src: require('@/assets/images/tabIcons/account.png'), label: 'Tài khoản' },
} as const;

/** Native tab bar (UITabBar / Material bottom navigation). Figma component "Bottom Navigation": 5 tabs. */
export default function TabsLayout() {
  return (
    <NativeTabs backgroundColor={C.surface} indicatorColor={C.brandSubtle} labelStyle={{ selected: { color: C.inkBrand } }}>
      {(['index', 'explore', 'trips', 'saved', 'account'] as const).map((name) => (
        <NativeTabs.Trigger key={name} name={name}>
          <NativeTabs.Trigger.Label>{icons[name].label}</NativeTabs.Trigger.Label>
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
