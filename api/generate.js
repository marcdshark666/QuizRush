'use strict';
/**
 * api/generate.js — gör flervalsfrågor av studiematerial med Gemini.
 *
 * POST /api/generate
 *   { text, count, difficulty, lang, part, parts }
 *   → { questions: [{ question, options[4], correct, explanation, topic }], model }
 *
 * Nyckeln (GEMINI_API_KEY) läses bara här på servern och når aldrig klienten.
 * Klienten delar upp stora dokument i bitar och anropar den här funktionen en
 * gång per bit; `part`/`parts` talar om för modellen var i dokumentet biten
 * ligger så frågorna sprids över hela materialet.
 *
 * Svårighetsgraden styr FRÅGORNAS karaktär (inte bara antalet liv i spelet):
 * beginner/easy = faktaåterkallning, medium = förståelse, hard = tillämpning
 * och resonemang, insane = expertnivå med detaljer, undantag och negationer.
 */

const MODEL = process.env.GEMINI_MODEL || 'gemini-flash-latest';
// Aliaset "flash-latest" svarade 503 "high demand" vid bygget (2026-09-05) — därför en
// kedja: samma nyckel, nästa modell. Alla är gratisnivå-modeller för text.
// Mätt 2026-11-24: gemini-flash-latest tog 8,7 s för ett enda ord och hann inte skriva ett quiz inom tidsgränsen (då byggdes frågorna tyst av
// meningsklipparen); gemini-3.5-flash svarade på 1,2 s och skrev bra frågor. gemini-2.5-flash finns inte längre (404). Därför: 3.5-flash först,
// om inte GEMINI_MODEL uttryckligen satts till något annat än standardaliaset.
const MODEL_CHAIN = [...new Set([...(process.env.GEMINI_MODEL ? [MODEL] : []), 'gemini-3.5-flash', 'gemini-3.8-flash', 'gemini-flash-latest', 'gemini-flash-lite-latest'])];
const MAX_TEXT = 32000;      // tecken per anrop — klienten delar upp större material
const MAX_COUNT = 30;        // frågor per anrop
const TIMEOUT_MS = 50000;    // under Vercels 60 s
const MODEL_TIMEOUT_MS = 24000; // per modell: en som hänger får inte äta hela tiden, då hinner nästa i kedjan (Marc 2026-11-24)

const LEVELS = {
  beginner: `BEGINNER: pure recall of the most important facts and definitions. Every question must be answerable from a single sentence in the material. Make the wrong options clearly wrong. Keep questions short and friendly.`,
  easy: `EASY: recall of key facts, definitions and named concepts. One wrong option may be somewhat plausible, the other two clearly wrong.`,
  medium: `MEDIUM: understanding rather than recall — why/how, relationships between concepts, typical examples, cause and effect. Two of the wrong options should be plausible to someone who only skimmed the material.`,
  hard: `HARD: application and reasoning. Prefer scenario-style questions ("A patient/case/situation with X — which is most likely / what is the first step / which statement is true?") that require combining two or more facts from the material. All three wrong options must be plausible. Include a few "Which of the following is NOT ..." items.`,
  insane: `INSANE (expert): precise numbers, thresholds, exceptions, edge cases, mechanisms and multi-step reasoning. Wrong options must differ from the correct one by a subtle but decisive detail (a number, a condition, a direction, an exception). Include negations ("NOT", "EXCEPT"), "most likely" and "best next step" items. Never ask about trivia such as layout, page numbers or authorship — only substance.`,
};

