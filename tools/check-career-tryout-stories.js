// A tryout with a stronger player, stories of several steps and the legacy of past careers.
//
//   node tools/check-career-tryout-stories.js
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
    // Первые шаги в этой пробе выключены: их награды мешают считать репутацию.
    const seedS = (d) => { seed(d); CAREER.career.steps = {done:{}, div0:3}; CC_STEPS.forEach(x => { CAREER.career.steps.done[x.id] = 1; }); };
    const keys = () => (CAREER.career.news||[]).map(n => n.key || n.k);
    const mate = (h, pat) => ({handle:h, patience:pat, card:{handle:h, nick:h, ovr:80}});
    const row = (place, of) => CAREER.career.log.push({day:careerToday(), place:place, of:of, elims:1});
    const pat = () => CAREER.partners[0].patience;

    /* ---- legacy ---------------------------------------------------------- */
    localStorage.removeItem(CC_LEGACY_KEY);
    seedS(); ccNbTick();
    check('with no past careers there is no legacy', CAREER.career.legacy && CAREER.career.legacy.n === 0 && ccLegacyHTML() === '');
    seedS(); CAREER.player.nick = 'OldPro'; row(3, 100); CAREER.career.earnings = 5000; CAREER.career.reach = 10000;
    careerRetire(false);
    let lg = ccLegacyList();
    check('a finished career is kept as a legacy', lg.length === 1 && lg[0].nick === 'OldPro' && lg[0].earnings === 5000, JSON.stringify(lg));
    careerRetire(false); check('and kept once', ccLegacyList().length === 1);
    seedS(); const rep0 = careerRep(), reach0 = CAREER.career.reach || 0; ccNbTick();
    check('the next career starts with its reputation and a part of its audience', careerRep() === rep0 + 1 && CAREER.career.reach === reach0 + 200 && keys().indexOf('lgNews') >= 0, careerRep() + ' ' + CAREER.career.reach);
    ccNbTick(); check('the bonus is given once', careerRep() === rep0 + 1);
    check('the past career is listed', ccLegacyHTML().indexOf('OldPro') >= 0 && ccLegacyHTML().indexOf(L().lgCap) >= 0);
    const repL = careerRep(); CAREER.career.earnings = 5001; ccNbTick(); ccNbTick();
    check('passing its prize money is told once', keys().filter(k => k === 'lgPass').length === 1 && careerRep() === repL + 2, JSON.stringify(keys()));
    seedS(); row(5, 100); ccNbTick();
    check('a career already under way takes no legacy bonus', CAREER.career.legacy.n === 0);
    localStorage.removeItem(CC_LEGACY_KEY);

    /* ---- tryout ---------------------------------------------------------- */
    seedS('2026-03-11'); CAREER.partners = [mate('Mate', 50)];
    let cand = null; try { cand = ccHireCands().find(c => ccHireOvr(c) >= 86) || ccHireCands()[0]; } catch (e) {}
    check('there is somebody stronger to be tried out by', !!cand);
    const offer = (d) => { CAREER.career.tryout = {state:'offer', who:cand.handle, region:'EU', ovr:ccHireOvr(cand), day:ccAddDays(careerToday(), d), asked:careerToday(), at:CAREER.career.log.length}; };
    offer(2);
    check('the offer is a tile with two answers', (ccNb3HTML().match(/careerTryAnswer/g) || []).length === 2 && ccNb3HTML().indexOf(cand.handle) >= 0, ccNb3HTML().slice(0, 160));
    careerTryAnswer(false); check('declining removes it', !CAREER.career.tryout && ccNb3HTML() === '');
    offer(6); CAREER.career.day = ccAddDays(careerToday(), 4); ccNbTick();
    check('an unanswered offer lapses', !CAREER.career.tryout);
    offer(2); careerTryAnswer(true);
    const tday = CAREER.career.tryout.day;
    check('accepting keeps it and says so', CAREER.career.tryout.state === 'yes' && keys().indexOf('tryNews') >= 0 && ccNb3HTML().indexOf('careerTryAnswer') < 0 && ccNb3HTML().indexOf(cand.handle) >= 0);
    CAREER.career.day = tday; ccNbTick();
    const hire = CAREER.career.hire;
    check('on the day he sits in the roster for free', !!hire && hire.day === tday && hire.list.length === 1 && hire.list[0].handle === cand.handle && hire.list[0].fee === 0, JSON.stringify(hire));
    const repT = careerRep(); row(20, 100); ccNbTick();
    const th = careerDmFind(cand.handle);
    check('a top-30% night brings his offer', !CAREER.career.tryout && !!th && th.state === 'offer' && keys().indexOf('tryPass') >= 0 && careerRep() === repT + 1, th ? th.state : 'no thread');
    seedS('2026-03-11'); CAREER.partners = [mate('Mate', 50)]; offer(2); careerTryAnswer(true); CAREER.career.day = CAREER.career.tryout.day; ccNbTick(); row(80, 100); ccNbTick();
    check('a poor night does not', !CAREER.career.tryout && keys().indexOf('tryFail') >= 0 && !(careerDmFind(cand.handle) && careerDmFind(cand.handle).state === 'offer'));
    seedS('2026-03-11'); CAREER.partners = [mate('Mate', 50)]; offer(2); careerTryAnswer(true); CAREER.career.day = ccAddDays(CAREER.career.tryout.day, 1); ccNbTick();
    check('a tryout night that was not played is dropped', !CAREER.career.tryout);
    seedS('2026-01-20'); CAREER.partners = [mate('Mate', 50)]; row(40, 100); row(40, 100); row(40, 100);
    let offers = 0, d0 = careerToday();
    for (let i = 0; i < 250; i++) { CAREER.career.day = ccAddDays(d0, i); ccTryTick(); if (CAREER.career.tryout) { offers++; check('a natural offer is for a later cup day', CAREER.career.tryout.day > careerToday() && CAREER.career.tryout.ovr >= 2); delete CAREER.career.tryout; } }
    out.notes.tryOffers = offers + ' за 250 дней';
    check('offers come by themselves, but not often', offers >= 1 && offers <= 12, String(offers));

    /* ---- stories --------------------------------------------------------- */
    const saga = (id, extra) => { seedS('2026-03-11'); CAREER.partners = [mate('Mate', 50)]; CAREER.career.saga = Object.assign({id:id, step:1, asked:careerToday(), who:'Mate', sum:400}, extra || {}); };
    const week = () => { CAREER.career.day = ccAddDays(careerToday(), 7); ccNbTick(); };
    saga('lead');
    check('a story asks on a tile with two answers', (ccNb3HTML().match(/careerSagaAnswer/g) || []).length === 2 && ccNb3HTML().indexOf('Mate') >= 0);
    careerSagaAnswer(true);
    check('letting him lead lifts the mood and the story waits', pat() === 62 && CAREER.career.saga.wait === true && ccNb3HTML() === '', pat());
    week();
    check('a week later the second step asks, by the first answer', !CAREER.career.saga.wait && CAREER.career.saga.step === 2 && ccNb3Ask().text === L().sg_lead_2_gave('Mate'), JSON.stringify(CAREER.career.saga));
    const repS = careerRep(); careerSagaAnswer(true);
    check('and its answer closes the story', !CAREER.career.saga && pat() === 67 && careerRep() === repS + 1, pat() + ' ' + careerRep());
    saga('lead'); careerSagaAnswer(false); week();
    check('the other first answer leads to the other second step', pat() === 40 && ccNb3Ask().text === L().sg_lead_2_kept('Mate'));
    careerSagaAnswer(true); check('a real talk costs energy and mends it', pat() === 50 && !CAREER.career.saga);
    saga('behind'); careerSagaAnswer(false); week(); const repB = careerRep(); careerSagaAnswer(true);
    check('behind the back: admitting costs mood and earns respect', pat() === 42 && careerRep() === repB + 1 && !CAREER.career.saga, pat() + ' ' + careerRep());
    saga('brand'); CAREER.career.reach = 8000; const e0 = CAREER.career.earnings || 0; careerSagaAnswer(true);
    check('the brand waits for the next tournament', CAREER.career.saga.wait === true);
    row(20, 100); ccNbTick();
    check('a top-25% night pays the brand money', !CAREER.career.saga && (CAREER.career.earnings || 0) === e0 + 400 && keys().indexOf('sgBrandOk') >= 0, String(CAREER.career.earnings));
    saga('brand'); const repBr = careerRep(); careerSagaAnswer(true); row(60, 100); ccNbTick();
    check('a miss costs a little reputation', !CAREER.career.saga && careerRep() === repBr - 1 && keys().indexOf('sgBrandBad') >= 0);
    saga('brand'); careerSagaAnswer(false); check('declining the brand ends it', !CAREER.career.saga);
    saga('lead'); CAREER.partners = [mate('Other', 50)]; ccNbTick();
    check('a story about a teammate who is gone is dropped', !CAREER.career.saga);
    saga('lead'); CAREER.career.day = ccAddDays(careerToday(), 30); ccNbTick();
    check('an unanswered story fades by itself', !CAREER.career.saga);
    [['lead', 1, ''], ['lead', 2, '_gave'], ['lead', 2, '_kept'], ['behind', 1, ''], ['behind', 2, '_asked'], ['behind', 2, '_quiet'], ['brand', 1, '']].forEach(x => {
      const k = 'sg_' + x[0] + '_' + x[1] + x[2];
      ['ru', 'en'].forEach(lg => check('story ' + k + ' has text and both answers in ' + lg, !!I18N[lg][k] && !!I18N[lg][k + '_a'] && !!I18N[lg][k + '_b'])); });
    seedS('2026-03-11'); CAREER.partners = [mate('Mate', 70)];
    const marks = ccFfMarks(); check('with nothing asked the fast-forward goes on', ccFfHaltWhy(marks) === null);
    CAREER.career.saga = {id:'lead', step:1, asked:careerToday(), who:'Mate'};
    const halt = ccFfHaltWhy(marks);
    check('a story that asks stops the fast-forward', !!halt && halt.tab === 'centre' && halt.text === L().sg_lead_1('Mate'), JSON.stringify(halt));
    seedS('2026-01-20'); CAREER.partners = [mate('Mate', 50)]; for (let i = 0; i < 5; i++) row(40, 100);
    let sagas = 0; d0 = careerToday();
    for (let i = 0; i < 300; i++) { CAREER.career.day = ccAddDays(d0, i); ccSagaTick(); if (CAREER.career.saga) { sagas++; delete CAREER.career.saga; } }
    out.notes.sagas = sagas + ' за 300 дней';
    check('stories start by themselves, a few a season', sagas >= 1 && sagas <= 10, String(sagas));

    /* ---- words ----------------------------------------------------------- */
    const pat3 = /^(try[A-Z]|sg[A-Z_]|lg[A-Z])/;
    const ru3 = Object.keys(I18N.ru).filter(k => pat3.test(k)), miss3 = ru3.filter(k => I18N.en[k] == null);
    check('every new Russian line has an English one', ru3.length > 30 && !miss3.length, ru3.length + ' ' + miss3.join(' '));
    ['tryNews', 'tryPass', 'tryFail', 'sgBrandOk', 'sgBrandBad', 'lgNews', 'lgPass'].forEach(k => check('post ' + k + ' has an author', !!CC_POST_BY[k]));
    const dash3 = ru3.filter(k => { const v = I18N.ru[k]; let s = ''; try { s = typeof v === 'function' ? String(v('a', 'b', 'c', 'd')) : String(v); } catch (e) {} return s.indexOf(String.fromCharCode(8212)) >= 0; });
    check('no long dashes in the new lines', !dash3.length, dash3.join(' '));
  } catch(e) { out.err = String(e && e.stack || e); }
  document.getElementById('__out').textContent =
    'PB' + 'EGIN' + encodeURIComponent(JSON.stringify(out)) + 'PE' + 'ND';
})();
<\/script>`;

const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fncsnb3-'));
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
console.log('tryouts, stories and legacy hold');
fs.rmSync(dir, { recursive: true, force: true });
