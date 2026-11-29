// Рекорды мини-игр у всех: рекорд уходит на сервер, на плитках три ника, свой ник задаётся под плитками.
// Нужен локальный воркер: cd server && npx wrangler dev --port 8787 --local
//
//   node tools/check-minigame-board.js
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(p => p && fs.existsSync(p));
if (!CHROME) throw new Error('Chrome not found');
const HOST = process.env.CC_HOST || 'ws://127.0.0.1:8787';

const BOOT = `
<pre id="__out" style="display:none"></pre>
<script>
window.addEventListener('load', () => setTimeout(async () => {
  const out = {fails: [], notes: {}, err: null};
  const check = (n, ok, d) => { if(!ok) out.fails.push(n + (d != null ? ': ' + d : '')); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  setInterval(() => {}, 20);
  try {
    LANG = "ru"; window.MP = window.MP || {}; MP.host = ${JSON.stringify(HOST)};
    try { localStorage.clear(); } catch (e) {}
    check('the address is the games path', /\\/games$/.test(mgBase() || ''), mgBase());
    homeHlDraw();
    let nb = document.getElementById('homeGmNick');
    check('without a nickname the field asks for one', !!nb && !!nb.querySelector('#mgNickIn') && nb.textContent.indexOf(mgT().nickNone) >= 0);
    // Рекорд без ника не уходит.
    localStorage.setItem(WQ_KEY, '7');
    check('no nickname, nothing sent', (await mgSend('wq')) === false);
    // Ник задан: все рекорды уходят.
    document.getElementById('mgNickIn').value = 'Probe' + Math.floor(Math.random() * 1e6);
    const nick = document.getElementById('mgNickIn').value;
    mgNickSave(); await wait(1500);
    for (let i = 0; i < 40 && !(MG_BOARD && MG_BOARD.wq && MG_BOARD.wq.you); i++) await wait(150);
    const b = MG_BOARD && MG_BOARD.wq;
    out.notes.wq = b;
    check('the record is on the board with its place', !!b && !!b.you && b.you.score === 7, JSON.stringify(b));
    check('top three at most', !!b && b.top.length <= 3);
    homeHlDraw();
    const tile = [...document.querySelectorAll('#homeGames .hmg-tile')].find(t => /wqOpen/.test(t.getAttribute('onclick')));
    check('the tile shows the names', !!tile && !!tile.querySelector('.mgl-top .mgl-row'), tile ? tile.innerHTML.slice(-200) : 'none');
    check('the nickname is shown under the tiles', document.getElementById('homeGmNick').textContent.indexOf(nick) >= 0);
    // Хуже прошлого рекорд не опускает.
    localStorage.setItem(WQ_KEY, '3'); await mgSend('wq'); MG_BOARD = null; mgLoad(); await wait(800);
    for (let i = 0; i < 20 && !(MG_BOARD && MG_BOARD.wq && MG_BOARD.wq.you); i++) await wait(150);
    check('a worse result keeps the record', MG_BOARD.wq.you.score === 7, MG_BOARD.wq.you && MG_BOARD.wq.you.score);
    // Конец игры отправляет рекорд сам.
    localStorage.setItem(WQ_KEY, '9'); gdNote('wq', 9); await wait(1500);
    for (let i = 0; i < 20 && !(MG_BOARD && MG_BOARD.wq && MG_BOARD.wq.you && MG_BOARD.wq.you.score === 9); i++) await wait(150);
    check('finishing a game sends the new record', MG_BOARD && MG_BOARD.wq.you && MG_BOARD.wq.you.score === 9);
    gmOpen();
    check('the games screen shows names too', !!document.querySelector('#gmBody .mgl-top') && !!document.querySelector('#gmBody .mgl-nick'));
  } catch (e) { out.err = String(e && e.stack || e); }
  document.getElementById('__out').textContent = 'PB' + 'EGIN' + encodeURIComponent(JSON.stringify(out)) + 'PE' + 'ND';
}, 600));
<\/script>`;

const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fncsmg-'));
const tmp = path.join(dir, 'index.html');
fs.writeFileSync(tmp, src + BOOT);
const dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files', '--disable-web-security',
  '--virtual-time-budget=60000', '--dump-dom', 'file:///' + tmp.split(path.sep).join('/')], { maxBuffer: 512 * 1024 * 1024, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const m = dom.match(/PBEGIN([\w%\-.!~*'()]*)PEND/);
if (!m) { console.error('probe did not run; copy at ' + tmp); process.exit(2); }
const out = JSON.parse(decodeURIComponent(m[1]));
if (out.err) { console.error(out.err); process.exit(1); }
if (out.fails.length) { console.log(JSON.stringify(out.notes)); out.fails.forEach(f => console.error('FAIL ' + f)); process.exit(1); }
console.log('minigame records: sent with a nickname, top three on the tiles');
fs.rmSync(dir, { recursive: true, force: true });
