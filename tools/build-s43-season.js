// Сезон S43 (One Piece) для карточек: лучшие места каждого человека по региону в отборе Solo Reload (q), хитах (h),
// Last Chance (l) и капах (c: Trios Cash Cup, Squads Victory Cup) из tools/measured/s43-cups.json (fetch-s43-cups.js).
// Ник — по id аккаунта из таблиц 2026 года (comp-results.json), иначе ник из таблицы; id без известного ника 2026 года
// и шестнадцатеричные ники пропускаются. Вставляет S43_SEASON в index.html между @@S43S-FROM@@ и @@S43S-TILL@@.
//   node tools/build-s43-season.js
const fs = require('fs'), path = require('path');
const M = path.join(__dirname, 'measured');
const A = JSON.parse(fs.readFileSync(path.join(M, 's43-cups.json'), 'utf8'));
const R = JSON.parse(fs.readFileSync(path.join(M, 'comp-results.json'), 'utf8'));
const hex = s => /^[0-9a-f]{32}$/i.test(String(s || ''));
// Все ники id за 2026 год (кастомный и Epic): страница берёт тот, под которым у человека уже есть карточка.
const namesOf = new Map();
R.windows.forEach(w => (w.top || []).forEach(t => (t.ids || []).forEach((id, i) => {
  [(t.n || [])[i], (t.epic || [])[i]].forEach(n => { if (!n || hex(n)) return; n = String(n).trim();
    const a = namesOf.get(id) || []; if (!a.includes(n)) a.push(n); namesOf.set(id, a); });
})));
const out = {}, stat = {};
Object.values(A).forEach(w => {
  const reg = w.region; if (!reg) return;
  const m = (out[reg] = out[reg] || {});
  w.top.forEach(([rank, pts, ids, names, cc]) => ids.forEach((id, i) => {
    const ns = namesOf.get(id); if (!ns) return;
    const k = ns[0].toLowerCase();
    const x = (m[k] = m[k] || { n: ns[0] });
    if (ns.length > 1 && !x.al) x.al = ns.slice(1, 4).map(z => z.toLowerCase());
    if (cc && cc[i] && !x.cc) x.cc = cc[i];
    if (w.k === 'heat') (x.h = x.h || []).push(rank);
    else if (!(x[w.k[0]] <= rank)) x[w.k[0]] = rank;   // q, l, c — лучшее место
  }));
});
Object.keys(out).forEach(r => { stat[r] = Object.keys(out[r]).length; });
const lit = '/* @@S43S-FROM@@ tools/build-s43-season.js */\nconst S43_SEASON=' + JSON.stringify(out) + ';\n/* @@S43S-TILL@@ */';
const IDX = path.join(__dirname, '..', 'index.html');
let src = fs.readFileSync(IDX, 'utf8');
const a = src.indexOf('/* @@S43S-FROM@@'), b = src.indexOf('/* @@S43S-TILL@@ */');
if (a < 0 || b < 0) throw new Error('нет меток @@S43S-FROM@@/@@S43S-TILL@@ в index.html');
src = src.slice(0, a) + lit + src.slice(b + '/* @@S43S-TILL@@ */'.length);
fs.writeFileSync(IDX, src);
console.error('S43_SEASON вставлен; людей по регионам: ' + JSON.stringify(stat));
