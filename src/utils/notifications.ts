export function isNotificationSupported(): boolean {
  return typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (!isNotificationSupported()) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function sendLocalNotification(title: string, body: string, tag?: string): boolean {
  if (!isNotificationSupported() || Notification.permission !== 'granted') {
    return false;
  }
  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      navigator.serviceWorker.ready
        .then((reg) => {
          reg.showNotification(title, {
            body,
            icon: '/pwa-192x192.png',
            badge: '/pwa-192x192.png',
            tag: tag || 'dear-life-reminder',
          });
        })
        .catch(() => {
          new Notification(title, { body, icon: '/pwa-192x192.png', tag });
        });
    } else {
      new Notification(title, { body, icon: '/pwa-192x192.png', tag });
    }
    return true;
  } catch {
    return false;
  }
}

/** Await actual notification API acceptance before recording a reminder as delivered. */
export async function sendConfirmedLocalNotification(title: string, body: string, tag: string): Promise<boolean> {
  if (!isNotificationSupported() || Notification.permission !== 'granted') return false;
  try {
    if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration?.active) {
        await registration.showNotification(title, { body, icon: '/pwa-192x192.png', badge: '/pwa-192x192.png', tag });
        return true;
      }
    }
    new Notification(title, { body, icon: '/pwa-192x192.png', tag });
    return true;
  } catch {
    return false;
  }
}
