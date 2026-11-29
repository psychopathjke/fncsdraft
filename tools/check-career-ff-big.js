// Fast-forward stops before a big night and leaves a way back to the day it started; season art for old FNCS cups.
//
//   node tools/check-career-ff-big.js
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const CHROME = [process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  (process.env.LOCALAPPDATA || '') + '/Google/Chrome/Application/chrome.exe'
].find(p => p && fs.existsSync(p));
if (!CHROME) throw new Error('Chrome not found');

const BOOT = `
<pre id="__out" style="display:none"></pre>
<script>
(function(){
  const out = {fails: [], notes: {}, err: null};
  const check = (n, ok, d) => { if(!ok) out.fails.push(n + (d ? ': ' + d : '')); };
  try {
    const seed = (day) => {
      CAREER = {player:{nick:'Probe', age:18, source:'rookie', country:'de',
                        countryPing:ccPingOf('de'), region:'EU', ovr:84, ovrExact:84,
                        role:'roleIGL', attrs:ccRookieAttrs(84,'roleIGL'), handle:null},
        career:{season:1, day:day||'2026-02-10', division:3, earnings:0, balance:1000,
                reach:0, rep:0, tokens:[], log:[], news:[], events:[]},
        partner:null, partners:[], gear:{own:[], train:0}, dms:[]};
    };
    check('Globals, a LAN summit and a Major grand final are big nights', ccFfBigNight({type:'globals'}) && ccFfBigNight({type:'summit'}) && ccFfBigNight({type:'major', stage:'final'}) && ccFfBigNight({type:'major', title:'Major 1 Grand Finals'}));
    check('cups, evaluations and earlier Major rounds are not', !ccFfBigNight({type:'cup'}) && !ccFfBigNight({type:'eval'}) && !ccFfBigNight({type:'final'}) && !ccFfBigNight({type:'major', label:'Semi-Finals'}) && !ccFfBigNight(null));
    // День с Глобалами в календаре года: перемотка, запущенная раньше, встаёт перед ним.
    seed('2026-03-11');
    let bigDay = null;
    { const map = careerYearDays();
      for (let d = CC_YEAR_FROM; d <= CC_YEAR_TO && !bigDay; d = ccAddDays(d, 1)) if ((map.get(d)||[]).some(e => e.kind === 'globals' || e.kind === 'summit')) bigDay = d; }
    check('the year has a big night', !!bigDay, String(bigDay));
    if (bigDay) {
      const canWas = careerCanPlay, nextWas = careerNext;
      CAREER.career.day = ccAddDays(bigDay, -3);
      const marks = ccFfMarks();
      check('a start on an ordinary day remembers no big night', marks.big === null, String(marks.big));
      CAREER.career.day = bigDay;
      careerNext = () => ({type:'globals', day:bigDay, title:'Global Championship'}); careerCanPlay = () => true;
      const h = ccFfHaltWhy(marks);
      check('the fast-forward stops before the big night', !!h && h.tab === 'centre' && h.text === L().ffHaltBig('Global Championship'), JSON.stringify(h));
      const marks2 = ccFfMarks();
      check('started on the big night itself it goes on', marks2.big === bigDay && ccFfHaltWhy(marks2) === null);
      careerCanPlay = () => false;
      check('a big night the player is not in does not stop it', ccFfHaltWhy(marks) === null);
      careerCanPlay = canWas; careerNext = nextWas;
    }
    // Снимок перед перемоткой и кнопка возврата в её итоге.
    seed('2026-03-11');
    try { localStorage.removeItem(ccUndoKey()); } catch (e) {}
    ccFfUndoSnap();
    let mark = null; try { mark = JSON.parse(localStorage.getItem(ccUndoKey()) || 'null'); } catch (e) {}
    check('a snapshot is taken on the day the fast-forward starts', !!mark && mark.day === '2026-03-11', JSON.stringify(mark && mark.day));
    check('on that day there is nothing to go back to yet', ccUndoInfo() === null);
    CAREER.career.day = '2026-03-18';
    const u = ccUndoInfo();
    check('a week later the snapshot is offered', !!u && u.day === '2026-03-11', JSON.stringify(u && u.day));
    careerFfDigest({from:{day:'2026-03-11', rating:0, division:3, earnings:0, reach:0, ovr:84}, days:7, played:[]});
    const ub = document.querySelector('#ccFfOver .cc-ffo-undo');
    check('the digest carries the way back', !!ub && /ccUndoAskRestore/.test(ub.getAttribute('onclick')) && ub.textContent === L().ccUndoBtn(ccDayLabel('2026-03-11')), ub ? ub.textContent : 'none');
    ccFfClose();
    ccFfUndoSnap();
    try { mark = JSON.parse(localStorage.getItem(ccUndoKey()) || 'null'); } catch (e) {}
    check('a new fast-forward replaces the snapshot with its own day', !!mark && mark.day === '2026-03-18');
    // Арт сезона для кубков FNCS прошлых лет.
    const sx = ccSeasonArtOn('2019-09-22'), c2 = ccSeasonArtOn('2019-12-08');
    out.notes.art = {sx: sx, c2: c2};
    check('Season X and Chapter 2 Season 1 have their own season art, not the generic Major picture', !!sx && !!c2 && sx !== c2 && sx !== CAREER_EV_ART.major && c2 !== CAREER_EV_ART.major, sx + ' ' + c2);
    check('the halt line is in both languages', !!I18N.ru.ffHaltBig && !!I18N.en.ffHaltBig);
  } catch(e) { out.err = String(e && e.stack || e); }
  document.getElementById('__out').textContent =
    'PB' + 'EGIN' + encodeURIComponent(JSON.stringify(out)) + 'PE' + 'ND';
})();
<\/script>`;

const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fncsffb-'));
const tmp = path.join(dir, 'index.html');
fs.writeFileSync(tmp, src + BOOT);
const dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox',
  '--allow-file-access-from-files', '--virtual-time-budget=60000', '--dump-dom',
  'file:///' + tmp.split(path.sep).join('/')], { maxBuffer: 512 * 1024 * 1024, encoding: 'utf8' });
const m = dom.match(/PBEGIN([\w%\-.!~*'()]*)PEND/);
if (!m) { console.error('probe did not run; copy at ' + tmp); process.exit(2); }
const out = JSON.parse(decodeURIComponent(m[1]));
if (out.err) { console.error(out.err); process.exit(1); }
console.log(JSON.stringify(out.notes, null, 1));
if (out.fails.length) { out.fails.forEach(f => console.error('FAIL ' + f)); process.exit(1); }
console.log('fast-forward stops before a big night and can be undone');
fs.rmSync(dir, { recursive: true, force: true });
