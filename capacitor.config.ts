import type { CapacitorConfig } from '@capacitor/cli'
const config: CapacitorConfig = {
  appId: 'com.feware.afterlight',
  appName: 'Afterlight',
  webDir: 'dist',
  backgroundColor: '#050712',
  ios: { contentInset: 'never', scrollEnabled: false },
}
export default config
