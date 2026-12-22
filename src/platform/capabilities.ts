// Centralized Platform Capability Layer
// Provides unified detection and safe fallbacks across Web/PWA and Capacitor Native.

export type PlatformRuntime = 'web' | 'pwa' | 'capacitor-ios' | 'capacitor-android';

export interface PlatformCapabilities {
  runtime: PlatformRuntime;
  isNative: boolean;
  camera: boolean;
  microphone: boolean;
  speechRecognition: boolean;
  notifications: boolean;
  nativeWidgets: boolean;
  appleHealth: boolean;
  healthConnect: boolean;
  haptics: boolean;
}

export function detectPlatformRuntime(): PlatformRuntime {
  if (typeof window === 'undefined') return 'web';
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean; getPlatform?: () => string } }).Capacitor;
  if (cap?.isNativePlatform?.()) {
    const p = cap.getPlatform?.();
    if (p === 'ios') return 'capacitor-ios';
    if (p === 'android') return 'capacitor-android';
  }
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  return isStandalone ? 'pwa' : 'web';
}

export function getPlatformCapabilities(): PlatformCapabilities {
  const runtime = detectPlatformRuntime();
  const isNative = runtime === 'capacitor-ios' || runtime === 'capacitor-android';
  const hasWindow = typeof window !== 'undefined';
  const hasSpeech =
    hasWindow &&
    ('SpeechRecognition' in window || 'webkitSpeechRecognition' in window);

  return {
    runtime,
    isNative,
    camera: hasWindow && Boolean(navigator.mediaDevices?.getUserMedia || isNative),
    microphone: hasWindow && Boolean(navigator.mediaDevices?.getUserMedia || isNative),
    speechRecognition: hasSpeech,
    notifications: hasWindow && ('Notification' in window || isNative),
    nativeWidgets: runtime === 'capacitor-ios' || runtime === 'capacitor-android',
    appleHealth: runtime === 'capacitor-ios',
    healthConnect: runtime === 'capacitor-android',
    haptics: isNative || (hasWindow && 'vibrate' in navigator),
  };
}
