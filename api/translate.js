'use strict';
/**
 * api/translate.js — översätter EN fråga (text, fyra alternativ, förklaring) till svenska.
 *
 * POST /api/translate  { q, options[4], explanation?, lang? }
 *   → { q, options[4], explanation, model }
 *
 * Samma leverantör och nyckel som api/generate.js (Gemini, GEMINI_API_KEY på servern) — ingen ny tjänst.
 * Alternativens ordning bevaras: svaret har alltid exakt lika många alternativ i samma ordning,
 * annars avvisas det (klienten visar då originalet).
 */
const gen = require('./generate.js')._intern;

const MAX_Q = 800, MAX_OPT = 400, MAX_EXPL = 2000;
const TARGETS = { sv: 'Swedish' };
const RATE_WINDOW_MS = 10 * 60 * 1000, RATE_MAX = 240;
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

const clean = (s) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060\ufeff\u00ad]/g, '').trim();

/** Rensar och kontrollerar indata. Returnerar { q, options, explanation } eller { error }. */
function validate(body) {
  if (!body || typeof body !== 'object') return { error: 'bad_request' };
  if (typeof body.q !== 'string' || !Array.isArray(body.options) || body.options.length !== 4) return { error: 'bad_request' };
  const q = clean(body.q);
  const options = body.options.map((o) => clean(typeof o === 'string' ? o : ''));
  const explanation = clean(typeof body.explanation === 'string' ? body.explanation : '');
  if (!q || options.some((o) => !o)) return { error: 'bad_request' };
  if (q.length > MAX_Q || options.some((o) => o.length > MAX_OPT) || explanation.length > MAX_EXPL) return { error: 'too_long' };
  return { q, options, explanation };
}

function buildPrompt(t, target) {
  return `Translate this multiple-choice quiz question into ${target}. Keep meaning, numbers, units, names, code and formulas exactly. Do not add, remove or reorder anything: "options" must have exactly 4 items in the same order. If the explanation is empty return "". Reply with JSON only: {"q":"...","options":["...","...","...","..."],"explanation":"..."}

${JSON.stringify({ q: t.q, options: t.options, explanation: t.explanation })}`;
}

/** Kontrollerar modellens svar: samma form, text i alla fält. Returnerar null om det inte går att lita på. */
function checkResult(parsed, orig) {
  if (!parsed || typeof parsed !== 'object') return null;
  const q = clean(parsed.q), explanation = clean(parsed.explanation);
  if (!q || !Array.isArray(parsed.options) || parsed.options.length !== 4) return null;
  const options = parsed.options.map((o) => clean(typeof o === 'string' ? o : ''));
  if (options.some((o) => !o)) return null;
  if (orig.explanation && !explanation) return null;
  if (q.length > MAX_Q * 2 || options.some((o) => o.length > MAX_OPT * 2) || explanation.length > MAX_EXPL * 2) return null;
  return { q, options, explanation };
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  gen.cors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method === 'GET') return res.status(200).json({ ok: true, hasKey: !!(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY) });
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (rateLimited(req)) return res.status(429).json({ error: 'rate', message: 'För många förfrågningar.' });
  const key = String(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').replace(/^﻿/, '').trim();
  if (!key) return res.status(503).json({ error: 'no_key', message: 'GEMINI_API_KEY saknas på servern.' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  const t = validate(body);
  if (t.error) return res.status(400).json({ error: t.error, message: t.error === 'too_long' ? 'Frågan är för lång.' : 'q och 4 options krävs.' });
  const target = TARGETS[body.lang] || TARGETS.sv;
  const prompt = buildPrompt(t, target);
  try {
    let result = null, used = null, lastErr = null;
    const started = Date.now();
    for (const model of gen.MODEL_CHAIN) {
      if (Date.now() - started > 25000) break;
      try {
        const raw = await gen.callGemini(key, prompt, { model });
        result = checkResult(gen.extractJson(raw), t);
        if (result) { used = model; break; }
        lastErr = new Error('Ogiltigt svar från modellen.');
      } catch (e) { lastErr = e; }
    }
    if (!result) return res.status(502).json({ error: 'upstream', message: String((lastErr && lastErr.message) || 'Ingen modell svarade.').slice(0, 200) });
    return res.status(200).json({ ...result, model: used });
  } catch (e) {
    console.error('translate misslyckades:', e && e.name, String((e && e.message) || e).slice(0, 300));
    return res.status(502).json({ error: 'upstream', message: 'Översättningen misslyckades.' });
  }
};
module.exports._intern = { validate, buildPrompt, checkResult };
