import { router } from 'expo-router';
import { ScrollView } from 'react-native';
import { C } from '@/constants/theme';
import { AuthForm } from '@/screens/auth-form';

export default function LoginRoute() {
  return (
    <ScrollView style={{ backgroundColor: C.canvas }} contentContainerStyle={{ padding: 20 }} keyboardShouldPersistTaps="handled">
      <AuthForm onDone={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
    </ScrollView>
  );
}
