// Offline shim for '@instinct/files': single-file build has no router or file host.
import React, { useCallback, useRef, useState } from 'react';

export const FileRouter = ({ children }: { children?: React.ReactNode }) => children;
export const FileCard = ({ children, ...props }: any) => <main className="offline-game" {...props}>{children}</main>;

export function useLocalState<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw === null ? initial : JSON.parse(raw);
    } catch {
      return initial;
    }
  });
  const ref = useRef(value);
  const write = useCallback((next: T | ((prev: T) => T)) => {
    const v = typeof next === 'function' ? (next as (prev: T) => T)(ref.current) : next;
    ref.current = v;
    setValue(v);
    try { localStorage.setItem(key, JSON.stringify(v)); } catch {}
  }, [key]);
  return [value, write, { ready: true, status: 'saved' }] as const;
}
