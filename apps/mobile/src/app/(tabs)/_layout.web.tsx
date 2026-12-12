import { TabList, TabSlot, Tabs, TabTrigger, type TabTriggerSlotProps } from 'expo-router/ui';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { C } from '@/constants/theme';

/** Web preview build: a bottom tab bar drawn with Expo Router's headless tabs (native tabs are iOS/Android only). */
export default function TabsLayout() {
  return (
    <Tabs>
      <TabSlot style={{ flex: 1 }} />
      <TabList style={styles.bar}>
        <TabTrigger name="index" href="/" asChild>
          <TabButton label="Trang chủ" />
        </TabTrigger>
        <TabTrigger name="trips" href="/trips" asChild>
          <TabButton label="Chuyến đi" />
        </TabTrigger>
        <TabTrigger name="account" href="/account" asChild>
          <TabButton label="Tài khoản" />
        </TabTrigger>
      </TabList>
    </Tabs>
  );
}

function TabButton({ label, isFocused, ref: _ref, ...props }: TabTriggerSlotProps & { label: string }) {
  // The slot's ref targets a View component type that Pressable's ref typing rejects; navigation only needs onPress.
  return (
    <Pressable {...props} style={styles.button}>
      <View style={[styles.pill, isFocused && { backgroundColor: C.brandSubtle }]}>
        <Text style={[styles.label, isFocused && { color: C.inkBrand }]}>{label}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', backgroundColor: C.surface, borderTopWidth: 1, borderTopColor: C.line, paddingVertical: 8 },
  button: { flex: 1, alignItems: 'center' },
  pill: { borderRadius: 999, paddingHorizontal: 16, paddingVertical: 6 },
  label: { fontSize: 13, fontWeight: '700', color: C.inkSecondary },
});
