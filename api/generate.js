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
const MODEL_TIMEOUT_MS = Number(process.env.QR_MODEL_TIMEOUT_MS) || 24000; // per modell: en som hänger får inte äta hela tiden, då hinner nästa i kedjan (Marc 2026-11-24)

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

const LANG_NAMES = { sv: 'Swedish', en: 'English', fr: 'French', es: 'Spanish', de: 'German', no: 'Norwegian', da: 'Danish', fi: 'Finnish', it: 'Italian', nl: 'Dutch', pt: 'Portuguese' };
// Gränser för vad som får plats på en telefon under spel (2026-12-25). Mätt på 900 riktiga AI-frågor: längsta fråga 297 tecken (p99 224),
// längsta alternativ 202 (p99 127). Längre än så går inte att läsa medan man springer.
const MAX_QUESTION = 300, MAX_OPTION = 180;
// Ämnen där svaret får vara uträknat ur materialets formler och värden: där krävs inte att talet står ordagrant i texten.
const CALC_SUBJECTS = new Set(['physics', 'math', 'engineering', 'chemistry', 'economics', 'computer']);

function buildPrompt({ text, count, difficulty, lang, part, parts, subject }) {
  const subjectRule = SUBJECTS[subject] ? `\nSUBJECT PROFILE — ${SUBJECTS[subject]}\n` : '';
  const level = LEVELS[difficulty] || LEVELS.easy;
  const langName = LANG_NAMES[lang] || null;
  const where = parts > 1 ? `This is part ${part} of ${parts} of a longer document; write questions ONLY about this part.` : '';
  return `You are an expert exam writer. From the STUDY MATERIAL below, write exactly ${count} multiple-choice questions.

DIFFICULTY — ${level}
${subjectRule}
WHAT IS WORTH ASKING (as important as correctness — a worthless question is a failed question):
- The material may be a whole web page that a student copied. First decide silently what the page is ABOUT, then list its core knowledge: definitions, how and why things work, cause and effect, classifications, key distinctions, central formulas, and (for clinical material) diagnosis, criteria, management, doses and warnings. Write questions ONLY from that core.
- The test for every question: "Would a good teacher of this subject put it on an exam, and is a student better at the subject after learning the answer?" If not, replace it.
- NEVER ask about: names of individual patients, researchers or other people (unless the person or their named law, method or discovery IS the subject); the year or date of a single event; news items and "the first time someone did X"; how many people, cases or studies there were in a particular place or year; anecdotes, curiosities, records and trivia; culture, food, symbolism, art or etymology side notes (unless that is the topic of the page); tiny details about rare species or exotic exceptions mentioned in passing.
- NEVER ask about leftovers from the web page: menus, links, buttons, cookie notices, adverts, newsletters, comments, "related articles", reference lists, image captions about the picture itself, other pages the site recommends. Ignore such text completely.
- Weigh by importance, not by position: the central sections get most questions; a side section gets at most one, and none if it is peripheral. "Spread across the material" never justifies a worthless question.
- Keep the wording tight: name the subject and the situation, but no filler such as "in a healthy person under normal conditions" unless it changes the answer.
- Examples of BAD questions you must not write: "Which scientist published the book X in 1827?"; "Who was the first patient to receive Y?"; "How many people in country Z carried the mutation in 2012?"; "What happens in stage 3 according to the table?". Good questions ask what something IS, how it WORKS, why it MATTERS, what DIFFERS between two things, or what FOLLOWS from a change.
- "importance": rate each question 3 (core knowledge of the topic), 2 (useful supporting knowledge) or 1 (peripheral). Aim for mostly 3. Do not include any question you would rate 1 if the material offers anything better.

Rules that always apply:
${FORMULA_RULE}
- Use ONLY facts stated in the material. Never invent facts, never ask about things the material does not say.
- Never ask about metadata: page numbers, headers, footers, authors, dates of publication, file names, figure numbers, formatting.
- Cover the different central parts of the material; do not cluster on one paragraph. No two questions may test the same fact.
- Exactly 4 options per question, exactly one correct. Options must be of similar length and grammatical form, so the correct one cannot be guessed by its shape. No "all of the above" / "none of the above". Do NOT prefix options with letters.
- Randomize which position (0-3) holds the correct answer; roughly equal counts of each. "correct" is that position as a number (0, 1, 2 or 3), never a letter or the answer text.
- LENGTH: the questions are read on a phone while playing. Keep every question under 220 characters and every option under 110 characters.
- PLAIN TEXT ONLY: no HTML tags, no Markdown (no asterisks, backticks or code fences), no LaTeX.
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
{"questions":[{"question":"...","options":["...","...","...","..."],"correct":0,"explanation":"...","topic":"...","importance":3}]}

STUDY MATERIAL:
"""
${text}
"""`;
}

