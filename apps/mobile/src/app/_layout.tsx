import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { C } from '@/constants/theme';
import { AuthProvider } from '@/lib/auth';

SplashScreen.preventAutoHideAsync();
setTimeout(() => SplashScreen.hideAsync(), 300);

const theme = { ...DefaultTheme, colors: { ...DefaultTheme.colors, primary: C.brand, background: C.canvas } };

export default function RootLayout() {
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000, retry: 1 } } }));
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <ThemeProvider value={theme}>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerTintColor: C.brand, headerTitleStyle: { color: C.ink }, headerBackButtonDisplayMode: 'minimal' }}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen name="search" options={{ title: 'Kết quả' }} />
            <Stack.Screen name="checkout" options={{ title: 'Thông tin đặt phòng' }} />
            <Stack.Screen name="booking/result" options={{ title: 'Kết quả thanh toán', headerBackVisible: false }} />
            <Stack.Screen name="trip/[code]" options={{ title: 'Chi tiết đặt chỗ' }} />
            <Stack.Screen name="login" options={{ title: 'Đăng nhập', presentation: 'modal' }} />
            <Stack.Screen name="hotel/[slug]" options={{ headerShown: false }} />
          </Stack>
        </ThemeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}
