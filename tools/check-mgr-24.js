// Менеджер: первые шаги, упражнения недели, отчёт о развитии и рывок, причины настроя, середина сезона и цель,
// истории в почте, разбор соперника на экране турнира.
//   node tools/check-mgr-24.js
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '..').split(String.fromCharCode(92)).join('/');
const CH = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(p => fs.existsSync(p));
const BOOT = `<pre id="__out" style="display:none"></pre><script>window.addEventListener('load',()=>setTimeout(()=>{ const out={fails:[], notes:{}};
const check=(n, ok, d)=>{ if(!ok) out.fails.push(n+(d!=null ? ': '+d : '')); };
const step=(name, fn)=>{ try{ fn(); }catch(e){ out.fails.push(name+': '+String(e.stack||e).slice(0, 400)); } };
const fresh=()=>{ MGR=null; localStorage.removeItem('fncsdraft_manager'); MGR_NEW_YEAR=2024; MGR_NEW_REGION='EU'; MGR_NEW_SIDE='real'; mgrOpenNew(2024); mgrTake(0);
  MGR.club.cash=5000000; MGR.club.wageCap=1e9; MGR.club.transfer=1e9; MGR_NEG=null; };
const closeModals=()=>document.querySelectorAll('.mg-modal').forEach(x=>x.remove());
const foreign=()=>{ const own=new Set(mgrOwned().map(hKey)); return (ccSceneRoster(MGR.region)||[]).filter(c=>c && !own.has(hKey(c)) && mgrOrgOf(c) && mgrOrgOf(c)!==MGR.club.name && (ccCardOvr(c)||0)<=mgrSignCap(true)); };
try{
  fresh();
  step('первые шаги', ()=>{
    mgrTick24();
    const done0=Object.keys(MGR.steps.done).length, rep=mgrMeRep();
    check('полоса шагов на Центре', mgrCentreHTML().includes('mg24-steps') && mgrStepsHTML().includes(mgrT24().stCap));
    mgrDrillSet(0, 'fight'); mgrTick24();
    check('новый шаг даёт репутацию', MGR.steps.done.drill===1 && mgrMeRep()===rep+1, mgrMeRep()+' '+rep);
    MGR_STEPS.forEach(x=>{ MGR.steps.done[x.id]=1; });
    check('полоса уходит, когда всё сделано', mgrStepsHTML()==='');
    out.notes.steps=done0+'/'+MGR_STEPS.length;
  });
  step('упражнения', ()=>{
    fresh();
    const size=MGR.teams[0].cards.length, base=mgrClubTeams(size)[0], e0=base.closeEdge||0, p0=base.pow;
    mgrDrillSet(0, 'fight'); mgrDrillSet(1, 'fight');
    const tm=mgrClubTeams(size)[0];
    check('файты дают только ближний бой, общая сила та же', Math.abs((tm.closeEdge||0)-e0-2*MGR_DRILL_EDGE)<1e-9 && tm.pow===p0, (tm.closeEdge||0)+' '+e0+' '+tm.pow+' '+p0);
    MGR.fatigue=20; mgrDrillWeek('2024-03-04'); check('два рабочих упражнения добавляют усталость', MGR.fatigue===24, MGR.fatigue);
    mgrDrillSet(0, 'rest'); mgrDrillSet(1, 'chem');
    const t=MGR.teams.find(x=>x.cards.length>=2), k=mgrPairKey(t.cards[0], t.cards[1]), c0=(MGR.chem||{})[k]||0;
    MGR.fatigue=20; mgrDrillWeek('2024-03-11');
    check('отдых снимает усталость, сыгранность растит пары', MGR.fatigue===14 && MGR.chem[k]===Math.min(10, c0+1), MGR.fatigue+' '+MGR.chem[k]);
    mgrDrillSet(0, 'mind'); mgrDrillSet(1, 'none');
    const h=mgrAll()[0]; MGR.morale[hKey(h)]=-1; mgrDrillWeek('2024-03-18');
    check('разговоры поднимают настрой недовольному', mgrMorale(h)===0, mgrMorale(h));
    mgrDrillSet(0, 'nope'); check('неизвестное упражнение не ставится', MGR.drills[0]==='mind');
    MGR_SUB.club='train'; check('упражнения на вкладке тренировок', mgrTabBody('club').includes('mgrDrillSet('));
  });
  step('развитие', ()=>{
    fresh();
    const room=x=>{ const c=mgrCard(x); return c && (ccCardOvr(c)||0)+8<Math.min(97, mgrPot(x)||97); };
    let h=mgrAll().find(room);
    if(!h){ const c=foreign().find(x=>room(x.handle)); if(c){ mgrPlaceNew(c.handle); mgrContract(c.handle); h=c.handle; } }
    check('есть игрок с запасом роста', !!h); if(!h) return;
    const n0=MGR.inbox.length;
    mgrDevReport('2024-01'); check('первый отчёт только запоминает', MGR.inbox.length===n0 && !!MGR.devSeen);
    MGR.dev=MGR.dev||{}; MGR.dev[hKey(h)]=(MGR.dev[hKey(h)]||0)+1;
    mgrDevReport('2024-02');
    const m=MGR.inbox.find(x=>String(x.id).indexOf('dv')===0);
    check('в отчёте назван выросший', !!m && m.text.includes(h), m && m.text);
    let jumped=0;
    for(let i=0; i<60; i++){ const d=ccAddDays('2024-03-01', i); CAREER.career.day=d; const was=MGR.dev[hKey(h)]||0;
      MGR.log.unshift({day:d, kind:'night', name:'Probe Cup', year:MGR.year, teams:[{place:2, of:50, prize:0, kills:{[h]:3}}]}); mgrJumpTick(); mgrJumpTick();
      const now=MGR.dev[hKey(h)]||0; if(now===was+1) jumped++; else if(now!==was) check('рывок только на одно очко', false, now-was); }
    out.notes.jumps=jumped+'/60';
    check('после подиума игрок иногда прибавляет, пока не упрётся в потолок', jumped>0 && jumped<45, jumped);
    const d0=MGR.dev[hKey(h)]||0; MGR.log.unshift({day:'2023-01-01', kind:'night', name:'Old', year:MGR.year, teams:[{place:1, of:50, kills:{[h]:3}}]}); mgrJumpTick();
    check('старый вечер рывка не даёт', (MGR.dev[hKey(h)]||0)===d0);
  });
  step('настрой', ()=>{
    fresh();
    const h=mgrAll()[0];
    MGR.fatigue=90; MGR.contracts[hKey(h)].until=MGR.year; MGR.contracts[hKey(h)].salary=1;
    const why=mgrMoodWhy(h).map(x=>x.t), T=mgrT24().mood;
    check('причины называют усталость, контракт и зарплату', why.includes(T.tired) && why.includes(T.expiring) && why.includes(T.lowWage), JSON.stringify(why));
    mgrSheetOpen(h);
    check('причины в карточке игрока', !!document.querySelector('#mgSheet .mg24-mood') && document.querySelectorAll('#mgSheet .mg24-mood span.down').length>=3);
    mgrSheetClose();
  });
  step('сезон', ()=>{
    fresh();
    MGR_SUB.tables='me'; check('в профиле выбор из четырёх целей', (mgrTabBody('tables').match(/mgrGoalPick/g)||[]).length===4);
    mgrGoalPick('top3'); mgrGoalPick('cup');
    check('цель одна на сезон', MGR.goal.id==='top3');
    check('прогресс виден', mgrGoalState().a===0 && mgrGoalState().b===3 && mgrTabBody('tables').includes(mgrT24().goal.top3));
    for(let i=0; i<3; i++) MGR.log.unshift({day:ccAddDays(MGR.season0||CAREER.career.day, i+1), kind:'night', name:'Probe', year:MGR.year, teams:[{place:3, of:50, kills:{}}]});
    check('три подиума закрывают цель', mgrGoalState().done===true, JSON.stringify(mgrGoalState()));
    const me=mgrMe(), rep=mgrMeRep(), money=me.money||0;
    mgrGoalSeason(); mgrGoalSeason();
    check('награда выдана один раз', mgrMeRep()===rep+MGR_GOALS.top3.rep && me.money===money+MGR_GOALS.top3.money, mgrMeRep()-rep);
    const conf=mgrConf(); mgrMidSeason(); check('до середины сезона совет молчит', MGR.midDone!==MGR.year && mgrConf()===conf);
    CAREER.career.day=ccAddDays(ccYearTo(), -20); MGR.board.earn=1e9; MGR.board.best=null;
    mgrMidSeason(); mgrMidSeason();
    check('отставание по обеим целям бьёт доверие один раз', mgrConf()===Math.max(0, conf-5) && MGR.inbox.some(m=>m.id==='mid'+MGR.year), conf+' '+mgrConf());
  });
  step('истории', ()=>{
    const play=(want, answers)=>{ fresh(); if(want==='sponsor'){ MGR.deal={year:MGR.year}; }
      let d=CAREER.career.day; const seen=[];
      for(let i=0; i<900; i++){ d=ccAddDays(d, 7);
        mgrSagaWeek(d);
        if(MGR.saga && MGR.saga.id!==want && !seen.length){ MGR.saga=null; (MGR.inbox||[]).forEach(m=>{ if(m.saga && !m.done) m.done='expired'; }); continue; }
        const m=(MGR.inbox||[]).find(x=>x.saga===want && !x.done);
        if(m){ CAREER.career.day=d; const ans=answers[seen.length]; seen.push(m.step); mgrInboxDo(m.id, !!ans); if(m.done!=='a' && m.done!=='b') check(want+': письмо закрыто ответом', false, String(m.done)); }
        if(seen.length && !MGR.saga) break; }
      return {seen:seen, d:d}; };
    let r=play('feud', [true, false]);
    check('ссора: два письма подряд', r.seen.join()==='1,2', r.seen.join());
    check('ссора: отвергнутый выставлен на трансфер', Object.keys(MGR.saleList||{}).length===1 && !MGR.saga, JSON.stringify(Object.keys(MGR.saleList||{})));
    r=play('feud', [false, true]);
    check('ссора без вмешательства: тимбилдинг стоит денег', r.seen.join()==='1,2' && MGR.club.cash===5000000-3000, MGR.club.cash);
    r=play('poach', [true, true]);
    const off=(MGR.inbox||[]).find(m=>m.kind==='offer' && String(m.id).indexOf('sgo')===0);
    check('переманивание: слух, просьба о прибавке, предложение', r.seen.join()==='1,2' && !!off && !MGR.saga, r.seen.join()+' '+!!off);
    if(off) check('предложение приходит обычным письмом с торгом', mgrInboxHTML().includes("mgrOfferMore('"+off.id+"')"));
    r=play('sponsor', [false]);
    check('спонсор: контент вместо результата закрывает историю', r.seen.join()==='1' && !MGR.saga && MGR.fatigue>=8, r.seen.join()+' '+MGR.fatigue);
    fresh(); let d=CAREER.career.day, started=0; for(let i=0; i<200; i++){ d=ccAddDays(d, 7); MGR.saga=null; mgrSagaStart(d); if(MGR.saga) started++; }
    out.notes.sagaRate=started+'/200'; check('истории начинаются редко', started>3 && started<40, started);
  });
  step('разбор соперника', ()=>{
    fresh();
    document.getElementById('majorStages').innerHTML='';
    const pool=foreign(), mine={pow:80, squad:[], name:'Mine', mgrId:'x'}, field=[mine].concat(pool.slice(0, 8).map((c,i)=>({pow:95-i, squad:[c], name:c.handle})));
    if(!mgrStaff('analyst')){ mgrBriefBox(field, [mine]); check('без аналитика разбора нет', !document.querySelector('#majorStages .mg24-brief')); }
    MGR.staff=MGR.staff||{}; MGR.staff.analyst=2;
    out.notes.analyst=mgrStaff('analyst');
    if(mgrStaff('analyst')>0){ mgrBriefBox(field, [mine]);
      const box=document.querySelector('#majorStages .mg24-brief');
      check('с аналитиком разбор стоит на экране турнира', !!box && box.textContent.includes(mgrT24().brief) && box.querySelectorAll('.mg-tips').length>=2, box ? box.textContent.slice(0, 120) : 'нет'); }
    document.getElementById('majorStages').innerHTML='';
  });
  step('строки', ()=>{
    const D=LANG; LANG='ru'; const ru=mgrT24(); LANG='en'; const en=mgrT24(); LANG=D;
    const keys=o=>Object.keys(o).flatMap(k=>o[k] && typeof o[k]==='object' ? Object.keys(o[k]).map(x=>k+'.'+x) : [k]);
    const a=keys(ru), b=keys(en), miss=a.filter(k=>b.indexOf(k)<0).concat(b.filter(k=>a.indexOf(k)<0));
    check('русские и английские строки совпадают по ключам', !miss.length, miss.join(' '));
    check('без длинных тире', String(mgrT24).indexOf(String.fromCharCode(8212))<0);
    MGR_STEPS.forEach(x=>check('шаг '+x.id+' подписан', !!ru.st[x.id] && !!ru.stH[x.id] && !!en.st[x.id] && !!en.stH[x.id]));
  });
}catch(e){ out.fails.push(String(e.stack||e)); }
document.getElementById('__out').textContent='@@B@@'+encodeURIComponent(JSON.stringify(out))+'@@E@@'; }, 500));<\/script>`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mgr24-')), tmp = path.join(dir, 'index.html');
fs.writeFileSync(tmp, '<base href="file:///' + ROOT + '/">' + fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8') + BOOT);
const dom = execFileSync(CH, ['--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files', '--virtual-time-budget=300000', '--dump-dom', 'file:///' + tmp.split(String.fromCharCode(92)).join('/')], { maxBuffer: 1 << 30, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
fs.rmSync(dir, { recursive: true, force: true });
const mm = dom.match(/@@B@@([^@<]*)@@E@@/);
if (!mm) { console.log('FAIL проба не дала вывода'); process.exit(2); }
const out = JSON.parse(decodeURIComponent(mm[1]));
if (out.fails.length) { console.log(['FAIL ' + JSON.stringify(out.notes)].concat(out.fails).join(String.fromCharCode(10))); process.exit(1); }
console.log('OK менеджер, этап 24 ' + JSON.stringify(out.notes));
