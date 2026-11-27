"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { api } from "./api";

/** ذاكرة طلبات خفيفة (stale-while-revalidate) مشتركة بين الشاشات. */
type Entry = { data?: unknown; error?: Error; at: number; inflight?: Promise<void>; version: number };

const cache = new Map<string, Entry>();
const listeners = new Map<string, Set<() => void>>();

function emit(key: string) {
  listeners.get(key)?.forEach((fn) => fn());
}

function entry(key: string): Entry {
  let e = cache.get(key);
  if (!e) {
    e = { at: 0, version: 0 };
    cache.set(key, e);
  }
  return e;
}

async function load(key: string) {
  const e = entry(key);
  if (e.inflight) return e.inflight;
  e.inflight = (async () => {
    try {
      e.data = await api(key);
      e.error = undefined;
    } catch (err) {
      e.error = err instanceof Error ? err : new Error("تعذر التحميل");
    } finally {
      e.at = Date.now();
      e.inflight = undefined;
      e.version++;
      emit(key);
    }
  })();
  emit(key);
  return e.inflight;
}

/** إعادة جلب كل المفاتيح التي تبدأ بأي من البادئات (مثلاً "/api/provider/bookings"). */
export function invalidate(...prefixes: string[]) {
  for (const key of cache.keys()) {
    if (prefixes.some((p) => key.startsWith(p))) {
      const e = entry(key);
      e.at = 0;
      if (listeners.get(key)?.size) load(key);
    }
  }
}

/** تحديث محلي فوري للبيانات (قبل رد الخادم). */
export function mutateCache<T>(key: string, fn: (prev: T | undefined) => T) {
  const e = entry(key);
  e.data = fn(e.data as T | undefined);
  e.version++;
  emit(key);
}

export function clearCache() {
  cache.clear();
}

type Options = { refreshMs?: number; staleMs?: number };

export function useApi<T>(key: string | null, opts: Options = {}) {
  const { refreshMs, staleMs = 15_000 } = opts;
  const subscribe = useCallback(
    (fn: () => void) => {
      if (!key) return () => undefined;
      let set = listeners.get(key);
      if (!set) {
        set = new Set();
        listeners.set(key, set);
      }
      set.add(fn);
      return () => {
        set!.delete(fn);
      };
    },
    [key],
  );
  const version = useSyncExternalStore(
    subscribe,
    () => (key ? entry(key).version * 2 + (entry(key).inflight ? 1 : 0) : -1),
    () => -1,
  );

  useEffect(() => {
    if (!key) return;
    const e = entry(key);
    if (!e.at || Date.now() - e.at > staleMs) load(key);
  }, [key, staleMs]);

  // تحديث عند العودة للنافذة + تحديث دوري اختياري
  useEffect(() => {
    if (!key) return;
    const onFocus = () => {
      if (document.visibilityState === "visible" && Date.now() - entry(key).at > staleMs) load(key);
    };
    document.addEventListener("visibilitychange", onFocus);
    window.addEventListener("focus", onFocus);
    const t = refreshMs
      ? window.setInterval(() => {
          if (document.visibilityState === "visible") load(key);
        }, refreshMs)
      : undefined;
    return () => {
      document.removeEventListener("visibilitychange", onFocus);
      window.removeEventListener("focus", onFocus);
      if (t) window.clearInterval(t);
    };
  }, [key, refreshMs, staleMs]);

  const e = key ? entry(key) : undefined;
  void version;
  const reload = useCallback(() => (key ? load(key) : Promise.resolve()), [key]);
  return {
    data: e?.data as T | undefined,
    error: e?.data === undefined ? e?.error : undefined,
    loading: !!key && e?.data === undefined && !e?.error,
    validating: !!e?.inflight,
    reload,
  };
}

/** حالة تنفيذ إجراء (زر) مع منع التكرار. */
export function useAction() {
  const [busy, setBusy] = useState<string | null>(null);
  const ref = useRef<string | null>(null);
  const run = useCallback(async <R>(id: string, fn: () => Promise<R>): Promise<R | undefined> => {
    if (ref.current) return undefined;
    ref.current = id;
    setBusy(id);
    try {
      return await fn();
    } finally {
      ref.current = null;
      setBusy(null);
    }
  }, []);
  return { busy, run };
}
