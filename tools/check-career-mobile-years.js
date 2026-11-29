// Мобильные капы есть не только в первом году карьеры: годы продолжения (2027+) играют календарь 2026-го,
// и прошлогодний проход Mobile Series не закрывает новый.
//
//   node tools/check-career-mobile-years.js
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
  setInterval(() => {}, 20);
  try {
    LANG = 'en';
    const mk = extra => { localStorage.setItem('fncsdraft_career', JSON.stringify({v:1, player:{nick:'Mob', age:16, source:'rookie', country:'de', countryPing:15, closeRangeEdge:0, region:'EU', ovr:80, role:'roleIGL',
      attrs:ccRookieAttrs(80,'roleIGL'), ageEdge:0, photo:null, handle:null, cardRegion:null, nat:null, input:'mob'},
      career:Object.assign({season:1, day:'2025-12-08', division:1, earnings:0, balance:0, reach:0, tokens:[], log:[]}, extra||{}), partner:null}));
      ccSlotUse(1); CAREER = null; CC_VICTORY_LIST = null; CC_YEAR_DAYS = null; careerEntry(); };
    const months = () => { const by = {}; careerYearDays().forEach((list, d) => (list||[]).forEach(e => {
      let ev = null; try{ ev = e.kind==='victory' ? careerVictoryOn(d) : null; }catch(x){}
      const all = [ev].concat(ccVictoryAlts(d)||[]).filter(Boolean);
      if (all.some(v => ccConsoleNeed(v)==='mobile')) by[d.slice(0,7)] = 1; })); return Object.keys(by).length; };
    mk();
    const y1 = months(); out.notes.y1 = y1;
    check('the first year has mobile cups most months', y1 >= 9, y1);
    mk({season:2, year0:2026, mobGS:{stage:'done', place:3}, mobWorld:'2026-12-01', mobLcq:'2026-09-06'});
    check('the second year is a continuation year', ccYearShift() > 0, ccYearShift());
    const y2 = months(); out.notes.y2 = y2;
    check('the second year has mobile cups most months too', y2 >= 9, y2);
    check('last year\\'s series is cleared', !CAREER.career.mobGS && !CAREER.career.mobWorld && !CAREER.career.mobLcq);
    const lcq = CC_CONSOLE_2026.find(v => v.series === 'lcq1');
    check('the open qualifier of the new year is open', !lcq || ccMobSeriesOk(lcq));
  } catch (e) { out.err = String(e && e.stack || e); }
  document.getElementById('__out').textContent = 'PB' + 'EGIN' + encodeURIComponent(JSON.stringify(out)) + 'PE' + 'ND';
}, 600));
<\/script>`;

const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fncsmob-'));
const tmp = path.join(dir, 'index.html');
fs.writeFileSync(tmp, src + BOOT);
const dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files',
  '--virtual-time-budget=60000', '--dump-dom', 'file:///' + tmp.split(path.sep).join('/')], { maxBuffer: 512 * 1024 * 1024, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const m = dom.match(/PBEGIN([\w%\-.!~*'()]*)PEND/);
if (!m) { console.error('probe did not run; copy at ' + tmp); process.exit(2); }
const out = JSON.parse(decodeURIComponent(m[1]));
if (out.err) { console.error(out.err); process.exit(1); }
console.log(JSON.stringify(out.notes));
if (out.fails.length) { out.fails.forEach(f => console.error('FAIL ' + f)); process.exit(1); }
console.log('mobile cups in every career year, the series starts over each year');
fs.rmSync(dir, { recursive: true, force: true });
