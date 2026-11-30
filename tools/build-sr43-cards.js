// Карточки FNCS Solo Reload (S43, финалы 21–22.11.2026): топ-40 финала по регионам из ночной выгрузки Epic
// (tools/measured/comp-results.json, окна S43_FNCSSoloReload_Final_<регион>). У OCE финала в выгрузке нет.
// Вставляет литерал SR43_SOLOS в index.html между @@SR43-FROM@@ и @@SR43-TILL@@.
//   node tools/build-sr43-cards.js
// Строка: [ник, код страны, место, призовые $]
const fs = require('fs'), path = require('path');
const RES = JSON.parse(fs.readFileSync(path.join(__dirname, 'measured', 'comp-results.json'), 'utf8'));
const out = [];
for (const reg of ['EU', 'NAC', 'NAW', 'BR', 'ASIA', 'ME', 'OCE']) {
  const w = RES.windows.find(x => x.w === 'S43_FNCSSoloReload_Final_' + reg);
  if (!w || !(w.top || []).length) { console.error(reg + ': финала нет, пропуск'); continue; }
  const rows = w.top.filter(r => r.n && r.n[0] && !/^[0-9a-f]{32}$/i.test(r.n[0])).sort((a, b) => a.rank - b.rank)
    .map(r => [r.n[0], String((r.c || [])[0] || '').toLowerCase(), r.rank, r.usd || 0]);
  out.push('  ' + reg + ':' + JSON.stringify(rows));
}
const lit = '/* @@SR43-FROM@@ tools/build-sr43-cards.js */\nconst SR43_SOLOS={\n' + out.join(',\n') + '\n};\n/* @@SR43-TILL@@ */';
const IDX = path.join(__dirname, '..', 'index.html');
let src = fs.readFileSync(IDX, 'utf8');
const a = src.indexOf('/* @@SR43-FROM@@'), b = src.indexOf('/* @@SR43-TILL@@ */');
if (a < 0 || b < 0) throw new Error('нет меток @@SR43-FROM@@/@@SR43-TILL@@ в index.html');
src = src.slice(0, a) + lit + src.slice(b + '/* @@SR43-TILL@@ */'.length);
fs.writeFileSync(IDX, src);
console.error('SR43_SOLOS вставлен: ' + out.length + ' регионов');
