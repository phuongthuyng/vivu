import { useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { BookingResult } from '@/screens/booking-result';

// On web the payment page runs in a popup; this closes it and hands the return URL back to the opener.
WebBrowser.maybeCompleteAuthSession();

/** Also reachable as the deep link vivu://booking/result?code=…&status=… sent back by the payment provider. */
export default function BookingResultRoute() {
  const p = useLocalSearchParams<{ code: string; status?: string }>();
  return <BookingResult code={p.code} status={p.status} />;
}
