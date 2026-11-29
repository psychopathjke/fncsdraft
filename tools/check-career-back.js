// «Назад во времени»: снимок карьеры раз в неделю и перед перемоткой, кнопка со списком, возврат к выбранному дню.
//
//   node tools/check-career-back.js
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
  // Пульс: без таймера виртуальное время headless не ждёт IndexedDB и страница засыпает.
  setInterval(() => {}, 20);
  try {
    LANG = 'ru';
    CAREER = {player:{nick:'Back', age:18, source:'rookie', country:'de', countryPing:ccPingOf('de'), region:'EU', ovr:70, ovrExact:70,
      role:'roleIGL', attrs:ccRookieAttrs(70,'roleIGL'), handle:null},
      career:{season:1, day:'2026-03-02', division:3, earnings:100, balance:100, reach:0, rep:0, tokens:[], log:[], news:[], events:[]},
      partner:null, partners:[], gear:{own:[], train:0}, dms:[]};
    try { localStorage.removeItem(ccBackKey()); } catch (e) {}
    check('a solo career can keep snapshots', ccBackOk());
    check('the first snapshot is taken', ccBackSnap(false) === true);
    await CC_BACK_LAST; await wait(50);
    let list = ccBackList();
    check('and listed', list.length === 1 && list[0].day === '2026-03-02' && list[0].earn === 100, JSON.stringify(list));
    check('the same day is not taken twice', ccBackSnap(true) === false);
    CAREER.career.day = '2026-03-05';
    check('three days later no weekly snapshot', ccBackSnap(false) === false);
    check('but a fast-forward takes one anyway', ccBackSnap(true) === true);
    await CC_BACK_LAST; await wait(50);
    for (let w = 1; w <= 30; w++) { CAREER.career.day = ccAddDays('2026-03-05', 7 * w); CAREER.career.earnings = 100 + w * 1000; ccBackSnap(false); await CC_BACK_LAST; }
    list = ccBackList();
    out.notes.kept = list.map(x => x.day);
    check('every week of the season is kept', list.length === 32 && list[0].day === '2026-03-02', list.length + ' ' + list[0].day);
    const z = await ccIdbGet(ccBackKey() + '_' + list[5].day);
    check('snapshots are stored packed', /^[gp]:/.test(String(z)), String(z).slice(0, 4));
    out.notes.packed = String(z).length;
    // Новый сезон: недели прошлого уходят, кроме последних CC_BACK_KEEP.
    CAREER.career.season = 2; CAREER.career.day = ccAddDays(list[list.length - 1].day, 7); ccBackSnap(false); await CC_BACK_LAST; await wait(50);
    const l2 = ccBackList();
    check('a new season keeps only the last weeks of the old one', l2.length === CC_BACK_KEEP && l2.filter(x => x.season === 1).length === CC_BACK_KEEP - 1 && l2[l2.length - 1].season === 2, l2.length);
    const gone = await ccIdbGet(ccBackKey() + '_2026-03-02');
    check('dropped weeks are removed from the database too', !gone);
    list = ccBackList().filter(x => x.season === 1);
    const btn = ccBackBtnHTML();
    check('the button shows when there is a past snapshot', btn.indexOf('ccBackOpen()') >= 0 && btn.indexOf(L().bkBtn) >= 0);
    check('the fast-forward row carries it', careerFfButtonsHTML().indexOf('ccBackOpen()') >= 0);
    ccBackOpen();
    const rows = [...document.querySelectorAll('#svModal .bk-wk')];
    check('the window is a calendar of the weeks, newest month first', rows.length === CC_BACK_KEEP - 1 && document.querySelectorAll('#svModal .bk-month').length >= 2 && rows[0].getAttribute('onclick').indexOf(list[list.length - 1].day) >= 0, rows.length + ' ' + document.querySelectorAll('#svModal .bk-month').length);
    const pick = list[1];
    let restored = null; const was = ccUndoRestore; ccUndoRestore = u => { restored = u; };
    rows.find(r => r.getAttribute('onclick').indexOf(pick.day) >= 0).click();
    const am = document.getElementById('ccAskModal');
    check('picking asks first', !!am && am.style.display === 'flex' && document.getElementById('ccAskText').textContent === L().bkAsk(ccDayLabel(pick.day) + ' ' + pick.day.slice(0, 4)));
    ccAskGo(true); await CC_BACK_LAST; await wait(50);
    ccUndoRestore = was;
    let snap = null; try { snap = restored && JSON.parse(restored.data); } catch (e) {}
    check('and returns the career saved on that day', !!snap && restored.day === pick.day && snap.career.day === pick.day && snap.career.earnings === pick.earn, restored ? restored.day : 'nothing');
    CAREER.partners = []; const mpWas = ccUndoShared; ccUndoShared = () => true;
    check('a team or race career has no snapshots', !ccBackOk() && ccBackBtnHTML() === '');
    ccUndoShared = mpWas;
    check('the lines are in both languages', ['bkBtn', 'bkHint', 'bkH', 'bkNote', 'bkRow', 'bkAsk', 'bkClose'].every(k => I18N.ru[k] != null && I18N.en[k] != null));
  } catch (e) { out.err = String(e && e.stack || e); }
  document.getElementById('__out').textContent = 'PB' + 'EGIN' + encodeURIComponent(JSON.stringify(out)) + 'PE' + 'ND';
}, 600));
<\/script>`;

const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fncsback-'));
const tmp = path.join(dir, 'index.html');
fs.writeFileSync(tmp, src + BOOT);
const dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files',
  '--virtual-time-budget=120000', '--dump-dom', 'file:///' + tmp.split(path.sep).join('/')], { maxBuffer: 512 * 1024 * 1024, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
const m = dom.match(/PBEGIN([\w%\-.!~*'()]*)PEND/);
if (!m) { console.error('probe did not run; copy at ' + tmp); process.exit(2); }
const out = JSON.parse(decodeURIComponent(m[1]));
if (out.err) { console.error(out.err); process.exit(1); }
console.log(JSON.stringify(out.notes));
if (out.fails.length) { out.fails.forEach(f => console.error('FAIL ' + f)); process.exit(1); }
console.log('back in time: weekly snapshots, a list, a confirmed return');
fs.rmSync(dir, { recursive: true, force: true });
