import { useCallback, useEffect, useState } from "react";

export type Load<T> = { state: "loading" } | { state: "error"; retry: () => void } | { state: "ready"; data: T; reload: () => void };

export function useLoad<T>(fn: () => Promise<T>): Load<T> {
  const [value, set] = useState<{ data?: T; failed?: boolean }>({});
  const run = useCallback(() => { set({}); fn().then((data) => set({ data }), () => set({ failed: true })); }, [fn]);
  useEffect(run, [run]);
  if (value.failed) return { state: "error", retry: run };
  return value.data === undefined ? { state: "loading" } : { state: "ready", data: value.data, reload: run };
}
