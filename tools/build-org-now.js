// Клуб игрока СЕЙЧАС для карточек 2026-го (30.11, игрок в ТГ: «многие игроки сейчас не в актуальных командах»).
// Клубы 2026-го приходили с ростеров Мейджора 2 (июль). После него Liquipedia ведёт переходы помесячно
// («Player Transfers/2026/<Month>»); берутся июль..текущий месяц по порядку дат, последний переход игрока решает:
// пришёл в клуб — этот клуб, ушёл без нового — без клуба. Роли не игрока (тренер, менеджер, креатор) не считаются.
// Страницы сохраняются заранее в папку (JSON action=query), запрос сюда не встроен: подпись запроса — дело владельца.
//   node tools/build-org-now.js <папка с July.json ... November.json>
// Пишет tools/measured/org-now-2026.json и блок ORG_NOW_2026 в src/js/cards-data.js; дальше node tools/parts.js assemble.
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const dir = process.argv[2];
if (!dir) { console.error('usage: node tools/build-org-now.js <dir>'); process.exit(1); }
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const files = MONTHS.map(m => path.join(dir, m + '.json')).filter(f => fs.existsSync(f));
const FLAG = { uk: 'gb', england: 'gb', scotland: 'gb', wales: 'gb', usa: 'us', aus: 'au' };
const rows = [];
for (const f of files) {
  const j = JSON.parse(fs.readFileSync(f, 'utf8'));
  const pg = j && j.query && j.query.pages && j.query.pages[0];
  const text = pg && pg.revisions && pg.revisions[0].slots.main.content;
  if (!text) { console.log('нет страницы: ' + path.basename(f)); continue; }
  (text.match(/\{\{Transfer Row\|.*\}\}\s*$/gm) || []).forEach(line => {
    const kv = {};
    line.replace(/\{\{TRef\|[^}]*\}\}/g, '').replace(/^\{\{Transfer Row\|/, '').replace(/\}\}\s*$/, '').split('|').forEach(p => {
      const m = p.match(/^\s*(\w+)\s*=(.*)$/); if (m) kv[m[1]] = m[2].trim();
    });
    if (!kv.date || !kv.name) return;
    for (let i = 1; i <= 8; i++) {
      const n = kv[i === 1 ? 'name' : 'name' + i];
      const fl = String(kv[i === 1 ? 'flag' : 'flag' + i] || '').toLowerCase();
      if (n) rows.push({ d: kv.date, h: n, f: FLAG[fl] || (/^[a-z]{2}$/.test(fl) ? fl : ''), to: (kv.team2 || '').replace(/\s*\([^)]*\)\s*$/, ''), from: (kv.team1 || '').replace(/\s*\([^)]*\)\s*$/, ''), r2: kv.role2 || '' });
    }
  });
}
rows.sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
const NOT_PLAYER = /coach|analyst|manager|creator|streamer|caster|owner|director|ceo|ambassador|head of/i;
const now = {};
rows.forEach(r => {
  if (NOT_PLAYER.test(r.r2)) return;
  // [клуб, флаг, клубы, откуда уходил]: флаг и прошлые клубы различают тёзок из разных регионов.
  const was = now[r.h];
  const from = (was ? was[2] : []).concat(r.from ? [r.from] : []);
  now[r.h] = [/retired|inactive/i.test(r.r2) ? '' : r.to, r.f || (was && was[1]) || '', from];
});
const out = { fetched: new Date().toISOString(), months: files.map(f => path.basename(f, '.json')), clubs: now };
fs.writeFileSync(path.join(ROOT, 'tools', 'measured', 'org-now-2026.json'), JSON.stringify(out));
const CD = path.join(ROOT, 'src', 'js', 'cards-data.js');
let src = fs.readFileSync(CD, 'utf8');
const A = '// ==== ORG_NOW_2026 (tools/build-org-now.js) ====', B = '// ==== /ORG_NOW_2026 ====';
const i = src.indexOf(A), k = src.indexOf(B);
if (i < 0 || k < 0) { console.error('нет меток ORG_NOW_2026 в cards-data.js'); process.exit(1); }
src = src.slice(0, i + A.length) + '\n  const ORG_NOW_2026=' + JSON.stringify(now) + ';\n  ' + src.slice(k);
fs.writeFileSync(CD, src);
const v = Object.values(now).map(x => x[0]);
console.log('переходы: ' + rows.length + ' строк (' + out.months.join(', ') + '), игроков ' + v.length + ', в клубе ' + v.filter(Boolean).length + ', без клуба ' + v.filter(x => !x).length);
