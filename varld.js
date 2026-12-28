/* Quiz Rush – Världen (2026-12-27). Trivial Pursuit-aktigt läge med bildfrågor ur Wikidata/Wikipedia/Wikimedia Commons.
 *
 * Frågorna är byggda offline av varld/bygg.mjs (deterministiskt ur strukturerad data, ingen AI) och ligger som små skärvor
 * i varld/d/: <kat>-<n>.json (bas: [ämne, malltyp, bildsökväg|0, rätt index, bokstavliga värden|0]) och
 * <kat>-<n>.<språk>.json (text per språk i samma ordning: null eller [ämne, alt1..alt4, beskrivning]).
 * Bilder hotlinkas från upload.wikimedia.org (Commons, fria licenser) och hämtas aldrig in i repot.
 * Sedda frågor sparas som korta hashar (språkoberoende) så ingen fråga kommer igen förrän kategorin är genomgången.
 * Ett fel här stoppar aldrig övriga spelet.
 */
(function () {
  'use strict';
  var BAS = 'varld/d/';
  var SEDDA = 'quizrush_varld_sedda';
  var KAT = ['geografi', 'historia', 'konst', 'underhallning', 'vetenskap', 'sport', 'kultur'];
  var KATNAMN = {
    sv: { geografi: 'Geografi', historia: 'Historia', konst: 'Konst & litteratur', underhallning: 'Underhållning', vetenskap: 'Vetenskap & natur', sport: 'Sport & fritid', kultur: 'Världskulturer' },
    en: { geografi: 'Geography', historia: 'History', konst: 'Art & literature', underhallning: 'Entertainment', vetenskap: 'Science & nature', sport: 'Sports & leisure', kultur: 'World cultures' }
  };
  var SPRAKNAMN = { sv: 'Svenska', en: 'English', de: 'Deutsch', fr: 'Français', es: 'Español', it: 'Italiano', pt: 'Português', nl: 'Nederlands', pl: 'Polski', ja: '日本語', zh: '中文', ar: 'العربية', hi: 'हिन्दी' };
  var ORD = ['who', 'building', 'city', 'animal', 'plant', 'flag', 'where', 'artist', 'dish', 'instrument', 'capital', 'capof', 'currency', 'continent', 'countryof', 'author', 'director', 'composer', 'painter', 'yearevent', 'yearfilm', 'yearbook', 'inventor', 'symbolof', 'elementof', 'origin', 'language', 'artwork'];
  // Frågemallar per språk i samma ordning som ORD. {s} = ämnet.
  var TXT = {
    en: ['Who is the person in the picture?', 'Which place or building is shown?', 'Which city is shown?', 'Which animal is shown?', 'Which plant is shown?', "Which country's flag is this?", 'In which country is this?', 'Who created this artwork?', 'Which dish is this?', 'Which instrument is this?', 'What is the capital of {s}?', '{s} is the capital of which country?', 'What is the currency of {s}?', 'On which continent is {s}?', 'In which country is {s}?', 'Who wrote {s}?', 'Who directed {s}?', 'Who composed {s}?', 'Who painted {s}?', 'In which year did {s} take place?', 'In which year was the film {s} released?', 'In which year was {s} first published?', 'Who invented or discovered {s}?', 'What is the chemical symbol of {s}?', 'Which chemical element has the symbol {s}?', '{s} comes from which country?', 'Which language is an official language of {s}?', 'Which artwork is this?'],
    sv: ['Vem är personen på bilden?', 'Vilken plats eller byggnad visas?', 'Vilken stad visas?', 'Vilket djur visas?', 'Vilken växt visas?', 'Vilket lands flagga är detta?', 'I vilket land ligger detta?', 'Vem skapade detta konstverk?', 'Vilken maträtt är detta?', 'Vilket instrument är detta?', 'Vad är {s}s huvudstad?', '{s} är huvudstad i vilket land?', 'Vilken valuta används i {s}?', 'På vilken kontinent ligger {s}?', 'I vilket land ligger {s}?', 'Vem skrev {s}?', 'Vem regisserade {s}?', 'Vem komponerade {s}?', 'Vem målade {s}?', 'Vilket år ägde {s} rum?', 'Vilket år kom filmen {s}?', 'Vilket år gavs {s} ut första gången?', 'Vem uppfann eller upptäckte {s}?', 'Vilken är den kemiska beteckningen för {s}?', 'Vilket grundämne har beteckningen {s}?', '{s} kommer från vilket land?', 'Vilket språk är officiellt språk i {s}?', 'Vilket konstverk är detta?'],
    de: ['Wer ist die Person auf dem Bild?', 'Welcher Ort oder welches Gebäude ist zu sehen?', 'Welche Stadt ist zu sehen?', 'Welches Tier ist zu sehen?', 'Welche Pflanze ist zu sehen?', 'Welches Landes Flagge ist das?', 'In welchem Land liegt das?', 'Wer hat dieses Kunstwerk geschaffen?', 'Welches Gericht ist das?', 'Welches Instrument ist das?', 'Was ist die Hauptstadt von {s}?', '{s} ist die Hauptstadt welches Landes?', 'Was ist die Währung von {s}?', 'Auf welchem Kontinent liegt {s}?', 'In welchem Land liegt {s}?', 'Wer schrieb {s}?', 'Wer führte Regie bei {s}?', 'Wer komponierte {s}?', 'Wer malte {s}?', 'In welchem Jahr fand {s} statt?', 'In welchem Jahr erschien der Film {s}?', 'In welchem Jahr wurde {s} erstmals veröffentlicht?', 'Wer erfand oder entdeckte {s}?', 'Wie lautet das chemische Symbol von {s}?', 'Welches chemische Element hat das Symbol {s}?', 'Aus welchem Land stammt {s}?', 'Welche Sprache ist Amtssprache in {s}?', 'Welches Kunstwerk ist das?'],
    fr: ['Qui est la personne sur la photo ?', 'Quel lieu ou bâtiment est montré ?', 'Quelle ville est montrée ?', 'Quel animal est montré ?', 'Quelle plante est montrée ?', 'De quel pays est ce drapeau ?', 'Dans quel pays se trouve ceci ?', 'Qui a créé cette œuvre ?', 'Quel plat est-ce ?', 'Quel instrument est-ce ?', 'Quelle est la capitale de {s} ?', '{s} est la capitale de quel pays ?', 'Quelle est la monnaie de {s} ?', 'Sur quel continent se trouve {s} ?', 'Dans quel pays se trouve {s} ?', 'Qui a écrit {s} ?', 'Qui a réalisé {s} ?', 'Qui a composé {s} ?', 'Qui a peint {s} ?', 'En quelle année a eu lieu {s} ?', 'En quelle année est sorti le film {s} ?', 'En quelle année {s} a-t-il été publié pour la première fois ?', 'Qui a inventé ou découvert {s} ?', 'Quel est le symbole chimique de {s} ?', 'Quel élément chimique a pour symbole {s} ?', "De quel pays vient {s} ?", 'Quelle langue est officielle en {s} ?', 'Quelle œuvre est-ce ?'],
    es: ['¿Quién es la persona de la imagen?', '¿Qué lugar o edificio se muestra?', '¿Qué ciudad se muestra?', '¿Qué animal se muestra?', '¿Qué planta se muestra?', '¿De qué país es esta bandera?', '¿En qué país está esto?', '¿Quién creó esta obra?', '¿Qué plato es este?', '¿Qué instrumento es este?', '¿Cuál es la capital de {s}?', '¿{s} es la capital de qué país?', '¿Cuál es la moneda de {s}?', '¿En qué continente está {s}?', '¿En qué país está {s}?', '¿Quién escribió {s}?', '¿Quién dirigió {s}?', '¿Quién compuso {s}?', '¿Quién pintó {s}?', '¿En qué año tuvo lugar {s}?', '¿En qué año se estrenó la película {s}?', '¿En qué año se publicó {s} por primera vez?', '¿Quién inventó o descubrió {s}?', '¿Cuál es el símbolo químico de {s}?', '¿Qué elemento químico tiene el símbolo {s}?', '¿De qué país es {s}?', '¿Qué idioma es oficial en {s}?', '¿Qué obra es esta?'],
    it: ["Chi è la persona nell'immagine?", 'Quale luogo o edificio è mostrato?', 'Quale città è mostrata?', 'Quale animale è mostrato?', 'Quale pianta è mostrata?', 'Di quale paese è questa bandiera?', 'In quale paese si trova?', 'Chi ha creato questa opera?', 'Che piatto è questo?', 'Che strumento è questo?', 'Qual è la capitale di {s}?', '{s} è la capitale di quale paese?', 'Qual è la valuta di {s}?', 'In quale continente si trova {s}?', 'In quale paese si trova {s}?', 'Chi ha scritto {s}?', 'Chi ha diretto {s}?', 'Chi ha composto {s}?', 'Chi ha dipinto {s}?', 'In che anno ebbe luogo {s}?', 'In che anno è uscito il film {s}?', 'In che anno è stato pubblicato per la prima volta {s}?', 'Chi ha inventato o scoperto {s}?', 'Qual è il simbolo chimico di {s}?', 'Quale elemento chimico ha il simbolo {s}?', 'Da quale paese viene {s}?', 'Quale lingua è ufficiale in {s}?', 'Quale opera è questa?'],
    pt: ['Quem é a pessoa na imagem?', 'Que lugar ou edifício é mostrado?', 'Que cidade é mostrada?', 'Que animal é mostrado?', 'Que planta é mostrada?', 'De que país é esta bandeira?', 'Em que país fica isto?', 'Quem criou esta obra?', 'Que prato é este?', 'Que instrumento é este?', 'Qual é a capital de {s}?', '{s} é a capital de que país?', 'Qual é a moeda de {s}?', 'Em que continente fica {s}?', 'Em que país fica {s}?', 'Quem escreveu {s}?', 'Quem dirigiu {s}?', 'Quem compôs {s}?', 'Quem pintou {s}?', 'Em que ano aconteceu {s}?', 'Em que ano foi lançado o filme {s}?', 'Em que ano foi {s} publicado pela primeira vez?', 'Quem inventou ou descobriu {s}?', 'Qual é o símbolo químico de {s}?', 'Que elemento químico tem o símbolo {s}?', 'De que país vem {s}?', 'Que língua é oficial em {s}?', 'Que obra é esta?'],
    nl: ['Wie is de persoon op de foto?', 'Welke plaats of welk gebouw is te zien?', 'Welke stad is te zien?', 'Welk dier is te zien?', 'Welke plant is te zien?', 'Van welk land is deze vlag?', 'In welk land ligt dit?', 'Wie maakte dit kunstwerk?', 'Welk gerecht is dit?', 'Welk instrument is dit?', 'Wat is de hoofdstad van {s}?', '{s} is de hoofdstad van welk land?', 'Wat is de munteenheid van {s}?', 'Op welk continent ligt {s}?', 'In welk land ligt {s}?', 'Wie schreef {s}?', 'Wie regisseerde {s}?', 'Wie componeerde {s}?', 'Wie schilderde {s}?', 'In welk jaar vond {s} plaats?', 'In welk jaar verscheen de film {s}?', 'In welk jaar werd {s} voor het eerst gepubliceerd?', 'Wie vond {s} uit of ontdekte het?', 'Wat is het chemische symbool van {s}?', 'Welk chemisch element heeft het symbool {s}?', 'Uit welk land komt {s}?', 'Welke taal is officieel in {s}?', 'Welk kunstwerk is dit?'],
    pl: ['Kim jest osoba na zdjęciu?', 'Jakie miejsce lub budynek widać?', 'Jakie miasto widać?', 'Jakie zwierzę widać?', 'Jaką roślinę widać?', 'Jakiego kraju jest ta flaga?', 'W jakim kraju to leży?', 'Kto stworzył to dzieło?', 'Co to za danie?', 'Co to za instrument?', 'Jaka jest stolica kraju {s}?', '{s} jest stolicą jakiego kraju?', 'Jaka jest waluta kraju {s}?', 'Na jakim kontynencie leży {s}?', 'W jakim kraju leży {s}?', 'Kto napisał {s}?', 'Kto wyreżyserował {s}?', 'Kto skomponował {s}?', 'Kto namalował {s}?', 'W którym roku miało miejsce: {s}?', 'W którym roku wyszedł film {s}?', 'W którym roku po raz pierwszy wydano {s}?', 'Kto wynalazł lub odkrył {s}?', 'Jaki jest symbol chemiczny: {s}?', 'Jaki pierwiastek ma symbol {s}?', 'Z jakiego kraju pochodzi {s}?', 'Jaki język jest urzędowy w kraju {s}?', 'Co to za dzieło?'],
    ja: ['写真の人物は誰ですか？', 'どの場所または建物ですか？', 'どの都市ですか？', 'どの動物ですか？', 'どの植物ですか？', 'これはどの国の国旗ですか？', 'これはどの国にありますか？', 'この作品を作ったのは誰ですか？', 'これは何の料理ですか？', 'これは何の楽器ですか？', '{s}の首都はどこですか？', '{s}はどの国の首都ですか？', '{s}の通貨は何ですか？', '{s}はどの大陸にありますか？', '{s}はどの国にありますか？', '{s}を書いたのは誰ですか？', '{s}を監督したのは誰ですか？', '{s}を作曲したのは誰ですか？', '{s}を描いたのは誰ですか？', '{s}は何年に起きましたか？', '映画「{s}」は何年に公開されましたか？', '{s}は何年に初めて出版されましたか？', '{s}を発明または発見したのは誰ですか？', '{s}の元素記号は何ですか？', '元素記号{s}の元素はどれですか？', '{s}はどの国のものですか？', '{s}の公用語はどれですか？', 'これはどの作品ですか？'],
    zh: ['图片中的人是谁？', '图中是哪个地方或建筑？', '图中是哪座城市？', '图中是哪种动物？', '图中是哪种植物？', '这是哪个国家的国旗？', '这位于哪个国家？', '这件作品是谁创作的？', '这是什么菜肴？', '这是什么乐器？', '{s}的首都是哪里？', '{s}是哪个国家的首都？', '{s}的货币是什么？', '{s}位于哪个大洲？', '{s}位于哪个国家？', '谁写了{s}？', '谁导演了{s}？', '谁创作了{s}的音乐？', '谁画了{s}？', '{s}发生在哪一年？', '电影《{s}》是哪一年上映的？', '{s}是哪一年首次出版的？', '谁发明或发现了{s}？', '{s}的化学符号是什么？', '符号为{s}的化学元素是哪个？', '{s}来自哪个国家？', '{s}的官方语言是哪种？', '这是哪件作品？'],
    ar: ['من هو الشخص في الصورة؟', 'أي مكان أو مبنى يظهر؟', 'أي مدينة تظهر؟', 'أي حيوان يظهر؟', 'أي نبات يظهر؟', 'علم أي دولة هذا؟', 'في أي دولة يقع هذا؟', 'من صنع هذا العمل الفني؟', 'ما هذا الطبق؟', 'ما هذه الآلة الموسيقية؟', 'ما عاصمة {s}؟', '{s} هي عاصمة أي دولة؟', 'ما عملة {s}؟', 'في أي قارة تقع {s}؟', 'في أي دولة تقع {s}؟', 'من كتب {s}؟', 'من أخرج {s}؟', 'من ألّف {s}؟', 'من رسم {s}؟', 'في أي عام حدث {s}؟', 'في أي عام صدر فيلم {s}؟', 'في أي عام نُشر {s} لأول مرة؟', 'من اخترع أو اكتشف {s}؟', 'ما الرمز الكيميائي لـ {s}؟', 'أي عنصر كيميائي رمزه {s}؟', 'من أي دولة جاء {s}؟', 'ما اللغة الرسمية في {s}؟', 'أي عمل فني هذا؟'],
    hi: ['तस्वीर में व्यक्ति कौन है?', 'कौन सी जगह या इमारत दिख रही है?', 'कौन सा शहर दिख रहा है?', 'कौन सा जानवर दिख रहा है?', 'कौन सा पौधा दिख रहा है?', 'यह किस देश का झंडा है?', 'यह किस देश में है?', 'इस कलाकृति को किसने बनाया?', 'यह कौन सा व्यंजन है?', 'यह कौन सा वाद्य यंत्र है?', '{s} की राजधानी क्या है?', '{s} किस देश की राजधानी है?', '{s} की मुद्रा क्या है?', '{s} किस महाद्वीप में है?', '{s} किस देश में है?', '{s} किसने लिखा?', '{s} का निर्देशन किसने किया?', '{s} की रचना किसने की?', '{s} किसने बनाया (चित्र)?', '{s} किस वर्ष हुआ?', 'फ़िल्म {s} किस वर्ष रिलीज़ हुई?', '{s} पहली बार किस वर्ष प्रकाशित हुआ?', '{s} का आविष्कार या खोज किसने की?', '{s} का रासायनिक प्रतीक क्या है?', 'किस तत्व का प्रतीक {s} है?', '{s} किस देश से आता है?', '{s} में कौन सी भाषा आधिकारिक है?', 'यह कौन सी कलाकृति है?']
  };

  var cache = {}, metaP = null, vantande = null;
  function sv() { try { return !!(window.QRSprak && window.QRSprak.nu() === 'sv'); } catch (e) { return false; } }
  function slump(n) { return Math.floor(Math.random() * n); }
  function blanda(a) { for (var i = a.length - 1; i > 0; i--) { var j = slump(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function toast(t) { try { if (window.QRPro && window.QRPro.toast) window.QRPro.toast(t); } catch (e) {} }
  function hamta(url) {
    if (!cache[url]) {
      cache[url] = fetch(url, { cache: 'default' }).then(function (r) {
        if (!r.ok) throw new Error(url + ' ' + r.status);
        return r.json();
      }).catch(function (e) { delete cache[url]; throw e; });
    }
    return cache[url];
  }
  function meta() { return metaP || (metaP = hamta(BAS + 'meta.json').catch(function (e) { metaP = null; throw e; })); }
  function standardSprak() { return sv() ? 'sv' : 'en'; }

  // ---- bild-URL: bara fasta miniatyrstorlekar tillåts av Wikimedia, 500 px
  function bildUrl(sokvag, bredd) {
    var delar = String(sokvag).split('/'), fil = delar.pop();
    var enc = encodeURIComponent(fil).replace(/'/g, '%27');
    return 'https://upload.wikimedia.org/wikipedia/commons/thumb/' + delar.join('/') + '/' + enc + '/' + (bredd || 500) + 'px-' + enc + (/\.svg$/i.test(fil) ? '.png' : '');
  }
  function filSida(sokvag) { return 'https://commons.wikimedia.org/wiki/File:' + encodeURIComponent(String(sokvag).split('/').pop()); }

  // ---- sedda
  function hash(s) { s = String(s); var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function seddaLas() { try { var o = JSON.parse(localStorage.getItem(SEDDA) || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; } }
  function seddaSpara(o) { try { localStorage.setItem(SEDDA, JSON.stringify(o)); } catch (e) {} }
  function radHash(kat, b) { return hash(kat + '|' + b[0] + '|' + b[1] + '|' + (b[2] || '') + '|' + (b[4] ? JSON.stringify(b[4]) : '')); }
  function markera(kat, h) {
    var s = seddaLas(), l = s[kat] || (s[kat] = []); if (l.indexOf(h) < 0) { l.push(h); if (l.length > 8000) l.splice(0, l.length - 8000); seddaSpara(s); }
    try { if (window.QRSedda) window.QRSedda.markeraHash('v' + h); } catch (e) {}
  }
  function delad(h) { try { return !!(window.QRSedda && window.QRSedda.harHash('v' + h)); } catch (e) { return false; } }
  /** Användaren väljer «Börja om» för en kategori (eller 'alla'): först då rensas sedda i kategorin, även i det delade lagret. */
  function borjaOm(kat) {
    var s = seddaLas(), kats = (kat && kat !== 'alla') ? [kat] : KAT;
    kats.forEach(function (k) { delete s[k]; }); seddaSpara(s);
    return meta().then(function (m) {
      var jobb = [];
      kats.forEach(function (k) {
        var info = m.kategorier[k]; if (!info) return;
        for (var n = 1; n <= info.s; n++) jobb.push(hamta(BAS + k + '-' + n + '.json').then(function (bas) { return bas.map(function (b) { return 'v' + radHash(k, b); }); }, function () { return []; }));
      });
      return Promise.all(jobb).then(function (r) { var alla = []; r.forEach(function (x) { alla = alla.concat(x); }); try { if (window.QRSedda) window.QRSedda.tabort(alla); } catch (e) {} return alla.length; });
    });
  }

  function tillFraga(b, t, m, kat, L) {
    var lit = b[4] || null;
    var subj = t[0] || (lit && lit[0]) || '';
    var alt = [0, 1, 2, 3].map(function (i) { return t[1 + i] || (lit && lit[1 + i]) || ''; });
    var namn = m.mallar[b[1]], mall = (TXT[L] || TXT.en)[ORD.indexOf(namn)] || TXT.en[ORD.indexOf(namn)] || '';
    var ratt = alt[b[3]];
    var q = {
      question: mall.replace('{s}', subj),
      options: alt, correct: b[3],
      explanation: ratt + (t[5] ? ': ' + t[5] : ''),
      topic: (KATNAMN[sv() ? 'sv' : 'en'])[kat] || kat,
      _v: { kat: kat, h: radHash(kat, b), lang: L, bild: b[2] ? bildUrl(b[2]) : '', fil: b[2] || '', cap: ratt + (t[5] ? ' - ' + t[5] : '') }
    };
    return q;
  }

  /** Drar en osedd fråga ur kategorin. utom = hashar redan i rundan. onlyText = utan bild (reserv). */
  function dra(kat, L, m, utom, o) {
    o = o || {};
    var info = m.kategorier[kat];
    if (!info || !info.s) return Promise.reject(new Error('kategori saknas ' + kat));
    var sedda = seddaLas(), set = {}; (sedda[kat] || []).forEach(function (h) { set[h] = 1; });
    var ordning = blanda(Array.from({ length: info.s }, function (_, i) { return i + 1; }));
    var forsok = function (i, omstart) {
      if (i >= ordning.length) {     // inga osedda kvar: ingen tyst nollställning, användaren väljer själv (QRSedda.slut)
        var e = new Error('slut på osedda frågor i ' + kat + ' på ' + L); e.slut = { kat: kat }; return Promise.reject(e);
      }
      var n = ordning[i];
      return Promise.all([hamta(BAS + kat + '-' + n + '.json'), hamta(BAS + kat + '-' + n + '.' + L + '.json').catch(function () { return null; })]).then(function (r) {
        var bas = r[0], txt = r[1];
        if (!txt) return forsok(i + 1, omstart);
        var med = [], utan = [];
        for (var k = 0; k < bas.length; k++) {
          if (!txt[k]) continue;
          var h = radHash(kat, bas[k]);
          if (set[h] || utom[h] || delad(h)) continue;
          (bas[k][2] ? med : utan).push(k);
        }
        var lista = o.onlyText ? utan : ((med.length && (!utan.length || Math.random() < 0.6)) ? med : (utan.length ? utan : med));
        if (!lista.length) return forsok(i + 1, omstart);
        var k2 = lista[slump(lista.length)], q = tillFraga(bas[k2], txt[k2], m, kat, L);
        utom[q._v.h] = 1;
        if (!o.reserv) markera(kat, q._v.h);   // sedd redan när den dras; reserver räknas först när de används
        return q;
      });
    };
    return forsok(0, false);
  }

  function giltigaKat(m, kat, L) {
    var alla = kat && kat !== 'alla' ? [kat] : KAT;
    return alla.filter(function (k) { var i = m.kategorier[k]; return i && i.perSprak && i.perSprak[L] > 0; });
  }
  /** Bygger en runda: {antal, kat ('alla' eller namn), sprak} -> Promise<frågor> (med _reserv: extra textfrågor om en bild inte laddar). */
  function bygg(o) {
    o = o || {};
    var antal = Math.max(1, Math.min(o.antal || 10, 40)), L = o.sprak || standardSprak();
    return meta().then(function (m) {
      var kats = blanda(giltigaKat(m, o.kat, L));
      if (!kats.length) return Promise.reject(new Error('inga frågor på ' + L));
      var utom = {}, ut = [], reserv = [];
      var nasta = function (i) {
        if (i >= antal) return reservera(0);
        if (!kats.length) { if (ut.length) { ut._kort = true; return reservera(0); } var e = new Error('slut på osedda frågor'); e.slut = { kat: o.kat || 'alla' }; return Promise.reject(e); }
        var kat = kats[i % kats.length];
        return dra(kat, L, m, utom).then(function (q) { ut.push(q); return nasta(i + 1); },
          function (e) { if (e && e.slut) { kats.splice(kats.indexOf(kat), 1); return nasta(i); } throw e; });
      };
      var reservera = function (i) {
        if (i >= 4) { ut._reserv = reserv; return ut; }
        if (!kats.length) { ut._reserv = reserv; return ut; }
        return dra(kats[i % kats.length], L, m, utom, { onlyText: true, reserv: true }).then(function (q) { reserv.push(q); return reservera(i + 1); }, function () { return reservera(i + 1); });
      };
      return nasta(0);
    });
  }

  // ---- krokar i spelet (installeras första gången läget startas)
  var installerat = false;
  function stilar() {
    if (document.getElementById('qr-varld-css')) return;
    var s = document.createElement('style'); s.id = 'qr-varld-css';
    s.textContent =
      '#qr-v-bild{position:absolute;top:84px;left:50%;transform:translateX(-50%);height:min(24vh,190px);max-width:min(620px,86vw);border-radius:14px;overflow:hidden;border:1px solid rgba(255,255,255,.14);background:rgba(6,10,8,.6);box-shadow:0 4px 24px rgba(0,0,0,.4);pointer-events:none;z-index:1}' +
      '#qr-v-bild img{display:block;height:100%;width:auto;max-width:min(620px,86vw);object-fit:contain}' +
      '#qr-v-bild small{position:absolute;right:6px;bottom:3px;font-size:10px;color:#e8eef5;text-shadow:0 1px 3px #000;opacity:.85}' +
      '#q-strip:has(#qr-v-bild) .q-text{top:calc(84px + min(24vh,190px) + 8px)}' +
      '#q-strip:has(#qr-v-bild) .q-las-nu,#q-strip:has(#qr-v-bild) .q-tr-nu{top:calc(84px + min(24vh,190px) + 12px)}' +
      '#qr-v-cap{position:absolute;left:50%;transform:translateX(-50%);width:min(620px,86vw);padding:6px 12px;border-radius:12px;background:rgba(0,150,80,.88);color:#fff;font-size:13px;font-weight:700;text-align:center;z-index:3;pointer-events:none}' +
      '.qr-forklar .qr-v-foto{display:block;max-width:100%;max-height:160px;margin:0 auto 8px;border-radius:10px}' +
      '.qr-forklar .qr-v-kred{display:block;font-size:11px;opacity:.75;margin:0 0 8px;text-align:center;color:inherit}' +
      '#qr-v-dlg{position:fixed;inset:0;z-index:9000;background:rgba(0,0,0,.7);display:flex;align-items:center;justify-content:center;padding:12px}' +
      '#qr-v-dlg .kort{width:min(420px,94vw);background:#10161d;border:1px solid rgba(255,255,255,.16);border-radius:16px;padding:16px;color:#f7f7f3;font-family:"Be Vietnam Pro",sans-serif}' +
      '#qr-v-dlg h3{margin:0 0 10px;font-size:20px}#qr-v-dlg label{display:block;margin:10px 0 4px;font-size:13px;opacity:.85}' +
      '#qr-v-dlg select{width:100%;padding:9px;border-radius:10px;background:#1b2530;color:#f7f7f3;border:1px solid rgba(255,255,255,.18);font-size:15px}' +
      '#qr-v-dlg .rad{display:flex;gap:8px;margin-top:14px}#qr-v-dlg button{flex:1;padding:11px;border-radius:12px;border:1px solid rgba(255,255,255,.2);background:#1b2530;color:#f7f7f3;font-size:15px;font-weight:700;cursor:pointer}' +
      '#qr-v-dlg button.v-ok{background:#fd9000;color:#101010;border-color:#fd9000}#qr-v-dlg button[aria-pressed=true]{border-color:#fd9000;color:#fd9000}';
    document.head.appendChild(s);
  }
  function rensaBild(strip) {
    var b = document.getElementById('qr-v-bild'); if (b) b.remove();
    var c = document.getElementById('qr-v-cap'); if (c) c.remove();
    var s = strip || document.getElementById('q-strip');
    if (s) { var t = s.querySelector('.q-text'); if (t) { t.style.top = ''; t.removeAttribute('dir'); } ['.q-las-nu', '.q-tr-nu'].forEach(function (k) { var e = s.querySelector(k); if (e) e.style.top = ''; }); }
  }
  function forladda(url) {
    return new Promise(function (res) {
      var klar = false, im = new Image();
      var slut = function (v) { if (!klar) { klar = true; res(v); } };
      im.onload = function () { slut(true); }; im.onerror = function () { slut(false); };
      setTimeout(function () { slut(false); }, 6000);
      im.src = url;
    });
  }
  function visaBild(q) {
    var strip = document.getElementById('q-strip'); if (!strip) return;
    rensaBild(strip);
    var t = strip.querySelector('.q-text'); if (!t) return;
    if (/^(ar)$/.test(q._v.lang)) t.setAttribute('dir', 'rtl');
    if (!q._v.bild) return;
    var H = Math.min(window.innerHeight * 0.24, 190), top = 84;
    var box = document.createElement('div'); box.id = 'qr-v-bild';
    var im = document.createElement('img'); im.alt = ''; im.loading = 'lazy'; im.decoding = 'async'; im.referrerPolicy = 'no-referrer'; im.src = q._v.bild;
    im.addEventListener('error', function () { rensaBild(strip); });
    var sm = document.createElement('small'); sm.textContent = 'Foto: Wikimedia Commons';
    box.appendChild(im); box.appendChild(sm); strip.appendChild(box);
    var ny = (top + H + 8) + 'px'; t.style.top = ny;
    var l = strip.querySelector('.q-las-nu'), tr = strip.querySelector('.q-tr-nu'); if (l) l.style.top = (top + H + 12) + 'px'; if (tr) tr.style.top = (top + H + 12) + 'px';
  }
  function installera() {
    if (installerat) return; installerat = true;
    try {
      var _visa = QuizGame.prototype._showQ;
      QuizGame.prototype._showQ = function () {
        var self = this, q = this.qs && this.qs[this.cur];
        if (!q || !q._v) { rensaBild(); return _visa.apply(this, arguments); }
        if (!q._v.bild || q._v.ok) { var ut = _visa.apply(this, arguments); try { visaBild(q); } catch (e) {} return ut; }
        if (this._vLaddar) return;
        this._vLaddar = true;
        forladda(q._v.bild).then(function (ok) {
          self._vLaddar = false;
          if (self._slut) return;
          if (ok) q._v.ok = true;
          else {
            var r = self.qs._reserv || (self._qrReserv = self._qrReserv || (window._qrVReserv || []));
            var rq = r && r.shift && r.shift();
            if (rq) { markera(rq._v.kat, rq._v.h); self.qs[self.cur] = rq; }
            else { q._v.bild = ''; }
          }
          _visa.call(self);
          try { visaBild(self.qs[self.cur]); } catch (e) {}
        });
      };
      var _svar = QuizGame.prototype._answer;
      QuizGame.prototype._answer = function (idx) {
        var q = this.qs && this.qs[this.cur], ok = this.answering;
        var ut = _svar.apply(this, arguments);
        try {
          if (ok && q && q._v) {
            var strip = document.getElementById('q-strip'), t = strip && strip.querySelector('.q-text');
            if (t) {
              var c = document.getElementById('qr-v-cap'); if (c) c.remove();
              c = document.createElement('div'); c.id = 'qr-v-cap'; c.textContent = (idx === q.correct ? '✔ ' : '') + q._v.cap; if (q._v.lang === 'ar') c.setAttribute('dir', 'rtl');
              c.style.top = (t.offsetTop + t.offsetHeight + 6) + 'px'; strip.appendChild(c);
            }
          }
        } catch (e) {}
        return ut;
      };
      var _slut = QuizGame.prototype._end;
      QuizGame.prototype._end = function () { try { rensaBild(); } catch (e) {} return _slut.apply(this, arguments); };
      var fore = window.QRForklarExtra;
      window.QRForklarExtra = function (kort, q, g) {
        try { if (fore) fore(kort, q, g); } catch (e) {}
        try {
          if (q && q._v && q._v.bild) {
            var im = document.createElement('img'); im.className = 'qr-v-foto'; im.alt = ''; im.loading = 'lazy'; im.referrerPolicy = 'no-referrer'; im.src = q._v.bild;
            im.addEventListener('error', function () { im.remove(); });
            var a = document.createElement('a'); a.className = 'qr-v-kred'; a.href = filSida(q._v.fil); a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'Foto: Wikimedia Commons';
            kort.insertBefore(a, kort.firstChild); kort.insertBefore(im, kort.firstChild);
          }
        } catch (e) {}
      };
    } catch (e) { try { console.warn('varld', e); } catch (x) {} }
  }

  function starta(o) {
    o = o || {}; stilar();
    var antal = o.antal || 10, klar = false;
    toast(sv() ? 'Hämtar frågor…' : 'Loading questions…');
    return bygg({ antal: antal, kat: o.kat || 'alla', sprak: o.sprak || standardSprak() }).then(function (qs) {
      if (klar) return; klar = true;
      installera();
      window._qrVReserv = qs._reserv || [];
      if (qs._kort) toast(sv() ? 'Bara ' + qs.length + ' nya frågor fanns kvar.' : 'Only ' + qs.length + ' new questions were left.');
      launchGame(qs, { kalla: 'varld' });
      return qs;
    }).catch(function (e) {
      if (e && e.slut && window.QRSedda) {
        var kk = e.slut.kat;
        window.QRSedda.slut({
          text: kk === 'alla' ? (sv() ? 'Du har sett alla frågor i Världen på det här språket.' : 'You have seen every World question in this language.') : (sv() ? 'Du har sett alla frågor i kategorin.' : 'You have seen every question in this category.'),
          borjaOm: function () { borjaOm(kk).then(function () { starta(o); }, function () { starta(o); }); },
          repetera: function () { try { window.QRPro.repetera(); } catch (x) {} },
          antalRep: (function () { try { return window.QRPro.repAntal().forfallna; } catch (x) { return 0; } })()
        });
        return;
      }
      toast(sv() ? 'Kunde inte hämta frågorna. Kolla nätet och försök igen.' : 'Could not load the questions. Check your connection and try again.');
      try { console.warn('varld', e); } catch (x) {}
    });
  }

  function dialog() {
    stilar();
    var gammal = document.getElementById('qr-v-dlg'); if (gammal) gammal.remove();
    var svenska = sv(), val = { antal: 10, kat: 'alla', sprak: standardSprak() };
    var ov = document.createElement('div'); ov.id = 'qr-v-dlg'; ov.setAttribute('role', 'dialog');
    var k = document.createElement('div'); k.className = 'kort'; ov.appendChild(k);
    var h = document.createElement('h3'); h.textContent = '🌍 ' + (svenska ? 'Världen' : 'World'); k.appendChild(h);
    var p = document.createElement('div'); p.style.cssText = 'font-size:13px;opacity:.8'; p.textContent = svenska ? 'Frågor och bilder från hela världen, ur Wikipedia, Wikidata och Wikimedia Commons.' : 'Questions and pictures from all over the world, from Wikipedia, Wikidata and Wikimedia Commons.'; k.appendChild(p);
    var lab = function (t) { var l = document.createElement('label'); l.textContent = t; k.appendChild(l); return l; };
    lab(svenska ? 'Antal frågor' : 'Number of questions');
    var rad = document.createElement('div'); rad.className = 'rad'; rad.style.marginTop = '0';
    [10, 20].forEach(function (n) { var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-antal', n); b.textContent = n; b.setAttribute('aria-pressed', String(n === val.antal)); b.addEventListener('click', function () { val.antal = n; rad.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); }); }); rad.appendChild(b); });
    k.appendChild(rad);
    lab(svenska ? 'Kategori' : 'Category');
    var sk = document.createElement('select'); sk.id = 'qr-v-kat'; k.appendChild(sk);
    lab(svenska ? 'Frågespråk' : 'Question language');
    var ss = document.createElement('select'); ss.id = 'qr-v-sprak'; k.appendChild(ss);
    var fyllSprak = function (m) {
      var kats = val.kat === 'alla' ? KAT : [val.kat], antalPer = {};
      kats.forEach(function (c) { var pp = (m.kategorier[c] || {}).perSprak || {}; Object.keys(pp).forEach(function (l) { antalPer[l] = (antalPer[l] || 0) + pp[l]; }); });
      ss.innerHTML = '';
      (m.sprak || Object.keys(SPRAKNAMN)).filter(function (l) { return antalPer[l] > 0; }).forEach(function (l) { var o = document.createElement('option'); o.value = l; o.textContent = (SPRAKNAMN[l] || l); ss.appendChild(o); });
      if (!antalPer[val.sprak]) val.sprak = antalPer.en ? 'en' : ss.value;
      ss.value = val.sprak;
    };
    var rad2 = document.createElement('div'); rad2.className = 'rad';
    var av = document.createElement('button'); av.type = 'button'; av.textContent = svenska ? 'Avbryt' : 'Cancel'; av.addEventListener('click', function () { ov.remove(); });
    var go = document.createElement('button'); go.type = 'button'; go.className = 'v-ok'; go.id = 'qr-v-go'; go.textContent = svenska ? 'Starta' : 'Start';
    go.addEventListener('click', function () { ov.remove(); try { if (window.lasUppLjud) window.lasUppLjud(); } catch (e) {} starta(val); });
    rad2.appendChild(av); rad2.appendChild(go); k.appendChild(rad2);
    document.body.appendChild(ov);
    meta().then(function (m) {
      var o0 = document.createElement('option'); o0.value = 'alla'; o0.textContent = svenska ? 'Alla kategorier' : 'All categories'; sk.appendChild(o0);
      KAT.forEach(function (c) { if (!m.kategorier[c] || !m.kategorier[c].n) return; var o = document.createElement('option'); o.value = c; o.textContent = KATNAMN[svenska ? 'sv' : 'en'][c]; sk.appendChild(o); });
      sk.addEventListener('change', function () { val.kat = sk.value; fyllSprak(m); });
      ss.addEventListener('change', function () { val.sprak = ss.value; });
      fyllSprak(m);
    }).catch(function () { p.textContent = svenska ? 'Kunde inte hämta frågorna just nu.' : 'Could not load the questions right now.'; go.disabled = true; });
    return ov;
  }

  function knappar(rad, svenska) {
    var b = document.createElement('button'); b.type = 'button'; b.setAttribute('data-varld', '1');
    b.title = svenska ? 'Trivial Pursuit-aktigt: frågor och bilder från hela världen' : 'Trivia with pictures from all over the world';
    var i = document.createElement('i'); i.textContent = '\uD83C\uDF0D'; b.appendChild(i);
    var s = document.createElement('span'); s.className = 'qr-egen'; s.textContent = svenska ? 'Världen' : 'World'; b.appendChild(s);
    b.addEventListener('click', function () { try { dialog(); } catch (e) { try { console.warn('varld', e); } catch (x) {} } });
    rad.appendChild(b);
  }

  window.QRVarld = { knappar: knappar, starta: starta, dialog: dialog, bygg: bygg, bildUrl: bildUrl, KAT: KAT, _meta: meta };
})();
