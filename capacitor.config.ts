import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.academiapyq.app',
  appName: 'AcademiaPYQ',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    allowNavigation: [
      'academiapyq.onrender.com',
      'accounts.google.com',
      '*.google.com',
    ],
  },
  plugins: {
    LocalNotifications: {
      iconColor: '#4F46E5',
    },
  },
};

export default config;
