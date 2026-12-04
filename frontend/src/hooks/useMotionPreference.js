import { useSyncExternalStore } from 'react';

const query = window.matchMedia('(prefers-reduced-motion: reduce)');
const eventName = 'pathwise-motion';
const storageKey = 'pathwise-reduce-motion';
function savedPreference() {
  try { return localStorage.getItem(storageKey) === 'true'; } catch { return false; }
}
let requested = savedPreference();
function isReduced() { return requested || query.matches; }
function subscribe(listener) {
  query.addEventListener('change', listener);
  window.addEventListener(eventName, listener);
  return () => {
    query.removeEventListener('change', listener);
    window.removeEventListener(eventName, listener);
  };
}
function syncDocument() {
  document.documentElement.dataset.motion = isReduced() ? 'reduce' : 'full';
}
syncDocument();
query.addEventListener('change', syncDocument);

export function setReduceMotion(value) {
  requested = value;
  try { localStorage.setItem(storageKey, String(value)); } catch { /* session preference */ }
  syncDocument();
  window.dispatchEvent(new Event(eventName));
}
export function useMotionPreference() {
  return useSyncExternalStore(subscribe, isReduced, () => false);
}
export function useMotionSetting() {
  return useSyncExternalStore(subscribe, () => requested, () => false);
}
