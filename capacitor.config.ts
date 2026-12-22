const config = {
  appId: 'app.dearlife.unified',
  appName: 'Dear, Life',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    iosScheme: 'dearlife',
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: '#FDFBF9',
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#FDFBF9',
    },
  },
};

export default config;
