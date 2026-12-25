'use strict';
/**
 * api/fetch.js — hämtar en webbsida åt Quiz Rush (Marc 2026-12-02).
 *
 * GET /api/fetch?url=https://…   (eller POST { url })
 *   → { html, url, status, bytes }
 *
 * Varför: appen hämtade förut sidor via två gratis CORS-proxytjänster (allorigins, corsproxy.io). Båda svarade
 * 520 respektive 403, så varje länk gav tom text och felet "Please provide at least 50 characters". Egen server
 * betyder ingen CORS och ingen tredje part som kan försvinna.
 *
 * Skydd: bara http/https på standardportar, inga adresser som pekar på privata nät (kontrolleras för varje
 * omdirigering), högst 3 MB, bara text, 15 s tidsgräns, spärr per IP och ingen cookie vidare.
 */
const dns = require('dns').promises;
const net = require('net');

const MAX_BYTES = 3 * 1024 * 1024;
const TIMEOUT_MS = 15000;
const MAX_REDIRECTS = 4;
const UA = 'Mozilla/5.0 (compatible; QuizRush/1.0; study tool)';
const ALLOWED_ORIGINS = new Set(['https://marcdshark666.github.io']);

function cors(req, res) {
  const origin = req.headers && req.headers.origin;
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return;
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
}

