// Второй шаг к fetch-liqui-coaches.js: тех, чьей страницы нет под ником, ищет по |twitter= в вики-тексте,
// затем для каждой найденной страницы снимает отрисованный текст (история команд с датами).
// query — раз в 2,1 с, parse — раз в 30 с (правила Liquipedia).
//   node tools/fetch-liqui-coaches-2.js <dir>   → <dir>/found.json, <dir>/html/<title>.txt
const fs = require('fs'), https = require('https'), zlib = require('zlib'), path = require('path');
const UA = 'fncsdraft.com data fetcher (https://fncsdraft.com)';
const API = 'https://liquipedia.net/fortnite/api.php';
const DIR = process.argv[2];
const get = url => new Promise((resolve, reject) => {
  https.get(url, { headers: { 'User-Agent': UA, 'Accept-Encoding': 'gzip' } }, res => {
    const ch = []; res.on('data', c => ch.push(c));
    res.on('end', () => { let b = Buffer.concat(ch); if ((res.headers['content-encoding'] || '').includes('gzip')) b = zlib.gunzipSync(b); resolve({ code: res.statusCode, body: b.toString('utf8') }); });
  }).on('error', reject);
});
const sleep = ms => new Promise(r => setTimeout(r, ms));
const twOf = t => ((t.match(/\|twitter\s*=\s*([^\n|]*)/) || [])[1] || '').trim().replace(/^https?:\/\/(www\.)?(twitter|x)\.com\//i, '').replace(/^@/, '').toLowerCase();

(async () => {
  const { coaches, pages } = JSON.parse(fs.readFileSync(path.join(DIR, 'pages.json'), 'utf8'));
  const found = {};
  // Страница засчитывается коучу, только если её |twitter= совпадает с его X-ником.
  for (const [title, p] of Object.entries(pages)) {
    const tw = twOf(p.text);
    const c = coaches.find(c => c.at.toLowerCase() === tw);
    if (c) found[c.id] = { title, text: p.text };
  }
  for (const c of coaches) {
    if (found[c.id]) continue;
    const r = await get(API + '?action=query&format=json&list=search&srlimit=5&srsearch=' + encodeURIComponent('insource:"' + c.at + '"'));
    await sleep(2100);
    if (r.code !== 200) { console.log('search HTTP', r.code, c.id); continue; }
    const hits = (JSON.parse(r.body).query.search || []).map(h => h.title);
    for (const t of hits) {
      const q = await get(API + '?action=query&format=json&prop=revisions&rvprop=content&rvslots=main&titles=' + encodeURIComponent(t));
      await sleep(2100);
      const pg = Object.values(JSON.parse(q.body).query.pages)[0];
      const text = pg.revisions ? pg.revisions[0].slots.main['*'] : '';
      if (/\{\{Infobox player/i.test(text) && twOf(text) === c.at.toLowerCase()) { found[c.id] = { title: t, text }; break; }
    }
    console.log(c.id, found[c.id] ? '→ ' + found[c.id].title : 'нет страницы');
  }
  fs.mkdirSync(path.join(DIR, 'html'), { recursive: true });
  for (const [id, f] of Object.entries(found)) {
    const file = path.join(DIR, 'html', id + '.txt');
    if (fs.existsSync(file)) continue;
    const r = await get(API + '?action=parse&format=json&prop=text&page=' + encodeURIComponent(f.title));
    if (r.code !== 200) { console.log('parse HTTP', r.code, id); await sleep(30000); continue; }
    const h = JSON.parse(r.body).parse.text['*'];
    fs.writeFileSync(file, h.replace(/<[^>]+>/g, ' ').replace(/&#8212;/g, '—').replace(/&#160;/g, ' ').replace(/\s+/g, ' '));
    console.log('parsed', id);
    await sleep(30000);
  }
  fs.writeFileSync(path.join(DIR, 'found.json'), JSON.stringify(found, null, 1));
  console.log('found', Object.keys(found).length, 'of', coaches.length);
})();