// Ämnesprofiler (Marc 2026-11-25): samma material ska ge frågor som passar utbildningen. Klienten skickar "subject".
const SUBJECTS = {
  medicine: `MEDICINE: write for medical students and junior doctors. Prefer clinically relevant facts: diagnosis, criteria, first-line management, doses with drug, route and situation, contraindications, red flags, and what to do next. Use short patient vignettes where the material allows.`,
  physics: `PHYSICS: write for university physics and engineering students. Test laws, concepts, what a quantity depends on, units and orders of magnitude, and small calculations that can be done with the formulas and values in the material. Always give SI units. When a formula is involved, name every quantity in words so the question can be understood without the source.`,
  math: `MATHEMATICS: write for university mathematics students. Test definitions, the exact conditions of theorems, which statement follows from which, typical examples and counterexamples, and short computations that follow directly from the material. All four options must have the same mathematical form.`,
  engineering: `ENGINEERING: write for engineering students (for example at KTH). Test principles, how components and systems work, design trade-offs, standard methods, units, safety margins and small calculations based on formulas in the material. Prefer applied "what happens if" and "which solution is appropriate" questions.`,
  computer: `COMPUTER SCIENCE: write for computer science students. Test what algorithms and data structures do, time and space complexity, what a short piece of code or pseudocode outputs, protocol and system behaviour, and the difference between closely related concepts. Keep code in options short and on one line.`,
  chemistry: `CHEMISTRY: write for chemistry students. Test nomenclature, reaction types and products, mechanisms, periodic trends, stoichiometry, equilibria and units. Write chemical formulas in plain text (H2SO4, CO2, Fe3+).`,
  biology: `BIOLOGY: write for biology and life-science students. Test structures and their function, processes step by step, cause and effect, classification and experimental reasoning.`,
  economics: `ECONOMICS AND BUSINESS: write for economics and business students. Test definitions, how models work (supply and demand, elasticity, market forms, national accounts, monetary and fiscal policy, accounting and finance concepts), cause and effect ("what happens to X if Y rises"), and small numerical examples whose numbers come from the material. State whether a question concerns micro- or macroeconomics when it matters.`,
  law: `LAW: write for law students. Test which rule applies, its requisites and legal consequences, the difference between closely related legal concepts, and short cases ("A does X — what applies?"). Name the statute or principle when the material does.`,
};
const FORMULA_RULE = `- FORMULAS: write mathematical and physical formulas in plain, readable text that works on a phone screen without rendering: x^2, sqrt(x), a/b, pi, Greek letters as symbols (α, β, Δ, λ, Σ) or names, integral(f(x) dx), d/dx. Never output LaTeX commands such as \\frac, \\displaystyle or dollar signs.`;

const LANG_NAMES = { sv: 'Swedish', en: 'English', fr: 'French', es: 'Spanish', de: 'German', no: 'Norwegian', da: 'Danish', fi: 'Finnish' };

