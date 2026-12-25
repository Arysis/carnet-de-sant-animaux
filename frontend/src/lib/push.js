import { post, del, session } from './api.js';

export const supported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const needsInstall = () => /iphone|ipad/i.test(navigator.userAgent) && !supported();

const registration = async () => {
  const r = await navigator.serviceWorker.getRegistration();
  if (!r) throw new Error('Les notifications marchent seulement sur la version en ligne de l’app.');
  return navigator.serviceWorker.ready;
};
export async function isOn() {
  if (!supported() || !(await navigator.serviceWorker.getRegistration())) return false;
  return !!(await (await registration()).pushManager.getSubscription()) && Notification.permission === 'granted';
}
export async function turnOn() {
  const reg = await registration();
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Autorise les notifications dans les réglages de ton navigateur, puis réessaie.');
  const key = Uint8Array.from(atob(session.user.pushKey.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
  await post('/account/push', sub.toJSON());
  await post('/account/push/test');
}
export async function turnOff() {
  if (!supported() || !(await navigator.serviceWorker.getRegistration())) return;
  const sub = await (await registration()).pushManager.getSubscription();
  if (sub) { await del('/account/push', { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe(); }
}
