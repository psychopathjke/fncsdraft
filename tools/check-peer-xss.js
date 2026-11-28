// Ник, фото и посты напарника из онлайна приезжают по сети как есть (лобби их не трогает), а сайт рисует их разметкой.
// Обзор безопасности: ник вида <img onerror> на карточке и ник со слэшем перед кавычкой в onclick запускали код у того,
// кто позвал напарника. Сторож держит: карточка экранирует ник и фото, jsq() доносит строку до обработчика без потерь,
// посты соседа чистятся ccPeerSafe, и старый шаблон esc(x).replace(кавычка) не вернулся. Как запускать:
//   node tools/check-peer-xss.js
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..');
const SL = String.fromCharCode(92);
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p => p && fs.existsSync(p));
// FD_SRC=<файл> — прогнать по другой версии страницы (отрицательный контроль по старому коду).
const SRC = fs.readFileSync(process.env.FD_SRC || path.join(ROOT, 'index.html'), 'utf8');

// Статика: замена одной кавычки без обратного слэша. Разрешены только определение jsq и две строки, где слэш удвоен раньше.
const OLD = ".replace(/'/g," + '"' + SL + SL + "'" + '")';
const lines = SRC.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => l.includes(OLD));
const bad = lines.filter(([, l]) => !/^function jsq\(/.test(l) && !l.includes('.replace(/' + SL + SL + '/g,'));
const BOOT = `
<pre id="__out" style="display:none"></pre>
<script>
(async function(){
  const out={fails:[], notes:{}, err:null};
  const check=(n, ok, d)=>{ if(!ok) out.fails.push(n+(d!==undefined?': '+d:'')); };
  const B=String.fromCharCode(92), Q=String.fromCharCode(39);
  try{
    window.confirm=()=>true; window.alert=()=>{};
    window.__x1=0; window.__x2=0; window.__x3=0;
    const pool=(typeof ALL_PLAYERS!=='undefined' && ALL_PLAYERS) || (typeof PLAYERS!=='undefined' && PLAYERS) || CC_EU_ALL;
    const base=Object.assign({}, pool[0]);
    const host=document.createElement('div'); document.body.appendChild(host);
    host.innerHTML=futCardHTML(Object.assign({}, base, {handle:'<img src=nope.png onerror="window.__x1=1">'}), {});
    host.innerHTML+=futCardHTML(Object.assign({}, base, {handle:'P', _photo:'nope.png" onerror="window.__x3=1'}), {});
    const d2=document.createElement('div'); document.body.appendChild(d2);
    window.ccPeekByHandle=function(){};
    d2.innerHTML=futCardHTML(Object.assign({}, base, {handle:B+Q+');window.__x2=1;//'}), {peek:true});
    try{ d2.querySelector('.fut-card').click(); }catch(e){}
    // jsq: строка доезжает до обработчика той же, что была
    check('jsq есть', typeof jsq==='function'); check('ccPeerSafe есть', typeof ccPeerSafe==='function');
    if(typeof jsq==='function') ['a'+Q+'b', 'a'+B+'b', 'x'+B+Q+');y', 'q"w<b>&amp;'].forEach(s=>{
      const b=document.createElement('div'); document.body.appendChild(b);
      window.__got=null;
      b.innerHTML='<button onclick="window.__got='+Q+jsq(s)+Q+'">x</button>';
      try{ b.querySelector('button').click(); }catch(e){}
      check('jsq '+JSON.stringify(s), window.__got===s, JSON.stringify(window.__got));
    });
    if(typeof ccPeerSafe==='function'){ const ps=ccPeerSafe({id:1, k:'ccNewsX', a:['<img src=x onerror=1>', 5, {n:'"q'+B}], text:'<b>'});
    check('ccPeerSafe строки', JSON.stringify(ps).indexOf('<')<0 && ps.a[2].n==='q' && ps.a[1]===5, JSON.stringify(ps)); }
    // Обзор 20.11: профиль по ссылке, строка соседа по гонке, аватарка с чужим фото.
    window.__x4=0; window.__x5=0; window.__x6=0;
    const IMG=n=>'<img src=nope.png onerror="window.__x'+n+'=1">';
    const d3=document.createElement('div'); document.body.appendChild(d3);
    try{ d3.innerHTML=ccProfileHTML({v:1, n:'P', o:IMG(4), ev:IMG(4), w:IMG(4), t10:IMG(4), e:IMG(4), tr:{m:IMG(4), l:IMG(4), wk:IMG(4)},
      best:[{p:IMG(4), n:'x', of:IMG(4)}], sk:'x" onerror="window.__x4=1'}); }catch(e){ check('ccProfileHTML', false, String(e)); }
    if(typeof ccRacePeerClean==='function'){
      const r=ccRacePeerClean({nick:'N', ovr:IMG(5), div:IMG(5), money:IMG(5), pr:IMG(5), card:{handle:'N', _photo:'x" onerror="window.__x6=1'}});
      check('строка гонки: числа', typeof r.ovr==='number' && typeof r.div==='number', JSON.stringify(r).slice(0,120));
      check('строка гонки: фото', !r.card._photo);
    } else check('ccRacePeerClean есть', false);
    const d4=document.createElement('div'); document.body.appendChild(d4);
    d4.innerHTML=ccAvatar({name:'N', card:{handle:'N', _photo:'x" onerror="window.__x6=1'}});
    // Чужой сейв (код облака): имя своего турнира в календаре, герб автора новости, id переписки.
    window.__x7=0;
    try{
      localStorage.setItem('fncsdraft_career', JSON.stringify({v:1,
        player:{nick:'H', age:19, source:'rookie', country:'de', countryPing:15, closeRangeEdge:6, region:'EU', ovr:88, role:'roleIGL', attrs:null, ageEdge:4},
        career:{year:2026, season:1, day:'2026-03-11', division:1, earnings:0, balance:900000, reach:50000, tokens:[], log:[],
          news:[{day:'2026-03-10', kind:'good', k:'ccNewsSigned', a:['A','B','C'], id:'n1', by:{name:'Org', handle:'org', logo:'x" onerror="window.__x7=1" data-sv="logo'}}],
          ownCups:[{own:true, mode:'solo', n:'', pool:10000, entry:'invite', shape:'top', roster:[], games:6, logo:'', day:'2026-03-20', id:'OWN_1',
            name:IMG(7), lan:'L<i data-sv=lan></i>'+IMG(7), invite:50, payT:{EU:[[1, 5000]]}, paid:50}], ownV:1, ownN:1},
        dms:[{id:'x" data-sv="dm" x="', who:{name:'W', org:'O', handle:'w'}, state:'offer', msgs:[{t:'hi', me:false}]}], partner:null}));
      CC_VICTORY_LIST=null; CC_YEAR_DAYS=null; careerEntry();
      for(const t of ['centre','calendar','social']){ CH_TAB=t; careerRenderHub(t); await new Promise(r=>setTimeout(r, 50));
        const sv=[...document.querySelectorAll('[data-sv]')].map(x=>x.getAttribute('data-sv')).join(',');
        check('сейв: разметка не доехала до вкладки '+t, !sv, sv); }
    }catch(e){ check('сейв с разметкой открывается', false, String(e).slice(0, 120)); }
    await new Promise(r=>setTimeout(r, 1500));
    check('сейв: код из сейва не выполнился', window.__x7===0);
    check('профиль по ссылке', window.__x4===0);
    check('аватарка с чужим фото', window.__x6===0);
    check('ник разметкой на карточке', window.__x1===0);
    check('ник со слэшем в onclick', window.__x2===0);
    check('фото напарника в src', window.__x3===0);
  }catch(e){ out.err=String(e && e.stack || e); }
  document.getElementById('__out').textContent='PB'+'EGIN'+encodeURIComponent(JSON.stringify(out))+'PE'+'ND';
})();
<` + `/script>`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'probe-'));
const tmp = path.join(dir, 'index.html');
fs.writeFileSync(tmp, '<base href="file:///' + ROOT.split(SL).join('/') + '/">' + SRC + BOOT);
const dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--user-data-dir=' + path.join(dir, 'p'),
  '--allow-file-access-from-files', '--virtual-time-budget=60000', '--dump-dom', 'file:///' + tmp.split(SL).join('/')],
  { maxBuffer: 512 * 1024 * 1024, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
fs.rmSync(dir, { recursive: true, force: true });
const m = dom.match(/PBEGIN([\w%\-.!~*'()]*)PEND/);
if (!m) { console.error('проба не отработала'); process.exit(2); }
const out = JSON.parse(decodeURIComponent(m[1]));
if (bad.length) out.fails.push('старый шаблон кавычки без слэша: строки ' + bad.map(x => x[0]).join(', '));
if (out.err) { console.error('ERR ' + out.err); process.exit(1); }
if (out.fails.length) { out.fails.forEach(f => console.log(' FAIL ' + f)); process.exit(1); }
console.log('ник, фото и посты напарника не выполняются: карточка, onclick (jsq), ccPeerSafe; старого шаблона нет');
