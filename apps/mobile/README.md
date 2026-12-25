# TradeSphere Mobile (`apps/mobile`)

Expo Router + TypeScript mobile MVP for TradeSphere (Member 4).

## Stack

- Expo SDK 58 + Expo Router + React Native + TypeScript
- `expo-secure-store` for native Keychain/Keystore refresh-token storage
- `@expo/vector-icons`

## Environment Configuration

```bash
cd apps/mobile
cp .env.example .env.local
```

- `EXPO_PUBLIC_API_MODE`: `mock` (default) or `api`
- `EXPO_PUBLIC_API_BASE_URL`:
  - iOS Simulator: `http://127.0.0.1:3002/api/v1`
  - Android Emulator: `http://10.0.2.2:3002/api/v1` (loopback `127.0.0.1` / `localhost` is automatically rewritten to `10.0.2.2` on Android)
  - Physical iOS/Android devices: `http://<YOUR_HOST_LAN_IP>:3002/api/v1` (`10.0.2.2` only works inside the standard Android Emulator)

## Run & Verify

```bash
npm install
npm run typecheck
npx expo start
```
