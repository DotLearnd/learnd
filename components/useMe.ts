'use client';
// Whether the signed-in learner is an admin or suspended. Asked once per sign-in and shared.
import { useEffect, useState } from 'react';
import { useStore } from './Store';
import { communityEnabled, fetchMe, type Me } from '@/lib/community';

const cache = new Map<string, Promise<Me>>();

export function useMe(): Me & { loading: boolean } {
  const { user, ready } = useStore();
  const [me, setMe] = useState<Me & { loading: boolean }>({ admin: false, banned: false, loading: true });
  useEffect(() => {
    if (!ready) return;
    if (!communityEnabled || !user) { setMe({ admin: false, banned: false, loading: false }); return; }
    let alive = true;
    if (!cache.has(user.id)) cache.set(user.id, fetchMe(user.id).catch(() => { cache.delete(user.id); return { admin: false, banned: false }; }));
    cache.get(user.id)!.then(m => alive && setMe({ ...m, loading: false }));
    return () => { alive = false; };
  }, [user, ready]);
  return me;
}
