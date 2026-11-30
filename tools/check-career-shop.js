// The desk: real devices at their real prices, and a rig replaces a rig.
//
// The shop used to be five nameless upgrades; it is the gear in devices/ now,
// priced off the product photos. The one rule with teeth is the PC slot: three
// builds, one desk, so an upgrade pays the difference in training rather than
// stacking, and the box below the one already bought is not for sale.
//
//   node tools/check-career-shop.js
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
    // Оценка занятия D…A+ (ccDrillGrade) — случайный множитель; этот харнесс меряет
    // арифметику дня, поэтому оценка здесь всегда B (×1). Её саму проверяет check-career-train-fc.
    ccDrillGrade = function(){ return {g:'B', mult:1}; };
    const fresh = money => { CAREER = {player: {nick:'Probe', ovr:82, region:'EU', country:'de', age:16, role:'roleIGL', attrs:ccRookieAttrs(82,'roleIGL')},
      career: {season:1, day:'2026-02-10', division:1, balance:money, earnings:money,
               log:[], news:[]}, partner:null, gear:{own:[], train:0}}; };

    // Every item has a name and a price, and every device has a photo on disk.
    fresh(0);
    CC_SHOP.forEach(it => {
      check('item ' + it.id + ' has a name', !!L()['ccShop' + it.id]);
      check('item ' + it.id + ' has a price', it.cost > 0 || !!it.starter);   // стартовые девайсы бесплатно
    });
    out.notes.items = CC_SHOP.map(it => it.id + ' $' + it.cost).join(', ');

    // A rig replaces a rig: the difference, not the sum.
    fresh(20000);
    careerBuy('pcbudget');
    const afterBudget = CAREER.gear.train;
    careerBuy('pcpro');
    const afterPro = CAREER.gear.train;
    out.notes.pcTrain = afterBudget + ' -> ' + afterPro;
    check('a budget rig is worth its own training', Math.abs(afterBudget - 0.10) < 1e-9, String(afterBudget));
    check('upgrading to PRO pays the difference', Math.abs(afterPro - 0.20) < 1e-9, String(afterPro));
    check('and buying again is refused', careerBuy('pcpro') === false);
    careerBuy('pcelite');
    check('and ELITE tops the slot', Math.abs(CAREER.gear.train - 0.30) < 1e-9, String(CAREER.gear.train));

    // The peripherals stack, because they are different things on one desk.
    fresh(20000);
    careerBuy('mouse'); careerBuy('keyboard'); careerBuy('headset');
    check('peripherals add up', Math.abs(CAREER.gear.train - 0.15) < 1e-9, String(CAREER.gear.train));

    // The desk itself — everything bought once — is +55%. The bootcamp is a
    // stay rather than a thing, so it is not on it.
    fresh(200000);
    CC_SHOP.forEach(it => careerBuy(it.id));
    out.notes.fullDesk = Math.round(CAREER.gear.train * 100) + '%';
    check('a bought-out desk is +55%', Math.abs(CAREER.gear.train - 0.55) < 1e-9,
          String(CAREER.gear.train));
    // With the stay running and a coach hired it is the +135% the growth
    // calibration was measured against.
    out.notes.peak = Math.round((careerDayGear() - 1) * 100) + '%';
    // 30.11: буткемп тренировки не ускоряет (только форма на большом событии), бокс плюс буткемп = тот же +55%.
    check('the desk plus a running bootcamp is still +55%',
          Math.abs(careerDayGear() - 1.55) < 1e-9, String(careerDayGear()));

    // ---- the bootcamp is a month, not a purchase -------------------------
    fresh(20000);
    check('booking a stay costs its fee', careerBuy('camp') === true &&
          CAREER.career.balance === 19000, String(CAREER.career.balance));
    check('and it is not on the desk', !careerOwns('camp'));
    check('while it runs it is a stay, not a training boost (30.11)', !!ccStayOf('camp') && Math.abs(careerDayGear() - 1.00) < 1e-9,
          String(careerDayGear()));
    check('booking it twice is refused', careerBuy('camp') === false);
    // A month later it is over, and it can be booked again.
    CAREER.career.day = ccAddDays(CAREER.career.day, 31);
    check('after a month it stops paying', Math.abs(careerDayGear() - 1.00) < 1e-9,
          String(careerDayGear()));
    check('and it can be booked again', careerBuy('camp') === true);
    out.notes.stay = JSON.stringify(CAREER.stays.camp);
    check('no coach is sold in the shop', !CC_SHOP.some(it => it.id === 'coach'));

    // ---- the two that buy days rather than percentages ------------------
    fresh(20000);
    const base = CC_ENERGY_DAY;
    check('a bare career has the plain store', careerEnergyMax() === base,
          String(careerEnergyMax()));
    careerBuy('chair');
    check('the chair raises it', careerEnergyMax() === base + 10, String(careerEnergyMax()));
    careerBuy('fitness');
    check('and the trainer raises it again', careerEnergyMax() === base + 25,
          String(careerEnergyMax()));
    // Two chairs are one chair: the Embody replaces the Titan rather than
    // stacking with it, and the Titan is not for sale afterwards.
    careerBuy('chairhm');
    check('a better chair replaces the first', careerEnergyMax() === base + 35,
          String(careerEnergyMax()));
    check('and the lesser one cannot be bought back', careerBuy('chair') === false);
    careerBuy('desk');
    check('the standing desk adds its own', careerEnergyMax() === base + 43,
          String(careerEnergyMax()));
    check('neither touches what a day is worth', CAREER.gear.train === 0, String(CAREER.gear.train));
    // The store fills to the new ceiling rather than staying at the old one.
    CAREER.career.energy = 200;
    check('and the store cannot pass it', careerEnergy() === careerEnergyMax(),
          careerEnergy() + ' vs ' + careerEnergyMax());
    out.notes.energyMax = careerEnergyMax();

    // ---- the coach, beside the duo ---------------------------------------
    // The coaches are named people now, so the test asks the roster for the two
    // shapes it needs rather than naming anybody: one who teaches aim, one who
    // does not, and whatever they charge.
    const COACH = CC_COACHES.filter(function(c){ return c.keys.indexOf('aim') >= 0; })[0];
    const NOAIM = CC_COACHES.filter(function(c){ return c.keys.indexOf('aim') < 0; })[0];
    fresh(20000);
    check('a career starts with no coach', ccCoach() === null);
    check('hiring costs the fee', careerHireCoach(COACH.id) === true &&
          CAREER.career.balance === 20000 - COACH.cost, String(CAREER.career.balance));
    check('and the hired one is the one working', (ccCoach()||{}).id === COACH.id);
    check('hiring the same coach twice is refused', careerHireCoach(COACH.id) === false);
    // He is paid by the month, like the bootcamp: when it is out he stops
    // working and the same button pays for the next one.
    CAREER.career.day = ccAddDays(CAREER.career.day, 31);
    check('a month later the coach has stopped', ccCoach() === null);
    check('and can be paid again', careerHireCoach(COACH.id) === true &&
          CAREER.career.balance === 20000 - COACH.cost * 2, String(CAREER.career.balance));
    CAREER.career.day = ccAddDays(CAREER.career.day, -31);
    // He pays into his own half of the game and nowhere else.
    const before = {...CAREER.player.attrs};
    CAREER.career.spentOn = null;
    careerDoAct('trAim');   // aim only
    const aimGain = CAREER.player.attrs.aim - before.aim;
    fresh(20000); CAREER.career.spentOn = null;
    const bare = {...CAREER.player.attrs};
    careerDoAct('trAim');
    const bareGain = CAREER.player.attrs.aim - bare.aim;
    out.notes.aimlab = bareGain.toFixed(3) + ' -> ' + aimGain.toFixed(3);
    // Тренер ниже верха даёт +28 % (CC_COACH_LOW.train), верхний +35 % — порог «быстрее» +20 %, а не +30.
    check('a mechanics coach speeds mechanics up', aimGain > bareGain * 1.2,
          out.notes.aimlab);
    // The endgame analyst does nothing for an aim day.
    fresh(20000); careerHireCoach(NOAIM.id); CAREER.career.spentOn = null;
    const iglBase = {...CAREER.player.attrs};
    careerDoAct('trAim');
    const iglGain = CAREER.player.attrs.aim - iglBase.aim;
    check('and an endgame analyst does not', Math.abs(iglGain - bareGain) < 1e-9,
          iglGain + ' vs ' + bareGain);
    // The tile shows the man you hired; the roster is behind the press.
    const col = careerCoachColHTML();
    // Whoever is working by the time we get here — the block above hires more
    // than one of them.
    const working = ccCoach();
    check('the tile names the coach you hired',
          !!working && col.indexOf(working.name) >= 0,
          (working && working.name) + ' / ' + col.slice(0, 100));
    ccCoachPickOpen();
    const pick = document.getElementById('coachPickBody').innerHTML;
    check('the picker lists every coach',
          CC_COACHES.every(c => pick.indexOf(c.name) >= 0));
    check('and marks the hired one', /cc-buy own/.test(pick));
    ccCoachPickClose();

    // Nothing can be bought without the money.
    fresh(100);
    check('an empty balance buys nothing', careerBuy('mouse') === false);

    /* The screen draws a photo for every row it draws, and a slot is one row.

       The desk used to list all three rigs and both chairs, where buying the
       better one replaced the worse and the worse then sat there saying HAVE
       BETTER - a shop showing you its own bookkeeping. A slot shows the step up
       and nothing else. */
    fresh(20000); careerBuy('pcpro');
    // Магазин разделами (15.10): устройства — в «Сетапе», машина — в «Роскоши», карточкой с фото (cc-lad-img).
    CC_SHOP_SEC = 'gear'; let html = careerShopHTML(); CC_SHOP_SEC = 'lux'; html += careerShopHTML(); CC_SHOP_SEC = 'gear';
    // «Лучшая покупка» повторяет одно устройство из списка — её фото не отдельная строка.
    html = html.split(ccShopBestHTML()).join('');
    const shown = ccShopVisible();
    out.notes.rows = {shown: shown.length, ofItems: CC_SHOP.length,
                      ids: shown.map(i => i.id).join(',')};
    // The wide class contains the base class, so count the tags.
    const imgs = (html.match(/<img class="cc-(buy|lad|dev-card)-img/g) || []).length;
    out.notes.photos = imgs;
    check('every row drawn carries its photo', imgs === shown.filter(i => i.img).length,
          imgs + ' of ' + shown.filter(i => i.img).length);
    // Девайсы и сетап (23.11) - окном выбора: строкой не рисуются, на месте каждого - карточка, открывающая окно.
    check('devices are not rows', !shown.some(i => ccDevCatItem(i)), out.notes.rows.ids);
    check('every device slot has a card', (html.match(/class="cc-devslot"/g) || []).length === CC_DEV_SHOP_GROUPS.reduce((n,g)=>n+g.keys.length, 0) + 3);
    ccDevModalOpen('pc');
    const mh = document.getElementById('ccDevModal').innerHTML; ccDevModalClose();
    check('the PC window lists every rig', CC_SHOP.filter(i => i.slot === 'pc' && !i.starter).every(i => mh.indexOf(L()['ccShop' + i.id]) >= 0));
    check('nothing says HAVE BETTER any more', !/cc-buy-old/.test(html));
    // Купленный слабее не убавляет тренировку: работает лучший.
    fresh(20000); careerBuy('pcelite'); careerBuy('pcbudget');
    check('a weaker rig bought later keeps the best training', Math.abs(CAREER.gear.train - 0.30) < 1e-9, String(CAREER.gear.train));
  } catch(e) { out.err = String(e && e.stack || e); }
  document.getElementById('__out').textContent =
    'PB' + 'EGIN' + encodeURIComponent(JSON.stringify(out)) + 'PE' + 'ND';
})();
<\/script>`;

const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fncsshop-'));
const tmp = path.join(dir, 'index.html');
fs.writeFileSync(tmp, src + BOOT);
const dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox',
  '--allow-file-access-from-files', '--virtual-time-budget=60000', '--dump-dom',
  'file:///' + tmp.replace(/\\/g, '/')], { maxBuffer: 512 * 1024 * 1024, encoding: 'utf8' });
const m = dom.match(/PBEGIN([\w%\-.!~*'()]*)PEND/);
if (!m) { console.error('probe did not run; copy at ' + tmp); process.exit(2); }
const out = JSON.parse(decodeURIComponent(m[1]));
if (out.err) { console.error(out.err); process.exit(1); }

// The photos are files, and a missing one leaves a hole on the screen.
let missing = 0;
console.log(out.notes.items);
console.log('PC slot training: ' + out.notes.pcTrain + ', full desk ' + out.notes.fullDesk);
JSON.parse(JSON.stringify(out.notes)); // notes are plain data
const imgs = (fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  .match(/img:'([^']+)'/g) || []).map(s => s.slice(5, -1));
imgs.forEach(f => {
  // Картинки карт EWC (art/ewc/…) и обложки тренировки (items/creative/…) лежат от корня, девайсы — в devices/.
  if (!fs.existsSync(path.join(ROOT, 'devices', f)) && !(/^(art|items|devices)\//.test(f) && fs.existsSync(path.join(ROOT, f)))) { console.error('FAIL missing devices/' + f); missing++; }
});
if (out.fails.length) { out.fails.forEach(f => console.error('FAIL ' + f)); }
if (out.fails.length || missing) process.exit(1);
console.log('the desk is real gear, and a rig replaces a rig');
fs.rmSync(dir, { recursive: true, force: true });
