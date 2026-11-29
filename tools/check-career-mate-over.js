// Дуо-сезон после трио, а напарников двое: выбор «Оставить» есть прямо в Центре и снимает замок турниров.
//
//   node tools/check-career-mate-over.js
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
    LANG = 'ru';
    localStorage.setItem('fncsdraft_career', JSON.stringify({v:1, player:{nick:'Over', age:16, source:'rookie', country:'de', countryPing:15, closeRangeEdge:0, region:'EU', ovr:80, role:'roleIGL',
      attrs:ccRookieAttrs(80,'roleIGL'), ageEdge:0, photo:null, handle:null, cardRegion:null, nat:null},
      career:{season:3, day:'2026-02-08', division:1, earnings:0, balance:0, reach:0, tokens:[], log:[], sizes:{1:2, 2:3}}, partner:null}));
    ccSlotUse(1); CAREER = null; careerEntry();
    const sc = ccSceneRoster(ccCareerRegion()).slice(40, 42);
    CAREER.partners = sc.map(c => ({handle:c.handle, cardRegion:c.region, patience:60, since:careerToday()}));
    careerSave(); CAREER = null; careerEntry();
    check('two partners in a duo season are one too many', careerMatesOver() === 1, careerMatesOver());
    careerTab('centre'); await wait(300);
    const btns = document.querySelectorAll('.cc-mate-over [onclick^="careerMateChoose"]');
    check('the centre offers a keep button for each partner', btns.length === 2, btns.length);
    if (btns[1]) { btns[1].click(); await wait(400); }
    check('choosing lifts the lock', careerMatesOver() === 0, careerMatesOver());
    check('the chosen one stays', (CAREER.partners||[]).length === 1 && CAREER.partners[0].handle === sc[1].handle);
    check('the centre choice is gone', !document.querySelector('.cc-mate-over'));
    CAREER = null; careerEntry();
    check('and it is saved', careerMatesOver() === 0 && (CAREER.partners||[]).length === 1);
  } catch (e) { out.err = String(e && e.stack || e); }
  document.getElementById('__out').textContent = 'PB' + 'EGIN' + encodeURIComponent(JSON.stringify(out)) + 'PE' + 'ND';
}, 600));
<\/script>`;

const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fncsover-'));
const tmp = path.join(dir, 'index.html');
fs.writeFileSync(tmp, src + BOOT);
const dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files',
  '--virtual-time-budget=60000', '--dump-dom', 'file:///' + tmp.split(path.sep).join('/')], { maxBuffer: 512 * 1024 * 1024, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const m = dom.match(/PBEGIN([\w%\-.!~*'()]*)PEND/);
if (!m) { console.error('probe did not run; copy at ' + tmp); process.exit(2); }
const out = JSON.parse(decodeURIComponent(m[1]));
if (out.err) { console.error(out.err); process.exit(1); }
if (out.fails.length) { out.fails.forEach(f => console.error('FAIL ' + f)); process.exit(1); }
console.log('three in a duo season: the choice is in the centre and lifts the lock');
fs.rmSync(dir, { recursive: true, force: true });
