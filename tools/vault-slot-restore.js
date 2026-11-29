// Вернуть игроку старую копию карьеры из ночной резервной копии облака в СВОБОДНЫЙ слот его облака.
// Ничего у игрока не перезаписывает: копия ложится в слот, которого в его облаке сейчас нет.
//
//   node tools/vault-slot-restore.js <ночь ГГГГ-ММ-ДД> <начало кода> <ключ слота в копии> [--to fncsdraft_career_sN] [--go]
//
// Без --go только показывает: что лежит в копии (ник, день, призовые) и какие слоты сейчас заняты в облаке.
const fs = require('fs'), path = require('path'), zlib = require('zlib'), https = require('https');
const DIR = process.env.FD_BACKUP_DIR || 'C:/Users/FoxOS_User/fd-backup';
const HOST = 'https://mp.fncsdraft.com/vault';
const [night, codePre, srcKey] = process.argv.slice(2);
const toAt = process.argv.indexOf('--to'), go = process.argv.includes('--go');
if (!night || !codePre || !srcKey) { console.error('нужны: ночь, начало кода, ключ слота'); process.exit(2); }

const post = o => new Promise((res, rej) => {
  const body = JSON.stringify(o);
  const r = https.request(HOST, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) } }, s => {
    let t = ''; s.on('data', d => { t += d; }); s.on('end', () => { let j = {}; try { j = JSON.parse(t); } catch (e) {} (s.statusCode === 200 && !j.err) ? res(j) : rej(new Error((j.err || 'http') + ' ' + s.statusCode)); });
  });
  r.on('error', rej); r.end(body);
});
const unpack = d => d.slice(0, 2) === 'p:' ? d.slice(2) : zlib.gunzipSync(Buffer.from(d.slice(2), 'base64')).toString('utf8');
// Сейв карьеры бывает сжат ещё раз: 'LZ1' + lz-string (сайт так пишет, когда не хватает места). lz-string берётся из index.html.
const LZString = (() => { const h = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const a = h.indexOf('var LZString='), b = h.indexOf('</script>', a);
  return a >= 0 && b > a ? new Function(h.slice(a, b) + ';return LZString;')() : null; })();
const parseSave = r => JSON.parse(r.slice(0, 3) === 'LZ1' ? LZString.decompressFromUTF16(r.slice(3)) : r);

(async () => {
  const vdir = path.join(DIR, night, 'vault');
  const file = fs.readdirSync(vdir).find(f => f.startsWith(codePre));
  if (!file) { console.error('кода нет в копии этой ночи'); process.exit(1); }
  const code = file.replace(/\.json$/, '');
  const bk = JSON.parse(fs.readFileSync(path.join(vdir, file), 'utf8'));
  const meta = bk.meta.find(m => m.key === srcKey);
  if (!meta) { console.error('слота ' + srcKey + ' нет в копии'); process.exit(1); }
  const data = bk.parts.filter(p => p.key === srcKey).sort((a, b) => a.n - b.n).map(p => p.data).join('');
  if (data.length !== meta.size) { console.error('копия неполная: ' + data.length + ' из ' + meta.size); process.exit(1); }
  const raw = unpack(data), s = parseSave(raw);
  const info = { kind: 'career', name: (s.player || {}).nick || '', day: (s.career || {}).day || '', earn: Math.round((s.career || {}).earnings || 0) };
  console.log('в копии ' + night + ': ' + info.name + ', день ' + info.day + ', призовые $' + info.earn + ', турниров в журнале ' + ((s.career || {}).log || []).length);
  const now = await post({ code, op: 'list' });
  const busy = (now.saves || []).map(x => x.key);
  console.log('сейчас в облаке: ' + busy.join(', '));
  let to = toAt > 0 ? process.argv[toAt + 1] : null;
  if (!to) for (let n = 2; n <= 10 && !to; n++) { const k = 'fncsdraft_career_s' + n; if (busy.indexOf(k) < 0) to = k; }
  if (!to || busy.indexOf(to) >= 0) { console.error('свободного слота нет или он занят: ' + to); process.exit(1); }
  console.log('ляжет в свободный слот: ' + to);
  if (!go) { console.log('проверка без записи; для записи добавить --go'); return; }
  await post({ code, op: 'put', key: to, data, info, at: Date.now() });
  const back = await post({ code, op: 'get', key: to });
  const same = back.data === data;
  console.log(same ? 'записано и прочитано обратно без расхождений' : 'ВНИМАНИЕ: прочитанное отличается от записанного');
  if (!same) process.exit(1);
})().catch(e => { console.error(String(e.message || e)); process.exit(1); });
