/* Свои люди не садятся парой к боту на ЛАНе (кнопка бага 02.12: «im teamed with charyy and the winner
   of globals was g13ras and charyy»). Сцена карьеры помнит G13ras+charyy и тогда, когда charyy у игрока
   в напарниках; ccLanSceneDuo пересобирала по ней строки Копенгагена 2023.
   Запуск: node tools/check-lan-own-mates.js */
const fs=require('fs'),os=require('os'),path=require('path');const {execFileSync}=require('child_process');
const body=String.raw`
const fails=[], notes={};
const pc=gcFindCard('charyy','EU',85,2023);
localStorage.setItem('fncsdraft_career', JSON.stringify({v:1,
  player:{nick:'Probe', age:20, source:'rookie', country:'de', countryPing:15, closeRangeEdge:6, region:'EU', ovr:88, role:'roleIGL', attrs:ccRookieAttrs(88,'roleIGL'), ageEdge:4, photo:null, handle:null, cardRegion:null, nat:null},
  career:{season:2, size:2, year:2023, year0:2022, day:'2023-10-14', seasonOver:false, division:1, earnings:0, balance:0, reach:0, tokens:[], log:[], news:[], seed:'chy'},
  partner:{card:pc, patience:60, since:'2023-01-01', dev:0}, partners:[{card:pc, patience:60, since:'2023-01-01', dev:0}]}));
CC_POOLS=null; careerLoad(); careerMigrateSize(); careerMigrateClock();
notes.mates=careerMates().map(c=>c&&c.handle);
const scene=(careerPools().duos||[]).filter(d=>(d.cards||[]).some(c=>hKey(c)==='charyy')).map(d=>d.cards.map(c=>c.handle).join('+'));
notes.sceneCharyy=scene;
notes.sceneRemap=ccLanSceneDuo(['G13ras','Somebody']);
const me=careerCard(), mates=careerMates(); const dr=[me].concat(mates);
CARD_MODE=true; squadSize=2;
const you=careerYouTeam(dr); you.isYou=true;
const seated=new Set(); (you.squad||[]).forEach(p=>seated.add(_gcNorm(p.handle)));
let f1=ccGc23Fill(ccGc23Build(['m1','m2','m3'],88,seated,CC_GC23.field-1),CC_GC23.field-1,seated);
const has=room=>room.filter(t=>t!==you && (t.squad||[]).some(c=>hKey(c)==='charyy')).map(t=>t.squad.map(c=>c.handle).join('+'));
notes.day1=has(f1);
// записать день 1 как делает раннер, потом пересобрать финал из записи
f1.push(you);
const st=ccGc23State(); st.finals=f1.slice(0,25).map(t=>ccSeedRow(t,you,ccGc23Row)); st.lower=f1.slice(25).map(t=>ccSeedRow(t,you,ccGc23Row));
notes.lowerRebuilt=has(st.lower.filter(r=>r!=='you').map(ccGc23Team));
notes.finalRebuilt=has(st.finals.filter(r=>r!=='you').map(ccGc23Team));
notes.rebuildG13=ccGc23Team(['G13ras','Somebody']).squad.map(c=>c.handle);
if(notes.sceneRemap.some(h=>hKey(h)==='charyy')) fails.push('сцена отдаёт charyy в пару G13ras: '+notes.sceneRemap);
if(notes.rebuildG13.some(h=>hKey(h)==='charyy')) fails.push('пересборка строки G13ras: '+notes.rebuildG13);
if(notes.day1.length) fails.push('день 1: charyy в зале '+notes.day1);
if(notes.finalRebuilt.length||notes.lowerRebuilt.length) fails.push('пересборка из записи: '+notes.finalRebuilt.concat(notes.lowerRebuilt));
return {fails, notes};
`;
const tmp=path.join(fs.mkdtempSync(path.join(os.tmpdir(),'lom-')),'body.js'); fs.writeFileSync(tmp, body);
const out=execFileSync(process.execPath,[path.join(__dirname,'probe-run.js'), tmp, '600000'],{encoding:'utf8',maxBuffer:1<<26,stdio:['ignore','pipe','ignore']});
const res=JSON.parse(out); if(res.err){ console.log('FAIL', res.err); process.exit(1); }
console.log('  '+JSON.stringify(res.notes));
res.fails.forEach(f=>console.log('FAIL '+f));
console.log(res.fails.length ? 'FAIL '+res.fails.length : 'OK check-lan-own-mates'); process.exit(res.fails.length?1:0);
