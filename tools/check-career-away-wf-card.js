// A Division 1 cup played in another region: the Weekly Final seat is told on the
// summary card and opens that region's final in the same week.
//
//   node tools/check-career-away-wf-card.js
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
        career:{season:1, day:day||'2026-02-10', division:1, earnings:0, balance:1000,
                reach:0, rep:0, tokens:[], log:[], news:[], events:[]},
        partner:null, partners:[], gear:{own:[], train:0}, dms:[]};
    };
    const runCareerCupSrc = () => [...document.scripts].map(x => x.textContent).find(t => t.indexOf('awWfSeat(regionName(regA))') >= 0) || '';
    /* The away Division 1 cup: the summary card agrees with the stage card. */
    seed('2026-02-10');
    const host = document.getElementById('majorStages'); host.innerHTML = '';
    const seat = L().awWfSeat(regionName('NAC'));
    careerTwoRoundResultCard({title:'Probe cup', place:17, through:true, wins:0, cash:0, cut:0, note:seat});
    let card = host.lastElementChild;
    check('a Weekly Final seat won away reads as passed', !!card && card.classList.contains('pass') && !!card.querySelector('.stage-badge.pass'), card ? card.className : 'none');
    check('and the card names the seat', !!card && card.textContent.indexOf(seat) >= 0, card ? card.textContent.slice(0, 200) : '');
    check('instead of the line about a win', !!card && card.textContent.indexOf(L().ccVicNoWin) < 0);
    host.innerHTML = '';
    careerTwoRoundResultCard({title:'Probe cup', place:30, through:false, wins:0, cash:0, cut:0, note:''});
    card = host.lastElementChild;
    check('a cup without a seat still reads as not passed', !!card && card.classList.contains('fail'));
    host.innerHTML = '';
    careerTwoRoundResultCard({title:'Probe cup', place:2, through:true, wins:0, cash:500, cut:0, note:seat});
    card = host.lastElementChild;
    check('with prize money both the money and the seat are told', !!card && card.textContent.indexOf(seat) >= 0 && card.textContent.indexOf(ccMoney(500).replace(/&nbsp;/g, ' ')) >= 0, card ? card.textContent.slice(0, 200) : '');
    host.innerHTML = '';
    check('the away cup hands the seat to the summary card', /through:upA || wfA/.test(String(runCareerCupSrc())));

    /* The seat opens that region's Weekly Final in the same week. */
    CAREER.career.division = 1;
    let fin = null;
    { const map = careerYearDays();
      for (let d = CC_YEAR_FROM; d <= CC_YEAR_TO && !fin; d = ccAddDays(d, 1)) if ((map.get(d)||[]).some(e => e.kind === 'final')) fin = d; }
    check('the year has a Weekly Final night', !!fin, String(fin));
    if (fin) {
      CAREER.career.day = fin;
      check('without a seat the other region has no final', ccAwayKind('NAC', fin) !== 'final', String(ccAwayKind('NAC', fin)));
      CAREER.career.regWf = {NAC:{monday:careerMonday(fin), cut:[]}};
      check('with a seat of this week it does', ccAwayKind('NAC', fin) === 'final', String(ccAwayKind('NAC', fin)));
      CAREER.career.regWf.NAC.monday = ccAddDays(careerMonday(fin), -7);
      check('a seat of the week before does not', ccAwayKind('NAC', fin) !== 'final');
      out.notes.final = fin;
    }
  } catch(e) { out.err = String(e && e.stack || e); }
  document.getElementById('__out').textContent =
    'PB' + 'EGIN' + encodeURIComponent(JSON.stringify(out)) + 'PE' + 'ND';
})();
<\/script>`;

const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fncsawf-'));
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
console.log('an away Division 1 seat is told on the summary card and opens the final');
fs.rmSync(dir, { recursive: true, force: true });
