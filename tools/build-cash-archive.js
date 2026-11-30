// Кэш-капы 2019–2025 для рейтинга года: из tools/measured/cash-archive.json (fetch-cash-archive.js) — лучшее место
// человека за год по региону. Ник по id аккаунта: из таблиц 2026 года (comp-results.json, ники Epic стабильны по id),
// неузнанные id пропускаются. NAE прошлых лет = NAC. Вставляет CASH_OLD в index.html между @@CASHOLD-FROM@@ и @@CASHOLD-TILL@@.
//   node tools/build-cash-archive.js
const fs = require('fs'), path = require('path');
const M = path.join(__dirname, 'measured');
const A = JSON.parse(fs.readFileSync(path.join(M, 'cash-archive.json'), 'utf8'));
const R = JSON.parse(fs.readFileSync(path.join(M, 'comp-results.json'), 'utf8'));
const nameOf = new Map();
R.windows.forEach(w => (w.top || []).forEach(t => (t.ids || []).forEach((id, i) => {
  const n = (t.n || [])[i];
  if (n && !/^[0-9a-f]{32}$/i.test(n) && !nameOf.has(id)) nameOf.set(id, String(n).toLowerCase().trim());
})));
const out = {}, stat = {};
Object.values(A).forEach(w => {
  const y = String(w.d || '').slice(0, 4), reg = w.r === 'NAE' ? 'NAC' : w.r;
  if (!y || y > '2025' || !reg || !(w.t || []).length) return; // 2026 — в книгах сезонов (build-cash26.js)
  const m = ((out[y] = out[y] || {})[reg] = out[y][reg] || {});
  const st = (stat[y] = stat[y] || { win: 0, ids: 0, known: 0 }); st.win++;
  w.t.forEach(([rank, ids]) => (ids || []).forEach(id => {
    st.ids++; const n = nameOf.get(id); if (!n) return; st.known++;
    if (!(m[n] <= rank)) m[n] = rank;
  }));
});
const lit = '/* @@CASHOLD-FROM@@ tools/build-cash-archive.js */\nconst CASH_OLD=' + JSON.stringify(out) + ';\n/* @@CASHOLD-TILL@@ */';
const IDX = path.join(__dirname, '..', 'index.html');
let src = fs.readFileSync(IDX, 'utf8');
const a = src.indexOf('/* @@CASHOLD-FROM@@'), b = src.indexOf('/* @@CASHOLD-TILL@@ */');
if (a < 0 || b < 0) throw new Error('нет меток @@CASHOLD-FROM@@/@@CASHOLD-TILL@@ в index.html');
src = src.slice(0, a) + lit + src.slice(b + '/* @@CASHOLD-TILL@@ */'.length);
fs.writeFileSync(IDX, src);
console.error('CASH_OLD вставлен; по годам (окон / мест / с ником): ' + JSON.stringify(stat));