function buildPrompt({ text, count, difficulty, lang, part, parts, subject }) {
  const subjectRule = SUBJECTS[subject] ? `\nSUBJECT PROFILE — ${SUBJECTS[subject]}\n` : '';
  const level = LEVELS[difficulty] || LEVELS.easy;
  const langName = LANG_NAMES[lang] || null;
  const where = parts > 1 ? `This is part ${part} of ${parts} of a longer document; write questions ONLY about this part.` : '';
  return `You are an expert exam writer. From the STUDY MATERIAL below, write exactly ${count} multiple-choice questions.

DIFFICULTY — ${level}
${subjectRule}
Rules that always apply:
${FORMULA_RULE}
- Use ONLY facts stated in the material. Never invent facts, never ask about things the material does not say.
- Never ask about metadata: page numbers, headers, footers, authors, dates of publication, file names, figure numbers, formatting.
- Spread the questions across the whole material; do not cluster on one paragraph. No two questions may test the same fact.
- Exactly 4 options per question, exactly one correct. Options must be of similar length and grammatical form, so the correct one cannot be guessed by its shape. No "all of the above" / "none of the above". Do NOT prefix options with letters.
- Randomize which position (0-3) holds the correct answer; roughly equal counts of each.
- Every question must stand on its own: a reader who no longer has the material in front of them must understand what is asked. Never write "according to the text / the material / the author / the passage", "as mentioned above" or "in this section" — name the thing itself.
- All four options must be different from each other, and the three wrong ones must be wrong according to the material (not merely absent from it).
- CONTEXT IS MANDATORY (most important rule). The material may begin with a line "ÄMNE: ..." naming its subject, and uses "## headings", "- list items" and table rows written as "row label ; column heading: value". Use that structure to know what every fact belongs to. Each question must itself name the condition or clinical situation it concerns (for example "Vid diabetesketoacidos (DKA) hos vuxna ..."), unless the point of the question is to identify the condition from a description.
- NUMBERS AND DOSES: a question about a dose, rate, volume, concentration, threshold, target value or time must state WHAT it is a dose/value of (drug, fluid or lab test, with route if given), FOR WHICH condition, and IN WHICH situation or phase (for example the hour of treatment, the lab value interval, the patient group). Never write a bare question such as "Vilken dos rekommenderas?" or "Vilken infusionstakt gäller?". A value read from a table must mention both its row and its column condition. All four options must then be the same kind of thing with the same unit.
- If you cannot tell from the material what a number, dose or fragment refers to, do NOT build a question on it — choose another fact.
- COPY NUMBERS EXACTLY: every number in the correct option and in the explanation must appear in the material with the SAME unit. When the material gives the same quantity in two ways (for example "20 ml/l=40 mmol/l"), keep each number with its own unit — never combine the number of one with the unit of the other. Do not round, convert or recalculate values. Before answering, re-check each numeric correct option against the material character by character.
- Options must be complete and meaningful on their own: no cut-off phrases, no lone numbers without units, no options that only make sense next to the source text.
- Never ask about the "ÄMNE:" or "KÄLLA:" lines themselves, about update dates, or about which document or region the text comes from. Never ask about the document as such: its purpose, preface, authors, target readers, where it refers the reader for more information, or sections like "Om innehållet". Never write "enligt behandlingshandboken / vårdprogrammet / översikten / riktlinjen" in a question — ask about the medicine, not about the document.
- Write correct, natural language in the output language only. Never mix in words or characters from another language or script.
- Final self-check before you answer: read each question as a clinician who does NOT have the material. Is it unambiguous what is being asked, about which condition and which situation? Is exactly one option correct according to the material? If not, rewrite it or replace it.
- "explanation": 1–2 sentences that state the correct answer and why, based on the material. When one wrong option is especially tempting, add in a few words why it is wrong — the explanation is shown to someone who just answered incorrectly.
- "topic": 2–4 words naming the concept the question tests.
- Write questions, options and explanations in ${langName ? langName : 'the same language as the material'}${langName ? ' (the language of the material)' : ''}.
${where}

Return ONLY JSON with this exact shape and nothing else:
{"questions":[{"question":"...","options":["...","...","...","..."],"correct":0,"explanation":"...","topic":"..."}]}

STUDY MATERIAL:
"""
${text}
"""`;
}

function extractJson(raw) {
  if (!raw) return null;
  let t = String(raw).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try { return JSON.parse(t); } catch { /* leta efter första objektet */ }
  const first = t.indexOf('{'), last = t.lastIndexOf('}');
  if (first !== -1 && last > first) { try { return JSON.parse(t.slice(first, last + 1)); } catch { /* ge upp */ } }
  return null;
}

async function callGemini(key, prompt, { withThinking = true, model = MODEL } = {}) {
  const generationConfig = { maxOutputTokens: 8192, temperature: 0.7, responseMimeType: 'application/json' };
  if (withThinking) generationConfig.thinkingConfig = { thinkingLevel: 'low' };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), MODEL_TIMEOUT_MS);
  let r;
  try {
    r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ role: 'user', parts: [{ text: prompt }] }], generationConfig }),
      signal: controller.signal,
    });
  } finally { clearTimeout(timer); }
  if (!r.ok) {
    const body = await r.text().catch(() => '');
    const err = new Error(`Gemini ${r.status}: ${body.slice(0, 300)}`);
    err.status = r.status;
    throw err;
  }
  const d = await r.json();
  const cand = d.candidates && d.candidates[0];
  const out = ((cand && cand.content && cand.content.parts) || []).map((p) => p.text || '').join('').trim();
  if (!out && cand && cand.finishReason && cand.finishReason !== 'STOP') throw new Error(`Gemini avbröt: ${cand.finishReason}`);
  return out;
}