function extractJson(raw) {
  if (!raw) return null;
  let t = String(raw).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try { return JSON.parse(t); } catch { /* leta efter första objektet */ }
  // Formler kan få modellen att skriva lösa omvända snedstreck, som gör hela svaret oläsligt: dubbla dem.
  t = t.replace(/(\\\\)|\\(?!["\/]|u[0-9a-fA-F]{4}|n(?![a-z]))/g, (m, par) => par || '\\\\');
  const first = t.indexOf('{'), last = t.lastIndexOf('}');
  if (first !== -1 && last > first) { try { return JSON.parse(t.slice(first, last + 1)); } catch { /* prova att rädda hela frågor */ } }
  return salvage(t);
}

/** Svaret tog slut mitt i (taket för utdata nåddes) eller har ett fel på ett ställe: plocka ut de frågeobjekt som är hela. */
function salvage(t) {
  const start = t.indexOf('[');
  if (start < 0) return null;
  const out = [];
  let depth = 0, inStr = false, esc = false, objStart = -1;
  for (let i = start + 1; i < t.length; i++) {
    const ch = t[i];
    if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
    if (ch === '"') { inStr = true; continue; }
    if (ch === '{') { if (depth === 0) objStart = i; depth++; }
    else if (ch === '}') { if (depth > 0) depth--; if (depth === 0 && objStart >= 0) { try { out.push(JSON.parse(t.slice(objStart, i + 1))); } catch { /* trasigt objekt: hoppa över */ } objStart = -1; } }
    else if (ch === ']' && depth === 0) break;
  }
  return out.length ? { questions: out } : null;
}

/** LaTeX -> läsbar text (samma regler som latexTillText i index.html). */
function latexToText(s) {
  let t = String(s || '');
  const G = { alpha: 'α', beta: 'β', gamma: 'γ', delta: 'δ', Delta: 'Δ', epsilon: 'ε', varepsilon: 'ε', theta: 'θ', lambda: 'λ', mu: 'μ', pi: 'π', rho: 'ρ', sigma: 'σ', Sigma: 'Σ', tau: 'τ', phi: 'φ', varphi: 'φ', omega: 'ω', Omega: 'Ω', eta: 'η', nu: 'ν', kappa: 'κ', cdot: '·', times: '×', pm: '±', approx: '≈', neq: '≠', leq: '≤', le: '≤', geq: '≥', ge: '≥', infty: '∞', rightarrow: '→', to: '→', leftarrow: '←', partial: '∂', nabla: '∇', sum: 'Σ', int: '∫', propto: '∝', equiv: '≡' };
  t = t.replace(/\\(?:mbox|text|textrm|mathrm|mathbf|mathit|mathcal|operatorname|boldsymbol|vec|hat|bar|overline)\s*(?=\{)/g, '');
  for (let i = 0; i < 8; i++) { const f = t.replace(/\\[dt]?frac\s*\{((?:[^{}]|\{[^{}]*\})*)\}\s*\{((?:[^{}]|\{[^{}]*\})*)\}/g, '($1)/($2)').replace(/\\sqrt\s*\{([^{}]*)\}/g, 'sqrt($1)'); if (f === t) break; t = f; }
  t = t.replace(/\\([A-Za-z]+)/g, (m, n) => (G[n] !== undefined ? G[n] : /^(?:sin|cos|tan|ln|log|exp|lim|max|min)$/.test(n) ? n : ' '));
  return t.replace(/\\[\\,;:! {}]/g, ' ').replace(/\\/g, ' ').replace(/\{([^{}]{0,2})\}/g, '$1').replace(/\{/g, '(').replace(/\}/g, ')').replace(/\(([A-Za-z0-9α-ωΔΣ])\)/g, '$1').replace(/\s+/g, ' ').replace(/([A-Za-z0-9)])\s*·\s*([A-Za-z0-9(])/g, '$1·$2').trim();
}

/** Ett textfält från modellen -> ren text för telefonen: inga taggar, ingen Markdown, ingen LaTeX, inga styrtecken. */
function cleanField(s) {
  let t = String(s == null ? '' : s);
  t = t.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, ' ');
  t = t.replace(/<sup\b[^>]*>\s*([^<]{1,12}?)\s*<\/sup\s*>/gi, (m, a) => (/^[-+]?[\wα-ω]+$/.test(a) ? '^' + a : '^(' + a + ')')).replace(/<sub\b[^>]*>\s*([^<]{1,12}?)\s*<\/sub\s*>/gi, '$1');
  t = t.replace(/<br\s*\/?>/gi, ' ').replace(/<\/?(?:b|i|u|em|strong|p|span|div|code|pre|mark|small|sub|sup|ul|ol|li|a|h[1-6]|font|center|table|tr|td|th|img)\b[^>]*>/gi, '');
  t = t.replace(/```[a-z]*\n?/gi, '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/__([^_]+)__/g, '$1').replace(/`([^`]+)`/g, '$1');
  // Formler mellan \( \), \[ \] eller dollartecken räknas om var för sig, så att vanlig text runt om lämnas i fred.
  t = t.replace(/\\\(([\s\S]{1,300}?)\\\)|\\\[([\s\S]{1,300}?)\\\]/g, (m, a, b) => ' ' + latexToText(a || b) + ' ');
  t = t.replace(/\$\$?([^$\n]{1,200}?)\$\$?/g, (m, a) => (/[\\^_{}]/.test(a) ? ' ' + latexToText(a) + ' ' : m));
  if (/\\[a-zA-Z]+/.test(t)) t = latexToText(t);
  t = t.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, ' ');
  return t.replace(/\s{2,}/g, ' ').trim();
}

/** Fyra alternativ som text, eller null. Tar även {"A":..,"B":..,"C":..,"D":..}. Bokstäver först tas bara bort när alla fyra har dem i ordning. */
function normOptions(raw) {
  let list = raw;
  if (list && typeof list === 'object' && !Array.isArray(list)) {
    const keys = Object.keys(list);
    if (keys.length !== 4 || !(keys.every((k) => /^[A-D]$/.test(k)) || keys.every((k) => /^[a-d]$/.test(k)) || keys.every((k) => /^[0-3]$/.test(k)) || keys.every((k) => /^[1-4]$/.test(k)))) return null;
    list = keys.slice().sort().map((k) => list[k]);
  }
  if (!Array.isArray(list) || list.length !== 4) return null;
  if (list.some((o) => o == null || (typeof o !== 'string' && typeof o !== 'number'))) return null;
  let opts = list.map((o) => String(o));
  // "C. difficile" och "A: ..." är riktiga svar. Bokstäverna är bara numrering när alla fyra står där som A, B, C, D.
  const m = opts.map((o) => /^\s*\(?([A-Da-d])[).:]\s+(?=\S)/.exec(o));
  if (m.every(Boolean) && m.map((x) => x[1].toUpperCase()).join('') === 'ABCD') opts = opts.map((o, i) => o.slice(m[i][0].length));
  opts = opts.map(cleanField);
  return opts.some((o) => !o) ? null : opts;
}

/** Svarsnyckeln som 0–3, eller -1. null, tom sträng, true och 1.5 är INTE plats 0 (Number(null) är 0: då hade första alternativet räknats som rätt). */
function correctIndex(q, options) {
  let c = q.correct;
  // Andra fältnamn godtas bara som bokstav eller svarstext: en siffra där kan lika gärna vara räknad från 1.
  if (c === undefined || c === null || c === '') { const alt = [q.answer, q.correct_answer, q.correctAnswer].find((x) => typeof x === 'string' && x.trim()); if (alt === undefined) return -1; c = /^\s*\d+\s*$/.test(alt) ? null : alt; }
  if (typeof c === 'number') return Number.isInteger(c) && c >= 0 && c <= 3 ? c : -1;
  if (typeof c !== 'string') return -1;
  const s = c.trim();
  if (/^[0-3]$/.test(s)) return +s;
  const b = /^\(?([A-Da-d])[).:]?$/.exec(s);
  if (b) return 'ABCD'.indexOf(b[1].toUpperCase());
  const k = (x) => cleanField(x).toLowerCase().replace(/^\(?[a-d][).:]\s+/, '').replace(/\s+/g, ' ').trim();
  const hits = options.map((o, i) => (k(o) === k(s) ? i : -1)).filter((i) => i >= 0);
  return hits.length === 1 ? hits[0] : -1;
}

/** Talen i en text, normaliserade: decimalkomma -> punkt, tusentalsmellanrum bort. Ger två mängder: exakta och bara siffrorna. */
function numbersOf(s) {
  const t = String(s).replace(/[\u00a0\u202f\u2009]/g, ' ').replace(/(\d) (?=\d{3}(?!\d))/g, '$1');
  return (t.match(/\d+(?:[.,]\d+)*/g) || []).map((x) => x.replace(/,/g, '.'));
}
/** Sant om varje tal (minst två siffror) i svaret också står i materialet. Påhittade doser och gränsvärden är det farligaste felet en modell kan göra. */
function grounded(option, nums) {
  for (const n of numbersOf(option)) {
    const siffror = n.replace(/\./g, '');
    if (siffror.replace(/^0+/, '').length < 2) continue; // enstaka siffror är för vanliga för att säga något
    if (!nums.exact.has(n) && !nums.digits.has(siffror)) return false;
  }
  return true;
}
const ALL_ABOVE = /\b(?:alla|inget|inga|ingen|båda) (?:av )?(?:de )?ovanstående\b|\bsamtliga (?:alternativ|ovanstående|påståenden)\b|\b(?:all|none|both|neither) of the (?:above|options|answers)\b|\b(?:alle|keine) der (?:oben|obigen)\b|\btoutes les réponses\b|\btodas las anteriores\b|\bninguna de las anteriores\b/i;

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
// Frågor om webbsidan själv (cookies, menyer, uppdateringsdatum) släpps aldrig igenom, vad modellen än tycker.
const PAGE_JUNK = /(?:this (?:web ?(?:page|site)|site)\b|(?:den här|denna) (?:webbsidan|webbplatsen|hemsidan)|\bnewsletter\b|\bnyhetsbrev(?:et)?\b|\btable of contents\b|innehållsförteckningen|\breference list\b|referenslistan|(?:accept[a-zåäö]*|godkänn[a-zåäö]*) (?:man )?(?:all |alla )?(?:cookies|kakor)\b|\b(?:page|article|sidan|artikeln) (?:was )?(?:last |senast )?(?:updated|uppdaterad|uppdaterades)\b)/i;

function sanitize(list, count, ctx) {
  const seen = new Set(), out = [];
  const text = ctx && typeof ctx.text === 'string' ? ctx.text : '';
  const checkNumbers = !!text && !(ctx && CALC_SUBJECTS.has(ctx.subject));
  const nums = checkNumbers ? (() => { const a = numbersOf(text); return { exact: new Set(a), digits: new Set(a.map((x) => x.replace(/\./g, ''))) }; })() : null;
  // Viktigast först; de perifera (1) används bara om de bättre inte räcker till minst hälften.
  const alla = (Array.isArray(list) ? list : []).filter((q) => q && !PAGE_JUNK.test(String(q.question || '')));
  const bra = alla.filter((q) => Number(q.importance) !== 1);
  for (const q of bra.length >= Math.ceil(Math.min(count, alla.length) / 2) ? bra : alla) {
    if (!q || typeof q !== 'object' || typeof q.question !== 'string') continue;
    const options = normOptions(q.options);
    if (!options) continue;
    // Två likadana alternativ gör frågan omöjlig att rätta — släpp den.
    if (new Set(options.map((o) => o.toLowerCase().replace(/\s+/g, ' ').trim())).size !== 4) continue;
    const correct = correctIndex(q, options);
    if (correct < 0) continue;
    // "Alla ovanstående" blir nonsens när alternativen blandas om, och är förbjudet i mallen.
    if (options.some((o) => ALL_ABOVE.test(o))) continue;
    if (options.some((o) => o.length > MAX_OPTION)) continue;
    // Rätt svar får inte innehålla tal som inte står i materialet (utom i räkneämnen, där svaret får vara uträknat).
    if (nums && !grounded(options[correct], nums)) continue;
    // Hänvisningar till källtexten städas bort: frågan ska gälla medicinen, inte dokumentet (lättmodellen skriver dem ibland trots prompten).
    const question = cleanField(q.question)
      .replace(/\s+(?:enligt|i)\s+(?:texten|materialet|dokumentet|källan|underlaget|vårdprogrammet|behandlingshandboken|behandlingsöversikten|riktlinjen)(?=[\s?,.]|$)/gi, '')
      .replace(/\s+according to the (?:text|material|document|passage|source)(?=[\s?,.]|$)/gi, '')
      .replace(/\s+according to the (?:kinetic stages table|table|article|description)(?=[\s?,.]|$)/gi, '')
      .replace(/\s+enligt (?:beskrivningen|tabellen|artikeln|avsnittet)(?=[\s?,.]|$)/gi, '')
      .replace(/\s{2,}/g, ' ').replace(/\s+\?/g, '?').trim();
    // Skräptecken från modellen (t.ex. koreanska eller kinesiska tecken mitt i ett svenskt ord, sett 2026-11-24) gör frågan oanvändbar.
    if (/[぀-ヿ㐀-鿿가-힯Ѐ-ӿ؀-ۿ]/.test(question + " " + options.join(" ")) && !/[぀-ヿ㐀-鿿가-힯Ѐ-ӿ؀-ۿ]{4,}/.test(question)) continue;
    if (question.length < 8 || question.length > MAX_QUESTION) continue;
    const key = question.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push({
      question,
      options,
      correct,
      explanation: cleanField(typeof q.explanation === 'string' ? q.explanation : '').slice(0, 600),
      topic: cleanField(typeof q.topic === 'string' ? q.topic : '').slice(0, 60),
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

  const text = body.text.replace(/\r/g, '').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060\ufeff\u00ad]/g, '').replace(/[ \t\f\v]+/g, ' ').replace(/ *\n */g, '\n').replace(/\n{3,}/g, '\n\n').trim().slice(0, MAX_TEXT);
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
    const questions = sanitize(parsed && (parsed.questions || parsed), count, { text, subject });
    if (!questions.length) return res.status(502).json({ error: 'empty', message: 'Modellen gav inga användbara frågor.' });
    return res.status(200).json({ questions, model: used, part, parts, subject });
  } catch (e) {
    console.error('generate misslyckades:', e && e.status, e && e.name, String(e && e.message || e).slice(0, 400));
    const quota = e.status === 429 || /quota|RESOURCE_EXHAUSTED|rate limit/i.test(e.message || '');
    const status = quota ? 429 : e.name === 'AbortError' ? 504 : 502;
    return res.status(status).json({ error: quota ? 'quota' : e.name === 'AbortError' ? 'timeout' : 'upstream', message: String(e.message || e).slice(0, 300) });
  }
};

module.exports._intern = { sanitize, extractJson, salvage, cleanField, normOptions, correctIndex, grounded, numbersOf, latexToText, buildPrompt };
