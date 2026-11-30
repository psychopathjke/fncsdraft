// Призовые по годам для рейтинга года: 2019–2025 из tools/measured/liqui-year-earn.json (fetch-liqui-year-earn.js),
// 2026 из HOME_EARN_LQ в index.html (refresh-home-data.js). Вставляет EARN_Y {год: [[ник, $]]} между
// @@EARNY-FROM@@ и @@EARNY-TILL@@.
//   node tools/build-year-earn.js
const fs = require('fs'), path = require('path');
const IDX = path.join(__dirname, '..', 'index.html');
const J = JSON.parse(fs.readFileSync(path.join(__dirname, 'measured', 'liqui-year-earn.json'), 'utf8'));
let src = fs.readFileSync(IDX, 'utf8');
const out = {};
Object.keys(J).forEach(y => { out[y] = J[y].map(x => [x.n, x.e]); });
const m = /const HOME_EARN_LQ=(\[.*\]);\r?\n/.exec(src);
if (m) out['2026'] = JSON.parse(m[1]).map(x => [x.n, x.e]);
const lit = '/* @@EARNY-FROM@@ tools/build-year-earn.js */\nconst EARN_Y=' + JSON.stringify(out) + ';\n/* @@EARNY-TILL@@ */';
const a = src.indexOf('/* @@EARNY-FROM@@'), b = src.indexOf('/* @@EARNY-TILL@@ */');
if (a < 0 || b < 0) throw new Error('нет меток @@EARNY-FROM@@/@@EARNY-TILL@@ в index.html');
src = src.slice(0, a) + lit + src.slice(b + '/* @@EARNY-TILL@@ */'.length);
fs.writeFileSync(IDX, src);
console.error('EARN_Y вставлен: ' + Object.entries(out).map(([y, a]) => y + ' ' + a.length).join(', '));