// Spärr: samma idé som i generate.js, men egen hink så att ett quiz inte tar slut på sidhämtningarna.
const RATE_WINDOW_MS = 10 * 60 * 1000, RATE_MAX = 30;
const buckets = new Map();
function rateLimited(req) {
  const h = req.headers || {};
  const fwd = h['x-real-ip'] || h['x-vercel-forwarded-for'] || h['x-forwarded-for'];
  const ip = String((Array.isArray(fwd) ? fwd[0] : fwd) || (req.socket && req.socket.remoteAddress) || 'okand').split(',')[0].trim();
  const now = Date.now();
  if (buckets.size > 5000) { let n = 0; for (const k of buckets.keys()) { buckets.delete(k); if (++n >= 1000) break; } }
  const list = (buckets.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (list.length >= RATE_MAX) { buckets.set(ip, list); return true; }
  list.push(now); buckets.set(ip, list);
  return false;
}

/** Läser en IPv6-adress till åtta 16-bitarsgrupper (eller null). Hanterar :: och inbäddad IPv4. */
function ipv6Grupper(ip) {
  let t = ip.toLowerCase().split('%')[0];
  const v4 = t.match(/(\d+\.\d+\.\d+\.\d+)$/);
  if (v4) { const o = v4[1].split('.').map(Number); if (o.some((x) => x > 255)) return null; t = t.slice(0, -v4[1].length) + (o[0] * 256 + o[1]).toString(16) + ':' + (o[2] * 256 + o[3]).toString(16); }
  const delar = t.split('::');
  if (delar.length > 2) return null;
  const vanster = delar[0] ? delar[0].split(':') : [];
  const hoger = delar.length === 2 && delar[1] ? delar[1].split(':') : [];
  const fyll = delar.length === 2 ? 8 - vanster.length - hoger.length : 0;
  if (fyll < 0 || (delar.length === 1 && vanster.length !== 8)) return null;
  const g = [...vanster, ...Array(fyll).fill('0'), ...hoger].map((x) => parseInt(x, 16));
  return g.length === 8 && g.every((x) => Number.isInteger(x) && x >= 0 && x <= 0xffff) ? g : null;
}

/** true för adresser som aldrig ska nås härifrån: lokalt, privata nät, länklokalt (moln-metadata), multicast. */
function privatIp(ip) {
  if (net.isIPv4(ip)) {
    const [a, b] = ip.split('.').map(Number);
    return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
  }
  if (net.isIPv6(ip)) {
    const g = ipv6Grupper(ip);
    if (!g) return true;
    const v4av = (hi, lo) => privatIp([hi >> 8, hi & 255, lo >> 8, lo & 255].join('.'));
    if (g.every((x) => x === 0) || (g.slice(0, 7).every((x) => x === 0) && g[7] === 1)) return true; // :: och ::1
    if (g.slice(0, 5).every((x) => x === 0) && g[5] === 0xffff) return v4av(g[6], g[7]);              // ::ffff:a.b.c.d (IPv4-mappad)
    if (g.slice(0, 6).every((x) => x === 0)) return v4av(g[6], g[7]);                                  // ::a.b.c.d (föråldrad)
    if (g[0] === 0x64 && g[1] === 0xff9b && g.slice(2, 6).every((x) => x === 0)) return v4av(g[6], g[7]); // NAT64
    if (g[0] === 0x2002) return v4av(g[1], g[2]);                                                       // 6to4
    return (g[0] & 0xfe00) === 0xfc00 || (g[0] & 0xffc0) === 0xfe80 || (g[0] & 0xff00) === 0xff00;       // fc00::/7, fe80::/10, ff00::/8
  }
  return true;
}

class Avvisad extends Error { constructor(kod, msg, status) { super(msg); this.kod = kod; this.status = status || 400; } }

async function kontrolleraAdress(raw) {
  let u;
  try { u = new URL(raw); } catch { throw new Avvisad('bad_url', 'Adressen är ogiltig.'); }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Avvisad('bad_url', 'Bara http- och https-adresser går att hämta.');
  if (u.username || u.password) throw new Avvisad('bad_url', 'Adresser med inloggningsuppgifter hämtas inte.');
  if (u.port && u.port !== '80' && u.port !== '443') throw new Avvisad('bad_url', 'Bara standardportar tillåts.');
  const host = u.hostname.replace(/^\[|\]$/g, '');
  if (!host || host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) throw new Avvisad('blocked', 'Den adressen går inte att hämta.');
  if (net.isIP(host)) { if (privatIp(host)) throw new Avvisad('blocked', 'Den adressen går inte att hämta.'); return u; }
  let svar;
  try { svar = await dns.lookup(host, { all: true }); } catch { throw new Avvisad('dns', 'Webbplatsen hittades inte.', 502); }
  if (!svar.length || svar.some((a) => privatIp(a.address))) throw new Avvisad('blocked', 'Den adressen går inte att hämta.');
  return u;
}

async function lasBegransat(resp) {
  const len = Number(resp.headers.get('content-length') || 0);
  if (len > MAX_BYTES) throw new Avvisad('too_big', 'Sidan är för stor (över 3 MB).', 413);
  const delar = []; let tot = 0;
  const lasare = resp.body.getReader();
  for (;;) {
    const { done, value } = await lasare.read();
    if (done) break;
    tot += value.length;
    if (tot > MAX_BYTES) { try { await lasare.cancel(); } catch { /* klart */ } throw new Avvisad('too_big', 'Sidan är för stor (över 3 MB).', 413); }
    delar.push(value);
  }
  return Buffer.concat(delar.map((d) => Buffer.from(d)), tot);
}

function avkoda(buf, contentType) {
  let cs = (/charset=["']?([\w-]+)/i.exec(contentType || '') || [])[1];
  if (!cs) cs = (/<meta[^>]+charset=["']?([\w-]+)/i.exec(buf.subarray(0, 4096).toString('latin1')) || [])[1];
  try { return new TextDecoder(cs || 'utf-8').decode(buf); } catch { return new TextDecoder('utf-8').decode(buf); }
}

async function hamta(startUrl, deadline) {
  let url = startUrl;
  for (let hopp = 0; hopp <= MAX_REDIRECTS; hopp++) {
    const u = await kontrolleraAdress(url);
    const kvar = deadline - Date.now();
    if (kvar < 500) throw new Avvisad('timeout', 'Webbplatsen svarade för långsamt.', 504);
    let resp;
    try {
      resp = await fetch(u.href, {
        redirect: 'manual',
        headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml;q=0.9,text/plain;q=0.5,*/*;q=0.1', 'accept-language': 'sv,en;q=0.8' },
        signal: AbortSignal.timeout(kvar),
      });
    } catch (e) {
      if (e && (e.name === 'TimeoutError' || e.name === 'AbortError')) throw new Avvisad('timeout', 'Webbplatsen svarade för långsamt.', 504);
      throw new Avvisad('network', 'Det gick inte att nå webbplatsen.', 502);
    }
    if (resp.status >= 300 && resp.status < 400 && resp.headers.get('location')) {
      try { await resp.body.cancel(); } catch { /* klart */ }
      url = new URL(resp.headers.get('location'), u.href).href;
      continue;
    }
    if (!resp.ok) { try { await resp.body.cancel(); } catch { /* klart */ } throw new Avvisad('upstream', `Webbplatsen svarade ${resp.status}.`, resp.status === 404 ? 404 : 502); }
    const typ = resp.headers.get('content-type') || '';
    if (!/(text\/html|application\/xhtml|text\/plain)/i.test(typ)) {
      try { await resp.body.cancel(); } catch { /* klart */ }
      throw new Avvisad('not_html', /pdf/i.test(typ) ? 'Länken är en PDF. Ladda ned den och använd Ladda upp filer.' : 'Länken är inte en webbsida med text.', 415);
    }
    const buf = await lasBegransat(resp);
    return { html: avkoda(buf, typ), url: u.href, status: resp.status, bytes: buf.length };
  }
  throw new Avvisad('redirects', 'För många omdirigeringar.', 508);
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  cors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'GET' && req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (rateLimited(req)) return res.status(429).json({ error: 'rate', message: 'För många hämtningar. Vänta några minuter.' });
  let raw = '';
  if (req.method === 'GET') raw = String((req.query && req.query.url) || new URL(req.url || '', 'http://x').searchParams.get('url') || '');
  else { let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch { b = null; } } raw = String((b && b.url) || ''); }
  raw = raw.trim().slice(0, 2000);
  if (!raw) return res.status(400).json({ error: 'bad_url', message: 'Adress saknas.' });
  try {
    const r = await hamta(raw, Date.now() + TIMEOUT_MS);
    return res.status(200).json(r);
  } catch (e) {
    if (e instanceof Avvisad) return res.status(e.status).json({ error: e.kod, message: e.message });
    console.error('fetch misslyckades:', e && e.name, String(e && e.message || e).slice(0, 200));
    return res.status(502).json({ error: 'upstream', message: 'Sidan kunde inte hämtas.' });
  }
};
module.exports._intern = { privatIp, kontrolleraAdress };
