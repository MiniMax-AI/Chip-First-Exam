import { useEffect, useState } from "react";

/** Data baked into the prerendered HTML at build time (see scripts/prerender). */
function preloaded<T>(url: string): T | undefined {
  return (
    (globalThis as { __PRELOADED__?: Record<string, unknown> }).__PRELOADED__?.[url] as
      | T
      | undefined
  );
}

interface Remote<T> {
  data: T | null;
  error: string | null;
}

async function readError(res: Response): Promise<string> {
  const body = (await res.json().catch(() => null)) as { error?: string; hint?: string } | null;
  return body?.hint ?? body?.error ?? `Request failed with ${res.status}`;
}

const jsonCache = new Map<string, unknown>();
const inflightJson = new Map<string, Promise<unknown>>();

function fetchCachedJson<T>(url: string): Promise<T> {
  if (jsonCache.has(url)) return Promise.resolve(jsonCache.get(url) as T);
  const existing = inflightJson.get(url);
  if (existing) return existing as Promise<T>;
  const req = fetch(url)
    .then(async (res) => {
      if (!res.ok) throw new Error(await readError(res));
      return res.json() as Promise<T>;
    })
    .then((data) => {
      jsonCache.set(url, data);
      inflightJson.delete(url);
      return data;
    })
    .catch((err) => {
      inflightJson.delete(url);
      throw err;
    });
  inflightJson.set(url, req);
  return req;
}

/** Warm the in-memory JSON cache for adjacent routes (e.g. Previous / Next task) so keyboard switching is instant. */
export function prefetchJson(url: string | null | undefined): void {
  if (!url || typeof fetch === "undefined" || preloaded(url) !== undefined || jsonCache.has(url)) {
    return;
  }
  void fetchCachedJson(url).catch(() => {});
}

export function useJson<T>(url: string | null): Remote<T> {
  const readSync = (u: string | null): T | undefined => {
    if (u === null) return undefined;
    const pre = preloaded<T>(u);
    if (pre !== undefined) return pre;
    if (jsonCache.has(u)) return jsonCache.get(u) as T;
    return undefined;
  };

  const [state, setState] = useState<Remote<T>>(() => {
    const sync = readSync(url);
    return sync !== undefined ? { data: sync, error: null } : { data: null, error: null };
  });

  useEffect(() => {
    if (url === null) {
      setState({ data: null, error: null });
      return;
    }
    const sync = readSync(url);
    if (sync !== undefined) {
      setState({ data: sync, error: null });
      return;
    }
    let cancelled = false;
    fetchCachedJson<T>(url)
      .then((data) => {
        if (!cancelled) setState({ data, error: null });
      })
      .catch((err: Error) => {
        if (!cancelled) setState({ data: null, error: err.message });
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  return state;
}

export function useText(url: string | null): Remote<string> {
  const [state, setState] = useState<Remote<string>>({ data: null, error: null });

  useEffect(() => {
    if (url === null) {
      setState({ data: null, error: null });
      return;
    }
    let cancelled = false;
    fetch(url)
      .then(async (res) => {
        if (!res.ok) throw new Error(await readError(res));
        return res.text();
      })
      .then((data) => {
        if (!cancelled) setState({ data, error: null });
      })
      .catch((err: Error) => {
        if (!cancelled) setState({ data: null, error: err.message });
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  return state;
}
