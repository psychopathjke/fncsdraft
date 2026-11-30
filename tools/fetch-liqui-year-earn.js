// Призовые игроков по годам 2019–2025 для рейтинга года: Liquipedia Portal:Statistics/<год>, таблица
// «Money Ranking · By player» (как HOME_EARN_LQ для 2026, тот же разбор). Пауза 31 с между запросами (правило Liquipedia).
//   node tools/fetch-liqui-year-earn.js   → tools/measured/liqui-year-earn.json {год: [{n, c, e, m}]}
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'measured', 'liqui-year-earn.json');
const UA = 'fncsdraft-tools/1.0 (+https://fncsdraft.com)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const strip = x => x.replace(/<[^>]+>/g, '').replace(/&#160;/g, ' ').replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
function earnings(t) {
  const i = t.indexOf('id="By_player"');
  if (i < 0) throw new Error('нет таблицы By_player');
  const sec = t.slice(i, t.indexOf('id="Largest', i));
  const out = [];
  sec.split('<tr').slice(2).forEach(r => {
    const rank = (r.match(/<td[^>]*>(\d+)<\/td>/) || [])[1];
    const fl = r.match(/<span class="flag"><img alt="([^"]*)" src="[^"]*\/([A-Za-z]+)_hd\.png/);
    const nm = (r.match(/<span class="name"[^>]*><a [^>]*>([^<]+)<\/a>/) || [])[1];
    const earn = (r.match(/data-align="right"[^>]*>\$([0-9,]+)/) || [])[1];
    const m = (r.match(/<td data-nowrap="">(\d+)<\/td><td data-nowrap="">(\d+)<\/td><td data-nowrap="">(\d+)<\/td>/) || []).slice(1, 4).map(Number);
    if (rank && nm && earn) out.push({ n: strip(nm), c: fl ? fl[2].toLowerCase() : '', e: +earn.replace(/,/g, ''), m: m.length === 3 ? m : [0, 0, 0] });
  });
  return out;
}
(async () => {
  const have = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
  for (let y = 2019; y <= 2025; y++) {
    if (have[y] && have[y].length) continue;
    const url = 'https://liquipedia.net/fortnite/api.php?action=parse&page=' + encodeURIComponent('Portal:Statistics/' + y) + '&prop=text&format=json';
    const r = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Encoding': 'gzip' } });
    const j = await r.json();
    if (!j.parse) { console.log(y + ': ' + JSON.stringify(j).slice(0, 200)); }
    else { have[y] = earnings(j.parse.text['*']); console.log(y + ': ' + have[y].length + ' игроков, 1-й ' + (have[y][0] || {}).n); }
    fs.writeFileSync(OUT, JSON.stringify(have));
    await sleep(31000);
  }
})().catch(e => { console.error(e.message); process.exit(1); });
