// «Угадай игрока» (#guess) и сложность менеджера.
//   node tools/check-guess-mgrdiff.js
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(p => p && fs.existsSync(p));
if (!CHROME) throw new Error('Chrome not found');
const BOOT = `<pre id="__out" style="display:none"></pre><script>
window.addEventListener("load", function(){ setTimeout(async function(){
  const out={fails:[], errs:[]}; window.addEventListener('error', e=>out.errs.push(String(e.message)));
  const check=(n, ok, d)=>{ if(!ok) out.fails.push(n+(d?': '+d:'')); };
  const wait=ms=>new Promise(r=>setTimeout(r, ms));
  try{
    // ---- Угадай игрока.
    localStorage.removeItem('fncsdraft_guess');
    const pool=gpPool(); check('пул', pool.length>400, pool.length);
    check('ответ дня один', gpAnswer('2026-11-28')===gpAnswer('2026-11-28') && !!gpAnswer('2026-11-28').photo, gpAnswer('2026-11-28').name+' / '+gpAnswer('2026-11-29').name+' / '+gpAnswer('2026-11-30').name);
    gpOpen(); check('экран', document.querySelector('.screen.active').id==='screen-guess');
    check('поле ввода', !!document.getElementById('gpIn'));
    const a=GP.ans, wrong=pool.filter(r=>r!==a).slice(0,3);
    document.getElementById('gpIn').value='bug'; gpSuggest(); check('подсказки', document.querySelectorAll('#gpSug button').length>0, document.querySelectorAll('#gpSug button').length);
    gpGuess(wrong[0].k); gpGuess(wrong[0].k); check('повтор не считается', GP.g.length===1);
    check('шесть ячеек', document.querySelectorAll('.gp-row .gp-cell').length===6);
    gpGuess(wrong[1].k); gpGuess(a.k);
    check('угадал', GP.done===1 && !!document.querySelector('.gp-end') && !document.getElementById('gpIn'));
    let s=gpLoad(); check('серия 1', s.streak===1 && s.wins===1 && s.played===1 && s.done===1, JSON.stringify(s));
    gpGuess(wrong[2].k); check('после конца не принимает', GP.g.length===3);
    gpOpen(); check('день восстановился', GP.done===1 && GP.g.length===3);
    gpOpen(true); check('тренировка', GP.free && !GP.done && GP.g.length===0);
    for(const r of pool.filter(r=>r!==GP.ans).slice(0,8)) gpGuess(r.k);
    check('8 мимо = конец', GP.done===2 && GP.g.length===8); s=gpLoad(); check('тренировка серию не трогает', s.streak===1 && s.played===1);
    // вчерашняя победа продолжает серию
    s.day='2026-01-01'; s.last=new Date(Date.now()-864e5).toISOString().slice(0,10); s.done=1; gpSave(s); gpOpen(); gpGuess(GP.ans.k); check('серия 2', gpLoad().streak===2, gpLoad().streak);
    ['ru','en','fr','it','pt'].forEach(lg=>['gpLink','gpTitle','gpCols','gpLegend','gpWin','gpStreak','gpTry','gpDayNo','gpHint'].forEach(k=>{ if(I18N[lg][k]==null) check(lg+' '+k, false); }));
    check('ссылка на главной', !!document.querySelector('.hero-about a[href="#games"]'));
    // ---- Мини-игры и «Кто выиграл финал».
    gmOpen(); check('мини-игры: шесть плиток', document.querySelector('.screen.active').id==='screen-games' && document.querySelectorAll('.gm-tile').length===6, document.querySelectorAll('.gm-tile').length);
    check('мини-игры: картинка в каждой плитке', document.querySelectorAll('.gm-tile > .gm-pv').length===6 && [...document.querySelectorAll('.gm-tile > .gm-pv')].every(p=>p.textContent.trim().length>3), [...document.querySelectorAll('.gm-tile > .gm-pv')].map(p=>p.textContent.length).join(','));
    check('мини-игры: загаданного в картинках нет', ![...document.querySelectorAll('.gm-pv img')].some(i=>i.getAttribute('src')===gpAnswer(gpDay()).photo));
    gmHome(); homeHlDraw(); check('главная: шесть мини-игр рядом с драфтом дня', document.querySelectorAll('.home-duo #homeGames .hmg-tile .gm-pv').length===6 && !!document.querySelector('.home-duo #homeDaily'));
    document.querySelector('#homeGames .hmg-tile:nth-child(5)').click(); check('главная: плитка открывает игру', document.querySelector('.screen.active').id==='screen-quiz' && QZ.mode==='clubs');
    // ---- Викторины с четырьмя вариантами: напарник, клубы, финал.
    for(const m of QZ_MODES){
      localStorage.removeItem('fncsdraft_qz_'+m); qzOpen(m);
      check(m+': экран', document.querySelector('.screen.active').id==='screen-quiz');
      for(let i=0;i<25;i++){
        const r=QZ.round; if(!r){ check(m+': раунд '+i, false, 'пусто'); break; }
        const txt=r.opts.map(o=>o.h.replace(/<[^>]+>/g, '').trim());
        if(r.opts.length!==4 || r.opts.filter(o=>o.win).length!==1 || new Set(txt).size!==4 || txt.some(t=>!t) || /—/.test(r.q+r.sub+r.head+txt.join(''))){ check(m+': раунд '+i, false, JSON.stringify(txt)); break; }
        QZ.seen.add(r.key); qzNext();
      }
      check(m+': кнопки', document.querySelectorAll('#qzBody .wq-opt').length===4 && !!document.querySelector('#qzBody .qz-head'));
      qzPick(QZ.round.opts.findIndex(o=>o.win)); check(m+': верный ответ', QZ.streak===1 && !QZ.over && qzBest(m)===1);
      await wait(1400); check(m+': следующий раунд', QZ.picked==null && !!QZ.round);
      qzPick(QZ.round.opts.findIndex(o=>!o.win)); check(m+': ошибка заканчивает', QZ.over && !!document.querySelector('#qzBody .hl-end') && qzBest(m)===1);
    }
    ['ru','en','fr','it','pt'].forEach(lg=>['qzTitle_mate','qzTitle_clubs','qzTitle_year','qzMateAsk','qzClubsAsk','qzClubsSub','qzYearAsk','gmSubMate','gmSubClubs','gmSubYear'].forEach(k=>{ if(I18N[lg][k]==null) check(lg+' '+k, false); }));
    check('только решающие финалы', qzFinals().length>=100 && !qzFinals().some(f=>/semi|week|heat|qualif|play.?in/i.test(f.ev)) && hlIsFinal('FNCS 2024 Major 2: Grand Finals (Europe)') && !hlIsFinal('FNCS 2024 Major 2: Semi-Finals (Europe)'), qzFinals().length);
    // ---- Регионы пула: выбор сужает финалы, клубы и тренировку «Угадай игрока», игрок дня не меняется.
    { const dayAns=gpAnswer(gpDay()).k; gmOpen(); check('регионы: ряд кнопок', document.querySelectorAll('#gmBody .gm-reg').length===8 && !!document.querySelector('#gmBody .gm-reg.on'));
      gmRegToggle('BR'); check('регионы: выбран BR', gmRegs().join()==='BR' && document.querySelector('#gmBody .gm-reg.on').textContent==='BR');
      check('регионы: финалы только BR', qzFinals().length>=8 && qzFinals().every(f=>f.reg==='BR'), qzFinals().length);
      QZ={mode:'clubs', seen:new Set()}; let okc=true; for(let i=0;i<20;i++){ const r=qzRoundClubs(); if(!r) { okc=false; break; } const a=qzClubPool().find(x=>x.r.k===r.key); if(!a || a.r.reg!=='BR') okc=false; } check('регионы: клубы только BR', okc);
      let okg=true; for(let i=0;i<20;i++){ gpOpen(true); if(GP.ans.reg!=='BR') okg=false; } check('регионы: тренировка только BR', okg);
      WQ=null; let okw=''; for(let i=0;i<20;i++){ const r=wqRound(); if(!r){ okw='пусто'; break; } if(!r.opts.every(o=>o.rows.every(p=>p.region==='BR'))) okw=r.ev; } check('регионы: финал только BR', !okw, okw);
      check('регионы: игрок дня тот же', gpAnswer(gpDay()).k===dayAns);
      gmRegToggle('EU'); check('регионы: два региона', gmRegs().join()==='BR,EU' && qzFinals().every(f=>f.reg==='BR' || f.reg==='EU'));
      gmRegToggle('*'); check('регионы: все', gmRegs().length===0 && qzFinals().length>=100);
      ['ru','en','fr','it','pt'].forEach(lg=>['gmRegs','gmRegAll'].forEach(k=>{ if(I18N[lg][k]==null) check(lg+' '+k, false); })); gmHome(); }
    check('клубы: пул', qzClubPool().length>=40, qzClubPool().length);
    // Жалобы 30.11: нынешний клуб на старой карточке (ajerss в Gen.G в 2019-м), SkyJump в Lyost, порядок внутри года по месяцу.
    const qc=h=>{ const c=qzClubPool().find(x=>x.r.name.toLowerCase()===h); return c ? c.chain.map(z=>z.o) : []; };
    check('клубы: ajerss в Gen.G только в конце', qc('ajerss').indexOf('Gen.G Esports')===qc('ajerss').length-1 && qc('ajerss').indexOf('G2 Esports')<qc('ajerss').indexOf('Counter Logic Gaming'), qc('ajerss').join(' > '));
    check('клубы: SkyJump без Lyost', qc('skyjump').length>0 && qc('skyjump').indexOf('Lyost Esport')<0, qc('skyjump').join(' > '));
    check('клубы: месяц из даты', qzWhen('22 июл – 5 авг 2023')===202307 && qzWhen('14 мая 2023')===202305 && qzWhen('2026-06-28')===202606 && qzWhen('фев 2025')===202502);
    localStorage.removeItem('fncsdraft_wq_best'); wqOpen();
    check('финал: четыре состава, один чемпион', WQ.round && WQ.round.opts.length===4 && WQ.round.opts.filter(o=>o.win).length===1 && !/[—–]/.test(WQ.round.ev));
    for(let i=0;i<3;i++){ wqPick(WQ.round.opts.findIndex(o=>o.win)); await wait(1400); }
    check('финал: серия 3', WQ.streak===3 && !WQ.over, WQ.streak+' '+WQ.over);
    wqPick(WQ.round.opts.findIndex(o=>!o.win)); check('финал: ошибка заканчивает', WQ.over && wqBest()===3 && !!document.querySelector('.hl-end'));
    ['ru','en','fr','it','pt'].forEach(lg=>['gmLink','gmTitle','gmSubWq','wqTitle','wqAsk'].forEach(k=>{ if(I18N[lg][k]==null) check(lg+' '+k, false); }));
    gmHome();
    gpHome(); check('домой', document.querySelector('.screen.active').id==='screen-mode');
    check('без длинных тире', !(/[—–]/.test(JSON.stringify(['ru','en','fr','it','pt'].map(l=>Object.keys(I18N[l]).filter(k=>/^gp/.test(k)).map(k=>String(I18N[l][k])))))));
    
    // ---- Сложность менеджера.
    Object.keys(localStorage).filter(k=>/^fncsdraft_manager/.test(k)).forEach(k=>localStorage.removeItem(k));
    setLang('ru');
    const run=async id=>{
      Object.keys(localStorage).filter(k=>/^fncsdraft_manager/.test(k)).forEach(k=>localStorage.removeItem(k));
      mgrStart(); await wait(300);
      if(!document.querySelector('.mg-newopts')){ try{ mgrOpenNew(); }catch(e){} await wait(200); }
      // Первый шаг новой игры теперь профиль менеджера, сложность и клубы на втором.
      MGR_NEW_ME.done=true;
      MGR_NEW_DIFF=id; mgrOpenNew(); await wait(200);
      const row=[...document.querySelectorAll('.mg-newopts:not(.mgn-me) .mg-mrow')][0];
      const o={id, rowBtns:row ? row.querySelectorAll('.mg-seg button').length : 0, on:row && (row.querySelector('button.on')||{}).textContent, note:row && row.querySelector('.mg-seg+small') && row.querySelector('.mg-seg+small').textContent};
      mgrTake(0); await wait(300);
      o.diff=MGR.diff; o.club=MGR.club.name; o.cash=MGR.club.cash; o.transfer=MGR.club.transfer; o.sp=mgrSponsorBase();
      const c0=mgrConf(); mgrConfAdd(5); o.up=mgrConf()-c0; mgrConfAdd(-4); o.down=mgrConf()-c0-o.up; mgrConfAdd(1); o.one=mgrConf()-c0-o.up-o.down;
      o.sub=(document.querySelector('#mgWho .ch-sub')||{}).textContent;
      mgrSave(); const raw=localStorage.getItem('fncsdraft_manager'); o.saved=!!raw;
      return o;
    };
    const R={easy:await run('easy'), pro:await run('pro'), legend:await run('legend')};
    check('касса ниже', R.pro.cash<R.easy.cash && R.legend.cash<R.pro.cash);
    check('спонсор ниже', R.pro.sp<R.easy.sp && R.legend.sp<R.pro.sp);
    check('доверие', R.easy.up===5 && R.easy.down===-4 && R.pro.up===4 && R.pro.down===-5 && R.legend.up===3 && R.legend.down===-6 && R.legend.one===1);
    // старый сейв без поля = лёгкая
    delete MGR.diff; check('старый сейв лёгкая', mgrDiff().id==='easy');
    
    check('строка сложности на экране', R.pro.rowBtns===3 && !!R.pro.note && /Про/.test(R.pro.sub||''), JSON.stringify([R.pro.rowBtns, R.pro.sub]));
    
    // Серия дней мини-игр: день засчитан концом любой игры, вчерашняя серия растёт, пропуск сбрасывает.
    { localStorage.removeItem('fncsdraft_gm_days');
      check('серия дней с нуля', gdStreakNow()===0);
      gdNote('hl', 7); gdNote('hl', 3); gdNote('guess', 4); gdNote('guess', -1); gdNote('zzz', 9);
      const r=gdToday(); check('итог дня: лучший результат, игрок дня один раз', r.hl===7 && r.guess===4 && r.zzz===undefined && gdStreakNow()===1, JSON.stringify(r));
      const d=gpDay(), y=gdPrev(d), put=(last, n)=>localStorage.setItem('fncsdraft_gm_days', JSON.stringify({last, day:last, streak:n, best:n, r:{hl:1}}));
      put(y, 5); check('вчерашняя серия жива', gdStreakNow()===5); gdNote('wq', 2); check('и растёт', gdStreakNow()===6 && gdToday().hl===undefined);
      put(gdPrev(y), 5); check('пропуск дня сбрасывает', gdStreakNow()===0); gdNote('mate', 1); check('новая серия с единицы, рекорд цел', gdStreakNow()===1 && gdLoad().best===5);
      check('текст итога', /day streak 1/.test(gdText()) && /fncsdraft.com/.test(gdText()), gdText());
      const c=gdCanvas(); check('картинка итога 1200 на 675', c.width===1200 && c.height===675);
      gmOpen(); check('полоса серии на экране игр с кнопками', !!document.querySelector('#gmBody .gd-bar') && document.querySelectorAll('#gmBody .gd-btn').length===2);
      homeHlDraw(); check('полоса серии на главной без кнопок', !!document.querySelector('#homeGmRegs .gd-bar') && !document.querySelector('#homeGmRegs .gd-btn'));
      qzOpen('year'); QZ.streak=3; qzPick(QZ.round.opts.findIndex(x=>!x.win)); check('конец игры пишет итог дня', gdToday().year===3, JSON.stringify(gdToday())); }
  }catch(e){ out.fails.push('ERR '+(e && e.stack || e)); }
  document.getElementById('__out').textContent='BEGIN'+encodeURIComponent(JSON.stringify(out))+'END';
}, 800); });<\/script>`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'guess-')), tmp = path.join(dir, 'index.html');
fs.writeFileSync(tmp, '<base href="file:///' + ROOT.split(path.sep).join('/') + '/">' + fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('</body>', BOOT + '</body>'));
let dom;
try {
  dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files', '--user-data-dir=' + path.join(dir, 'prof'),
    '--virtual-time-budget=60000', '--dump-dom', 'file:///' + tmp.split(path.sep).join('/')], { maxBuffer: 1 << 30, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
} finally { try { fs.rmSync(dir, { recursive: true, force: true }); } catch (e) {} }
const m = dom.match(/BEGIN([\w%\-.!~*'()]*)END/);
if (!m) { console.error('no output'); process.exit(2); }
const out = JSON.parse(decodeURIComponent(m[1]));
if (out.errs.length) out.fails.push('ошибки страницы: ' + out.errs.join(' | '));
if (out.fails.length) { out.fails.forEach(f => console.log('FAIL ' + f)); process.exit(1); }
console.log('OK угадай игрока: день, серия, тренировка; сложность менеджера: касса, спонсоры, доверие');
