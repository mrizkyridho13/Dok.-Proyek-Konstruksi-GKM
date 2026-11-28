import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.gkm.proyekdocs',
  appName: 'GKM DOCUPRO',
  webDir: 'dist',
  android: {
    allowMixedContent: false,
  },
  plugins: {
    Media: {
      androidGalleryMode: true,
    },
  },
};

export default config;
