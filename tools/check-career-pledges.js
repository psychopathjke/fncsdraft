// First steps, place in history, a word to a teammate, a word before a tournament,
// a content break, fast-forward halts and the key-games mode.
//
//   node tools/check-career-pledges.js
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
    const keys = () => (CAREER.career.news||[]).map(n => n.key || n.k);
    const mate = (h, pat) => ({handle:h, patience:pat, card:{handle:h, nick:h, ovr:80}});
    const yes = () => ccAskGo(true);

    /* ---- first steps ----------------------------------------------------- */
    seed();
    CAREER.career.earnings = 500;
    let st = ccStepsState();
    check('what was done before the first tick is marked silently', st.done.cash === 1 && careerRep() === 0 && !keys().length, JSON.stringify(st.done));
    CAREER.career.log.push({day:careerToday(), place:60, of:100, elims:2});
    ccNbTick();
    st = ccStepsState();
    check('a played tournament with a kill closes two steps', !!st.done.cup && !!st.done.kill && !st.done.half, JSON.stringify(st.done));
    check('each step pays reputation', careerRep() === 2 * CC_STEP_REP, String(careerRep()));
    check('and posts a line', keys().filter(k => k === 'stNews').length === 2, JSON.stringify(keys()));
    const rep0 = careerRep(); ccNbTick();
    check('a second tick pays nothing twice', careerRep() === rep0);
    check('the strip names the next step', /nb-steps/.test(ccStepsHTML()) && ccStepsHTML().indexOf(L().st_mate) >= 0, ccStepsHTML().slice(0, 200));
    CC_STEPS.forEach(s => { st.done[s.id] = 1; });
    check('the strip is gone when all steps are done', ccStepsHTML() === '');
    CC_STEPS.forEach(s => { check('step ' + s.id + ' has words in both languages', !!I18N.ru['st_' + s.id] && !!I18N.en['st_' + s.id] && !!I18N.ru['stH_' + s.id] && !!I18N.en['stH_' + s.id]); });

    /* ---- place in history ------------------------------------------------ */
    seed();
    let r = ccHistRank();
    check('the all-time list is there', !!r && r.of > 100, JSON.stringify(r && r.of));
    check('an empty career is outside it', r && !r.in && r.rank === r.of + 1, JSON.stringify(r && [r.rank, r.of]));
    check('and the tile says how far the entry is', /nb-hist/.test(ccHistHTML()) && ccHistHTML().indexOf(L().hsOut) >= 0);
    ccHistTick();
    check('outside the list nothing is posted', keys().indexOf('hsNews') < 0);
    const list = ccHistList(), top = list[0].e, p100 = list[99].e;
    CAREER.career.earnings = p100 + 1; ccHistTick(); r = ccHistRank();
    check('passing the hundredth is place 100', r.rank === 100, String(r.rank));
    check('and a passed mark is posted once', keys().filter(k => k === 'hsNews').length === 1, JSON.stringify(keys()));
    ccHistTick();
    check('the same mark is not posted again', keys().filter(k => k === 'hsNews').length === 1);
    CAREER.career.earnings = top + 1; ccHistTick(); r = ccHistRank();
    check('more than the leader is first place', r.rank === 1 && !r.up, JSON.stringify([r.rank]));
    check('and the tile says so', ccHistHTML().indexOf(L().hsTop) >= 0);
    out.notes.history = {listed: list.length, leader: list[0].n, fncsRecord: ccHistFncs()};

    /* ---- a word to a teammate -------------------------------------------- */
    seed(); CAREER.partners = [mate('Vowmate', 50)];
    check('the squad row offers the word', /careerVowAsk\\(0\\)/.test(ccVowBtnHTML(0, CAREER.partners[0])));
    careerVowAsk(0); yes();
    check('the word lifts the mood at once', CAREER.partners[0].patience === 50 + CC_VOW_PAT && ccVowOn(CAREER.partners[0]), JSON.stringify(CAREER.partners[0]));
    check('and the row shows it is given', ccVowBtnHTML(0, CAREER.partners[0]).indexOf(L().vwOn) >= 0);
    let rep = careerRep();
    careerMateDrop('Vowmate');
    check('replacing them before the season ends costs reputation', careerRep() === rep - CC_VOW_BREAK && keys().indexOf('vwBroke') >= 0, rep + ' -> ' + careerRep());
    seed(); CAREER.partners = [mate('Walker', 50)];
    careerVowAsk(0); yes(); rep = careerRep();
    CAREER.partners[0]._left = 1; careerMateDrop('Walker');
    check('a teammate who walked out himself costs nothing on the word', careerRep() === rep && keys().indexOf('vwBroke') < 0, rep + ' -> ' + careerRep());
    seed(); CAREER.partners = [mate('Keeper', 50)];
    careerVowAsk(0); yes(); rep = careerRep();
    ccVowSeasonEnd();
    check('a kept word pays at the end of the season', careerRep() === rep + CC_VOW_KEEP && keys().indexOf('vwKept') >= 0 && !CAREER.partners[0].vow, rep + ' -> ' + careerRep());

    /* ---- a word before a tournament -------------------------------------- */
    seed();
    check('the row offers three promises', (ccWordRowHTML().match(/careerWordSet/g) || []).length === 3);
    careerWordSet('q25'); careerWordSet('half');
    check('one word a day, the first one stands', CAREER.career.word.k === 'q25');
    check('and the row shows it', ccWordRowHTML().indexOf(L().wdSaid(L().wd_q25)) >= 0);
    CAREER.career.log.push({day:careerToday(), place:25, of:100, elims:0});
    rep = careerRep(); ccWordTick();
    check('a kept promise pays', careerRep() === rep + CC_WORD.q25.win && !CAREER.career.word && keys().indexOf('wdKept') >= 0, rep + ' -> ' + careerRep());
    seed(); careerWordSet('q10');
    CAREER.career.log.push({day:careerToday(), place:11, of:100, elims:0});
    rep = careerRep(); ccWordTick();
    check('a missed promise costs', careerRep() === rep - CC_WORD.q10.lose && keys().indexOf('wdBroke') >= 0, rep + ' -> ' + careerRep());
    seed(); careerWordSet('half'); rep = careerRep();
    CAREER.career.day = ccAddDays(careerToday(), 1); ccWordTick();
    check('a promise on a night that was not played lapses for free', !CAREER.career.word && careerRep() === rep);

    /* ---- a content break ------------------------------------------------- */
    seed();
    check('without an audience there is no break to take', ccHiatusHTML() === '');
    CAREER.career.reach = CC_HIATUS_NEED;
    check('the tile offers three lengths', (ccHiatusHTML().match(/careerHiatusAsk/g) || []).length === CC_HIATUS_DAYS.length);
    const day0 = careerToday();
    careerHiatusAsk(30); yes();
    check('the break is on', ccHiatusOn() && CAREER.career.hiatus.until === ccAddDays(day0, 30), JSON.stringify(CAREER.career.hiatus));
    check('tournaments are closed on it', ccLifeWhy(careerToday(), 'cup') === 'lfWhyHiatus' && careerCanPlayKindOn(careerToday(), 'cup') === false);
    check('and the reason has words', !!I18N.ru.lfWhyHiatus && !!I18N.en.lfWhyHiatus);
    const reach0 = CAREER.career.reach || 0; careerReachAdd(1000);
    const onBreak = CAREER.career.reach - reach0;
    check('the tile shows the way back', /careerHiatusStop/.test(ccHiatusHTML()));
    CAREER.career.day = ccAddDays(day0, 31); ccHiatusTick();
    check('the break ends by itself', !ccHiatusOn() && !CAREER.career.hiatus && keys().indexOf('hiBack') >= 0);
    check('and coming back costs form', !!CAREER.career.rust && CAREER.career.rust.from === careerToday(), JSON.stringify(CAREER.career.rust));
    const reach1 = CAREER.career.reach; careerReachAdd(1000);
    const offBreak = CAREER.career.reach - reach1;
    out.notes.reach = {onBreak: onBreak, offBreak: offBreak};
    check('audience grows faster on the break', Math.abs(onBreak - offBreak * CC_HIATUS_REACH) <= 2, onBreak + ' vs ' + offBreak);
    seed(); careerHiatusAsk(60); yes(); careerHiatusStop(); yes();
    check('an early return works and is told as early', !CAREER.career.hiatus && !!CAREER.career.rust && keys().indexOf('hiBackEarly') >= 0);
    seed(); careerHiatusAsk(45);
    check('an unknown length is ignored', !CAREER.career.hiatus && document.getElementById('ccAskModal').style.display !== 'flex');

    /* ---- fast-forward halts ---------------------------------------------- */
    seed('2026-03-11'); CAREER.partners = [mate('Calm', 70)];
    const old = careerOrgDm({name:'Probe Old Club', salary:2000, tier:80, goal:null, term:1, academy:false}, 0);
    let marks = ccFfMarks();
    check('what was there before the start does not halt', ccFfHaltWhy(marks) === null, JSON.stringify(ccFfHaltWhy(marks)));
    const fresh = careerOrgDm({name:'Probe New Club', salary:3000, tier:82, goal:null, term:1, academy:false}, 0);
    let h = ccFfHaltWhy(marks);
    check('a new club offer halts and points at its thread', !!h && h.dm === fresh.id && h.text === L().ffHaltClub(String(fresh.who.handle||'')), JSON.stringify(h));
    marks = ccFfMarks(); CAREER.partners[0].patience = CC_FF_MOOD_LOW - 1;
    h = ccFfHaltWhy(marks);
    check('a teammate turning unhappy halts', !!h && h.tab === 'me' && h.text.indexOf('Calm') >= 0, JSON.stringify(h));
    marks = ccFfMarks();
    check('one who was unhappy at the start does not', ccFfHaltWhy(marks) === null);
    careerFfDigest({from:{day:'2026-03-11', rating:0, division:3, earnings:0, reach:0, ovr:84}, days:3, played:[], halt:{text:'Halt text', dm:fresh.id}});
    const hb = document.querySelector('#ccFfOver .cc-ffo-halt');
    check('the digest shows the halt with a button', !!hb && hb.textContent.indexOf('Halt text') >= 0 && /ccFfHaltGo\\(/.test(hb.innerHTML), hb ? hb.innerHTML.slice(0, 160) : 'none');
    ccFfClose();

    /* ---- key games ------------------------------------------------------- */
    check('the first game and the last two are played by hand', ccDecGame(1, 6) && !ccDecGame(2, 6) && !ccDecGame(4, 6) && ccDecGame(5, 6) && ccDecGame(6, 6));
    check('a night of three games is played whole', ccDecGame(1, 3) && ccDecGame(2, 3) && ccDecGame(3, 3));
    seed(); careerPlayModeSet('key');
    check('the mode is kept in the career', CAREER.career.keyPlay === true && !CAREER.career.sim && ccDecOn());
    check('outside a night nothing is automatic', careerSimOn() === false);
    check('the row has three buttons with the middle one on', (careerSimRowHTML().match(/ch-simbtn/g) || []).length === 3 && /ch-simbtn on" onclick="careerPlayModeSet\\('key'\\)/.test(careerSimRowHTML()));
    careerPlayModeSet('sim');
    check('watching only turns the key mode off', CAREER.career.keyPlay === false && CAREER.career.sim === true && !ccDecOn());
    careerPlayModeSet('self');
    check('and back to playing by hand', !CAREER.career.keyPlay && !CAREER.career.sim);

    /* ---- words ----------------------------------------------------------- */
    const pat = /^(ccSimKey|ffHalt|st[A-Z_]|hs[A-Z]|vw[A-Z]|wd[A-Z_]|hi[A-Z]|lfWhyHiatus)/;
    const ru = Object.keys(I18N.ru).filter(k => pat.test(k)), miss = ru.filter(k => I18N.en[k] == null);
    check('every new Russian line has an English one', !miss.length, miss.join(' '));
    ['stNews','hsNews','vwNews','vwKept','vwBroke','wdNews','wdKept','wdBroke','hiNews','hiBack','hiBackEarly'].forEach(k => check('post ' + k + ' has an author', !!CC_POST_BY[k]));
    const dash = ru.filter(k => { const v = I18N.ru[k]; let s = ''; try { s = typeof v === 'function' ? String(v('a', 'b', 'c')) : String(v); } catch (e) {} return s.indexOf('\\u2014') >= 0; });
    check('no long dashes in the new lines', !dash.length, dash.join(' '));
  } catch(e) { out.err = String(e && e.stack || e); }
  document.getElementById('__out').textContent =
    'PB' + 'EGIN' + encodeURIComponent(JSON.stringify(out)) + 'PE' + 'ND';
})();
<\/script>`;

const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fncspl-'));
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
console.log('steps, history, words, the content break, halts and key games hold');
fs.rmSync(dir, { recursive: true, force: true });
