// Собранная папка на английском: даты мини-игр и превью плиток не падают без русского словаря.
const fs = require('fs'), path = require('path');
const { execFileSync } = require('child_process');
const DIR = process.argv[2];
const CH = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe'].find(p => fs.existsSync(p));
const BOOT = '<script>window.__errs=[];window.addEventListener("error",e=>window.__errs.push(String(e.message)));window.addEventListener("load",()=>setTimeout(()=>{ const out={}; try{ out.lang=LANG; out.ruLoaded=!!(I18N.ru&&I18N.ru.calMonthsShort); out.iso=hlDate("2026-06-28"); out.ruDate=hlDate("28 июн 2026"); try{ homeRender(); }catch(e){ out.homeErr=String(e); } out.tiles=document.querySelectorAll("#homeGames > *").length; out.empty=[...document.querySelectorAll("#homeGames > *")].filter(t=>t.querySelectorAll("img, b, span, i").length<3).length; }catch(e){ out.err=String(e.stack||e); } out.errs=window.__errs; document.title="PB"+"EGIN"+encodeURIComponent(JSON.stringify(out))+"PE"+"ND"; }, 2500));<\/script>';
const tmp = path.join(DIR, '__probe.html');
fs.writeFileSync(tmp, fs.readFileSync(path.join(DIR, 'index.html'), 'utf8') + BOOT);
let dom = ''; try { dom = execFileSync(CH, ['--headless=new', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files', '--lang=en-US', '--virtual-time-budget=30000', '--dump-dom', 'file:///' + tmp.split(path.sep).join('/')], { maxBuffer: 1 << 30, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } finally { fs.unlinkSync(tmp); }
const m = dom.match(/PBEGIN([^<"]*)PEND/); console.log(m ? decodeURIComponent(m[1]) : 'нет вывода');
