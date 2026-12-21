# FEWARE: AFTERLIGHT

FeWare · Phaser 3, TypeScript, Vite ve Capacitor 6 ile çevrimdışı oynanabilen chillwave idle tycoon oyunu.

## Web

```sh
npm ci
npm run dev
npm run build
npm run standalone
```

## iOS & GitHub Actions

- Uygulama kimliği: `com.feware.afterlight`, Ad: `Afterlight`, Web kökü: `dist`.
- `main` dalına push yapıldığında `.github/workflows/ios-build.yml` macOS çalıştırıcısı üzerinde `Afterlight-unsigned.ipa` artifact'ını üretir (`Summary -> Artifacts -> Afterlight-unsigned`).
- İmzalı dağıtım için gereken GitHub Secrets adları: `IOS_CERTIFICATE_BASE64`, `IOS_CERTIFICATE_PASSWORD`, `IOS_PROVISIONING_PROFILE_BASE64`, `KEYCHAIN_PASSWORD`, `APPLE_TEAM_ID`, `IOS_CODE_SIGN_IDENTITY`.
