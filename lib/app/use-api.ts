"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "./api";

export type Query<T> = { data: T | null; error: ApiError | null; loading: boolean; reload: () => void };

/**
 * Runs `fn` when `key` changes. Pass `key = null` to stay idle.
 * A newer request always wins, so a slow reply for an old key never overwrites a fresh one.
 */
export function useApi<T>(key: string | null, fn: () => Promise<T>): Query<T> {
  const [state, setState] = useState<{ key: string | null; data: T | null; error: ApiError | null }>({ key: null, data: null, error: null });
  const [tick, setTick] = useState(0);
  const latest = useRef(fn);
  latest.current = fn;

  useEffect(() => {
    if (key == null) return;
    let live = true;
    latest.current().then(
      (data) => live && setState({ key, data, error: null }),
      (e) => live && setState({ key, data: null, error: e instanceof ApiError ? e : new ApiError(0, String(e)) }),
    );
    return () => {
      live = false;
    };
  }, [key, tick]);

  const settled = key != null && state.key === key;
  return {
    data: settled ? state.data : null,
    error: settled ? state.error : null,
    loading: key != null && !settled,
    reload: useCallback(() => {
      setState((s) => ({ ...s, key: null }));
      setTick((t) => t + 1);
    }, []),
  };
}
