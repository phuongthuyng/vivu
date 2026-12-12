import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Button, Field, Message } from '@/components/ui';
import { C } from '@/constants/theme';
import { useAuth } from '@/lib/auth-context';

/** Figma 03 · Đăng nhập / đăng ký. Calls onDone after a successful sign-in. */
export function AuthForm({ onDone }: { onDone?: () => void }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('customer@vivu.test');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    const err = mode === 'login' ? await login(email.trim(), password) : await register(fullName.trim(), email.trim(), password);
    setBusy(false);
    setError(err);
    if (!err) onDone?.();
  }

  return (
    <View style={{ gap: 14 }}>
      {mode === 'register' ? <Field label="Họ và tên" value={fullName} onChangeText={setFullName} autoComplete="name" /> : null}
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
      <Field label="Mật khẩu" value={password} onChangeText={setPassword} secureTextEntry autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
      {mode === 'login' ? <Text style={{ color: C.inkTertiary, fontSize: 12 }}>Tài khoản demo: customer@vivu.test · Vivu@2026</Text> : null}
      {error ? <Message>{error}</Message> : null}
      <Button title={mode === 'login' ? 'Đăng nhập' : 'Tạo tài khoản'} onPress={submit} loading={busy} />
      <Pressable onPress={() => setMode(mode === 'login' ? 'register' : 'login')}>
        <Text style={{ textAlign: 'center', color: C.inkBrand, fontWeight: '700' }}>
          {mode === 'login' ? 'Chưa có tài khoản? Đăng ký' : 'Đã có tài khoản? Đăng nhập'}
        </Text>
      </Pressable>
    </View>
  );
}