/** Bara frågor som spelet kan använda släpps igenom: 4 alternativ, ett rätt, text i alla fält. */
function sanitize(list, count) {
  const seen = new Set(), out = [];
  for (const q of Array.isArray(list) ? list : []) {
    if (!q || typeof q.question !== 'string' || !Array.isArray(q.options)) continue;
    const options = q.options.map((o) => String(o == null ? '' : o).replace(/^\s*[A-Da-d][).:]\s*/, '').trim()).filter(Boolean);
    if (options.length !== 4) continue;
    // Två likadana alternativ gör frågan omöjlig att rätta — släpp den.
    if (new Set(options.map((o) => o.toLowerCase().replace(/\s+/g, ' ').trim())).size !== 4) continue;
    const correct = Number(q.correct);
    if (!Number.isInteger(correct) || correct < 0 || correct > 3) continue;
    // Hänvisningar till källtexten städas bort: frågan ska gälla medicinen, inte dokumentet (lättmodellen skriver dem ibland trots prompten).
    const question = q.question.trim()
      .replace(/\s+(?:enligt|i)\s+(?:texten|materialet|dokumentet|källan|underlaget|vårdprogrammet|behandlingshandboken|behandlingsöversikten|riktlinjen)(?=[\s?,.]|$)/gi, '')
      .replace(/\s+according to the (?:text|material|document|passage|source)(?=[\s?,.]|$)/gi, '')
      .replace(/\s{2,}/g, ' ').replace(/\s+\?/g, '?').trim();
    // Skräptecken från modellen (t.ex. koreanska eller kinesiska tecken mitt i ett svenskt ord, sett 2026-11-24) gör frågan oanvändbar.
    if (/[぀-ヿ㐀-鿿가-힯Ѐ-ӿ؀-ۿ]/.test(question + " " + options.join(" ")) && !/[぀-ヿ㐀-鿿가-힯Ѐ-ӿ؀-ۿ]{4,}/.test(question)) continue;
    const key = question.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({
      question,
      options,
      correct,
      explanation: String(q.explanation || '').trim().slice(0, 600),
      topic: String(q.topic || '').trim().slice(0, 60),
    });
    if (out.length >= count) break;
  }
  return out;
}

// Studiekopian på GitHub Pages (marcdshark666.github.io/QuizRush) ligger på en annan
// domän och har ingen egen serverfunktion — den lånar den här. Bara den domänen
// släpps in: en öppen CORS skulle låta vem som helst bränna nyckelns kvot.
const ALLOWED_ORIGINS = new Set(['https://marcdshark666.github.io']);
function cors(req, res) {
  const origin = req.headers && req.headers.origin;
  if (!origin || !ALLOWED_ORIGINS.has(origin)) return false;
  res.setHeader('Access-Control-Allow-Origin', origin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Headers', 'content-type');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Max-Age', '86400');
  return true;
}

