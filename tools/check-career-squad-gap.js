// Сквад = две пары по силе (ccSquadMerge): добранные не ниже пары больше чем на 10, средний разрыв не хуже -2.
// Запуск: node tools/check-career-squad-gap.js
const fs=require('fs'),os=require('os'),path=require('path');const {execFileSync}=require('child_process');
const ROOT=path.resolve(__dirname,'..').split(String.fromCharCode(92)).join('/');
const CHROME=[process.env.CHROME,'C:/Program Files/Google/Chrome/Application/chrome.exe','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&fs.existsSync(p));
function run(day,size,div){const BOOT=`<pre id="__out" style="display:none"></pre><script>(function(){const out={rows:[],err:null};try{
localStorage.setItem('fncsdraft_career',JSON.stringify({v:1,player:{nick:'Probe',age:19,source:'rookie',country:'de',countryPing:15,closeRangeEdge:0,region:'EU',ovr:90,role:'roleIGL',attrs:ccRookieAttrs(90,'roleIGL'),ageEdge:0,photo:null,handle:null,cardRegion:null,nat:null},
career:{season:1,year:+'${day}'.slice(0,4),year0:+'${day}'.slice(0,4),day:'${day}',division:${div},earnings:0,balance:0,reach:9000,tokens:[],log:[],news:[],size:${size}},partners:[]}));
careerLoad();const cr=CAREER.career;const me=careerCard();
const ovr=c=>{const a=attrsFor(c)||{};return Math.round(c._ovr!=null?c._ovr:(a.ovr||0));};
const reg=PLAYERS.filter(p=>(p.region||'')==='EU').map(p=>({k:hKey(p),o:ovr(p)})).sort((a,b)=>b.o-a.o);
const rank=new Map();reg.forEach((r,i)=>rank.set(r.k,i+1));
const field=careerCupField(cr,[me],careerCupSize(${div}),null);
out.size=careerSquadSize();out.teams=field.length;
const rows=field.map(t=>{const s=(t.squad||[]).slice().sort((a,b)=>ovr(b)-ovr(a));return s.map(c=>c.handle+'('+ovr(c)+(c.tier==='ladder'?' gen':' #'+(rank.get(hKey(c))||'?'))+')').join(' + ')+'  spread '+(ovr(s[0])-ovr(s[s.length-1]));});
const sp=field.map(t=>{const s=(t.squad||[]).map(ovr);return Math.max(...s)-Math.min(...s);});
out.spread={avg:Math.round(sp.reduce((a,b)=>a+b,0)/sp.length*10)/10,over10:sp.filter(x=>x>10).length,over15:sp.filter(x=>x>15).length};
const pk=new Set();(careerPools().duos||[]).forEach(d=>{if(d.cards.length===2)pk.add(d.cards.map(c=>hKey(c)).sort().join('+'));}); const tm=field.map(t=>{const s=(t.squad||[]).slice().sort((a,b)=>ovr(b)-ovr(a));let core=null;for(let i=0;i<s.length&&!core;i++)for(let j=i+1;j<s.length;j++){if(pk.has([s[i],s[j]].map(c=>hKey(c)).sort().join('+'))){core=[s[i],s[j]];break;}} if(!core)return null;const ex=s.filter(c=>core.indexOf(c)<0);const avg=(ovr(core[0])+ovr(core[1]))/2;return {avg:avg,txt:core.map(c=>c.handle+' '+ovr(c)).join(' & ')+'  +  '+ex.map(c=>c.handle+' '+ovr(c)+(c.tier==='ladder'?'g':'')).join(', '),gap:Math.round(Math.min(...ex.map(ovr))-avg)};}).filter(Boolean); out.core={n:tm.length,avgGap:Math.round(tm.reduce((a,t)=>a+t.gap,0)/tm.length*10)/10,far:tm.filter(t=>t.gap<-6).length,far10:tm.filter(t=>t.gap<-10).length}; out.rows=tm.sort((a,b)=>b.avg-a.avg).slice(0,10).map(t=>t.txt+'  gap '+t.gap); 
}catch(e){out.err=String(e&&e.stack||e);}document.getElementById('__out').textContent='PB'+'EGIN'+encodeURIComponent(JSON.stringify(out))+'PE'+'ND';})();<\/script>`;
const src=fs.readFileSync(path.join(ROOT,'index.html'),'utf8');const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tierp-'));const tmp=path.join(dir,'index.html');
fs.writeFileSync(tmp,'<base href="file:///'+ROOT+'/">'+src+BOOT);
const dom=execFileSync(CHROME,['--headless=new','--disable-gpu','--no-sandbox','--allow-file-access-from-files','--virtual-time-budget=600000','--dump-dom','file:///'+tmp.split(String.fromCharCode(92)).join('/')],{maxBuffer:512*1024*1024,encoding:'utf8',stdio:['ignore','pipe','ignore']});
const m=dom.match(/PBEGIN([\w%\-.!~*'()]*)PEND/);const out=JSON.parse(decodeURIComponent(m[1]));
if(out.err){console.error(out.err);process.exit(1);}
fs.rmSync(dir,{recursive:true,force:true});return out;}
let bad=0;[['2019-11-01',4],['2026-03-02',4]].forEach(([d,z])=>{const o=run(d,z,1);const ok=o.size===4&&o.core.n>30&&o.core.avgGap>=-2&&o.core.far10===0;console.log(d,JSON.stringify(o.core),ok?'ok':'FAIL');if(!ok)bad++;});
if(bad){console.log('FAIL check-career-squad-gap');process.exit(1);}console.log('OK check-career-squad-gap');
