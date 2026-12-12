import { Alert, Platform } from 'react-native';

/** Native confirmation dialog (Alert on iOS/Android, window.confirm on web). */
export function confirm(title: string, message: string): Promise<boolean> {
  if (Platform.OS === 'web') return Promise.resolve(window.confirm(`${title}\n\n${message}`));
  return new Promise((resolve) =>
    Alert.alert(title, message, [
      { text: 'Không', style: 'cancel', onPress: () => resolve(false) },
      { text: 'Đồng ý', style: 'destructive', onPress: () => resolve(true) },
    ]),
  );
}
