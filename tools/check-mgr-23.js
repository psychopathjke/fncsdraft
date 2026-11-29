// Менеджер: профиль и навыки, рекорды, сравнение, торг и доля с перепродажи, обмен, аренда с выкупом,
// предконтракт, разбор соперника, перенос из карьеры игрока.
//   node tools/check-mgr-23.js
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
  step('профиль', ()=>{
    const me=mgrMe();
    check('у менеджера есть контракт и репутация', me.until===MGR.year+1 && mgrMeRep()>0, JSON.stringify(me));
    MGR_SUB.tables='me'; const html=mgrTabBody('tables');
    check('вкладка профиля рисуется', html.includes('mgMeName') && (html.match(/mgrSkillBuy/g)||[]).length===MGR_SKILLS.length);
    me.money=0; mgrSkillBuy('neg'); check('без денег навык не берётся', mgrSkill('neg')===0);
    me.money=MGR_SKILL_COST[0]; mgrSkillBuy('neg'); check('навык куплен за личные деньги', mgrSkill('neg')===1 && me.money===0, me.money);
    const w=mgrMeWage(); mgrMeMonth('2024-03'); mgrMeMonth('2024-03');
    check('зарплата приходит раз в месяц', me.money===w && w>0, me.money+' '+w);
    const rk=mgrMgrRank(); check('менеджер стоит в общем списке', rk.at>=1 && rk.rows.some(r=>r.you), JSON.stringify(rk.at));
    const rep=mgrMeRep(); mgrMeSeason(true, true, false); check('выполненные цели поднимают репутацию', mgrMeRep()>rep, rep+' '+mgrMeRep());
    const rep2=mgrMeRep(); mgrMeSeason(false, false, true); check('итог сезона считается один раз', mgrMeRep()===rep2);
    out.notes.me={wage:w, rep:mgrMeRep(), rank:rk.at+'/'+rk.rows.length};
  });
  step('рекорды', ()=>{
    const h=mgrAll()[0];
    MGR.log.unshift({day:CAREER.career.day, kind:'sign', name:'ProbeBuy', sum:7500});
    MGR.log.unshift({day:CAREER.career.day, kind:'night', name:'Probe Cup', year:MGR.year, teams:[{place:3, of:50, prize:1200, kills:{[h]:7}}]});
    mgrRecTick(); mgrRecTick();
    const r=MGR.rec, a=MGR.apps[hKey(h)];
    check('рекорд покупки', r.buy && r.buy.sum===7500, JSON.stringify(r.buy));
    check('рекорд киллов и места', r.kills && r.kills.n===7 && r.place && r.place.p===3 && r.prize.sum===1200, JSON.stringify(r));
    check('вечер считается один раз', a && a.n===1 && a.k===7, JSON.stringify(a));
    check('рекорды на вкладке трофеев', mgrRecordsHTML().includes('ProbeBuy') && mgrRecordsHTML().includes('Probe Cup'));
    a.k=200; check('легенда клуба попадает в список', mgrLegends().some(x=>hKey(x.h)===hKey(h)) && mgrRecordsHTML().includes(mgrT23().legH));
  });
  step('сравнение', ()=>{
    const a=mgrAll()[0], b=foreign()[0].handle;
    mgrCmp(a); check('первый выбран', MGR_CMP.length===1);
    mgrCmp(b);
    const box=document.querySelector('.mg-modal');
    check('окно сравнения открыто', !!box && box.querySelectorAll('.mgc-row').length>=7 && box.textContent.includes(a) && box.textContent.includes(b), box ? box.querySelectorAll('.mgc-row').length : 'нет');
    check('выбор сброшен', MGR_CMP.length===0);
    closeModals();
    check('кнопка сравнения на рынке', mgrMarketHTML().includes('mgrCmp('));
  });
  step('торг и перепродажа', ()=>{
    const h=mgrAll()[0];
    let up=0, walk=0;
    for(let i=0; i<40; i++){ const id='oT'+i; MGR.inbox.unshift({id:id, day:CAREER.career.day, kind:'offer', h:h, from:'Probe Club', sum:1000, text:'x'});
      if(i===0) check('у предложения есть торг и доля', mgrInboxHTML().includes("mgrOfferMore('oT0')") && mgrInboxHTML().includes("mgrOfferSellOn('oT0')"));
      mgrOfferMore(id); const m=MGR.inbox.find(x=>x.id===id);
      if(m.hag && m.sum>1000 && !m.done) up++; else if(m.done==='expired') walk++;
      if(i===0 && m.hag){ const s=m.sum; mgrOfferMore(id); check('торговаться можно один раз', m.sum===s); }
      m.done='expired'; }
    check('торг то поднимает сумму, то срывает сделку', up>0 && walk>0 && up+walk===40, up+' '+walk);
    out.notes.haggle={up:up, walk:walk};
    const n0=mgrOwned().length, cash=MGR.club.cash;
    MGR.inbox.unshift({id:'oS', day:CAREER.career.day, kind:'offer', h:h, from:'Probe Club', sum:10000, text:'x'});
    mgrOfferSellOn('oS');
    check('продан за 85% сразу', MGR.club.cash===cash+8500 && mgrOwned().length===n0-1, MGR.club.cash-cash);
    check('доля с перепродажи записана', (MGR.sellOn||[]).length===1 && MGR.sellOn[0].pct===MGR_SELLON_PCT);
    MGR.sellOn[0].year=MGR.year-1;
    const c1=MGR.club.cash; let d=CAREER.career.day;
    for(let i=0; i<400 && MGR.sellOn.length; i++){ d=ccAddDays(d, 7); mgrSellOnWeek(d); }
    check('доля выплачена при перепродаже', !MGR.sellOn.length && MGR.club.cash>c1 && MGR.inbox.some(m=>String(m.id).indexOf('so')===0), MGR.club.cash-c1);
  });
  step('обмен', ()=>{
    fresh();
    const c=foreign().find(x=>mgrBuyout(x)>0); check('есть кого купить у клуба', !!c); if(!c) return;
    const org=mgrOrgOf(c), n0=mgrOwned().length;
    mgrNegotiate(c.handle, false);
    check('переговоры с клубом открыты', MGR_NEG && MGR_NEG.step==='club');
    const box=document.getElementById('mgNeg');
    check('в окне есть обмен и аренда', !!box && box.querySelectorAll('[data-sw]').length>0 && !!box.querySelector('[data-act="loan"]'));
    const sw=mgrSwapList()[0]; mgrNegSwapPick(sw.h);
    check('игрок в обмен снижает доплату', MGR_NEG.swap===sw.h && MGR_NEG.swapVal===sw.v && Number(document.getElementById('mgNegBuy').value)===mgrNegBuyDefault(MGR_NEG));
    const cashPart=Math.max(0, MGR_NEG.buyAsk-sw.v), cash=MGR.club.cash;
    document.getElementById('mgNegBuy').value=cashPart; mgrNegOffer();
    check('клуб согласен на деньги плюс игрока', MGR_NEG && MGR_NEG.step==='player' && MGR_NEG.buyDeal===cashPart, MGR_NEG && MGR_NEG.step);
    document.getElementById('mgNegWage').value=MGR_NEG.wageAsk*2; mgrNegOffer();
    check('новичок в клубе', mgrOwned().some(x=>hKey(x)===hKey(c.handle)));
    check('отданный игрок ушёл в тот клуб', !mgrOwned().some(x=>hKey(x)===hKey(sw.h)) && MGR.moves[hKey(sw.h)]===org, JSON.stringify(MGR.moves[hKey(sw.h)]));
    check('из кассы ушла только доплата', MGR.club.cash===cash-cashPart, cash-MGR.club.cash+' '+cashPart);
    closeModals();
  });
  step('аренда с выкупом', ()=>{
    fresh();
    const cs=foreign().filter(x=>mgrBuyout(x)>0), c=cs[0], c2=cs[1]; if(!c || !c2){ check('есть кого арендовать', false); return; }
    mgrNegotiate(c.handle, false);
    const fee=mgrLoanFee(MGR_NEG), price=mgrLoanPrice(MGR_NEG), cash=MGR.club.cash, org=mgrOrgOf(c);
    mgrLoanIn();
    const l=mgrLoanInOf(c.handle);
    check('игрок пришёл в аренду', mgrOwned().some(x=>hKey(x)===hKey(c.handle)) && l && l.price===price && l.club===org, JSON.stringify(l));
    check('заплачена только плата за аренду', MGR.club.cash===cash-fee && fee>0, cash-MGR.club.cash);
    check('арендованного не продлевают и не продают', mgrNoRenew(c.handle) && mgrSaleHTML(c.handle)==='' && !mgrRenewHTML().includes(c.handle));
    mgrSheetOpen(c.handle);
    check('в карточке есть выкуп', !!document.querySelector('#mgSheet button[onclick*="mgrLoanBuy"]'));
    mgrSheetClose();
    mgrNegotiate(c2.handle, false); mgrLoanIn();
    const p2=mgrLoanInOf(c2.handle).price, cash2=MGR.club.cash; mgrLoanBuy(c2.handle);
    check('выкупленный остаётся с контрактом', !mgrLoanInOf(c2.handle) && mgrUntil(c2.handle)===MGR.year+2 && MGR.club.cash===cash2-p2);
    mgrSeasonEnd23();
    check('после сезона арендованный вернулся в свой клуб', !mgrOwned().some(x=>hKey(x)===hKey(c.handle)) && MGR.moves[hKey(c.handle)]===org);
    check('выкупленный остался', mgrOwned().some(x=>hKey(x)===hKey(c2.handle)));
    closeModals();
  });
  step('предконтракт', ()=>{
    fresh();
    const c=foreign().find(x=>mgrExpiring(x)); check('у кого-то из чужих контракт кончается', !!c); if(!c) return;
    out.notes.expiring=foreign().filter(x=>mgrExpiring(x)).length+'/'+foreign().length;
    check('в первой половине сезона предконтракт закрыт', !mgrPreOpen());
    mgrPreSign(c.handle); check('и не открывается', !MGR_NEG);
    CAREER.career.day=ccAddDays(ccYearTo(), -20);
    check('во второй половине открыт', mgrPreOpen());
    MGR_MKT.q=''; check('на рынке есть отметка или кнопка', /mgrPreSign|mgc-tag/.test(mgrMktExtraHTML(c)));
    const cash=MGR.club.cash; mgrPreSign(c.handle);
    check('переговоры сразу с игроком', MGR_NEG && MGR_NEG.pre && MGR_NEG.step==='player');
    document.getElementById('mgNegWage').value=MGR_NEG.wageAsk*2; mgrNegOffer();
    check('предконтракт подписан, игрок ещё не в клубе', (MGR.pre||[]).length===1 && !mgrOwned().some(x=>hKey(x)===hKey(c.handle)) && MGR.club.cash===cash);
    mgrPreSign(c.handle); check('второй раз не подписать', !MGR_NEG && MGR.pre.length===1);
    MGR.pre[0].year=MGR.year-1; mgrPreArrive();
    check('в новом сезоне игрок пришёл бесплатно', mgrOwned().some(x=>hKey(x)===hKey(c.handle)) && !MGR.pre.length && MGR.club.cash===cash);
    const hs=mgrAll().filter(h=>hKey(h)!==hKey(c.handle)), a=hs[0], b=hs[1];
    MGR.contracts[hKey(a)].until=MGR.year; MGR.contracts[hKey(b)].until=MGR.year;
    let d=CAREER.career.day; mgrPreWeek(d);
    const ma=MGR.inbox.find(m=>m.kind==='renewnow' && hKey(m.h)===hKey(a)), mb=MGR.inbox.find(m=>m.kind==='renewnow' && hKey(m.h)===hKey(b));
    check('про истекающие контракты приходит письмо', !!ma && !!mb);
    if(ma){ mgrInboxDo(ma.id, true); check('продлил сразу', mgrUntil(a)===MGR.year+2 && ma.done==='yes', mgrUntil(a)+' '+ma.done); }
    if(mb) mgrInboxDo(mb.id, false);
    for(let i=0; i<300 && !mgrPreOutOf(b); i++){ d=ccAddDays(d, 7); mgrPreWeek(d); }
    const po=mgrPreOutOf(b);
    check('непродлённого уводят предконтрактом', !!po && mgrNoRenew(b) && !mgrRenewHTML().includes('data-id="'+b+'"'));
    check('продлённого не трогают', !mgrPreOutOf(a));
    mgrSeasonEnd23();
    check('после сезона он ушёл в тот клуб', !!po && !mgrOwned().some(x=>hKey(x)===hKey(b)) && MGR.moves[hKey(b)]===po.club);
    closeModals();
  });
  step('разбор соперника', ()=>{
    fresh();
    const pool=foreign(), mk=(c, p)=>({pow:p, squad:[c], name:c.handle});
    const mine={pow:80, squad:[], name:'Mine', mgrId:'x'};
    const field=[mine].concat(pool.slice(0, 8).map((c,i)=>mk(c, 95-i)));
    let html=''; try{ html=mgrReportMore(field, [mine], field.slice(1, 6)); }catch(e){ html='ERR '+e; }
    check('разбор называет место по силе', html.indexOf('mg-tips')>=0 && html.indexOf('ERR')<0 && /9/.test(html), html.slice(0, 200));
    check('и стиль менеджеров соперников', html.includes(mgrT23().repStyles) || !Object.keys(MGR.rivals||{}).length, html.slice(0, 300));
  });
  step('перенос из карьеры', ()=>{
    window.MGR_FROM_CAREER={name:'ProbeNick', rep:55, earned:120000, majors:2, money:3000};
    fresh();
    const me=mgrMe();
    check('имя и репутация приехали из карьеры игрока', me.name==='ProbeNick' && mgrMeRep()===55 && me.money===3000 && me.from && me.from.majors===2, JSON.stringify(me));
    check('перенос использован один раз', !window.MGR_FROM_CAREER);
    check('профиль говорит, откуда менеджер', mgrMeHTML().includes('ProbeNick'));
    CAREER_BAK=typeof CAREER!=='undefined' ? CAREER : null;
    check('карьера отдаёт перенос', typeof ccCoachCarry==='function');
  });
  step('строки', ()=>{
    const D=LANG; LANG='ru'; const ru=mgrT23(); LANG='en'; const en=mgrT23(); LANG=D;
    const miss=Object.keys(ru).filter(k=>en[k]==null).concat(Object.keys(en).filter(k=>ru[k]==null));
    check('русские и английские строки совпадают по ключам', !miss.length, miss.join(' '));
    const dash=Object.keys(ru).filter(k=>{ const v=ru[k]; let s=''; try{ s=typeof v==='function' ? String(v('a','b','c','d')) : JSON.stringify(v); }catch(e){} return s.indexOf('\\u2014')>=0; });
    check('без длинных тире', !dash.length, dash.join(' '));
  });
}catch(e){ out.fails.push(String(e.stack||e)); }
document.getElementById('__out').textContent='@@B@@'+encodeURIComponent(JSON.stringify(out))+'@@E@@'; }, 500));<\/script>`;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mgr23-')), tmp = path.join(dir, 'index.html');
fs.writeFileSync(tmp, '<base href="file:///' + ROOT + '/">' + fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8') + BOOT);
const dom = execFileSync(CH, ['--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files', '--virtual-time-budget=300000', '--dump-dom', 'file:///' + tmp.split(String.fromCharCode(92)).join('/')], { maxBuffer: 1 << 30, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
fs.rmSync(dir, { recursive: true, force: true });
const mm = dom.match(/@@B@@([^@<]*)@@E@@/);
if (!mm) { console.log('FAIL проба не дала вывода'); process.exit(2); }
const out = JSON.parse(decodeURIComponent(mm[1]));
if (out.fails.length) { console.log(['FAIL ' + JSON.stringify(out.notes)].concat(out.fails).join(String.fromCharCode(10))); process.exit(1); }
console.log('OK менеджер, этап 23 ' + JSON.stringify(out.notes));
