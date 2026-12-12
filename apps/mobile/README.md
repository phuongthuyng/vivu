# @vivu/mobile — customer app (Expo)

Expo SDK 58 · Expo Router (file-based routes in `src/app`) · native tabs · TanStack Query · typed `@vivu/api-client`.
Same customer journey as the website: search → hotel → checkout → sandbox payment → confirmation → my trips → cancel.

```bash
pnpm --filter @vivu/mobile start        # scan the QR code with Expo Go (phone on the same Wi-Fi as the laptop)
pnpm --filter @vivu/mobile web          # quick preview in the browser on :8081
```
The app finds the API automatically in development (the machine serving the JS bundle, `10.0.2.2` on the Android
emulator, `localhost` on web). Override with `EXPO_PUBLIC_API_URL=http://192.168.1.10:8080`.
Demo login: `customer@vivu.test` / `Vivu@2026`.

| Route | Figma frame |
|---|---|
| `(tabs)/index` | 04 · Trang chủ |
| `search` | 06 · Kết quả tìm kiếm |
| `hotel/[slug]` | 08 · Chi tiết khách sạn |
| `checkout` | 09 · Thanh toán |
| `booking/result` | 10 · Đặt phòng thành công (also the `vivu://booking/result` deep link) |
| `(tabs)/trips`, `trip/[code]` | 15 · Chuyến đi, 44 · Chi tiết đặt chỗ, 45 · Huỷ & hoàn tiền |
| `(tabs)/account`, `login` | 11 · Tài khoản, 03 · Đăng nhập |

## How payment returns to the app
`checkout` creates the booking (idempotency key kept for retries), asks the API for a payment session with
`returnUrl = Linking.createURL('booking/result')`, and opens the provider in `WebBrowser.openAuthSessionAsync`. The
provider redirects to `vivu://booking/result?code=…&status=success` (Expo Go: `exp://…`, allowed only by the API's
`dev` profile), the in-app browser closes, and the result screen polls until the booking is `CONFIRMED`.
The API rejects any other return URL (open-redirect protection, covered by `BookingFlowIT`).

## Security
- Refresh token in the iOS Keychain / Android Keystore via `expo-secure-store` (`src/lib/token-store.ts`);
  the access token lives only in memory and is refreshed single-flight before it expires.
- The web preview build uses `sessionStorage` instead (`token-store.web.ts`).

## Layout (per the Expo project-structure guide)
`src/app` routes only · `src/screens` screen bodies · `src/components` shared UI · `src/lib` API, auth, formatting ·
`src/constants/theme.ts` maps the shared design tokens (light theme only).
