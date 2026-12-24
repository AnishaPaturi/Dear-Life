import { Capacitor, registerPlugin } from '@capacitor/core';
type Permission = NotificationPermission | 'unsupported';
const native = () => Capacitor.getPlatform() === 'ios';
const bridge = registerPlugin<{
 permission():Promise<{status:NotificationPermission}>;
 request():Promise<{status:NotificationPermission}>;
 schedule(options:{id:string;title:string;body:string;delay:number}):Promise<void>;
 cancel(options:{id:string}):Promise<void>;
}>('DearLifeNotifications');
let nativePermission:Permission = 'default';
export async function refreshNotificationPermission():Promise<Permission> {
 if (!native()) return getNotificationPermission();
 try { nativePermission=(await bridge.permission()).status; } catch { nativePermission='unsupported'; }
 return nativePermission;
}
export async function scheduleNativeNotification(id:string,title:string,body:string,at:Date):Promise<boolean> {
 if (!native() || await refreshNotificationPermission() !== 'granted' || !Number.isFinite(at.getTime()) || at.getTime()<=Date.now()) return false;
 try { await bridge.schedule({id,title,body,delay:Math.max(1,(at.getTime()-Date.now())/1000)}); return true; } catch {return false;}
}
export async function cancelNativeNotification(id:string):Promise<boolean> {
 if (!native()) return false;
 try {await bridge.cancel({id});return true;}catch{return false;}
}
export function isNotificationSupported(): boolean {
  return native() || typeof window !== 'undefined' && 'Notification' in window;
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (native()) return nativePermission;
  if (!isNotificationSupported()) return 'unsupported';
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if(native()){try {nativePermission=(await bridge.request()).status;return nativePermission;}catch{return 'unsupported';}}
  if (!isNotificationSupported()) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function sendLocalNotification(title: string, body: string, tag?: string): boolean {
  if(native()){void sendConfirmedLocalNotification(title,body,tag??'dear-life-reminder');return false;}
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
  if(native()){if(await refreshNotificationPermission()!=='granted')return false;try{await bridge.schedule({id:tag,title,body,delay:1});return true;}catch{return false;}}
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

export const usesNativeNotifications = native;
let reminderQueue = Promise.resolve();
export function reconcileNativeReminders(items:{id:string;body:string;at:Date}[], active:()=>boolean = ()=>true):Promise<void> {
 if(!native()) return Promise.resolve();
 const run=async()=>{
  if(!active())return;
  const key='dearlife:native-reminders:v1';
  let previous:string[];
  try{previous=JSON.parse(localStorage.getItem(key)||'[]');if(!Array.isArray(previous))return;}catch{return;}
  const desired=new Set(items.map(i=>i.id));
  const remaining=new Set(previous);
  for(const id of previous){if(!active())return;if(!desired.has(id)&&await cancelNativeNotification(id)){remaining.delete(id);localStorage.setItem(key,JSON.stringify([...remaining]));}}
  for(const item of items){if(!active())return;remaining.add(item.id);localStorage.setItem(key,JSON.stringify([...remaining]));await scheduleNativeNotification(item.id,'Dear, Life',item.body,item.at);}
 };
 reminderQueue=reminderQueue.then(run,run).catch(()=>{});
 return reminderQueue;
}
