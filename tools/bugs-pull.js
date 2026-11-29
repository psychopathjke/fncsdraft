// Сообщения игроков с кнопки «Сообщить о баге»: забрать новые из журнала сервера.
// Помнит, что уже отдавал (файл рядом с ключом), и печатает только новое, в виде строк для страницы Notion.
//
//   node tools/bugs-pull.js            новые с прошлого раза, отметить как отданные
//   node tools/bugs-pull.js --peek     новые, ничего не отмечая
//   node tools/bugs-pull.js --all      все, что есть в журнале, ничего не отмечая
const fs = require('fs'), path = require('path'), https = require('https');
const DIR = process.env.FD_BACKUP_DIR || 'C:/Users/FoxOS_User/fd-backup';
const KEY_FILE = path.join(DIR, 'key.txt'), SEEN_FILE = path.join(DIR, 'bugs-seen.json');
const HOST = process.env.FD_HOST || 'https://mp.fncsdraft.com';
const mode = process.argv.includes('--all') ? 'all' : process.argv.includes('--peek') ? 'peek' : 'new';

function get(url, key) {
  return new Promise((res, rej) => {
    https.get(url, { headers: { 'X-Fd-Key': key } }, r => {
      let s = ''; r.on('data', d => { s += d; }); r.on('end', () => (r.statusCode === 200 ? res(s) : rej(new Error('сервер ответил ' + r.statusCode))));
    }).on('error', rej);
  });
}
// Текст от игрока: одна строка, без разметки, которую Notion принял бы за свою.
const clean = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').replace(/[<>`*_|\[\]]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const day = ms => { const d = new Date(ms); return ('0' + d.getDate()).slice(-2) + '.' + ('0' + (d.getMonth() + 1)).slice(-2) + ' ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); };

(async () => {
  let key = ''; try { key = fs.readFileSync(KEY_FILE, 'utf8').trim(); } catch (e) { console.error('нет ключа: ' + KEY_FILE); process.exit(2); }
  let seen = { at: 0 }; try { seen = JSON.parse(fs.readFileSync(SEEN_FILE, 'utf8')) || { at: 0 }; } catch (e) {}
  const rows = (JSON.parse(await get(HOST + '/errlog?kind=bug&limit=200', key)).errs || []).sort((a, b) => a.first - b.first);
  const fresh = mode === 'all' ? rows : rows.filter(r => r.first > (seen.at || 0));
  if (!fresh.length) { console.log('новых сообщений о багах нет (в журнале всего: ' + rows.length + ')'); return; }
  fresh.forEach(r => {
    console.log('- ' + day(r.first) + ' · ' + clean(r.msg, 300) + (r.n > 1 ? ' (×' + r.n + ')' : ''));
    console.log('  ' + [r.src ? 'ник: ' + clean(r.src, 40) : '', 'сборка ' + clean(r.build, 12), clean(r.ctx, 200), clean(r.ua, 60)].filter(Boolean).join(' · '));
  });
  console.log('всего новых: ' + fresh.length);
  if (mode === 'new') fs.writeFileSync(SEEN_FILE, JSON.stringify({ at: fresh[fresh.length - 1].first, pulled: Date.now() }));
})().catch(e => { console.error(String(e.message || e)); process.exit(1); });
