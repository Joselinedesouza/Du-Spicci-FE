const { execFileSync } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const assert = require('node:assert/strict');
const BASE = 'https://duspicci-api.onrender.com';
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let stage = 'Preparazione';
const issues = [];
let inModal = false;
const pass = (name) => console.log('PASS: ' + name);
function adb(...args) {
  try { return execFileSync('adb', args, { encoding: 'utf8', timeout: 30000, stdio: ['ignore', 'pipe', 'pipe'] }); }
  catch { throw new Error('ADB_ACTION_FAILED'); }
}
const decode = (value) => value.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&').replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)));
function screen() {
  adb('shell', 'uiautomator', 'dump', '--compressed', '/sdcard/duspicci-qa.xml');
  const xml = adb('exec-out', 'cat', '/sdcard/duspicci-qa.xml');
  const nodes = [...xml.matchAll(/<node\b[^>]+>/g)].map(([tag]) => {
    const a = Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(([, k, v]) => [k, decode(v)]));
    const b = [...(a.bounds || '').matchAll(/\d+/g)].map((m) => Number(m[0]));
    return { label: a['content-desc'] || a.text || '', kind: a.class || '', clickable: a.clickable === 'true', enabled: a.enabled !== 'false', b };
  }).filter((n) => n.b.length === 4 && n.b[2] > n.b[0] && n.b[3] > n.b[1]);
  inModal = nodes.some((n) => n.label === 'Chiudi finestra');
  return nodes;
}
let width = 1080, height = 2400;
function swipe(up) { const x = String(width * (inModal ? .5 : .96) | 0); adb('shell', 'input', 'swipe', x, String(height * (up ? .75 : .3) | 0), x, String(height * (up ? .3 : .8) | 0), '300'); }
async function top() { screen(); for (let i = 0; i < 6; i++) swipe(false); await pause(300); }
async function find(label, clickable = false) {
  for (let i = 0; i < 8; i++) {
    const found = screen().filter((n) => (n.label === label || n.label.startsWith(label + ' ')) && (!clickable || n.clickable) && n.enabled && n.b[1] < height - 90);
    if (found.length) return found.at(-1);
    swipe(true); await pause(350);
  }
  throw new Error('UI_CONTROL_NOT_FOUND');
}
async function tap(label) {
  const n = await find(label, true);
  adb('shell', 'input', 'tap', String((n.b[0] + n.b[2]) / 2 | 0), String((n.b[1] + n.b[3]) / 2 | 0));
  await pause(600);
}
async function fill(index, value) {
  const fields = screen().filter((n) => n.kind.endsWith('EditText'));
  const n = fields[index];
  if (!n) throw new Error('UI_INPUT_NOT_FOUND');
  adb('shell', 'input', 'tap', String((n.b[0] + n.b[2]) / 2 | 0), String((n.b[1] + n.b[3]) / 2 | 0));
  adb('shell', 'input', 'keyevent', 'KEYCODE_MOVE_END');
  adb('shell', 'input', 'keyevent', ...Array(80).fill('KEYCODE_DEL'));
  adb('shell', 'input', 'text', value);
  adb('shell', 'input', 'keyevent', 'KEYCODE_BACK');
  await pause(400);
}
async function waitText(text, timeout = 60000) {
  const until = Date.now() + timeout;
  let scans = 0;
  while (Date.now() < until) {
    if (screen().some((n) => n.label.includes(text))) return;
    if (++scans % 16 === 0) await top();
    else swipe(true);
    await pause(1000);
  }
  throw new Error('UI_RESULT_NOT_FOUND');
}
async function go(label, title) {
  await top(); await tap('Apri menu'); await tap(label); await waitText(title);
}
async function eventually(check) {
  for (let i = 0; i < 25; i++) { if (await check()) return; await pause(1000); }
  throw new Error('SAVED_DATA_NOT_CONFIRMED');
}
async function visibleSharedNote(note) {
  await top();
  try { await waitText(note); pass('Visualizzazione APK: ' + note); }
  catch {
    issues.push('Visualizzazione APK: ' + note);
    const nodes = screen();
    const flags = Object.fromEntries(['Il registro con', 'Nessun movimento condiviso', 'Aggiorna registro', 'Caricamento del registro', 'Con chi condividi', 'Il tuo nickname', 'Facciamo i conti', 'La protezione della sessione'].map((text) => [text, nodes.some((n) => n.label.includes(text))]));
    console.log('FAIL: Visualizzazione APK: ' + note + ' (UI_RESULT_NOT_FOUND)');
    console.log('Indicatori tecnici del registro: ' + JSON.stringify(flags));
  }
}
class Client {
  constructor(email, nickname, password) { Object.assign(this, { email, nickname, password, cookie: '', csrf: null }); }
  async request(path, method = 'GET', body) {
    if (method !== 'GET') this.csrf = await this.request('/auth/csrf');
    const headers = { Cookie: this.cookie };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    if (method !== 'GET') headers[this.csrf.headerName] = this.csrf.token;
    const r = await fetch(BASE + '/api' + path, { method, headers, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(30000) });
    for (const cookie of r.headers.getSetCookie()) if (cookie.startsWith('JSESSIONID=')) this.cookie = cookie.split(';')[0];
    if (!r.ok) throw new Error('API_HTTP_' + r.status);
    return r.status === 204 ? undefined : r.json();
  }
  async register() {
    await this.request('/auth/register', 'POST', { email: this.email, nickname: this.nickname, password: this.password, displayName: 'APK QA' });
    this.user = await this.request('/auth/login', 'POST', { email: this.email, password: this.password });
  }
}
async function loginUI(client) {
  await top();
  // Gli unici dati digitati sono credenziali casuali di account riservati alla prova.
  await fill(0, client.email); await fill(1, client.password);
  await tap('Entra nel tuo spazio'); await top(); await waitText('Ogni spicciolo conta.');
}

