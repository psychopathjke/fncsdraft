// Кэш-капы 2026 (PC Victory Cups: Solo, Duos, Reload Solo/Duos) для рейтинга сезона: лучшее место человека за сезон
// по региону, из ночной выгрузки Epic (tools/measured/comp-results.json, только призовые места).
// Мобильные, консольные, Zero Build, PlayStation и Arena не берутся. S39 идёт в сезон Major 1 (m1), как и S40.
// Вставляет литерал CASH26_RANK в index.html между @@CASH26-FROM@@ и @@CASH26-TILL@@.
//   node tools/build-cash26.js
const fs = require('fs'), path = require('path');
const RES = JSON.parse(fs.readFileSync(path.join(__dirname, 'measured', 'comp-results.json'), 'utf8'));
const SET = { S39: 'm1', S40: 'm1', S41: 'm2', S42: 's42' };
const ok = x => /VictoryCup|CashCup/i.test(x.ev || '') && !/Mobile|Console|PS|ZB|Arena/i.test(x.ev || '');
const out = {}, cups = {};
RES.windows.filter(x => x.begin >= '2026' && ok(x)).forEach(x => {
  const set = SET[(/(S\d\d)_/.exec(x.ev) || [])[1]];
  if (!set || !x.region) return;
  const t = ((out[set] = out[set] || {})[x.region] = out[set][x.region] || {});
  cups[set] = (cups[set] || 0) + 1;
  (x.top || []).forEach(r => (r.n || []).forEach(n => {
    if (!n || /^[0-9a-f]{32}$/i.test(n)) return;
    const k = String(n).toLowerCase().trim();
    if (!(t[k] <= r.rank)) t[k] = r.rank;
  }));
});
// Недели FNCS Division 1 Practice сезона S42 (финал недели) и Last Chance перед Global Championship (S41): ник -> место.
const rankMap = top => {
  const m = {};
  (top || []).forEach(r => (r.n || []).forEach(n => {
    if (!n || /^[0-9a-f]{32}$/i.test(n)) return;
    const k = String(n).toLowerCase().trim();
    if (!(m[k] <= r.rank)) m[k] = r.rank;
  }));
  return m;
};
const div42 = {}, gclcq = {};
RES.windows.forEach(x => {
  const m = /^S42_FNCSDivisionalCup_Division1_Week(\d)Final_/.exec(x.w || '');
  if (m && x.region) { (div42[x.region] = div42[x.region] || [])[+m[1] - 1] = rankMap(x.top); return; }
  if (/^S41_FNCSLastChanceMajor_Final_/.test(x.w || '') && x.region) gclcq[x.region] = rankMap(x.top);
});
Object.keys(div42).forEach(r => { div42[r] = Array.from(div42[r], v => v || {}); });
const lit = '/* @@CASH26-FROM@@ tools/build-cash26.js */\nconst CASH26_RANK=' + JSON.stringify(out) + ';\nconst DIV42_RANK='
  + JSON.stringify(div42) + ';\nconst GCLCQ26_RANK=' + JSON.stringify(gclcq) + ';\n/* @@CASH26-TILL@@ */';
const IDX = path.join(__dirname, '..', 'index.html');
let src = fs.readFileSync(IDX, 'utf8');
const a = src.indexOf('/* @@CASH26-FROM@@'), b = src.indexOf('/* @@CASH26-TILL@@ */');
if (a < 0 || b < 0) throw new Error('нет меток @@CASH26-FROM@@/@@CASH26-TILL@@ в index.html');
src = src.slice(0, a) + lit + src.slice(b + '/* @@CASH26-TILL@@ */'.length);
fs.writeFileSync(IDX, src);
const cnt = Object.fromEntries(Object.entries(out).map(([s, R]) => [s, Object.fromEntries(Object.entries(R).map(([r, m]) => [r, Object.keys(m).length]))]));
console.error('CASH26_RANK вставлен; окон ' + JSON.stringify(cups) + '; людей ' + JSON.stringify(cnt));
