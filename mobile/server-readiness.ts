export const APP_URL = 'https://duspicci-api.onrender.com';
export const STARTUP_TIMEOUT_MS = 240_000;

export class ServerUnavailable extends Error {
  code: string;
  constructor(code: string) { super(code); this.code = code; }
}

function pause(milliseconds: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) { reject(new Error('Cancelled')); return; }
    const timer = setTimeout(() => { signal.removeEventListener('abort', cancel); resolve(); }, milliseconds);
    function cancel() { clearTimeout(timer); reject(new Error('Cancelled')); }
    signal.addEventListener('abort', cancel, { once: true });
  });
}

// Polling solo durante l'apertura: nessun ping in background per tenere acceso il servizio.
export async function waitForServer({
  signal, timeoutMs = STARTUP_TIMEOUT_MS, initialDelayMs = 0,
  fetchImpl = fetch, now = Date.now, sleep = pause,
}: {
  signal: AbortSignal;
  timeoutMs?: number;
  initialDelayMs?: number;
  fetchImpl?: typeof fetch;
  now?: () => number;
  sleep?: (milliseconds: number, signal: AbortSignal) => Promise<void>;
}): Promise<void> {
  const deadline = now() + timeoutMs;
  let code = 'SERVER_START_TIMEOUT';
  if (initialDelayMs) await sleep(Math.min(initialDelayMs, timeoutMs), signal);
  while (now() < deadline && !signal.aborted) {
    const request = new AbortController();
    const cancel = () => request.abort();
    signal.addEventListener('abort', cancel, { once: true });
    const timer = setTimeout(cancel, Math.min(20_000, deadline - now()));
    try {
      const response = await fetchImpl(`${APP_URL}/api/health`, {
        signal: request.signal,
        headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
        cache: 'no-store',
      });
      if (response.ok) {
        const body = await response.json().catch(() => null);
        if (body?.status === 'UP') return;
        code = 'SERVER_STARTING';
      } else {
        code = `HTTP_${response.status}`;
        if (response.status < 500 && ![408, 429].includes(response.status)) throw new ServerUnavailable(code);
      }
    } catch (error) {
      if (error instanceof ServerUnavailable) throw error;
      code = request.signal.aborted ? 'NETWORK_TIMEOUT' : 'NETWORK_UNREACHABLE';
    } finally {
      clearTimeout(timer);
      signal.removeEventListener('abort', cancel);
    }
    if (signal.aborted) throw new Error('Cancelled');
    const remaining = deadline - now();
    if (remaining > 0) await sleep(Math.min(5000, remaining), signal);
  }
  if (signal.aborted) throw new Error('Cancelled');
  throw new ServerUnavailable(code);
}
