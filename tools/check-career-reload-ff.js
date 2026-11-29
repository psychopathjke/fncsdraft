// Перечитывание карьеры посреди перемотки не откатывает игрока: перемотка пишет сейв раз в несколько дней,
// и до починки возврат в хаб (вкладки, «Профиль») поднимал из сейва старый день.
//
//   node tools/check-career-reload-ff.js
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(p => p && fs.existsSync(p));
if (!CHROME) throw new Error('Chrome not found');

const BOOT = `
<pre id="__out" style="display:none"></pre>
<script>
window.addEventListener('load', () => setTimeout(async () => {
  const out = {fails: [], notes: {}, err: null};
  const check = (n, ok, d) => { if(!ok) out.fails.push(n + (d != null ? ': ' + d : '')); };
  const wait = ms => new Promise(r => setTimeout(r, ms));
  setInterval(() => {}, 20);
  try {
    LANG = 'en';
    const yd = careerYearDays(); let firstCup = null;
    for (let d = CC_YEAR_FROM; d <= CC_YEAR_TO && !firstCup; d = ccAddDays(d, 1)) if ((yd.get(d)||[]).some(e => e.kind === 'cup')) firstCup = d;
    localStorage.setItem('fncsdraft_career', JSON.stringify({v:1, player:{nick:'Reload', age:16, source:'rookie', country:'de', countryPing:15, closeRangeEdge:0, region:'EU', ovr:60, role:'roleIGL',
      attrs:ccRookieAttrs(60,'roleIGL'), ageEdge:0, photo:null, handle:null, cardRegion:null, nat:null},
      career:{season:1, day:firstCup, division:4, earnings:0, balance:0, reach:0, tokens:[], log:[]}, partner:null}));
    ccSlotUse(1); CAREER = null; careerEntry();
    { const s = careerDms().find(x => x.state === 'offer' && !x.who.org && !x.who.brand); if (s) { careerDmAccept(s.id); careerRenderHub('centre'); } }
    careerMatePoach = () => null;
    careerFastForward(CC_FF_MONTH);
    // Ждём момент, когда сейв отстал от памяти: это и есть окно, в котором терялись дни.
    let behind = null;
    for (let i = 0; i < 2000 && CC_FF; i++) {
      await wait(20);
      let stored = null; try { stored = ccSaveParse(ccSlotRaw(LS_SLOT(1))).career.day; } catch (e) {}
      if (stored && stored < CAREER.career.day) { behind = {mem: CAREER.career.day, stored: stored, log: (CAREER.career.log||[]).length}; break; }
    }
    out.notes.behind = behind;
    check('the fast-forward runs ahead of its save at some point', !!behind);
    if (behind) {
      openCareerHub();
      out.notes.after = {day: CAREER.career.day, log: (CAREER.career.log||[]).length};
      check('reopening the hub keeps the day reached', CAREER.career.day >= behind.mem, CAREER.career.day + ' < ' + behind.mem);
      check('and the nights played', (CAREER.career.log||[]).length >= behind.log);
    }
    for (let i = 0; i < 2000 && CC_FF; i++) await wait(25);
  } catch (e) { out.err = String(e && e.stack || e); }
  document.getElementById('__out').textContent = 'PB' + 'EGIN' + encodeURIComponent(JSON.stringify(out)) + 'PE' + 'ND';
}, 600));
<\/script>`;

const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fncsreload-'));
const tmp = path.join(dir, 'index.html');
fs.writeFileSync(tmp, src + BOOT);
const dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files',
  '--virtual-time-budget=400000', '--dump-dom', 'file:///' + tmp.split(path.sep).join('/')], { maxBuffer: 512 * 1024 * 1024, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const m = dom.match(/PBEGIN([\w%\-.!~*'()]*)PEND/);
if (!m) { console.error('probe did not run; copy at ' + tmp); process.exit(2); }
const out = JSON.parse(decodeURIComponent(m[1]));
if (out.err) { console.error(out.err); process.exit(1); }
console.log(JSON.stringify(out.notes));
if (out.fails.length) { out.fails.forEach(f => console.error('FAIL ' + f)); process.exit(1); }
console.log('reopening the career mid fast-forward keeps the days played');
fs.rmSync(dir, { recursive: true, force: true });
