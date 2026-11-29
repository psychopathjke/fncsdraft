// Ключевые игры: руками первая игра и две последние, остальные идут сами.
//
//   node tools/check-career-key-games.js
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const CHROME = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  (process.env.LOCALAPPDATA || '') + '/Google/Chrome/Application/chrome.exe'
].find(p => p && fs.existsSync(p));
if (!CHROME) throw new Error('Chrome not found');

const HEAD = `<script>
window.__errs=[];
window.addEventListener('error', e=>window.__errs.push(String(e.message)+' @'+e.lineno));
<\/script>`;

const BOOT = `
<pre id="__out" style="display:none"></pre>
<script>
(async function(){
  const out={steps:[], errs:null, fail:null};
  const fail=m=>{ if(!out.fail) out.fail=m; throw new Error(m); };
  const wait=ms=>new Promise(r=>setTimeout(r, ms));
  // Переключатель стоит только на карточке вечера, который МОЖНО играть, —
  // значит и сеяться надо в такой день, а не в первый попавшийся.
  const days=()=>careerYearDays();
  const findDay=kind=>{
    const map=days();
    for(let d=CC_YEAR_FROM; d<=CC_YEAR_TO; d=ccAddDays(d,1))
      if((map.get(d)||[]).some(e=>e.kind===kind)) return d;
    return null;
  };
  const seed=(day)=>{
    localStorage.setItem('fncsdraft_career', JSON.stringify({
      v:1, player:{nick:'Simmer', age:20, source:'rookie', country:'de', countryPing:15,
        closeRangeEdge:6, region:'EU', ovr:92, role:'roleIGL', attrs:null, ageEdge:4,
        photo:null, handle:null, cardRegion:null, nat:null},
      career:{season:1, day:day, division:3, earnings:0, balance:1000, reach:0,
              tokens:[], log:[], news:[]},
      partner:null}));
    careerEntry();
    // Дуо-вечер без напарника играть нельзя, и карточка тогда показывает
    // «пропустить», а не «играть» — вместе с ней уходит и переключатель.
    // Место занимается той же дверью, что у игрока: кто-то свободный написал.
    if(!careerPartnerCard()){
      careerSeatTopUp();
      const s=careerDms().find(x=>x.state==='offer' && !x.who.org && !x.who.brand);
      if(s) careerDmAccept(s.id);
      careerRenderHub('centre');
    }
  };
  try{
    const cupDay=findDay('cup');
    seed(cupDay);
    useLandingSet(careerBrSet());

    // Средняя кнопка: руками первая игра и две последние, остальные идут сами и без вопросов.
    const row=()=>document.querySelectorAll('#screen-career-hub .ch-simbtn');
    if(row().length!==3) fail('нет трёх кнопок режима: '+row().length);
    row()[1].click();
    if(!CAREER.career.keyPlay || CAREER.career.sim) fail('средняя кнопка не включила ключевые игры');
    if(!row()[1].classList.contains('on')) fail('средняя кнопка не загорелась');
    careerEntry();
    if(!ccDecOn()) fail('режим не пережил перезагрузку карьеры');
    out.steps.push('переключатель: средняя кнопка включает ключевые игры и держится через загрузку');

    // Без своей точки вечер не начинается.
    if(!careerSpotSet(4, careerBrSet())) fail('дом на сезонной карте не поставился');
    careerRenderHub('centre');
    const asked={}, autoSeen={};
    let of=0;
    const note=k=>{ if(!CAREER_RUN || !CC_DEC_OF) return; of=CC_DEC_OF; (asked[CC_DEC_NO]=asked[CC_DEC_NO]||{})[k]=1; };
    const clicker=setInterval(()=>{
      if(typeof CAREER_RUN!=='undefined' && CAREER_RUN && CC_DEC_OF && ccDecAuto()) autoSeen[CC_DEC_NO]=1;
      const am=document.getElementById('ccAskModal');
      if(am && am.style.display==='flex'){ const no=document.getElementById('ccAskNo');
        if(no && no.textContent===L().ccSpotGatePlay){ no.click(); return; } }
      const lr=document.querySelector('.cc-loot [data-a="go"]'); if(lr){ note('loot'); lr.click(); return; }
      const cb=document.querySelector('.cc-choice .cc-choice-btn'); if(cb){ note('choice'); cb.click(); return; }
      const p=document.querySelector('.landing-picker');
      if(p){ const z=p.querySelectorAll('.land-zone'); if(z.length){ note('picker'); z[0].click();
        const c=p.querySelector('#gameLandingConfirm'); if(c && !c.disabled) c.click(); } }
    }, 20);
    const btn=document.querySelector('#screen-career-hub .ch-play');
    if(!btn) fail('нет кнопки «играть»: день '+careerToday());
    btn.click();
    let card=null;
    for(let i=0;i<20000 && !card;i++){
      await wait(20);
      card=[...document.querySelectorAll('#majorStages .stage-card')].find(c=>c.querySelector('button[onclick*="careerBackToHub"]'));
    }
    clearInterval(clicker);
    out.asked=asked; out.auto=Object.keys(autoSeen).map(Number); out.of=of;
    if(!card){ const am=document.getElementById('ccAskModal');
      out.stuck={ask:am && am.style.display==='flex' ? document.getElementById('ccAskText').textContent+' ['+document.getElementById('ccAskYes').textContent+'/'+document.getElementById('ccAskNo').textContent+']' : null, run:!!CAREER_RUN,
        open:[...document.querySelectorAll('body > div, .screen.active, [class*=modal]')].filter(e=>e.offsetParent!==null || getComputedStyle(e).position==='fixed').filter(e=>getComputedStyle(e).display!=='none').map(e=>(e.id||'')+'.'+String(e.className).slice(0,40)).slice(0,25)};
      fail('вечер не дошёл до результата: игра '+CC_DEC_NO+' из '+CC_DEC_OF); }
    if(!(of>3)) fail('в вечере не больше трёх игр, средние игры проверить не на чем: '+of);
    const games=Object.keys(asked).map(Number);
    if(!games.length) fail('за вечер не встал ни один вопрос, проверять нечего');
    const wrong=games.filter(g=>!ccDecGame(g, of));
    if(wrong.length) fail('вопрос встал в игре, которая должна идти сама: '+wrong.join(', ')+' из '+of);
    if(!asked[1]) fail('в первой игре игрока ни о чём не спросили');
    if(!asked[of] && !asked[of-1]) fail('в двух последних играх игрока ни о чём не спросили');
    const mid=[]; for(let g=2; g<of-1; g++) mid.push(g);
    const missed=mid.filter(g=>out.auto.indexOf(g)<0);
    if(missed.length) fail('средние игры не шли сами: '+missed.join(', '));
    if(careerSimOn()) fail('после вечера карьера осталась в режиме «только смотрю»');
    if(!(CAREER.career.log||[]).length) fail('вечер не записан в журнал');
    out.steps.push('вечер из '+of+' игр: вопросы только в играх '+games.join(', ')+', игры '+mid.join(', ')+' прошли сами, результат записан');
  }catch(e){ if(!out.fail) out.fail=String(e && e.message || e); }
  out.errs=window.__errs;
  document.getElementById('__out').textContent='BEGIN'+encodeURIComponent(JSON.stringify(out))+'END';
})();
<\/script>`;

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'cckey-'));
const tmp = path.join(dir, 'index.html');
fs.writeFileSync(tmp, '<base href="file:///' + ROOT.replace(/\\/g,'/') + '/">' + HEAD +
  fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8') + BOOT);
const dom = execFileSync(CHROME, ['--headless=new','--disable-gpu','--no-sandbox',
  '--allow-file-access-from-files','--virtual-time-budget=900000','--dump-dom',
  'file:///' + tmp.replace(/\\/g,'/')], {maxBuffer:512*1024*1024, encoding:'utf8', stdio:['ignore','pipe','ignore']});
fs.rmSync(dir, {recursive:true, force:true});
const m = dom.match(/BEGIN([\w%\-.!~*'()]*)END/);
if (!m) { console.error('проба не дала вывода'); process.exit(2); }
const out = JSON.parse(decodeURIComponent(m[1]));
out.steps.forEach(s=>console.log('  '+s));
console.log('  вопросы по играм: '+JSON.stringify(out.asked)+', сами: '+JSON.stringify(out.auto));
if((out.errs||[]).length) console.error('ОШИБКИ: '+out.errs.join(' | '));
if(out.stuck) console.error(JSON.stringify(out.stuck,null,1));
if(out.fail){ console.error('FAILED: '+out.fail); process.exit(1); }
console.log('в ключевых играх спрашивают только в первой и двух последних');