// Enkel spärr mot att någon bränner nyckelns gratiskvot (granskningen 2026-10-17, 🟡14).
// Minnet lever bara så länge funktionsinstansen är varm, men det räcker mot en slinga
// som hamrar på samma instans. Ett 50-frågors quiz är högst 6 anrop.
const RATE_WINDOW_MS = 10 * 60 * 1000, RATE_MAX = 40;
const rateBuckets = new Map();
function rateLimited(req) {
  // Vercels egna huvuden först: x-forwarded-for kan en klient själv fylla i bakom en annan proxy.
  const h = req.headers || {};
  const fwd = h['x-real-ip'] || h['x-vercel-forwarded-for'] || h['x-forwarded-for'];
  const ip = String((Array.isArray(fwd) ? fwd[0] : fwd) || (req.socket && req.socket.remoteAddress) || 'okand').split(',')[0].trim();
  const now = Date.now();
  if (rateBuckets.size > 5000) { let n = 0; for (const k of rateBuckets.keys()) { rateBuckets.delete(k); if (++n >= 1000) break; } }   // äldst ut, aldrig allt på en gång
  const list = (rateBuckets.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS);
  if (list.length >= RATE_MAX) { rateBuckets.set(ip, list); return true; }
  list.push(now); rateBuckets.set(ip, list);
  return false;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  cors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method === 'GET') {
    return res.status(200).json({ ok: true, model: MODEL, hasKey: !!(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY) });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (rateLimited(req)) return res.status(429).json({ error: 'rate', message: 'För många förfrågningar. Vänta några minuter.' });

  // BOM/blanksteg strippas: en nyckel som lagts in via en PowerShell-pipe fick ett
  // U+FEFF först, och fetch vägrar då sätta headern ("ByteString … 65279").
  const key = String(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').replace(/^﻿/, '').trim();
  if (!key) return res.status(503).json({ error: 'no_key', message: 'GEMINI_API_KEY saknas på servern.' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = null; } }
  if (!body || typeof body.text !== 'string') return res.status(400).json({ error: 'bad_request', message: 'text saknas' });

  const text = body.text.replace(/\r/g, '').replace(/[ \t\f\v]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_TEXT);
  if (text.length < 80) return res.status(400).json({ error: 'too_short', message: 'För lite text för att skriva frågor.' });
  const count = Math.max(1, Math.min(MAX_COUNT, parseInt(body.count, 10) || 10));
  const difficulty = LEVELS[body.difficulty] ? body.difficulty : 'easy';
  const lang = typeof body.lang === 'string' ? body.lang.slice(0, 5) : null;
  const part = Math.max(1, parseInt(body.part, 10) || 1);
  const parts = Math.max(part, parseInt(body.parts, 10) || 1);

  const subject = typeof body.subject === 'string' && SUBJECTS[body.subject] ? body.subject : null;
  const prompt = buildPrompt({ text, count, difficulty, lang, part, parts, subject });
  try {
    let raw = null, used = null, lastErr = null;
    const started = Date.now();
    for (const model of MODEL_CHAIN) {
      if (Date.now() - started > TIMEOUT_MS) break;
      try { raw = await callGemini(key, prompt, { model }); used = model; break; }
      catch (e) {
        lastErr = e;
        // 400 = modellen kan inte thinkingLevel; 500 är ofta övergående → ett försök utan.
        if (e.status === 400 || e.status === 500) {
          try { raw = await callGemini(key, prompt, { withThinking: false, model }); used = model; break; } catch (e2) { lastErr = e2; }
        }
        // 503 "high demand" / 429 / 404 (modellen finns inte för nyckeln) → nästa modell i kedjan.
        // Tidsgräns (AbortError) eller nätfel mot en modell: prova nästa i stället för att ge upp.
        const hangde = e.name === 'AbortError' || e.name === 'TimeoutError' || /fetch failed|network|ECONNRESET|ETIMEDOUT/i.test(String(e.message || ''));
        if (!hangde && ![503, 429, 404, 400, 500].includes(e.status)) throw e;
      }
    }
    if (raw == null) throw lastErr || new Error('Ingen modell svarade.');
    const parsed = extractJson(raw);
    const questions = sanitize(parsed && (parsed.questions || parsed), count);
    if (!questions.length) return res.status(502).json({ error: 'empty', message: 'Modellen gav inga användbara frågor.' });
    return res.status(200).json({ questions, model: used, part, parts, subject });
  } catch (e) {
    console.error('generate misslyckades:', e && e.status, e && e.name, String(e && e.message || e).slice(0, 400));
    const quota = e.status === 429 || /quota|RESOURCE_EXHAUSTED|rate limit/i.test(e.message || '');
    const status = quota ? 429 : e.name === 'AbortError' ? 504 : 502;
    return res.status(status).json({ error: quota ? 'quota' : e.name === 'AbortError' ? 'timeout' : 'upstream', message: String(e.message || e).slice(0, 300) });
  }
};
