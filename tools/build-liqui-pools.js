// Фонды гранд-финалов FNCS 2019–2025 по регионам (tools/measured/liqui-pools.json, fetch-liqui-pools.js) → литерал
// GF_POOL {набор: {регион: $}} в index.html между @@GFPOOL-FROM@@ и @@GFPOOL-TILL@@. Для 2023–2025 у Liquipedia фонд
// всего Major региона (M), он почти весь в гранд-финале. Нет страницы региона: фонд Европы того же набора × доля региона
// к Европе, средняя по наборам той же эпохи, где есть оба.
//   node tools/build-liqui-pools.js
const fs = require('fs'), path = require('path');
const J = JSON.parse(fs.readFileSync(path.join(__dirname, 'measured', 'liqui-pools.json'), 'utf8'));
const REGS = ['EU', 'NAC', 'NAW', 'BR', 'ASIA', 'ME', 'OCE'];
const ERA = s => /^[hij]/.test(s) ? 'c2' : /^k/.test(s) ? 'c3' : 'm';
const val = (s, r) => { const o = (J[s] || {})[r] || {}; return o.G || o.M || 0; };
const ratio = {};
Object.keys(J).forEach(s => REGS.forEach(r => { const e = val(s, 'EU'), v = val(s, r); if (e && v) { const k = ERA(s) + '|' + r; (ratio[k] = ratio[k] || []).push(v / e); } }));
const out = {}, filled = [];
Object.keys(J).forEach(s => {
  out[s] = {};
  REGS.forEach(r => {
    let v = val(s, r);
    if (!v) { const a = ratio[ERA(s) + '|' + r] || ratio['m|' + r] || []; const e = val(s, 'EU'); if (a.length && e) { v = Math.round(e * a.reduce((x, y) => x + y, 0) / a.length); filled.push(s + ' ' + r + ' ' + v); } }
    if (v) out[s][r] = v;
  });
});
const lit = '/* @@GFPOOL-FROM@@ tools/build-liqui-pools.js */\nconst GF_POOL=' + JSON.stringify(out) + ';\n/* @@GFPOOL-TILL@@ */';
const IDX = path.join(__dirname, '..', 'index.html');
let src = fs.readFileSync(IDX, 'utf8');
const a = src.indexOf('/* @@GFPOOL-FROM@@'), b = src.indexOf('/* @@GFPOOL-TILL@@ */');
if (a < 0 || b < 0) throw new Error('нет меток @@GFPOOL-FROM@@/@@GFPOOL-TILL@@ в index.html');
src = src.slice(0, a) + lit + src.slice(b + '/* @@GFPOOL-TILL@@ */'.length);
fs.writeFileSync(IDX, src);
console.error('GF_POOL вставлен; досчитано по доле региона: ' + filled.join(', '));
