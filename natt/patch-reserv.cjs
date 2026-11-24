// Engångspatch 3 (Marc 2026-11-24): AI:n ska inte tyst ersättas av den enkla meningsklipparen.
// Servern: en modell som inte svarar i tid hoppas över och nästa provas (förut avbröts allt med 504).
// Klienten: fler omförsök, och reservfrågor byggs bara om användaren uttryckligen väljer det.
const fs = require('fs'), path = require('path');
const ROT = path.join(__dirname, '..');
const byt = (fil, par) => {
  const f = path.join(ROT, fil); let t = fs.readFileSync(f, 'utf8');
  const crlf = t.includes('\r\n'); if (crlf) t = t.replace(/\r\n/g, '\n');
  for (const [a, b] of par) { if (!t.includes(a)) throw new Error('ankare saknas i ' + fil + ': ' + a.slice(0, 70)); t = t.replace(a, () => b); }
  if (crlf) t = t.replace(/\n/g, '\r\n');
  fs.writeFileSync(f, t);
};
byt('api/generate.js', [
  ["const TIMEOUT_MS = 50000;    // under Vercels 60 s",
    "const TIMEOUT_MS = 50000;    // under Vercels 60 s\nconst MODEL_TIMEOUT_MS = 24000; // per modell: en som hänger får inte äta hela tiden, då hinner nästa i kedjan (Marc 2026-11-24)"],
  ["const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);",
    "const timer = setTimeout(() => controller.abort(), MODEL_TIMEOUT_MS);"],
  ["        if (![503, 429, 404, 400, 500].includes(e.status)) throw e;",
    "        // Tidsgräns (AbortError) eller nätfel mot en modell: prova nästa i stället för att ge upp.\n        const hangde = e.name === 'AbortError' || e.name === 'TimeoutError' || /fetch failed|network|ECONNRESET|ETIMEDOUT/i.test(String(e.message || ''));\n        if (!hangde && ![503, 429, 404, 400, 500].includes(e.status)) throw e;"],
]);
byt('index.html', [
  ["await new Promise(r=>setTimeout(r,1500));return aiGenerate(seg,per,difficulty,lang,i+1,segs.length)}};",
    "await new Promise(r=>setTimeout(r,1500));try{return await aiGenerate(seg,per,difficulty,lang,i+1,segs.length)}catch(e2){if(['no_key','no_server','quota','rate','too_short','bad_request'].includes(String(e2.code)))throw e2;if(onProgress)onProgress('AI is slow right now — trying once more...');await new Promise(r=>setTimeout(r,4000));return aiGenerate(seg,per,difficulty,lang,i+1,segs.length)}}};"],
  ["    if(!q||q.length<1){\n      setLoading(aiNote+' — building a basic quiz instead...');",
    "    if(!q||q.length<1){\n      // Marc 2026-11-24: den enkla generatorn klipper meningar och ger frågor utan sammanhang (\"Vilket av följande stämmer om 0,5 ml?\").\n      // Den får därför aldrig ta över tyst: användaren väljer själv, och standard är att försöka med AI:n igen senare.\n      const sv=(document.documentElement.lang||navigator.language||'').toLowerCase().startsWith('sv');\n      const vill=window.confirm(sv?('AI:n kunde inte skriva frågorna just nu ('+aiNote+').\\n\\nTryck Avbryt och försök igen om en stund för riktiga frågor.\\n\\nTryck OK bara om du vill ha enkla reservfrågor. De klipps mekaniskt ur texten och blir ofta obegripliga, särskilt för medicinska texter med doser och tabeller.'):('The AI could not write the questions right now ('+aiNote+').\\n\\nPress Cancel and try again in a moment for real questions.\\n\\nPress OK only if you want simple fallback questions. They are cut mechanically from the text and are often meaningless, especially for medical texts with doses and tables.'));\n      if(!vill){loadingMsg.style.display='none';startBtn.disabled=false;showError(sv?'AI:n svarade inte. Inga frågor skapades. Försök igen om en stund.':'The AI did not answer. No questions were created. Try again in a moment.');return}\n      setLoading(aiNote+' — building a basic quiz instead...');"],
]);
console.log('patchad');
