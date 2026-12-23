import assert from 'node:assert/strict';
import test from 'node:test';
import { ServerUnavailable, waitForServer } from './server-readiness.ts';

const up = () => new Response(JSON.stringify({ status: 'UP' }), { status: 200 });
function clock() {
  let time = 0;
  return { now: () => time, sleep: async (ms) => { time += ms; } };
}
test('Attende anche 140 secondi di HTTP 503 prima di aprire il servizio', async () => {
  const timer = clock();
  let requests = 0;
  await waitForServer({ ...timer, signal: new AbortController().signal,
    fetchImpl: async (url, options) => {
      assert.equal(url, 'https://duspicci-api.onrender.com/api/health');
      assert.equal(options.cache, 'no-store');
      requests++;
      return timer.now() < 140_000 ? new Response('', { status: 503 }) : up();
    },
  });
  assert.equal(timer.now(), 140_000);
  assert.equal(requests, 29);
});
test('Una pagina HTML di risveglio HTTP 200 non viene scambiata per server pronto', async () => {
  const timer = clock();
  let requests = 0;
  await waitForServer({ ...timer, signal: new AbortController().signal,
    fetchImpl: async () => ++requests === 1 ? new Response('<html>Loading</html>') : up(),
  });
  assert.equal(requests, 2);
});
test('Dopo quattro minuti di 503 termina con un errore, senza richieste infinite', async () => {
  const timer = clock();
  let requests = 0;
  await assert.rejects(waitForServer({ ...timer, signal: new AbortController().signal,
    fetchImpl: async () => { requests++; return new Response('', { status: 503 }); },
  }), (error) => error instanceof ServerUnavailable && error.code === 'HTTP_503');
  assert.equal(timer.now(), 240_000);
  assert.equal(requests, 48);
});
test('Un errore definitivo HTTP 403 non viene ripetuto', async () => {
  const timer = clock();
  let requests = 0;
  await assert.rejects(waitForServer({ ...timer, signal: new AbortController().signal,
    fetchImpl: async () => { requests++; return new Response('', { status: 403 }); },
  }), (error) => error.code === 'HTTP_403');
  assert.equal(requests, 1);
});
test('La chiusura dell’app annulla l’attesa e non invia richieste successive', async () => {
  const controller = new AbortController();
  let requests = 0;
  const result = waitForServer({ signal: controller.signal,
    fetchImpl: async () => { requests++; return new Response('', { status: 503 }); },
  });
  setTimeout(() => controller.abort(), 10);
  await assert.rejects(result, /Cancelled/);
  assert.equal(requests, 1);
});
test('Anche una richiesta bloccata viene interrotta entro il tempo residuo', async () => {
  await assert.rejects(waitForServer({ signal: new AbortController().signal, timeoutMs: 30,
    fetchImpl: async (_url, options) => new Promise((_resolve, reject) => {
      options.signal.addEventListener('abort', () => reject(new Error('Aborted')), { once: true });
    }),
  }), (error) => error.code === 'NETWORK_TIMEOUT');
});
