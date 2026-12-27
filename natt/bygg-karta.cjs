// Bygger karta-data.js ur Natural Earth 110m (public domain) — landytor + svenska namn. Körs: node natt/bygg-karta.cjs <geojson>
const fs = require('fs');
const g = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const dn = new Intl.DisplayNames(['sv'], { type: 'region' });
const FIX = { FR: 'FR', NO: 'NO' };
const NAMN = { US: 'USA', GB: 'Storbritannien', CD: 'Kongo-Kinshasa', CG: 'Kongo-Brazzaville', CZ: 'Tjeckien', MM: 'Myanmar', CI: 'Elfenbenskusten', KR: 'Sydkorea', KP: 'Nordkorea', AQ: 'Antarktis', GL: 'Grönland', TL: 'Östtimor', SZ: 'Eswatini', MK: 'Nordmakedonien', BA: 'Bosnien och Hercegovina' };
const r1 = (n) => Math.round(n * 10) / 10;
const ut = [];
for (const f of g.features) {
  const p = f.properties;
  let iso = p.ISO_A2_EH && p.ISO_A2_EH !== '-99' ? p.ISO_A2_EH : p.ISO_A2;
  if (!iso || iso === '-99') iso = FIX[p.ADM0_A3] || ({ FRA: 'FR', NOR: 'NO', KOS: 'XK', SDS: 'SS', CYN: 'CY' })[p.ADM0_A3] || null;
  if (!iso) continue;
  let namn = NAMN[iso] || (() => { try { return dn.of(iso); } catch (e) { return p.NAME; } })();
  if (!namn || namn === iso) namn = p.NAME;
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  let d = '', best = null, bestA = -1;
  for (const poly of polys) {
    for (const ring of poly) {
      let last = '';
      const pts = ring.map(([lo, la]) => [r1(lo + 180), r1(90 - la)]).filter((q, i, a) => i === 0 || q[0] !== a[i - 1][0] || q[1] !== a[i - 1][1]);
      if (pts.length < 3) continue;
      d += 'M' + pts.map((q) => q[0] + ' ' + q[1]).join('L') + 'Z';
    }
    const ys = poly[0].map((q) => 90 - q[1]), xs = poly[0].map((q) => q[0] + 180);
    const bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
    const a = (bb[2] - bb[0]) * (bb[3] - bb[1]);
    if (a > bestA) { bestA = a; best = bb.map(r1); }
  }
  ut.push([iso, namn, d, best]);
}
fs.writeFileSync('karta-data.js', '// Genererad av natt/bygg-karta.cjs ur Natural Earth 110m (public domain). x=lon+180, y=90-lat.\nwindow.QRKartaData={l:' + JSON.stringify(ut) + '};\n');
console.log(ut.length, 'länder,', fs.statSync('karta-data.js').size, 'byte');
console.log(ut.map((x) => x[1]).sort().join(', ').slice(0, 900));
