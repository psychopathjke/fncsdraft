// Проба рынка креаторов менеджера: сезон пропусками, кто в клубах, цены выкупа против бюджета, предложения.
const fs=require('fs'), os=require('os'), path=require('path');
const {execFileSync}=require('child_process');
const ROOT=path.resolve(__dirname,'..').split(String.fromCharCode(92)).join('/');
const CHROME=['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(p=>fs.existsSync(p));
const BOOT=`<pre id="probe"></pre><script>
(async()=>{ const out=[]; const P=document.getElementById("probe"); out.push=function(...a){ Array.prototype.push.apply(this,a); P.textContent=this.join(String.fromCharCode(10)); return this.length; }; const errs=[]; const oe=console.error; console.error=(...a)=>{ errs.push(a.map(String).join(' ')); oe(...a); };
 try{
  LANG='ru'; localStorage.removeItem('fncsdraft_manager');
  for(const [reg, idx] of [['EU',0],['EU',6],['NAC',0]]){
    MGR_NEW_YEAR=2024; MGR_NEW_REGION=reg; MGR_NEW_SIDE='real'; MGR_NEW_SORT='stars'; mgrOpenNew(2024); mgrTake(idx);
    const list=mgrCreatorList(), owned=list.filter(c=>mgrCrOwner(c));
    const bo=owned.map(c=>({n:c.name, f:c.followers, r:mgrCreatorRating(c), fee:mgrCreatorFee(c), bo:mgrCreatorBuyout(c), club:mgrCrOwner(c)})).sort((a,b)=>b.f-a.f);
    out.push('== '+reg+' '+MGR.club.name+' transfer='+MGR.club.transfer+' cash='+MGR.club.cash+' rep='+MGR.club.rep+' creators='+list.length+' owned='+owned.length);
    out.push('  top owned: '+bo.slice(0,6).map(x=>x.n+' '+x.f+' r'+x.r+' fee'+x.fee+' bo'+x.bo+' @'+x.club).join(' | '));
    out.push('  cheapest owned: '+bo.slice(-3).map(x=>x.n+' bo'+x.bo).join(' | '));
    const pull=list.filter(c=>(MGR.club.rep||50)>=mgrCreatorPull(c)*60);
    out.push('  rep allows '+pull.length+'; of them owned '+pull.filter(c=>mgrCrOwner(c)).length+'; affordable buyout '+pull.filter(c=>mgrCrOwner(c) && mgrCreatorBuyout(c)<=MGR.club.transfer).length);
    // подписать двух лучших доступных (рейтинг >=60) для предложений
    MGR.club.rep=Math.max(MGR.club.rep||50, 80);
    const best=list.filter(c=>mgrCreatorRating(c)>=60 && (MGR.club.rep)>=mgrCreatorPull(c)*60).sort((a,b)=>mgrCreatorRating(b)-mgrCreatorRating(a));
    let signed=[]; for(const c of best){ const t0=MGR.club.transfer; if(mgrCreatorSign(c.name)) signed.push(c.name+(t0!==MGR.club.transfer?' (bo '+(t0-MGR.club.transfer)+')':'')); if(signed.length>=2) break; }
    out.push('  signed: '+signed.join(', '));
    const own0=JSON.stringify(MGR.crOwn);
    let bidsSeen=[], ownChanges=0, steps=0, lastOwn={...MGR.crOwn};
    for(let i=0;i<60 && steps<400;i++){ steps++; if(i%10==0) out.push("   step "+i+" day "+CAREER.career.day); const d0=CAREER.career.day; mgrSkip(); 
      (MGR.crBids||[]).forEach(b=>{ const k=b.name+b.month; if(!bidsSeen.some(x=>x.k===k)) bidsSeen.push({k, s:b.name+' '+b.club+' '+b.fee+' '+b.month}); });
      for(const k in MGR.crOwn){ if(lastOwn[k]!==MGR.crOwn[k]) ownChanges++; } lastOwn={...MGR.crOwn};
      if(CAREER.career.day===d0) break; }
    out.push('  after skips day='+CAREER.career.day+' steps='+steps+' bids='+bidsSeen.length+' ownChanges='+ownChanges+' creators='+(MGR.creators||[]).join(','));
    bidsSeen.slice(0,5).forEach(b=>out.push('   bid '+b.s));
    // ответ на предложение
    if((MGR.crBids||[]).length){ const t0=MGR.club.transfer, b=MGR.crBids[0]; mgrCreatorBidAnswer(0,true); out.push('  sold '+b.name+' transfer '+t0+'->'+MGR.club.transfer+' still mine='+(MGR.creators||[]).includes(b.name)+' owner='+MGR.crOwn[b.name]); }
    MGR_SUB.club='creators'; mgrRenderHub('club'); const B=document.getElementById('mgBody');
    out.push('  render cards='+B.querySelectorAll('.mgx-card').length+' bidsTile='+(B.innerHTML.includes('Предложения за креаторов'))+' undefined='+/undefined|NaN/.test(B.innerHTML));
    mgrCreatorPickOpen(); const S=document.getElementById('mgSheet'); out.push('  sheet rows='+S.querySelectorAll('.mgf-person').length+' buyBtns='+[...S.querySelectorAll('button')].filter(b=>b.textContent==='Выкупить').length+' NaN='+/undefined|NaN/.test(S.innerHTML)); mgrSheetClose();
    localStorage.removeItem('fncsdraft_manager');
  }
 }catch(e){ out.push('ERR '+e.stack); }
 out.push('console.error: '+errs.length+' '+errs.slice(0,5).join(' || '));
 
})();
<\/script>`;
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'crprobe-')), tmp=path.join(dir,'index.html');
fs.writeFileSync(tmp,'<base href="file:///'+ROOT+'/">'+fs.readFileSync(path.join(ROOT,'index.html'),'utf8')+BOOT);
const dom=execFileSync(CHROME,['--headless=new','--disable-gpu','--no-sandbox','--allow-file-access-from-files','--virtual-time-budget=1800000','--dump-dom','file:///'+tmp.split(String.fromCharCode(92)).join('/')],{encoding:'utf8', maxBuffer:1<<30, stdio:['ignore','pipe','ignore'], timeout:900000});
fs.rmSync(dir,{recursive:true, force:true});
const m=dom.match(/<pre id="probe">([\s\S]*?)<\/pre>/); console.log(m ? m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&') : dom.slice(0,3000));
