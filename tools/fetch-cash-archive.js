// Кэш-капы прошлых лет (2019–2025) для рейтинга года: таблицы мест PC Cash/Victory Cups из старого API eucompetitive
// (apisystem/leaderboard.php отдаёт старые окна по точному id). Окна — из каталога Epic tools/measured/event-windows-eu.json
// (там Европа; другие регионы — тот же id с другим суффиксом). Только финальные раунды (Round2), топ-100, id аккаунтов.
// Ников старое API не отдаёт: их ставит build-cash-archive.js по id из таблиц 2026 года.
//   node tools/fetch-cash-archive.js            → tools/measured/cash-archive.json (докачивает только новое)
const fs = require('fs'), path = require('path');
const M = path.join(__dirname, 'measured');
const CAT = JSON.parse(fs.readFileSync(path.join(M, 'event-windows-eu.json'), 'utf8'));
const OUT = path.join(M, 'cash-archive.json');
const have = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const API = 'https://eucompetitive.com/apisystem/leaderboard.php';
const ok = k => /Cash|Victory/i.test(k) && !/Mobile|Console|ZB|ZeroBuild|PS\d|PlayStation|Arena|Creative|Xbox|Switch|Skin|Twitch|LTM|Creator|Test/i.test(k);
const seasonOf = k => +((/_S(\d+)_/.exec(k) || [])[1] || 0);
const regsOf = s => s && s <= 22 ? ['EU', 'NAE', 'NAW', 'BR', 'ASIA', 'OCE', 'ME'] : ['EU', 'NAC', 'NAW', 'BR', 'ASIA', 'OCE', 'ME'];
const jobs = [];
Object.entries(CAT).forEach(([ev, wins]) => {
  if (!ok(ev) || !/_EU$/.test(ev) || !Array.isArray(wins)) return;
  const base = ev.replace(/^epicgames_/, '');
  const ids = wins.map(w => [w[0], String(w[1]).replace('~', base)]);
  const finals = ids.some(w => /Round2/i.test(w[1])) ? ids.filter(w => /Round2/i.test(w[1])) : ids;
  const y = +String((wins[0] || [])[0] || '').slice(0, 4);
  if (!(y >= 2019 && y <= 2025)) return;
  regsOf(seasonOf(ev)).forEach(reg => finals.forEach(([d, w]) => {
    const wr = w.replace(/EU(?=$|_)/, reg), er = ev.replace(/_EU$/, '_' + reg);
    if (!(have[wr] && have[wr].t && have[wr].t.length)) jobs.push({ ev: er, w: wr, reg, d, s: seasonOf(ev) });
  }));
});
console.log('окон к закачке: ' + jobs.length + ', уже есть: ' + Object.keys(have).length);
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function get(u) {
  for (let t = 0; t < 3; t++) {
    try { const r = await fetch(u, { headers: { 'User-Agent': 'fncsdraft-archive/1.0' } }); const s = await r.text(); return JSON.parse(s); }
    catch (e) { await sleep(2000 * (t + 1)); }
  }
  return null;
}
// Сервис режет частые запросы (429 «Auto-throttled»): по одному, пауза 3 с, при отказе ждём 3 минуты и повторяем.
// Сначала EU и NAC — там больше всего карточек.
const PRI = { EU: 0, NAC: 1, NAE: 1, NAW: 2 };
jobs.sort((x, y) => (PRI[x.reg] ?? 3) - (PRI[y.reg] ?? 3));
(async () => {
  let n = 0, got = 0;
  for (const j of jobs) {
    let r = null;
    for (let t = 0; t < 6; t++) {
      r = await get(API + '?eventId=' + encodeURIComponent(j.ev) + '&eventWindowId=' + encodeURIComponent(j.w));
      if (r && r.debug && r.debug.status === 429) { console.log('  429, жду 3 мин (' + n + '/' + jobs.length + ')'); await sleep(180000); continue; }
      break;
    }
    const e = (r && r.entries) || [];
    have[j.w] = { s: j.s, r: j.reg, d: j.d, t: e.slice(0, 100).map(x => [x.rank, x.teamAccountIds]) };
    if (e.length) got++;
    n++;
    if (n % 100 === 0) { console.log('  … ' + n + '/' + jobs.length + ', с таблицей ' + got); fs.writeFileSync(OUT, JSON.stringify(have)); }
    await sleep(3000);
  }
  fs.writeFileSync(OUT, JSON.stringify(have));
  console.log('готово: ' + jobs.length + ' окон, с таблицей ' + got);
})();
