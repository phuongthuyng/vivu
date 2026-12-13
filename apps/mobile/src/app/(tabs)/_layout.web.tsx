import { TabList, TabSlot, Tabs, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Icon } from '@/components/icon';
import { C } from '@/constants/theme';
import type { IconName } from '@vivu/design-tokens/icons';

const TABS: { name: string; href: '/' | '/explore' | '/trips' | '/saved' | '/account'; label: string; icon: IconName }[] = [
  { name: 'index', href: '/', label: 'Trang chủ', icon: 'home' },
  { name: 'explore', href: '/explore', label: 'Khám phá', icon: 'compass' },
  { name: 'trips', href: '/trips', label: 'Chuyến đi', icon: 'briefcase' },
  { name: 'saved', href: '/saved', label: 'Đã lưu', icon: 'heart' },
  { name: 'account', href: '/account', label: 'Tài khoản', icon: 'user' },
];

/** Web preview build: a bottom tab bar drawn with Expo Router's headless tabs (native tabs are iOS/Android only). */
export default function TabsLayout() {
  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />
      <TabList style={styles.bar}>
        {TABS.map((t) => (
          <TabTrigger key={t.name} name={t.name} href={t.href} asChild>
            <TabButton label={t.label} icon={t.icon} />
          </TabTrigger>
        ))}
      </TabList>
    </Tabs>
  );
}

function TabButton({ label, icon, isFocused, ref: _ref, ...props }: TabTriggerSlotProps & { label: string; icon: IconName }) {
  // The slot's ref targets a View component type that Pressable's ref typing rejects; navigation only needs onPress.
  return (
    <Pressable {...props} style={styles.button}>
      <View style={[styles.pill, isFocused && { backgroundColor: C.brandSubtle }]}>
        <Icon name={icon} size={22} color={isFocused ? C.inkBrand : C.inkSecondary} />
      </View>
      <Text style={[styles.label, isFocused && { color: C.inkBrand }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: C.surface, borderTopWidth: 1, borderTopColor: C.line, paddingVertical: 8 },
  button: { flex: 1, alignItems: 'center', gap: 2 },
  pill: { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 4 },
  label: { fontSize: 11, fontWeight: '700', color: C.inkSecondary },
});
