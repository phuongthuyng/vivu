import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Card, Loading } from '@/components/ui';
import { C } from '@/constants/theme';
import { API_URL } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';
import { AuthForm } from './auth-form';

/** Figma 11 · Tài khoản. */
export function Account() {
  const insets = useSafeAreaInsets();
  const { user, ready, logout } = useAuth();
  if (!ready) return <Loading />;
  return (
    <ScrollView style={{ backgroundColor: C.canvas }} contentContainerStyle={{ padding: 16, paddingTop: insets.top + 16, gap: 14 }}>
      <Text style={styles.title}>Tài khoản</Text>
      {user ? (
        <>
          <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{user.fullName?.split(' ').slice(-1)[0]?.[0]}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{user.fullName}</Text>
              <Text style={styles.muted}>{user.email}</Text>
            </View>
          </Card>
          <Button title="Đăng xuất" variant="danger" onPress={() => void logout()} />
        </>
      ) : (
        <Card>
          <AuthForm />
        </Card>
      )}
      <Text style={[styles.muted, { textAlign: 'center', fontSize: 11 }]}>API: {API_URL}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  title: { fontSize: 26, fontWeight: '800', color: C.ink },
  avatar: { width: 52, height: 52, borderRadius: 26, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
  avatarText: { color: '#fff', fontSize: 22, fontWeight: '800' },
  name: { fontSize: 18, fontWeight: '700', color: C.ink },
  muted: { fontSize: 14, color: C.inkSecondary },
});
