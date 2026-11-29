// 1v1 for money: opponents come from the scene of the season in play, and one can be picked by hand.
//
//   node tools/check-career-wager-pick.js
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
    seed('2026-03-11'); CAREER.career.balance = 100000; CH_TAB = 'train';
    const pool = ccWagerPool();
    let scene = new Set(); try { (ccSceneRoster(ccCareerRegion()) || []).forEach(c => { if (c && c.handle) scene.add(hKey(c)); }); } catch (e) {}
    out.notes.pool = pool.length;
    check('the pool is the scene of the season in play', pool.length >= 50 && pool.every(p => scene.has(hKey(p))), String(pool.length));
    check('one nickname is one row, and it is not the player', new Set(pool.map(p => hKey(p))).size === pool.length && !pool.some(p => hKey(p) === hKey({handle:CAREER.player.nick})));
    const opps = ccWagerOpps();
    check('the three ready opponents come from that pool', opps.length === 3 && opps.every(o => o.name === L().wgAnon || pool.some(p => p.handle === o.name)), JSON.stringify(opps.map(o => o.name)));
    let tile = ccWagerTileHTML();
    check('the tile has a fourth option to pick your own', tile.split('<button type="button" class="wg-opp').length - 1 === 4 && tile.indexOf('ccWagerPickOpen()') >= 0);
    ccWagerPickOpen();
    const rows = () => [...document.querySelectorAll('#wgPickList .wg-opp')];
    check('the window lists players of the season', rows().length > 10 && rows().length <= 60, String(rows().length));
    const mine = Math.round(ccMyShownOvr());
    check('the closest by rating come first', Math.abs(pool.find(p => rows()[0].textContent.indexOf(p.handle) >= 0).ovr - mine) <= Math.abs(pool.find(p => rows()[rows().length - 1].textContent.indexOf(p.handle) >= 0).ovr - mine));
    const far = pool[0], q = document.getElementById('wgPickQ');
    q.value = String(far.handle).slice(0, 4); ccWagerPickDraw();
    check('search finds a player by nickname', rows().some(b => b.textContent.indexOf(far.handle) >= 0), far.handle);
    q.value = 'zzzzqqqq'; ccWagerPickDraw();
    check('and says so when nobody matches', rows().length === 0 && document.getElementById('wgPickList').textContent.indexOf(L().wgPickNone) >= 0);
    ccWagerPickSet(String(far.handle).replace(/'/g, ''));
    let sel = ccWagerSel();
    check('picking sets him as the opponent and closes the window', sel.k === 'own' && sel.name === far.handle && sel.ovr === far.ovr && !document.getElementById('svModal'), JSON.stringify(sel));
    check('the tile shows him', ccWagerTileHTML().indexOf(far.handle) >= 0);
    const same = ccWagerPayFor(ccWagerMine()), up = ccWagerPayFor(ccWagerMine() + 5), down = ccWagerPayFor(ccWagerMine() - 5);
    out.notes.pay = {same: same, plus5: up, minus5: down};
    check('the payout follows the chance like the three ready ones', Math.abs(same - 0.95) < 0.06 && up > 2.6 && up < 3.5 && down > 0.25 && down < 0.36, JSON.stringify(out.notes.pay));
    CC_WAGER_PICK.stake = 200;
    const bal = CAREER.career.balance, rnd = Math.random; Math.random = () => 0; ccWagerRun(); Math.random = rnd;
    check('a won series against him pays his multiplier', CAREER.career.balance === bal + Math.round(200 * sel.pay), (CAREER.career.balance - bal) + ' ' + sel.pay);
    const bal2 = CAREER.career.balance; Math.random = () => 0.9999; ccWagerRun(); Math.random = rnd;
    check('a lost one costs the stake', CAREER.career.balance === bal2 - 200);
    CAREER.career.day = ccAddDays(careerToday(), 1);
    check('the next day the own pick is gone', ccWagerSel().k !== 'own' && CC_WAGER_PICK.opp === 1);
    const wk = Object.keys(I18N.ru).filter(k => /^wgPick/.test(k));
    check('the new lines are in both languages', wk.length >= 8 && wk.every(k => I18N.en[k] != null), wk.join(' '));
  } catch(e) { out.err = String(e && e.stack || e); }
  document.getElementById('__out').textContent =
    'PB' + 'EGIN' + encodeURIComponent(JSON.stringify(out)) + 'PE' + 'ND';
})();
<\/script>`;

const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fncswg-'));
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
console.log('1v1 opponents come from the season in play, picked by hand or ready');
fs.rmSync(dir, { recursive: true, force: true });