async function main() {
  const size = adb('shell', 'wm', 'size').match(/(\d+)x(\d+)/);
  if (size) { width = Number(size[1]); height = Number(size[2]); }
  adb('shell', 'settings', 'put', 'secure', 'autofill_service', 'null');
  const suffix = Date.now().toString(36) + randomBytes(2).toString('hex');
  const password = 'Qa9' + randomBytes(16).toString('hex');
  const a = new Client(`apkqa.a.${suffix}@example.invalid`, `qaa_${suffix}`, password);
  const b = new Client(`apkqa.b.${suffix}@example.invalid`, `qab_${suffix}`, password);
  const date = new Date().toISOString().slice(0, 10), month = date.slice(0, 7);
  stage = 'Registrazione e accesso API dei due account di prova';
  await a.register(); await b.register();
  pass(stage);
  stage = 'Accesso dentro APK';
  await loginUI(a); pass(stage);
  if (process.env.APK_TEST_FOCUS === 'shared') {
    stage = 'Preparazione budget per prova condivisa';
    await a.request('/budgets/' + month, 'PUT', { amountCents: 100000, limits: {} });
    pass(stage);
  } else {
  stage = 'Salvataggio budget dal modulo APK';
  await top(); await tap('Budget mensile'); await fill(0, '1000'); await tap('Salva budget');
  await eventually(async () => (await a.request('/budgets/' + month)).amountCents === 100000);
  pass(stage);
  stage = 'Creazione e modifica categoria dal modulo APK';
  await go('Categorie', 'Un posto per ogni abitudine.');
  await tap('Aggiungi categoria'); await fill(0, 'QACategoria'); await fill(1, '100'); await tap('Salva categoria');
  await eventually(async () => (await a.request('/categories')).some((c) => c.name === 'QACategoria'));
  await tap('Modifica QACategoria'); await fill(0, 'QACategoriaEdit'); await tap('Salva categoria');
  await eventually(async () => (await a.request('/categories')).some((c) => c.name === 'QACategoriaEdit'));
  pass(stage);
  stage = 'Inserimento modifica ed eliminazione spesa dal modulo APK';
  await go('Le mie spese', 'Le piccole cose, tutte qui.');
  await tap('Aggiungi spesa'); await fill(0, '12.50'); await fill(1, 'QA_spesa'); await tap('Aggiungi spesa');
  await eventually(async () => (await a.request('/expenses?month=' + month)).items.some((e) => e.note === 'QA_spesa' && e.amountCents === 1250));
  await tap('Modifica QA_spesa'); await fill(0, '15'); await tap('Salva modifiche');
  await eventually(async () => (await a.request('/expenses?month=' + month)).items.some((e) => e.note === 'QA_spesa' && e.amountCents === 1500));
  await tap('Modifica QA_spesa'); await tap('Elimina'); await tap('Elimina spesa');
  await eventually(async () => (await a.request('/expenses?month=' + month)).totalElements === 0);
  pass(stage);
  stage = 'Versamento e prelievo salvadanaio dentro APK';
  await go('Salvadanaio', 'Dai spazio ai tuoi desideri.');
  await tap('Metti da parte'); await fill(0, '10'); await tap('Metti da parte');
  await eventually(async () => (await a.request('/summary?month=' + month)).savingsBalanceCents === 1000);
  await tap('Riprendi dal salvadanaio'); await fill(0, '10'); await tap('Riprendi importo');
  await eventually(async () => (await a.request('/summary?month=' + month)).savingsBalanceCents === 0);
  pass(stage);
  stage = 'Pagina statistiche dentro APK';
  await go('Statistiche', 'I tuoi numeri, più chiari.'); pass(stage);
  }
  stage = 'Notifica rossa e accettazione invito dentro APK';
  const connection = await b.request('/shared/connections', 'POST', { nickname: a.nickname });
  await top(); await tap('Apri menu');
  await eventually(async () => screen().some((n) => /notifiche non lette/i.test(n.label)));
  await tap('Spese condivise'); await waitText('Facciamo i conti, insieme.');
  await tap('Accetta invito');
  await eventually(async () => (await a.request('/shared/connections')).some((c) => c.id === connection.id && c.status === 'ACCEPTED'));
  pass(stage);
  stage = 'Quote personalizzate rimborso e budget aggiornati';
  await b.request('/budgets/' + month, 'PUT', { amountCents: 100000, limits: {} });
  const base = '/shared/connections/' + connection.id;
  const shared = await b.request(base + '/expenses', 'POST', { payerId: b.user.id, amountCents: 3000, myShareCents: 1800, date, note: 'QA_condivisa' });
  assert.equal((await a.request('/summary?month=' + month)).availableCents, 100000);
  assert.equal((await a.request(base + '/balance?month=' + month)).balanceCents, -1200);
  await visibleSharedNote('QA_condivisa');
  await top(); await tap('Registra il mio rimborso'); await tap('Registra rimborso');
  await eventually(async () => (await a.request(base + '/balance?month=' + month)).balanceCents === 0);
  assert.equal((await a.request(base + '/balance?month=' + month)).balanceCents, 0);
  assert.equal((await a.request('/summary?month=' + month)).availableCents, 98800);
  assert.equal((await b.request('/summary?month=' + month)).availableCents, 98200);
  await visibleSharedNote('Rimborso spese condivise'); pass(stage);
  stage = 'Persistenza sessione al riavvio APK';
  adb('shell', 'am', 'force-stop', 'it.duspicci.app');
  adb('shell', 'am', 'start', '-W', '-n', 'it.duspicci.app/.MainActivity');
  await waitText('Ogni spicciolo conta.', 60000); pass(stage);
  stage = 'Logout e accesso del secondo account dentro APK';
  await top(); await tap('Esci'); await waitText('Crea account'); await loginUI(b);
  assert.equal((await b.request('/expenses?month=' + month)).totalElements, 0);
  pass(stage);
  stage = 'Pulizia movimenti condivisi di prova';
  const entries = (await b.request(base + '/entries?page=0&size=100')).items;
  for (const entry of [...entries].sort((x, y) => (x.kind === 'SETTLEMENT' ? -1 : 1) - (y.kind === 'SETTLEMENT' ? -1 : 1))) {
    const owner = entry.createdBy === a.user.id ? a : b;
    await owner.request(base + '/entries/' + entry.id + '?version=' + entry.version, 'DELETE');
  }
  assert.equal((await a.request(base + '/balance?month=' + month)).balanceCents, 0);
  pass(stage);
  if (issues.length) {
    console.error('VERIFICA FUNZIONALE APK: controlli visivi da confermare: ' + issues.length);
    process.exitCode = 1;
  } else console.log('VERIFICA FUNZIONALE APK COMPLETATA: nessuno screenshot o contenuto personale pubblicato.');
}
main().catch((error) => {
  const code = /^[A-Z_0-9]+$/.test(error.message || '') ? error.message : 'CHECK_FAILED';
  console.error('FAIL: ' + stage + ' (' + code + ')');
  process.exitCode = 1;
});
