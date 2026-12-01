// Призовые фонды турниров FNCS 2019–2025 по регионам для веса турнира в рейтинге года (вес по фонду, 1.12).
// Liquipedia action=query (сырой текст страниц, до 50 за запрос, пауза 3 с), поле |prizepoolusd= из инфобокса.
//   node tools/fetch-liqui-pools.js   → tools/measured/liqui-pools.json {набор: {регион: {G|P|L: $}}}
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'measured', 'liqui-pools.json');
const UA = 'fncsdraft-tools/1.0 (+https://fncsdraft.com)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const B = 'Fortnite Champion Series/';
const REG_OLD = { EU: 'Europe', NAC: 'North America East', NAW: 'North America West', BR: 'Brazil', ASIA: 'Asia', ME: 'Middle East', OCE: 'Oceania' };
const REG_NEW = Object.assign({}, REG_OLD, { NAC: 'North America Central' });
// Набор → корень страниц сезона и страницы этапов: G — гранд-финал, P — хиты/полуфиналы/плей-ин, L — недели/отборы.
const SEASONS = {
  h3: ['Season X', 'old'], h4: ['Chapter 2/Season 1', 'old'],
  i1: ['Chapter 2/Season 2', 'old'], i2: ['Chapter 2/Season 3', 'old'], i3: ['Chapter 2/Season 4', 'old'],
  j1: ['Chapter 2/Season 5', 'old'], j2: ['Chapter 2/Season 6', 'old'], j3: ['Chapter 2/Season 7', 'old'], j4: ['Chapter 2/Season 8', 'old'],
  k1: ['Chapter 3/Season 1', 'old'], k2: ['Chapter 3/Season 2', 'old'], k3: ['Chapter 3/Season 3', 'old'],
  e1: ['2023/Major 1', 'new'], e2: ['2023/Major 2', 'new'], e3: ['2023/Major 3', 'new'],
  f1: ['2024/Major 1', 'new'], f2: ['2024/Major 2', 'new'], f3: ['2024/Major 3', 'new'],
  t1: ['2025/Major 1', 'new'], t2: ['2025/Major 2', 'new'], t3: ['2025/Major 3', 'new']
};
const want = []; // [title, set, reg, stage]
Object.entries(SEASONS).forEach(([set, [root, kind]]) => {
  const R = kind === 'old' ? REG_OLD : REG_NEW;
  Object.entries(R).forEach(([reg, name]) => {
    const alt = reg === 'NAC' ? [name, kind === 'old' ? 'North America Central' : 'North America East'] : [name];
    alt.forEach(n => {
      if (kind === 'old') {
        want.push([B + root + '/Grand Finals/' + n, set, reg, 'G']);
        want.push([B + root + '/Heat 1/' + n, set, reg, 'P']);
        want.push([B + root + '/Semi-Finals/' + n, set, reg, 'P']);
        want.push([B + root + '/Week 1/' + n, set, reg, 'L']);
      } else {
        want.push([B + root + '/' + n, set, reg, 'M']);           // весь Major региона
        want.push([B + root + '/' + n + '/Grand Finals', set, reg, 'G']);
        want.push([B + root + '/' + n + '/Week 1', set, reg, 'L']);
      }
    });
  });
});
const num = s => +(String(s || '').replace(/[^0-9.]/g, '')) || 0;
(async () => {
  const out = {}, found = {};
  for (let i = 0; i < want.length; i += 50) {
    const chunk = want.slice(i, i + 50);
    const url = 'https://liquipedia.net/fortnite/api.php?action=query&prop=revisions&rvprop=content&rvslots=main&redirects=1&format=json&titles='
      + encodeURIComponent(chunk.map(w => w[0]).join('|'));
    const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Encoding': 'gzip' } });
    const j = await r.json();
    const norm = {}; ((j.query || {}).normalized || []).concat((j.query || {}).redirects || []).forEach(x => { norm[x.from] = x.to; });
    const byTitle = {};
    Object.values((j.query || {}).pages || {}).forEach(p => {
      const t = p.revisions && p.revisions[0] && (p.revisions[0].slots ? p.revisions[0].slots.main['*'] : p.revisions[0]['*']);
      if (t) byTitle[p.title] = t;
    });
    chunk.forEach(([title, set, reg, st]) => {
      let t = title; for (let k = 0; k < 3 && norm[t]; k++) t = norm[t];
      const txt = byTitle[t]; if (!txt) return;
      const m = /\|prizepoolusd\s*=\s*([^\n|]*)/.exec(txt); const v = m ? num(m[1]) : 0;
      const o = ((out[set] = out[set] || {})[reg] = out[set][reg] || {});
      if (v > 0 && !(o[st] > 0)) o[st] = v;
      found[st] = (found[st] || 0) + 1;
    });
    console.log('  ' + Math.min(i + 50, want.length) + '/' + want.length);
    await sleep(3000);
  }
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
  console.log('страниц найдено: ' + JSON.stringify(found));
  Object.entries(out).forEach(([s, R]) => console.log(s + ' ' + Object.entries(R).map(([r, o]) => r + ':' + JSON.stringify(o)).join(' ')));
})().catch(e => { console.error(e.message); process.exit(1); });
