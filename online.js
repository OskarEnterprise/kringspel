// Sessions on several devices, over the REST interface of Firebase Realtime Database (no SDK).
// sessions/CODE/meta            written by the host only: { host, status, round, events, created }
// sessions/CODE/teams/DEVICE    written by that device only: { naam, round, ready, state }
// tools/server.py offers the same interface locally, so everything can be tried without Firebase.
import { ONLINE } from './online-config.js';

const AUTH = 'enterprise.kringspel.device';
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
let base = null, auth = null, renewing = null;

const readAuth = () => { try { return JSON.parse(localStorage.getItem(AUTH)); } catch { return null; } };
const writeAuth = (a) => { auth = a; try { localStorage.setItem(AUTH, JSON.stringify(a)); } catch { /* private mode */ } };

/** Finds the database; false when none is set up. */
export async function available() {
  if (base) return true;
  if (ONLINE.apiKey && ONLINE.databaseURL) {
    base = { db: ONLINE.databaseURL.replace(/\/+$/, ''), signUp: `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${ONLINE.apiKey}`, renew: `https://securetoken.googleapis.com/v1/token?key=${ONLINE.apiKey}` };
    return true;
  }
  try { if ((await (await fetch('__dev/ping')).text()) === 'kringspel') base = { db: new URL('__dev/db', location.href).href, signUp: '__dev/signUp', renew: '__dev/token' }; } catch { /* no local server */ }
  return !!base;
}

async function signIn(force = false) {
  auth ??= readAuth();
  if (auth && auth.db !== base.db) auth = null; // made for another database
  if (auth && !force && auth.exp > Date.now() + 60000) return auth;
  renewing ??= (async () => {
    if (auth) {
      const r = await fetch(base.renew, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'refresh_token', refresh_token: auth.refresh }) });
      if (r.ok) { const j = await r.json(); writeAuth({ uid: j.user_id, token: j.id_token, refresh: j.refresh_token, exp: Date.now() + j.expires_in * 1000, db: base.db }); return auth; }
      if (r.status >= 500) throw new Error('offline');
    }
    const r = await fetch(base.signUp, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"returnSecureToken":true}' });
    if (!r.ok) throw new Error('auth');
    const j = await r.json();
    writeAuth({ uid: j.localId, token: j.idToken, refresh: j.refreshToken, exp: Date.now() + j.expiresIn * 1000, db: base.db });
    return auth;
  })().finally(() => { renewing = null; });
  return renewing;
}

async function call(path, method = 'GET', body, again = true) {
  const a = await signIn();
  const r = await fetch(`${base.db}/sessions/${path}.json?auth=${encodeURIComponent(a.token)}`, { method, body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(12000) }).catch(() => { throw new Error('offline'); });
  if (r.status === 401 && again) { await signIn(true); return call(path, method, body, false); }
  if (r.status === 401 || r.status === 403 || r.status === 400) throw new Error('denied');
  if (!r.ok) throw new Error('offline');
  return r.json();
}

export const deviceId = async () => (await signIn()).uid;
export const get = (code) => call(code);
export const setMeta = (code, patch) => call(`${code}/meta`, 'PATCH', patch);
export const removeTeam = (code, uid) => call(`${code}/teams/${uid}`, 'DELETE');
export const removeSession = (code) => call(code, 'DELETE');
export const cleanCode = (s) => String(s || '').toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 5);

export async function create(events) {
  const host = await deviceId();
  for (let i = 0; i < 5; i++) {
    const code = [...crypto.getRandomValues(new Uint8Array(5))].map((n) => ABC[n % 32]).join('');
    if (await get(code)) continue;
    await call(`${code}/meta`, 'PUT', { host, status: 'lobby', round: 0, events: events.join(','), created: Date.now() });
    return code;
  }
  throw new Error('offline');
}

/** Saves this device's team. Only the newest version matters, so a failed save retries with the latest one. */
let waiting = null, busy = false;
export async function saveTeam(code, entry) {
  waiting = { code, entry };
  if (busy) return;
  busy = true;
  while (waiting) {
    const job = waiting; waiting = null;
    try { await call(`${job.code}/teams/${await deviceId()}`, 'PUT', job.entry); }
    catch (e) { if (e.message !== 'denied') { waiting ??= job; await new Promise((r) => setTimeout(r, 2500)); } }
  }
  busy = false;
}
export const joinTeam = async (code, entry) => call(`${code}/teams/${await deviceId()}`, 'PUT', entry);

/** Applies one change message to the local copy of the session. */
export function apply(tree, path, data, merge) {
  const keys = path.split('/').filter(Boolean), out = structuredClone(tree) ?? {};
  const put = (node, ks, v) => { const [k, ...rest] = ks; if (!rest.length) { if (v === null) delete node[k]; else node[k] = v; } else { if (typeof node[k] !== 'object' || !node[k]) node[k] = {}; put(node[k], rest, v); } };
  if (merge) { for (const [k, v] of Object.entries(data)) put(out, [...keys, ...k.split('/')], v); return out; }
  if (!keys.length) return data;
  put(out, keys, data); return out;
}

/** Live updates. onTree(tree | null), onLine(true | false). Returns a stop function. */
export function watch(code, onTree, onLine) {
  let es, tree = null, stopped = false, timer;
  const open = async (force) => {
    if (stopped) return;
    try {
      const a = await signIn(force);
      if (stopped) return;
      es = new EventSource(`${base.db}/sessions/${code}.json?auth=${encodeURIComponent(a.token)}`);
      const on = (merge) => (e) => { const m = JSON.parse(e.data); if (!m) return; tree = apply(tree, m.path, m.data, merge); onLine(true); onTree(tree); };
      es.addEventListener('put', on(false)); es.addEventListener('patch', on(true));
      es.addEventListener('auth_revoked', () => again(true)); es.addEventListener('cancel', () => again(true));
      es.onerror = () => { onLine(false); if (es.readyState === 2) again(true); };
    } catch { onLine(false); again(false); }
  };
  const again = (force) => { es?.close(); clearTimeout(timer); timer = setTimeout(() => open(force), 2000); };
  open(false);
  return () => { stopped = true; clearTimeout(timer); es?.close(); };
}
