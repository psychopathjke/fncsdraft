// Сайт: что нового, сообщение о баге, счёт шагов игрока, быстрый старт карьеры.
//   node tools/check-site-24.js
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..').split(String.fromCharCode(92)).join('/');
const CH = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(p => fs.existsSync(p));
const BOOT = `<pre id="__out" style="display:none"></pre><script>window.addEventListener('load',()=>setTimeout(()=>{ const out={fails:[], notes:{}};
let __wait=null; const check=(n, ok, d)=>{ if(!ok) out.fails.push(n+(d!=null ? ': '+d : '')); };
const step=(name, fn)=>{ try{ fn(); }catch(e){ out.fails.push(name+': '+String(e.stack||e).slice(0, 400)); } };
const fresh=()=>{ MGR=null; localStorage.removeItem('fncsdraft_manager'); MGR_NEW_YEAR=2024; MGR_NEW_REGION='EU'; MGR_NEW_SIDE='real'; mgrOpenNew(2024); mgrTake(0);
  MGR.club.cash=5000000; MGR.club.wageCap=1e9; MGR.club.transfer=1e9; MGR_NEG=null; };
const closeModals=()=>document.querySelectorAll('.mg-modal').forEach(x=>x.remove());
const foreign=()=>{ const own=new Set(mgrOwned().map(hKey)); return (ccSceneRoster(MGR.region)||[]).filter(c=>c && !own.has(hKey(c)) && mgrOrgOf(c) && mgrOrgOf(c)!==MGR.club.name && (ccCardOvr(c)||0)<=mgrSignCap(true)); };
try{
  const sent=[]; const realFetch=window.fetch;
  window.fetch=(u, o)=>{ if(String(u).indexOf('/errlog')>=0){ try{ sent.push(JSON.parse(o.body)); }catch(e){ sent.push({bad:1}); } return Promise.resolve({ok:true}); } return realFetch(u, o); };
  localStorage.removeItem('fncsdraft_ev'); localStorage.removeItem('fncsdraft_news_seen'); LANG='ru';
  step('подвал', ()=>{
    svFootDraw();
    const b=document.querySelectorAll('#svFoot .sv-link');
    check('в подвале две кнопки', b.length===2 && b[0].textContent===svT().news && b[1].textContent===svT().bug, b.length);
    check('у новостей точка, пока не открыты', b[0].classList.contains('dot'));
    const tb=document.getElementById('svTopBug');
    check('кнопка бага тоже наверху', !!tb && tb.textContent===svT().bug && tb.getBoundingClientRect().top<200);
    const top=document.getElementById('svTopNews');
    check('та же кнопка стоит наверху, с точкой', !!top && top.textContent===svT().news && top.classList.contains('dot') && top.getBoundingClientRect().top<200, top ? String(top.getBoundingClientRect().top) : 'нет');
    svNewsOpen();
    const m=document.getElementById('svModal');
    check('окно новостей с записями', !!m && m.querySelectorAll('.sv-day').length===SV_LOG.length && m.querySelectorAll('li').length>=6);
    check('после открытия точки нет', !document.querySelector('#svFoot .sv-link.dot') && !document.querySelector('#svTopNews.dot') && localStorage.getItem('fncsdraft_news_seen')===SV_LOG[0].id);
    svModalClose(); check('окно закрывается', !document.getElementById('svModal'));
    SV_LOG.forEach(x=>check('запись '+x.id+' на двух языках', x.ru.length===x.en.length && x.ru.length>0));
    check('без длинных тире', JSON.stringify(SV_LOG).indexOf(String.fromCharCode(8212))<0 && JSON.stringify(svT()).indexOf(String.fromCharCode(8212))<0);
    const D=LANG; LANG='ru'; const ru=Object.keys(svT()); LANG='en'; const en=Object.keys(svT()); LANG=D;
    check('строки на двух языках', ru.join()===en.join());
  });
  step('шаги', ()=>{
    check('шаг считается один раз', svEv('probe_step')===true && svEv('probe_step')===false);
    check('кривое имя не принимается', svEv('Bad Name!')===false && svEv('x')===false);
    check('с диска и локального адреса ничего не уходит', svEvOn()===false && sent.filter(x=>x.kind==='ev').length===0);
    check('неделя в виде год-Wнн', /^20[0-9][0-9]-W[0-9][0-9]$/.test(svWeek()), svWeek());
    ccErrLogBase=()=>'https://probe.invalid/errlog';
    svPost('ev', 'probe_step', svWeek());
    const e=sent.find(x=>x.kind==='ev');
    check('запись шага: имя, неделя, сборка, без ника', !!e && e.msg==='probe_step' && e.src===svWeek() && typeof e.build==='string' && !('nick' in e), JSON.stringify(e));
  });
  let bugDone=null;
  step('баг', ()=>{
    svBugOpen();
    check('окно бага с полем и ником', !!document.getElementById('svBugText') && !!document.getElementById('svBugWho'));
    document.getElementById('svBugText').value='ой'; svBugSend();
    check('короткий текст не уходит', document.getElementById('svBugMsg').textContent===svT().bugShort && !sent.some(x=>x.kind==='bug'));
    document.getElementById('svBugText').value='Кнопка играть   не нажимается после перемотки'; document.getElementById('svBugWho').value='@probe';
    svBugSend();
    bugDone=new Promise(r=>setTimeout(()=>{ const b=sent.find(x=>x.kind==='bug');
      check('сообщение ушло текстом с ником и контекстом', !!b && b.msg==='Кнопка играть не нажимается после перемотки' && b.src==='@probe' && typeof b.ctx==='string', JSON.stringify(b));
      check('игроку сказано спасибо', (document.getElementById('svBugMsg')||{}).textContent===svT().bugOk);
      svModalClose(); r(); }, 200));
  });
  step('быстрый старт', ()=>{
    localStorage.removeItem('fncsdraft_career'); CAREER=null;
    show('screen-career-create');
    check('блок быстрого старта на экране создания', !!document.getElementById('svQuick') && !!document.getElementById('svQuickNick') && document.querySelectorAll('#svQuick dt').length===5);
    check('открытие создания посчитано', !!JSON.parse(localStorage.getItem('fncsdraft_ev')||'{}').create_open);
    svQuickGo(); check('без ника не стартует', !CAREER);
    document.getElementById('svQuickNick').value='QuickProbe'; svQuickGo();
    check('карьера создана одним нажатием', !!CAREER && CAREER.player && CAREER.player.nick==='QuickProbe' && document.querySelector('.screen.active').id==='screen-career-hub', CAREER ? CAREER.player.nick+' '+document.querySelector('.screen.active').id : 'нет карьеры');
    if(CAREER){ check('новичок из пятого дивизиона, страна стоит в своём регионе', CAREER.career.division===5 && !!CAREER.player.country && ccPingOf(CAREER.player.country, CAREER.player.region)!=null, CAREER.career.division+' '+CAREER.player.country);
      const ev=JSON.parse(localStorage.getItem('fncsdraft_ev')||'{}');
      check('хаб и быстрый старт посчитаны', !!ev.career_hub && !!ev.quick_start, JSON.stringify(ev)); }
    out.notes.country=CAREER ? CAREER.player.country : null;
  });
  __wait=bugDone;
}catch(e){ out.fails.push(String(e.stack||e)); }
Promise.resolve(__wait).then(()=>{ document.getElementById('__out').textContent='@@B@@'+encodeURIComponent(JSON.stringify(out))+'@@E@@'; }); }, 500));<\/script>`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'site24-')), tmp = path.join(dir, 'index.html');
fs.writeFileSync(tmp, '<base href="file:///' + ROOT + '/">' + fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8') + BOOT);
const dom = execFileSync(CH, ['--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files', '--virtual-time-budget=300000', '--dump-dom', 'file:///' + tmp.split(String.fromCharCode(92)).join('/')], { maxBuffer: 1 << 30, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
fs.rmSync(dir, { recursive: true, force: true });
const mm = dom.match(/@@B@@([^@<]*)@@E@@/);
if (!mm) { console.log('FAIL проба не дала вывода'); process.exit(2); }
const out = JSON.parse(decodeURIComponent(mm[1]));
if (out.fails.length) { console.log(['FAIL ' + JSON.stringify(out.notes)].concat(out.fails).join(String.fromCharCode(10))); process.exit(1); }
console.log('OK сайт: новости, баг, шаги, быстрый старт ' + JSON.stringify(out.notes));
