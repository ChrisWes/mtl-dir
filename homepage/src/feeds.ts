import { useEffect, useState } from 'react';

export const DIRECTORY_URL = 'https://mtl.yaxy.uk';

export type PublicMember = { role: string; location: string | null };
export type GovernanceMember = { name: string; role: string | null };

// Fetches a public feed from the directory. Returns null while loading and
// [] on any failure, so sections can hide themselves instead of breaking.
export function useFeed<T>(path: string, key: string): T[] | null {
  const [items, setItems] = useState<T[] | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`${DIRECTORY_URL}${path}`, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('bad response'))))
      .then((data: Record<string, unknown>) => {
        const list = data[key];
        setItems(Array.isArray(list) ? (list as T[]) : []);
      })
      .catch(() => {
        if (!controller.signal.aborted) setItems([]);
      });
    return () => controller.abort();
  }, [path, key]);

  return items;
}
