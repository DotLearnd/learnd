'use client';
import { useEffect } from 'react';

export const SW_BASE = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** Registers the offline service worker in production builds. */
export function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register(`${SW_BASE}/sw.js`, { scope: `${SW_BASE}/` }).catch(() => {});
  }, []);
  return null;
}

/** Asks the service worker to download every article for offline reading. */
export async function saveAllOffline(paths: string[]): Promise<number> {
  const reg = await navigator.serviceWorker?.ready;
  if (!reg?.active) throw new Error('Offline reading needs the installed app or a production build.');
  return new Promise((resolve, reject) => {
    const ch = new MessageChannel();
    ch.port1.onmessage = e => (e.data?.ok ? resolve(e.data.count) : reject(new Error(e.data?.error || 'Download failed')));
    reg.active!.postMessage({ type: 'precache', urls: paths.map(p => SW_BASE + p) }, [ch.port2]);
  });
}
