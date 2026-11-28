// Действия на точке (ccAskSite) и мид граунд в концовке — страница Notion
// «simulation», 7 сентября 2026.
//
// Проверяется:
//   * редкость из сундука падает по таблице CC_CHEST_RARITY (5000 бросков, ±3 п.п.);
//   * пак из сундуков — два ствола РАЗНЫХ классов, не больше двух хилок, мувмент
//     отдельно; цена пака в силе в пределах [-5, 6], у полного пака без редкости — 0;
//   * первая остановка игры стоит на первой зоне и зовёт ccAskSite;
//   * своя точка без чужих: вопроса нет, пак из ccSiteChests(коробка) сундуков (по луту коробки), лут записан;
//   * чужие на точке: вопрос с двумя ходами, «уйти» — по умолчанию; уход
//     переносит отряд на свободную коробку и даёт пак из половины её сундуков (CC_CHESTS_LEAVE_SHARE);
//   * «файтить» с подменённой монеткой: победа выбивает соперника (droppedOut),
//     поражение выбивает нас;
//   * шанс стычки: лучший первый сундук поднимает его, потолок 0.8;
//   * концовка: ход «мид граунд» в списке между высотой и низом, строки в 5 языках.
//
//   node tools/check-career-site.js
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
window.__errs = [];
window.addEventListener('error', function(e){ window.__errs.push(String(e.message) + ' @' + e.lineno); });
<\/script>`;

const BOOT = `
<pre id="__out" style="display:none"></pre>
<script>
(async function(){
  const out = {steps: [], errs: null, fail: null};
  // Шаги сбрасываются в документ по мере прохождения: зависшее ожидание оставляет
  // хотя бы список пройденного, а не «проба не дала вывода».
  const flush = () => { document.getElementById('__out').textContent = 'BEG'+'IN' + encodeURIComponent(JSON.stringify(Object.assign({}, out, {errs: window.__errs, partial: true}))) + 'E'+'ND'; };
  out.steps.push = function(s){ Array.prototype.push.call(this, s); flush(); return this.length; };
  const fail = m => { out.fail = m; throw new Error(m); };
  try{
    localStorage.setItem('fncsdraft_career', JSON.stringify({
      v:1, player:{nick:'Lander', age:20, source:'rookie', country:'de', countryPing:15,
        closeRangeEdge:6, region:'EU', ovr:92, role:'roleIGL', attrs:null, ageEdge:4},
      career:{season:1, day:'2026-02-02', division:1, earnings:0, balance:500, reach:0,
              tokens:[], log:[], news:[]},
      partner:null}));
    careerEntry();
    squadSize=2; CARD_MODE=true; useLandingSet(careerBrSet());
    skipAnimation=true;

    // ---- редкость из сундука ---------------------------------------------------
    const cnt={}; const N=5000;
    for(let i=0;i<N;i++){ const r=ccChestRarity(Math.random); cnt[r]=(cnt[r]||0)+1; }
    Object.keys(CC_CHEST_RARITY).forEach(k=>{
      const got=(cnt[k]||0)/N, want=CC_CHEST_RARITY[k];
      if(Math.abs(got-want)>0.03) fail('rarity '+k+': '+got.toFixed(3)+' vs table '+want);
    });
    out.steps.push('chest rarity over '+N+' rolls: '+Object.keys(cnt).map(k=>k+' '+(cnt[k]/N*100).toFixed(1)+'%').join(', '));
    // ---- класс ствола из сундука (таблица классов, перенормированная на пул) ------
    for(const set of ['m2','m1']){
      const have={}; CC_LOOT_BY_SET[set].weapons.forEach(w=>{ have[w.icon]=1; });
      const keys=Object.keys(CC_CHEST_CLASS).filter(k=>have[k]);
      const tot=keys.reduce((a,k)=>a+CC_CHEST_CLASS[k],0);
      const cc={}; for(let i=0;i<N;i++){ const r=ccChestRoll(Math.random, set); cc[r.weapon.icon]=(cc[r.weapon.icon]||0)+1; }
      keys.forEach(k=>{ const got=(cc[k]||0)/N, want=CC_CHEST_CLASS[k]/tot; if(Math.abs(got-want)>0.03) fail(set+' class '+k+': '+got.toFixed(3)+' vs '+want.toFixed(3)); });
      Object.keys(cc).forEach(k=>{ if(!CC_CHEST_CLASS[k]) fail(set+': chest gave a gun of unknown class '+k); });
      let same=0; for(let i=0;i<300;i++){ const p=ccChestPack(Math.random, set, CC_CHESTS_POI); if(p.weapons.length===2 && p.weapons[0].icon===p.weapons[1].icon) same++; }
      if(same>30) fail(set+': two weapons of one class in '+same+' of 300 packs');
      out.steps.push(set+' chest class over '+N+' rolls: '+keys.map(k=>k+' '+((cc[k]||0)/N*100).toFixed(1)+'%').join(', ')+'; one-class packs '+same+'/300');
    }

    // ---- пак из сундуков -------------------------------------------------------
    for(let i=0;i<200;i++){
      const p=ccChestPack(Math.random, ccLootSet(), CC_CHESTS_POI);
      // ПЯТЬ СЛОТОВ, И В НИХ АВТОМАТ С ДРОБОВИКОМ (его слово 10.09) — см. ccPackFloor:
      // третий ствол в паке законен, когда мувмента нет, а хилок уже две.
      const slots=p.weapons.length+p.heals.length+(p.move?1:0);
      if(slots!==5) fail('pack is not five slots ('+slots+'): '+JSON.stringify(p));
      if(p.weapons.length>3 || p.heals.length>2) fail('pack overflows: '+JSON.stringify(p));
      if(!p.weapons.some(w=>w.icon==='rifle') || !p.weapons.some(w=>w.icon==='shotgun'))
        fail('pack without a rifle and a shotgun: '+JSON.stringify(p.weapons));
      if(p.move && CC_MOVE_ITEMS.indexOf(p.move.name)<0) fail('move slot holds a heal: '+p.move.name);
      if(p.heals.some(h=>CC_MOVE_ITEMS.indexOf(h.name)>=0)) fail('heal slot holds a movement item');
      if(p.heals.some(h=>CC_CHEST_NOT_HEAL.indexOf(h.name)>=0)) fail('heal slot holds a key or a rod: '+p.heals.map(h=>h.name).join(', '));
      const v=ccPackPow(p); if(v<-5 || v>6) fail('pack power out of range: '+v);
    }
    let sameClass=0; for(let i=0;i<300;i++){ const p=ccChestPack(Math.random, ccLootSet(), CC_CHESTS_POI); if(p.weapons.length===2 && p.weapons[0].icon===p.weapons[1].icon) sameClass++; }
    if(sameClass>30) fail('two weapons of one class in '+sameClass+' of 300 packs');
    // ---- пара «автомат + дробовик», когда оба выпали -------------------------------
    const pair=ccPackFrom([{name:'S',icon:'smg',rarity:'legendary'},{name:'P',icon:'pistol',rarity:'epic'},{name:'R',icon:'rifle',rarity:'uncommon'},{name:'G',icon:'shotgun',rarity:'rare'}], []);
    if(pair.weapons.map(w=>w.icon).sort().join('+')!=='rifle+shotgun') fail('pack is not rifle+shotgun when both dropped: '+pair.weapons.map(w=>w.name).join(','));
    if(pair.weapons[0].name!=='G') fail('the better gun of the pair is not first: '+pair.weapons.map(w=>w.name).join(','));
    const noShot=ccPackFrom([{name:'S',icon:'smg',rarity:'legendary'},{name:'R',icon:'rifle',rarity:'uncommon'},{name:'P',icon:'pistol',rarity:'epic'}], []);
    if(noShot.weapons.map(w=>w.name).join(',')!=='S,R') fail('without a shotgun the rifle plus the best other class was expected, got '+noShot.weapons.map(w=>w.name).join(','));
    out.steps.push('pack pairs the rifle with the shotgun when both dropped, else the best of another class');
    // ---- две хилки — разные (7.09: в паке было «Medkit · Medkit») -------------------
    // Два слота хилок — РАЗНЫЕ названия, и каждое стаком (8.09: «3 биги, 6 миников»).
    const twoSame=ccPackFrom([], [{name:'Med Kit',rarity:'rare'},{name:'Med Kit',rarity:'uncommon'},{name:'Shield Fish',rarity:'uncommon'}]);
    if(twoSame.heals.map(h=>h.name).join(',')!=='Med Kit,Shield Fish') fail('two heals of one name in the pack: '+twoSame.heals.map(h=>h.name).join(','));
    if(twoSame.heals[0].n!==2) fail('two of a kind did not stack: '+JSON.stringify(twoSame.heals));
    const onlyOne=ccPackFrom([], [{name:'Med Kit',rarity:'rare'},{name:'Med Kit',rarity:'uncommon'}]);
    if(onlyOne.heals.length!==1 || onlyOne.heals[0].n!==2) fail('one name twice should be one slot of two: '+JSON.stringify(onlyOne.heals));
    let dup=0; for(let i=0;i<300;i++){ const p=ccChestPack(Math.random, ccLootSet(), CC_CHESTS_POI); if(p.heals.length===2 && p.heals[0].name===p.heals[1].name) dup++; }
    if(dup>0) fail('two slots of the same heal in '+dup+' of 300 packs');
    // Из двадцати четырёх сундуков хилки должны копиться стаком, а не лежать по одной.
    // Считаются только хилки, у которых стак по вики больше одного: в пуле сезона слоты часто занимают штучные (Chug Jug).
    let stacked=0, single=0; for(let i=0;i<200;i++){ const p=ccChestPack(Math.random, ccLootSet(), 24); (p.heals||[]).forEach(h=>{ if(ccHealOf(h).stack>1){ if(h.n>1) stacked++; else single++; } }); }
    if(stacked+single<30 || stacked<single) fail('stackable heals almost never stack: '+stacked+' stacks vs '+single+' singles in 200 packs of 24 chests');
    if(!/×/.test(ccPackLine(ccPackFrom([], [{name:'Med Kit'},{name:'Med Kit'}])))) fail('the stack count is not shown in the pack line');
    out.steps.push('two heal slots, different names, stacked ('+stacked+'/200 packs of 24 chests carry a stack)');
    const plain=ccPackFrom([{name:'A',icon:'rifle',rarity:'uncommon'},{name:'B',icon:'shotgun',rarity:'uncommon'}], [{name:'Minis',rarity:'uncommon'},{name:'Medkit',rarity:'uncommon'},{name:CC_MOVE_ITEMS[0],rarity:'rare'}]);
    if(ccPackPow(plain)!==0) fail('a plain full pack is not worth 0: '+ccPackPow(plain));
    if(ccPackPow({weapons:[],heals:[],move:null})!==-5) fail('an empty pack is not -5');
    out.steps.push('packs: two classes, heals and movement in their slots, power in [-5, 6], plain pack = 0');

    // ---- остановка на первой зоне ----------------------------------------------
    const z1=CC_GAME_STOPS[0];
    if(!z1 || z1.zone!==1 || typeof z1.ask!=='function' || typeof z1.room!=='function') fail('the first stop is not the landing site');
    out.steps.push('the first stop is the landing site');

    // ---- игра: своя точка, чужие на точке ---------------------------------------
    const set=ZONE_SETS[ACTIVE_LANDING_SET]?ACTIVE_LANDING_SET:'m2';
    const ratio=MAP_ASPECT[set].split('/'), aspect=Number(ratio[1])/Number(ratio[0]);
    const me=careerCard();
    const mk=()=>{
      const teams=[careerYouTeam([me]), ...careerCupField(CAREER.career, [me], ccTeams(50), null, false, 0)];
      teams.forEach(t=>{ t._elims=0; t._feed=[]; t._pf=Math.max(1,t.pow); t._pc=t._pf; });
      buildBotLandingAssignment(teams.slice(1)); teams[0].isYou=true;
      const game=ZoneSim.simulateZoneGame(teams, {rng:Math.random, land:ZONE_SETS[set], aspect, record:false, stepwise:true,
        startOf:t=>{ const z=t.landingZone; return z?{x:z.x+z.w/2,y:z.y+z.h/2}:{x:50,y:50}; },
        duel:(a,b,dropping)=>dropping?resolveDropDuel(a,b):resolveDuel(a,b,5)});
      teams[0]._game=game; teams[0]._sq=game.squads.find(s=>s.team===teams[0]);
      return {teams, game, you:teams[0]};
    };
    const realBox=ccChoiceBox; let WANT=null, seen=null, seenHint=null;
    ccChoiceBox=async function(title, hint, options){ seen=options; seenHint=String(hint||''); return options.find(o=>o.id===WANT) || options.find(o=>o.def) || options[0]; };
    skipAnimation=false; careerSimSet(false);
    // Своя точка: коробка, с которой соседей пересадили — в комнате на 50 пустых почти не бывает.
    let g=mk();
    const free=ALL_LANDING_ZONES[0], other=ALL_LANDING_ZONES[1];
    g.teams.slice(1).forEach(t=>{ if(t.landingZone===free) t.landingZone=other; });
    g.you.landingZone=free; g.you._sq.x=free.x+free.w/2; g.you._sq.y=free.y+free.h/2;
    seen=null; const pf0=g.you._pf;
    await ccAskSite(g.you, null);
    // Своя точка — панель с ОДНОЙ кнопкой: сундуки открываются на экране (его слово
    // 7.09 «нет симуляции на локации»); под скипом и в симуляции берётся сама.
    // Три хода (его «добавил 1 выбор, почему-то», 7.09): быстро / забрать (по умолчанию) / обшарить всё,
    // последний — только если на точке есть что обшаривать сверх обычной доли.
    const ownIds=seen ? seen.map(o=>o.id).join(',') : '';
    const wantFull=Math.min(Math.round(ccSiteChests(free)), ccSiteOpen(ccSiteChests(free))*CC_SITE_FULL_MUL)>ccSiteOpen(ccSiteChests(free));
    if(!seen || ownIds!==(wantFull ? 'fast,take,full' : 'fast,take')) fail('a free spot did not show the three moves: '+ownIds);
    if(!seen.find(o=>o.id==='take').def) fail('"grab it and go" is not the default');
    // [(] вместо \\( — внутри шаблонной строки BOOT обратная косая съедается и регэксп ломает весь скрипт.
    if(!/[(]/.test(seen.find(o=>o.id==='take').note)) fail('the chest panel does not list the loot with rarities: '+seen.find(o=>o.id==='take').note);
    // Сундуков на точке — сколько стоит в коробке (ccSiteChests), открываем ccSiteOpen из них.
    const wantOwn=ccSiteOpen(ccSiteChests(free));
    if(!g.you._loot || g.you._loot.chests!==wantOwn) fail('own spot: loot is '+JSON.stringify(g.you._loot)+', box wants '+wantOwn);
    if(g.you._pf-pf0!==ccPackPow(g.you._loot)) fail('own spot: power did not move by the pack value');
    if(seenHint==null) fail('the chest panel came without a hint');
    if(ccSiteReal(free) && seenHint.indexOf(String(ccSiteChests(free)))<0) fail('the hint does not name the real chest count '+ccSiteChests(free)+': '+seenHint);
    out.steps.push('own spot: three moves ('+ownIds+'), '+ccSiteChests(free)+' chests in the box ('+(ccSiteReal(free)?'counted':'by loot '+free.loot)+'), "grab" opens '+wantOwn+', pack '+ccPackLine(g.you._loot)+' worth '+ccPackPow(g.you._loot));
    // «Схватить и ехать»: треть сундуков, +CC_MATS_ZONE ресов; «обшарить всё»: до двух долей, −CC_MATS_ZONE.
    const ownAs=async (want)=>{ const gg=mk(); gg.teams.slice(1).forEach(t=>{ if(t.landingZone===free) t.landingZone=other; });
      gg.you.landingZone=free; gg.you._sq.x=free.x+free.w/2; gg.you._sq.y=free.y+free.h/2; gg.you._mats=CC_MATS_START;
      seen=null; WANT=want; await ccAskSite(gg.you, null); WANT=null; return gg.you; };
    const fastYou=await ownAs('fast');
    const nFast=Math.max(1, Math.round(wantOwn*CC_SITE_FAST_SHARE));
    if(!fastYou._loot || fastYou._loot.chests!==nFast) fail('"grab the first": opened '+(fastYou._loot&&fastYou._loot.chests)+' chests, wanted '+nFast);
    if(fastYou._mats!==Math.min(CC_MATS_FULL, CC_MATS_START+CC_MATS_ZONE)) fail('"grab the first" did not add a circle of mats: '+fastYou._mats);
    if(wantFull){
      const fullYou=await ownAs('full');
      const nFull=Math.min(Math.round(ccSiteChests(free)), wantOwn*CC_SITE_FULL_MUL);
      if(!fullYou._loot || fullYou._loot.chests!==nFull) fail('"loot everything": opened '+(fullYou._loot&&fullYou._loot.chests)+' chests, wanted '+nFull);
      if(fullYou._mats!==Math.max(0, CC_MATS_START-CC_MATS_ZONE)) fail('"loot everything" did not cost a circle of mats: '+fullYou._mats);
      out.steps.push('own spot moves: fast '+nFast+' chests +'+CC_MATS_ZONE+' mats · grab '+wantOwn+' · everything '+nFull+' chests −'+CC_MATS_ZONE+' mats');
    } else out.steps.push('own spot moves: fast '+nFast+' chests +'+CC_MATS_ZONE+' mats · grab '+wantOwn+' (nothing more to loot here)');
    // Плавность: сундуков по коробкам острова больше двух разных значений, богатая коробка ≥ бедной.
    const perBox=ALL_LANDING_ZONES.map(z=>ccSiteChests(z));
    const distinct=[...new Set(perBox)];
    if(distinct.length<3) fail('chests per box are not graded by loot: '+distinct.join(','));
    const rich=ALL_LANDING_ZONES.slice().sort((a,b)=>(b.loot||0)-(a.loot||0));
    if(!ccSiteReal(rich[0]) && ccSiteChests(rich[0])<ccSiteChests(rich[rich.length-1])) fail('the richest box has fewer chests than the poorest');
    if(!ccSiteReal(rich[0]) && (Math.min(...perBox)<CC_CHESTS_MIN || Math.max(...perBox)>CC_CHESTS_MAX)) fail('chests per box leave the '+CC_CHESTS_MIN+'..'+CC_CHESTS_MAX+' band: '+distinct.join(','));
    out.steps.push('chests per box on '+set+': '+distinct.sort((a,b)=>a-b).join('/')+(ccSiteReal(rich[0])?' (counted chests)':' (by loot, median box '+CC_CHESTS_POI+')'));
    // ---- каждый остров несёт счёт сундуков (s42 — точки fortnite.gg, 2025 — вики,
    //      m1/m2 — Kinch), коробка отдаёт его как есть; открываем не больше 12 на игрока ---
    {
      const prevSet=ACTIVE_LANDING_SET;
      for(const key of ['s42','s42solo','m2','m1','t1','t2','t3']){
        useLandingSet(key);
        const zs=ALL_LANDING_ZONES;
        if(!zs.length || !zs.every(ccSiteReal)) fail(key+': not every box carries a counted chest number');
        // Сундук спавнится не всегда (вики: 50 % с v14.00, 40 % с v28.00): места коробки × доля на дату острова.
        zs.forEach(z=>{ const src=ccLrSrc(key), g=src && src.g ? Math.min(z.chests, ccLrCount(src.g, z)) : 0, want=Math.max(0, Math.round(g+(z.chests-g)*ccChestSpawnRate())); if(ccSiteChests(z)!==want) fail(key+': box says '+z.chests+' places, spawn '+ccChestSpawnRate()+' -> '+want+' but ccSiteChests gives '+ccSiteChests(z)); });
        if(key==='s42' && ccChestSpawnRate()!==0.4) fail('s42 (2025-26): chest spawn should be 40%, got '+ccChestSpawnRate());
        const maxBox=Math.max(...zs.map(z=>z.chests));
        if(maxBox<20) fail(key+': the richest box has only '+maxBox+' chests — that is not a counted island');
        if(ccSiteOpen(maxBox)!==Math.min(maxBox, CC_CHESTS_OPEN_PER_PLAYER*squadSize)) fail(key+': ccSiteOpen('+maxBox+') = '+ccSiteOpen(maxBox));
        if(ccSiteOpen(0)!==1) fail(key+': an empty box should still open one (floor loot), got '+ccSiteOpen(0));
        out.steps.push(key+': counted chests per box '+Math.min(...zs.map(z=>z.chests))+'..'+maxBox+', a duo opens at most '+ccSiteOpen(maxBox));
      }
      // «Показать сундуки»: бирка на коробке, кнопка и строки в пяти языках.
      useLandingSet('s42');
      const rich=ALL_LANDING_ZONES.slice().sort((a,b)=>b.chests-a.chests)[0];
      if(ccChestBadgeHTML(rich).indexOf('land-zone-chests')<0 || ccChestBadgeHTML(rich).indexOf(String(rich.chests))<0) fail('no chest badge for a counted box: '+ccChestBadgeHTML(rich));
      const host=document.createElement('div'); ccChestBadge(host, rich);
      if(!host.querySelector('.land-zone-chests')) fail('ccChestBadge did not append a badge');
      if(ccChestToggleHTML().indexOf('cc-chests-btn')<0) fail('no chest toggle button');
      // Карта своих меток рисует ZONE_SETS напрямую — бирка идёт по ключу сетки и индексу.
      for(const key of ['s42','s42solo','m2','t1']){
        const idx=ZONE_STATS[key].findIndex(s=>(s.chests!=null?s.chests:s.loot)>0);
        if(ccChestBadgeHTMLAt(key, idx).indexOf('land-zone-chests')<0) fail(key+': no badge by grid key for box '+idx);
      }
      const wasOpen=CC_SPOT_OPEN; CC_SPOT_OPEN=true;
      const spotTile=careerSpotTileHTML(); CC_SPOT_OPEN=wasOpen;
      if(spotTile.indexOf('cc-chests-btn')<0) fail('the open career spot map has no chest button');
      if(spotTile.indexOf('land-zone-chests')<0) fail('the open career spot map carries no chest badges');
      const wasOn=CC_CHESTS_ON; ccChestsToggle();
      if(document.body.classList.contains('cc-chests-on')!==!wasOn) fail('the chest toggle did not flip the body class');
      ccChestsToggle();
      for(const lang of ['ru','en','fr','it','pt']){ const prev=LANG; LANG=lang; const T=L(); LANG=prev;
        if(!T.landingChestsShow || !T.landingChestsHide || typeof T.landingChestsN!=='function') fail(lang+': chest map strings missing'); }
      out.steps.push('the map can show chests: a badge per counted box, a toggle button, strings in five languages');
      useLandingSet(prevSet);
    }

    // Чужие на точке: садимся на коробку соседа.
    // Стычка идёт с сильнейшим на коробке (ccAskSite) — сосед должен им быть, иначе дерётся другой
    // (с формой/химией ботов, ccBotEdge 21.10, сильнее бывает второй на той же коробке).
    const contested=()=>{ const gg=mk(); const rival=gg.teams[1];
      const top=Math.max(...gg.teams.slice(1).filter(t=>t.landingZone===rival.landingZone).map(t=>t._pc||t.pow||0));
      rival._pc=top+1; gg.you.landingZone=rival.landingZone;
      gg.you._sq.x=gg.you._sq.x; return {gg, rival}; };
    let c=contested(); seen=null; WANT='leave';
    await ccAskSite(c.gg.you, null);
    if(!seen || seen.map(o=>o.id).join(',')!=='leave,fight') fail('contested menu is '+(seen&&seen.map(o=>o.id).join(',')));
    if(!seen[0].def) fail('leaving is not the default');
    if(c.gg.you.landingZone===c.rival.landingZone) fail('leaving did not move the squad off the box');
    // Доля соседней коробки — после потолка открытия (16.09): уход и правда беднее.
    const leaveN=Math.max(1, Math.round(ccSiteOpen(ccSiteChests(c.gg.you.landingZone))*CC_CHESTS_LEAVE_SHARE));
    if(!c.gg.you._loot || c.gg.you._loot.chests!==leaveN) fail('leaving: loot is '+JSON.stringify(c.gg.you._loot)+', the free box wants '+leaveN);
    if(!c.gg.game.squads.find(s=>s.team===c.rival).alive) fail('leaving killed the rival');
    out.steps.push('contested, leave: menu leave,fight (leave default), moved to a free box, '+leaveN+' chests (half of that box)');

    // Файт — монетка подменена: сначала победа, потом поражение.
    const realRnd=Math.random;
    c=contested(); WANT='fight';
    Math.random=()=>0.01;          // и редкость, и монетка: всё «повезло»
    try{ await ccAskSite(c.gg.you, null); } finally { Math.random=realRnd; }
    const rs=c.gg.game.squads.find(s=>s.team===c.rival), ys=c.gg.game.squads.find(s=>s.team===c.gg.you);
    if(rs.alive || !rs.droppedOut || !ys.alive) fail('won fight: rival alive='+rs.alive+' droppedOut='+rs.droppedOut+' you alive='+ys.alive);
    if(!c.gg.you._loot || c.gg.you._loot.chests!==ccSiteOpen(ccSiteChests(c.rival.landingZone))) fail('won fight: loot is '+JSON.stringify(c.gg.you._loot)+', box wants '+ccSiteOpen(ccSiteChests(c.rival.landingZone)));
    c=contested(); WANT='fight';
    Math.random=()=>0.99;
    try{ await ccAskSite(c.gg.you, null); } finally { Math.random=realRnd; }
    const rs2=c.gg.game.squads.find(s=>s.team===c.rival), ys2=c.gg.game.squads.find(s=>s.team===c.gg.you);
    if(ys2.alive || !ys2.droppedOut || !rs2.alive) fail('lost fight: you alive='+ys2.alive+' droppedOut='+ys2.droppedOut+' rival alive='+rs2.alive);
    out.steps.push('contested, fight: won — rival eliminated off spawn and all chests ours; lost — we are out');

    // Шанс: лучший первый сундук поднимает его; потолок 0.8.
    const a={_pc:90}, b={_pc:90};
    const even=ccSiteOdds(a,b,0,0), up=ccSiteOdds(a,b,7,0), down=ccSiteOdds(a,b,0,7);
    if(!(Math.abs(even-0.5)<1e-9 && up>even && down<even && up-even>0.1)) fail('odds: even '+even+' up '+up+' down '+down);
    if(ccSiteOdds({_pc:200},{_pc:50},7,0)>0.8+1e-9) fail('odds exceed the cap');
    out.steps.push('odds: even 50%, better first chest +'+Math.round((up-even)*100)+' pp, cap 80%');
    ccChoiceBox=realBox;

    // ---- мид граунд --------------------------------------------------------------
    const ids=CC_LATE_MOVES.map(m=>m.id);
    if(ids.indexOf('mid')<0 || ids.indexOf('mid')<ids.indexOf('hg') || ids.indexOf('mid')>ids.indexOf('lg')) fail('mid ground is not between the high ground and the low: '+ids.join(','));
    const mid=ccLateMove('mid');
    if(!(mid.odds===CC_MID_ODDS && mid.pow===CC_MID_POW && mid.fail===CC_MID_FAIL)) fail('mid ground numbers: '+JSON.stringify(mid));
    if(!CC_CHOICE_ICON[CC_LATE_ICON.mid]) fail('mid ground has no picture');
    ['ru','en','fr','it','pt'].forEach(l=>{ LANG=l; CC_L_CACHE={}; const D=L();
      if(typeof D.ccLateMid!=='string' || typeof D.ccLateMidNote!=='function' || !/65/.test(D.ccLateMidNote(6,4,65))) fail(l+': mid ground strings');
      if(typeof D.ccSiteTitle!=='function' || typeof D.ccSiteFightNote!=='function' || typeof D.ccSiteOwn!=='function' || typeof D.ccSiteLeft!=='function') fail(l+': landing site strings'); });
    out.steps.push('mid ground: in the list between hg and lg, 65% / +6 / -4, picture and five languages');
  } catch(e){ if(!out.fail) out.fail = String(e && e.message || e); }
  out.errs = window.__errs;
  document.getElementById('__out').textContent = 'BEG'+'IN' + encodeURIComponent(JSON.stringify(out)) + 'E'+'ND';
})();
<\/script>`;

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ccsite-'));
const tmp = path.join(dir, 'index.html');
fs.writeFileSync(tmp, '<base href="file:///' + ROOT.replace(/\\/g,'/') + '/">' + HEAD +
  fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8') + BOOT);
const dom = execFileSync(CHROME, ['--headless=new','--disable-gpu','--no-sandbox',
  '--allow-file-access-from-files','--virtual-time-budget=180000','--dump-dom',
  'file:///' + tmp.replace(/\\/g,'/')], {maxBuffer:512*1024*1024, encoding:'utf8', stdio:['ignore','pipe','ignore']});
fs.rmSync(dir, {recursive:true, force:true});

const m = dom.match(/BEGIN([\w%\-.!~*'()]*)END/);
if (!m) { console.error('the probe produced no output'); process.exit(2); }
const out = JSON.parse(decodeURIComponent(m[1]));
out.steps.forEach(s => console.log('  ' + s));
if ((out.errs||[]).length) console.error('page errors: ' + out.errs.join(' | '));
if (out.fail) { console.error('FAILED: ' + out.fail); process.exit(1); }
if (out.partial) { console.error('the probe hung after the last step above (an await never resolved)'); process.exit(1); }
if ((out.errs||[]).length) process.exit(1);
console.log('the landing site opens its chests, a shared box asks fight or leave, and the endgame has a mid ground');
