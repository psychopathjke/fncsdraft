// Коучи карьеры (CC_COACHES) на Liquipedia: вики-тексты страниц по нику, по X-нику и без «Coach ».
// Пачка названий в одном запросе query, пауза 2,1 с между запросами, gzip обязателен.
//   node tools/fetch-liqui-coaches.js <dir>   → <dir>/pages.json {название: вики-текст}
const fs = require('fs'), https = require('https'), zlib = require('zlib'), path = require('path');
const UA = 'fncsdraft.com data fetcher (https://fncsdraft.com)';
const API = 'https://liquipedia.net/fortnite/api.php';
const OUT = process.argv[2];
if (!OUT) throw new Error('usage: node tools/fetch-liqui-coaches.js <dir>');

function get(url) {
  return new Promise((resolve, reject) => {
    https.get(url, { headers: { 'User-Agent': UA, 'Accept-Encoding': 'gzip' } }, res => {
      const ch = []; res.on('data', c => ch.push(c));
      res.on('end', () => { let b = Buffer.concat(ch); if ((res.headers['content-encoding'] || '').includes('gzip')) b = zlib.gunzipSync(b); resolve({ code: res.statusCode, body: b.toString('utf8') }); });
    }).on('error', reject);
  });
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

const src = fs.readFileSync(path.join(__dirname, '../src/js/career/focus-posts-charity.js'), 'utf8');
const re = /\{id:'([^']+)',\s*name:'([^']+)',\s*at:'([^']+)'/g;
const coaches = []; let m;
while ((m = re.exec(src))) coaches.push({ id: m[1], name: m[2], at: m[3] });

const titles = new Set();
for (const c of coaches) {
  const bare = c.name.replace(/^Coach\s+/i, '');
  for (const t of [c.name, bare, c.at, c.at.replace(/^Coach_?|_+$|FN$|TV$|_GG$/gi, '')]) {
    if (t) titles.add(t.charAt(0).toUpperCase() + t.slice(1));
  }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const list = [...titles], pages = {};
  for (let i = 0; i < list.length; i += 40) {
    const batch = list.slice(i, i + 40);
    const url = API + '?action=query&format=json&redirects=1&prop=revisions&rvprop=content&rvslots=main&titles=' + encodeURIComponent(batch.join('|'));
    const r = await get(url);
    if (r.code !== 200) { console.log('HTTP', r.code); process.exit(1); }
    const j = JSON.parse(r.body);
    const redir = {}; (j.query.redirects || []).forEach(x => { redir[x.to] = (redir[x.to] || []).concat(x.from); });
    for (const p of Object.values(j.query.pages || {})) {
      if (p.missing !== undefined || !p.revisions) continue;
      pages[p.title] = { from: redir[p.title] || [p.title], text: p.revisions[0].slots.main['*'] };
    }
    await sleep(2100);
  }
  fs.writeFileSync(path.join(OUT, 'pages.json'), JSON.stringify({ coaches, pages }, null, 1));
  console.log('titles', list.length, 'found', Object.keys(pages).length);
})();
