import * as SecureStore from 'expo-secure-store';

/** Refresh token in the iOS Keychain / Android Keystore. */
const KEY = 'vivu.refresh-token';

export const tokenStore = {
  get: () => SecureStore.getItemAsync(KEY),
  set: (value: string) => SecureStore.setItemAsync(KEY, value),
  clear: () => SecureStore.deleteItemAsync(KEY),
};
