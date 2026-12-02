import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.sadra.madarzaman',
  appName: 'مدار زمان',
  webDir: 'dist',
  android: {
    backgroundColor: '#000000',
  },
  plugins: {
    LocalNotifications: {
      smallIcon: 'ic_stat_madar',
      iconColor: '#06B6D4',
    },
  },
}

export default config
