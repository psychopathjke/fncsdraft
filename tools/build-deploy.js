// Собирает папку, которую можно тащить в Cloudflare Pages, и по дороге режет
// index.html на маленькую оболочку и app.js.
//
//   node tools/build-deploy.js "C:\путь\к\новой\папке"
//
// ЗАЧЕМ РЕЗАТЬ. Страница — один документ на 5,4 МБ (1,2 МБ бротли), и Pages
// отдаёт его с `max-age=0, must-revalidate` и БЕЗ ETag: каждый заход качает
// всё заново, 304 не бывает никогда. На тонком канале это выглядит как «сайт
// не грузится» — приходит <head> (вкладка уже называется fncsdraft), а тело
// не доезжает. Отчёт игрока 2 сентября 2026 со скрином белой страницы с этим
// самым заголовком вкладки; через инкогнито и без VPN то же самое.
//
// После сборки документ — 75 КБ по проводу, а приложение уезжает в app.js с
// ?v=<хеш> и кэшируется вечно (см. _headers): второй заход качает только те
// самые 75 КБ. Замерено на 1 Мбит/с: первая отрисовка 8,0 с → 1,8 с.
//
// ПОЧЕМУ ЭТО СБОРКА, А НЕ ПРАВКА В РЕПОЗИТОРИИ. 358 харнессов копируют
// index.html во временную папку, и 121 из них — БЕЗ <base href>. Внешний
// app.js рядом с копией не лежит, и все они разом краснеют на «careerYearDays
// is not defined» (так и покраснел check-career-cup, когда файл был разрезан
// в самом репозитории). Поэтому в репозитории index.html остаётся цельным —
// его читают проверки, — а режется то, что уезжает на сайт. Собранную папку
// проверяет tools/check-deploy-folder.js: он поднимает её в Chrome и считает
// 404 и ошибки, то есть разрез проверяется каждый раз заново.
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const ROOT = path.resolve(__dirname, '..');
const OUT = path.resolve(process.argv[2] || path.join(ROOT, '..', 'fncsdraft-deploy'));
if (fs.existsSync(OUT) && fs.readdirSync(OUT).length)
  throw new Error('папка уже существует и не пуста: ' + OUT);

/* Что нужно сайту. Папки целиком: пути к фото, лого и девайсам строятся в
   рантайме ('photos/'+handle), выборочно класть нельзя. Чего тут нет — tools/,
   docs/, .git, README, shot-*.png, replay-preview.html: 270 харнессов и проб
   съедают лимит Cloudflare в 1000 файлов на drag&drop, а сайту не нужны. */
const FILES = ['index.html', 'about.html', '404.html', 'maps.js', 'zone-sim.js', 'zone-replay.js', 'mp.js', 'lines-more.js', 'i18n-de.js', 'i18n-es.js', 'fn-shop.js', 'world-map.js', 'sw.js',
  'logo.png', 'og-image.png', 'robots.txt', 'sitemap.xml', '_headers', '_redirects',
  'favicon.ico', 'favicon-48.png', 'favicon-96.png', 'favicon-192.png',
  // Иконки для закладок и экрана «Домой» (манифест снят 16.10 — сайт остаётся сайтом).
  'icon-512.png', 'apple-touch-icon.png'];
// flags/ — свои копии флагов: flagcdn.com стоит за Cloudflare, а до него у
// части российских провайдеров запросы висят (5 сентября 2026, см. sw.js).
const DIRS = ['art', 'items', 'logos', 'photos', 'devices', 'fonts', 'flags'];

function copyDir(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const e of fs.readdirSync(from, { withFileTypes: true }))
    e.isDirectory() ? copyDir(path.join(from, e.name), path.join(to, e.name))
                    : fs.copyFileSync(path.join(from, e.name), path.join(to, e.name));
}

fs.mkdirSync(OUT, { recursive: true });
for (const f of FILES) {
  const src = path.join(ROOT, f);
  if (!fs.existsSync(src)) throw new Error('нет файла: ' + f);
  fs.copyFileSync(src, path.join(OUT, f));
}
for (const d of DIRS) {
  const src = path.join(ROOT, d);
  if (!fs.existsSync(src)) throw new Error('нет папки: ' + d);
  copyDir(src, path.join(OUT, d));
}

/* Разрез. Приложение — самый большой инлайновый <script> без src; всё
   остальное (ld+json в шапке и маленький скрипт ленивых картинок в подвале)
   остаётся на месте. Ищем по величине, а не по номеру строки: строки едут
   каждый день. */
const html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
const re = /<script(?![^>]*\ssrc=)([^>]*)>/gi;
let m, best = null;
while ((m = re.exec(html))) {
  const open = m.index, from = re.lastIndex;
  const end = html.indexOf('</script>', from);
  if (end < 0) throw new Error('незакрытый <script> на позиции ' + open);
  if (!best || end - from > best.len) best = { open, from, end, len: end - from, attrs: m[1].trim() };
  re.lastIndex = end + 9;
}
if (!best || best.len < 3e6) throw new Error('не нашёл приложение: крупнейший блок ' + (best && best.len));
if (best.attrs) throw new Error('у блока приложения появились атрибуты: ' + best.attrs);

/* Без комментариев и лишних пробелов. Комментарии — треть app.js (8,9 → 6,0 млн байт
   на 27.09), браузеру они не нужны, а размер упирается в линию 9 МБ. Код не трогается:
   terser без compress и mangle только перепечатывает его. Исходник в репо — как был. */
function minifyJs(appPath){
  const { execFileSync, execSync } = require('child_process');
  const before = fs.statSync(appPath).size, name = path.basename(appPath);
  const tmpOut = appPath + '.min';
  try {
    // На Windows с shell:true аргументы склеиваются без кавычек — путь с пробелами («Рабочий стол до 07.09»)
    // рвался, terser падал, и app.js уезжал с комментариями (11,8 млн байт вместо 8,7).
    const q = s => process.platform === 'win32' ? '"' + s + '"' : s;
    // Windows: одной строкой через execSync — массив аргументов вместе с shell:true Node 24 помечает DEP0190.
    if (process.platform === 'win32') execSync(['npx.cmd', '-y', 'terser@5', q(appPath), '--comments', 'false', '-o', q(tmpOut)].join(' '),
      { stdio: ['ignore', 'ignore', 'inherit'], timeout: 600000 });
    else execFileSync('npx', ['-y', 'terser@5', appPath, '--comments', 'false', '-o', tmpOut], { stdio: ['ignore', 'ignore', 'inherit'], timeout: 600000 });
    fs.renameSync(tmpOut, appPath);
    console.log(name + ' без комментариев: ' + before + ' → ' + fs.statSync(appPath).size + ' байт');
  } catch (e) {
    try { fs.unlinkSync(tmpOut); } catch (_) {}
    console.log('ВНИМАНИЕ: terser не отработал (' + String(e.message).slice(0, 120) + ') — ' + name + ' остался с комментариями, ' + before + ' байт');
  }
}
/* МЕНЕДЖЕР — ОТДЕЛЬНЫМ ФАЙЛОМ (8.10): код Fortnite Manager (между @@MGR-FROM@@ и @@MGR-TILL@@ в исходнике) уходит
   в mgr.js и грузится только при входе в менеджер (mgrStart). app.js — карьере и драфту — легче на код режима. Снаружи
   блока менеджер зовут лишь mgrStart (кнопки) и mgrLeaveIfActive (входы в карьеру) — им заглушки; остальное — через typeof. */
let appSrc = html.slice(best.from, best.end);
/* ГОТОВЫЕ КАРТОЧКИ (cards-pre.js): итог загрузочного блока карточек считается здесь один раз, а не на телефоне при
   каждом заходе, и сверяется с обычным прогоном по хешу (см. build-card-precomp.js). Не вышло — едем без файла,
   страница посчитает сама: штамп в app.js остаётся 'dev'. */
const PRE = require('./build-card-precomp.js').build(ROOT, OUT);
let preTag = '';
if (PRE) {
  const DEV = "var CC_PRE_V='dev'";
  if (appSrc.split(DEV).length !== 2) throw new Error('cards-pre: в app.js нет ровно одной метки ' + DEV);
  appSrc = appSrc.replace(DEV, "var CC_PRE_V='" + PRE.v + "'");
  const ph = crypto.createHash('sha1').update(fs.readFileSync(PRE.file)).digest('hex').slice(0, 8);
  preTag = '<script src="cards-pre.js?v=' + ph + '"></script>';
}
{
  const MB = '/*@@MGR-FROM@@*/', ME = '/*@@MGR-TILL@@*/', i = appSrc.indexOf(MB), j = appSrc.indexOf(ME);
  if (i >= 0 && j > i) {
    const mgrPath = path.join(OUT, 'mgr.js');
    fs.writeFileSync(mgrPath, appSrc.slice(i + MB.length, j), 'utf8');
    minifyJs(mgrPath);
    const mh = crypto.createHash('sha1').update(fs.readFileSync(mgrPath)).digest('hex').slice(0, 8);
    const stubs = 'var MGR_LAZY=null;function mgrLazy(fn){if(!MGR_LAZY){MGR_LAZY=new Promise(function(res,rej){var s=document.createElement("script");s.src="mgr.js?v=' + mh + '";s.onload=res;s.onerror=function(){MGR_LAZY=null;rej();};document.head.appendChild(s);});}MGR_LAZY.then(fn,function(){try{alert("Fortnite Manager: файл не загрузился, обнови страницу");}catch(e){}});}' +
      'function mgrStart(){mgrLazy(function(){mgrStart();});}function mgrLeaveIfActive(){};';
    appSrc = appSrc.slice(0, i) + stubs + appSrc.slice(j + ME.length);
    console.log('mgr.js: ' + fs.statSync(mgrPath).size + ' байт, v=' + mh);
  }
}
/* Словари ru/fr/it/pt — отдельными файлами, как de/es (см. split-i18n.js). */
{
  const r = require('./split-i18n.js').splitI18n(appSrc, OUT);
  if (r.left.length) throw new Error('split-i18n: в app.js остались верхнеуровневые словари: ' + r.left.join(', '));
  appSrc = r.src;
  Object.keys(r.ver).forEach(l => minifyJs(path.join(OUT, 'i18n-' + l + '.js')));
  console.log('словари в отдельных файлах: ' + Object.keys(r.ver).join(', ') + ' (' + r.cut + ' кусков), app.js ' + r.before + ' → ' + r.after + ' байт до сжатия');
}
fs.writeFileSync(path.join(OUT, 'app.js'), appSrc, 'utf8');
minifyJs(path.join(OUT, 'app.js'));
const hash = crypto.createHash('sha1').update(fs.readFileSync(path.join(OUT, 'app.js'))).digest('hex').slice(0, 8);
/* ---- ПОКА app.js ЕДЕТ — СКАЗАТЬ ОБ ЭТОМ ----------------------------------
 *
 * Оболочка рисует первый экран целиком (см. prefillI18n ниже): заголовок,
 * кнопки, карточки режимов. Но до прихода app.js ни одна кнопка не работает,
 * а вкладка крутит спиннер — и человек видит «сайт открылся, но не работает,
 * бесконечная загрузка». Отчёт с зеркала 5 сентября 2026 ровно такой: «с
 * телефона всё прекрасно работает», «с ПК бесконечная загрузка», Ctrl+F5 не
 * помог. Где канал до хостинга режут или душат, пять мегабайт приложения едут
 * минуты — или не доезжают вовсе — и ничто на экране этого не говорит.
 *
 * Поэтому внизу стоит строка состояния: «загружаем приложение», через
 * пятнадцать секунд — что сеть медленная и что делать, по onerror — что не
 * загрузилось, с кнопкой обновить. Клик по любой кнопке, пока приложения нет,
 * подсвечивает строку. Как только app.js исполнился (onload), строка уходит.
 * Язык — по navigator.language: словаря ещё нет, он в app.js. */
const BOOT = '<style>' +
  '#fdBoot{position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:9999;display:flex;align-items:center;gap:10px;' +
  'max-width:min(92vw,560px);padding:10px 16px;border-radius:12px;background:rgba(10,14,28,.94);color:#fff;' +
  'font:600 13px/1.4 system-ui,"Segoe UI",Arial,sans-serif;box-shadow:0 12px 40px rgba(0,0,0,.5);border:1px solid rgba(255,255,255,.14);' +
  'opacity:0;transition:opacity .35s,transform .35s;pointer-events:none}' +
  '#fdBoot.on{opacity:1;pointer-events:auto}' +
  '#fdBoot i{flex:none;width:14px;height:14px;border-radius:50%;border:2px solid rgba(255,255,255,.25);border-top-color:#ffd600;animation:fdSpin .8s linear infinite}' +
  '@keyframes fdSpin{to{transform:rotate(360deg)}}' +
  '@media (prefers-reduced-motion:reduce){#fdBoot i{animation:none}}' +
  '#fdBoot.slow{border-color:#ffd600}' +
  '#fdBoot.fail{border-color:#ff5c5c}#fdBoot.fail i{animation:none;border-color:#ff5c5c}' +
  '#fdBoot button{flex:none;background:#ffd600;color:#111;border:0;border-radius:8px;padding:6px 12px;font:800 12px system-ui,"Segoe UI",Arial,sans-serif;cursor:pointer}' +
  '#fdBoot.nudge{transform:translateX(-50%) scale(1.06)}' +
  '#fdBoot.off{opacity:0;transform:translateX(-50%) translateY(12px)}' +
  '</style><script>' +
  'window.__fdBoot=(function(){' +
  'var ru=/^ru/i.test(navigator.language||"");' +
  'var T=ru?{wait:"\\u0417\\u0430\\u0433\\u0440\\u0443\\u0436\\u0430\\u0435\\u043c \\u043f\\u0440\\u0438\\u043b\\u043e\\u0436\\u0435\\u043d\\u0438\\u0435\\u2026",' +
  'slow:"\\u0421\\u0435\\u0442\\u044c \\u043c\\u0435\\u0434\\u043b\\u0435\\u043d\\u043d\\u0430\\u044f, \\u043f\\u0440\\u0438\\u043b\\u043e\\u0436\\u0435\\u043d\\u0438\\u0435 \\u0435\\u0449\\u0451 \\u0435\\u0434\\u0435\\u0442. \\u0415\\u0441\\u043b\\u0438 \\u0442\\u0430\\u043a \\u0438 \\u043d\\u0435 \\u043e\\u0442\\u043a\\u0440\\u043e\\u0435\\u0442\\u0441\\u044f: \\u043e\\u0431\\u043d\\u043e\\u0432\\u0438\\u0442\\u0435 \\u0441\\u0442\\u0440\\u0430\\u043d\\u0438\\u0446\\u0443 (Ctrl+F5), \\u0441\\u043c\\u0435\\u043d\\u0438\\u0442\\u0435 DNS (1.1.1.1) \\u0438\\u043b\\u0438 \\u0432\\u043a\\u043b\\u044e\\u0447\\u0438\\u0442\\u0435 VPN.",' +
  'fail:"\\u041f\\u0440\\u0438\\u043b\\u043e\\u0436\\u0435\\u043d\\u0438\\u0435 \\u043d\\u0435 \\u0437\\u0430\\u0433\\u0440\\u0443\\u0437\\u0438\\u043b\\u043e\\u0441\\u044c.",retry:"\\u041e\\u0431\\u043d\\u043e\\u0432\\u0438\\u0442\\u044c"}' +
  ':{wait:"Loading the app\\u2026",slow:"Slow network, the app is still on its way. If it never opens: reload (Ctrl+F5), change DNS (1.1.1.1) or use a VPN.",fail:"The app did not load.",retry:"Reload"};' +
  'var el=null,t=null,done=false;' +
  'function make(){if(el)return el;el=document.createElement("div");el.id="fdBoot";el.setAttribute("role","status");' +
  'el.innerHTML="<i></i><span></span>";el.lastChild.textContent=T.wait;document.body.appendChild(el);return el;}' +
  'function show(){if(done)return;make();el.className="on";}' +
  'show();' +
  't=setTimeout(function(){if(done)return;show();el.className="on slow";el.lastChild.textContent=T.slow;},15000);' +
  'document.addEventListener("click",function(){if(done||!el)return;el.className+=" nudge";' +
  'setTimeout(function(){if(el)el.className=el.className.replace(" nudge","");},500);},true);' +
  'return{ok:function(){done=true;clearTimeout(t);if(el){el.className="off";' +
  'setTimeout(function(){if(el&&el.parentNode)el.parentNode.removeChild(el);el=null;},400);}},' +
  'fail:function(){if(done)return;clearTimeout(t);show();el.className="on fail";' +
  'el.innerHTML="<i></i><span></span><button type=\\"button\\"></button>";el.children[1].textContent=T.fail;' +
  'el.children[2].textContent=T.retry;el.children[2].onclick=function(){location.reload();};}};' +
  '})();' +
  '</script>';
fs.writeFileSync(path.join(OUT, 'index.html'),
  html.slice(0, best.open) + BOOT + preTag +
  '<script src="app.js?v=' + hash + '" onload="__fdBoot.ok()" onerror="__fdBoot.fail()"></script>' +
  html.slice(best.end + 9), 'utf8');

/* ---- И ТЕКСТ ПЕРВОГО ЭКРАНА — ПРЯМО В ОБОЛОЧКЕ --------------------------
 *
 * Разрез на оболочку и app.js вылечил половину беды: документ приезжает за
 * 75 КБ. Вторая половина осталась и мерится пробой tools/first-paint-probe.js:
 * пока app.js едет (1,8 МБ бротли), на странице 272 подписи из словаря и НИ
 * ОДНОЙ с текстом. Видно арт, пустые жёлтые пилюли вместо кнопок и ни одной
 * строки — то есть ровно то, что человек называет «сайт не загружается».
 * Отзыв игрока 5 сентября 2026: «в последнее время не могу зайти на сайт».
 *
 * Здесь оболочка получает готовый текст: страница поднимается в Chrome один
 * раз, из неё снимается, чем словарь заполнил каждый data-i18n, и это же
 * кладётся в разметку. Дальше setLang на живом заходе перепишет всё на язык
 * посетителя — как и раньше.
 *
 * Английский, потому что он и так лежит под всеми языками (см. L(): чужой
 * словарь накладывается на en). Русский посетитель увидит английскую строку
 * ровно до того момента, как доедет app.js, — вместо пустого места.
 *
 * Снимается ИЗ ЖИВОЙ СТРАНИЦЫ, а не разбором словаря: значения бывают с
 * подстановками ({CARDS}) и пересобираются после (ccModeCountPills), и
 * повторять эту логику здесь значило бы завести вторую правду. */
const LANGS = ['en', 'ru', 'fr', 'it', 'pt', 'de', 'es'];
let DUMPS = null;   // {en:{ключ:текст}, ru:{…}, …} — снимок prefillI18n, нужен страницам языков
function prefillI18n(dir) {
  const { execFileSync } = require('child_process');
  const CHROME = [process.env.CHROME,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    (process.env.LOCALAPPDATA || '') + '/Google/Chrome/Application/chrome.exe'
  ].find(p => p && fs.existsSync(p));
  if (!CHROME) { console.log('Chrome не найден — текст первого экрана не вшит'); return 0; }
  const shellPath = path.join(dir, 'index.html');
  const shell = fs.readFileSync(shellPath, 'utf8');
  // Копия рядом с приложением, чтобы app.js и его файлы нашлись по своим путям.
  const probePath = path.join(dir, '__prefill.html');
  fs.writeFileSync(probePath, shell +
    // Снимаются все языки за один заход: английский — в эту оболочку, остальные — в /ru/, /fr/, …
    // (tools/build-lang-pages.js). de и es — ленивые файлы, их ждём, пока словарь не появится.
    '<pre id="__p" style="display:none"></pre><script>' +
    'window.addEventListener("load",function(){var o={},LS=' + JSON.stringify(LANGS) + ',i=0;' +
    'function grab(l){var g={};document.querySelectorAll("[data-i18n]").forEach(function(el){' +
    'var k=el.getAttribute("data-i18n");var v=el.innerHTML;' +
    'if(v&&v.trim()&&!(k in g)) g[k]=v;});o[l]=g;}' +
    'function done(){document.getElementById("__p").textContent="PB"+"EGIN"+' +
    'encodeURIComponent(JSON.stringify(o))+"PE"+"ND";}' +
    'function next(){if(i>=LS.length)return done();var l=LS[i++],n=0;' +
    'try{setLang(l,false);}catch(e){o.__err=String(e&&e.message||e);return done();}' +
    '(function wait(){if(l==="en"||(typeof CC_LANG_DONE!=="undefined"?(!CC_LANG_FILES[l]||CC_LANG_DONE[l]):(typeof I18N!=="undefined"&&I18N[l]))||n++>100){' +
    'try{setLang(l,false);applyStaticI18n();grab(l);}catch(e){o.__err=String(e&&e.message||e);return done();}' +
    'setTimeout(next,50);}else setTimeout(wait,100);})();}' +
    'next();});<' + '/script>', 'utf8');
  let dump = null;
  try {
    const dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox',
      '--allow-file-access-from-files', '--virtual-time-budget=60000', '--dump-dom',
      'file:///' + probePath.split(path.sep).join('/')],
      { maxBuffer: 512 * 1024 * 1024, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const m = dom.match(/PBEGIN([\w%\-.!~*'()]*)PEND/);
    if (m) dump = JSON.parse(decodeURIComponent(m[1]));
  } catch (e) { console.log('снять словарь не вышло: ' + e.message); }
  fs.rmSync(probePath, { force: true });
  if (!dump || dump.__err) { console.log('текст первого экрана не вшит' +
    (dump && dump.__err ? ': ' + dump.__err : '')); return 0; }
  // Заполняются только ПУСТЫЕ элементы — те, что в разметке стоят как
  // <span data-i18n="x"></span>. Всё, у чего содержимое своё, не трогаем.
  DUMPS = dump;
  let filled = 0;
  const out = shell.replace(/<([a-zA-Z][\w-]*)([^>]*\sdata-i18n="([^"]+)"[^>]*)><\/\1>/g,
    (all, tag, attrs, key) => {
      const v = (dump.en || {})[key];
      if (typeof v !== 'string' || !v) return all;
      filled++;
      return '<' + tag + attrs + '>' + v + '</' + tag + '>';
    });
  fs.writeFileSync(shellPath, out, 'utf8');
  return filled;
}
const prefilled = prefillI18n(OUT);

/* ---- ОБОЛОЧКА БЕЗ КОММЕНТАРИЕВ И С СЖАТЫМ CSS ---------------------------
 *
 * Его вопрос 1.10: «почему у нас такой большой view source». Оболочка весила 620 КБ, из них
 * 523 КБ — стили как в исходнике (отступы, переносы, 159 КБ комментариев) и 22 КБ HTML-комментариев.
 * terser сжимал только app.js. Теперь CSS проходит clean-css (уровень 1 — без перестановки правил,
 * то есть смысл каскада не трогается), а HTML-комментарии вырезаются. Исходник в репо — как был.
 * Не вышло сжать блок — он остаётся как есть, сборка не падает. */
(function shrinkShell() {
  const { execFileSync } = require('child_process');
  const shellPath = path.join(OUT, 'index.html');
  let shell = fs.readFileSync(shellPath, 'utf8');
  const before = Buffer.byteLength(shell);
  // HTML-комментарии — кроме тех, что внутри <script> (там их нет, но правило дешевле проверки).
  shell = shell.replace(/(<script\b[\s\S]*?<\/script>)|<!--[\s\S]*?-->/g, (all, sc) => sc || '');
  const tmpDir = fs.mkdtempSync(path.join(require('os').tmpdir(), 'fdcss-'));
  let n = 0, failed = 0;
  shell = shell.replace(/<style>([\s\S]*?)<\/style>/g, (all, css) => {
    const src = path.join(tmpDir, 'in' + n + '.css'), dst = path.join(tmpDir, 'out' + n + '.css'); n++;
    fs.writeFileSync(src, css, 'utf8');
    try {
      require('child_process').execSync([process.platform === 'win32' ? 'npx.cmd' : 'npx', '-y', 'clean-css-cli@5', '-O1', '-o', '"' + dst + '"', '"' + src + '"'].join(' '),
        { stdio: ['ignore', 'ignore', 'pipe'] });
      const min = fs.readFileSync(dst, 'utf8');
      if (!min.trim() && css.trim()) throw new Error('пусто');
      return '<style>' + min + '</style>';
    } catch (e) { failed++; return all; }
  });
  fs.rmSync(tmpDir, { recursive: true, force: true });
  fs.writeFileSync(shellPath, shell, 'utf8');
  console.log('оболочка: ' + Math.round(before / 1024) + ' → ' + Math.round(Buffer.byteLength(shell) / 1024) + ' КБ' +
    (failed ? ' (CSS-блоков не сжато: ' + failed + ')' : ''));
})();

/* Комментарии не уезжают и из остального JS: движок, карта, мультиплеер и скрипты загрузки в оболочке.
   Тот же terser без compress/mangle, что у app.js: код перепечатывается как есть. ?v= в оболочке
   пересчитывается по сжатому файлу (check-deploy-folder сверяет его с sha1 файла). */
['zone-sim.js', 'zone-replay.js', 'mp.js'].forEach(f => {
  const p = path.join(OUT, f); if (!fs.existsSync(p)) return;
  minifyJs(p);
  const v = crypto.createHash('sha1').update(fs.readFileSync(p)).digest('hex').slice(0, 8);
  const shellPath = path.join(OUT, 'index.html');
  const re = new RegExp(f.replace(/[.]/g, '[.]') + '[?]v=[0-9a-f]+', 'g');
  fs.writeFileSync(shellPath, fs.readFileSync(shellPath, 'utf8').replace(re, f + '?v=' + v), 'utf8');
});
(function stripShellScripts() {
  const shellPath = path.join(OUT, 'index.html');
  let shell = fs.readFileSync(shellPath, 'utf8'), n = 0, k = 0;
  const tmp = path.join(OUT, '.inline-tmp.js');
  shell = shell.replace(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g, (all, attrs, body) => {
    if (/ld\+json/.test(attrs) || !/\/\*|\/\//.test(body)) return all;
    n++;
    fs.writeFileSync(tmp, body, 'utf8');
    minifyJs(tmp);
    const min = fs.readFileSync(tmp, 'utf8');
    if (!min.trim() && body.trim()) return all;
    k++;
    return '<script' + attrs + '>' + min + '</script>';
  });
  try { fs.unlinkSync(tmp); } catch (_) {}
  fs.writeFileSync(shellPath, shell, 'utf8');
  console.log('скрипты оболочки без комментариев: ' + k + ' из ' + n);
})();

/* ---- ВОРКЕРУ — ВЕРСИЯ И СПИСОК ТОГО, ЧТО КЛАСТЬ СРАЗУ -------------------
 *
 * sw.js в репозитории лежит с метками вместо версии: там ей взяться неоткуда,
 * а хеши скриптов известны только здесь. Версия — хеш app.js, поэтому у новой
 * сборки другие имена кэшей и старые чистятся сами (см. activate).
 *
 * В список кладётся то, без чего страница не откроется: сама оболочка, четыре
 * скрипта и шрифты. Фото и арт сюда НЕ попадают — их двадцать пять мегабайт,
 * и качать их наперёд ради второго захода незачем: они лягут в кэш по дороге,
 * когда понадобятся. */
(function stampSw() {
  const swPath = path.join(OUT, 'sw.js');
  if (!fs.existsSync(swPath)) return;
  const shell = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
  const scripts = [];
  const re = /<script[^>]*src="([^"]+\.js\?v=[0-9a-f]+)"/g;
  let m;
  while ((m = re.exec(shell))) scripts.push('./' + m[1]);
  const fonts = fs.existsSync(path.join(OUT, 'fonts'))
    ? fs.readdirSync(path.join(OUT, 'fonts')).map(f => './fonts/' + f) : [];
  const core = ['./'].concat(scripts, fonts);
  const sw = fs.readFileSync(swPath, 'utf8')
    .replace("'__VERSION__'", JSON.stringify(hash))
    .replace('__CORE__', JSON.stringify(core));
  fs.writeFileSync(swPath, sw, 'utf8');
  console.log('воркер: версия ' + hash + ', в список положено ' + core.length + ' адресов');
})();

/* Страницы игроков (/player/<ник>, /players) и их адреса в sitemap.xml — см. build-player-pages.js. */
require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'build-player-pages.js'), OUT], { stdio: 'inherit' });
/* Прогноз финала FNCS Solos 2026 (/predict/fncs-solos-2026) — см. build-solos-predict.js. */
// Итоги финала для «прогноз против факта» — см. fetch-solos-results.js; нет сети — без них.
try { require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'fetch-solos-results.js')], { stdio: 'inherit' }); } catch (e) {}
require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'build-solos-predict.js'), OUT], { stdio: 'inherit' });
/* Вкладка Competitive (/competitive) — см. build-competitive.js. Свежий календарь и результаты месяца тянет
   fetch-competitive.js; нет сети — страница собирается из того, что уже лежит в tools/measured.
   Перед ним Liquipedia: список сторонних турниров года (раз в сутки), их места и призы (только свежие), трансферы. */
['fetch-lan-list.js', 'fetch-lan-lq.js', 'fetch-transfers.js'].forEach(f => {
  try { require('child_process').execFileSync(process.execPath, [path.join(__dirname, f)], { stdio: 'inherit' }); }
  catch (e) { console.log('competitive: ' + f + ' не обновился, беру прежнее'); }
});
try { require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'fetch-competitive.js')], { stdio: 'inherit' }); }
catch (e) { console.log('competitive: данные не обновились, беру прежние'); }
require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'build-competitive.js'), OUT], { stdio: 'inherit' });

/* Главная на каждом языке (/ru/, /fr/, …) с hreflang и строками в sitemap.xml — см. build-lang-pages.js.
   Снимок текста передаётся файлом и удаляется: на сайт он не едет. */
(function langPages() {
  const dumpPath = path.join(OUT, '__i18n-dumps.json');
  fs.writeFileSync(dumpPath, JSON.stringify(DUMPS || {}), 'utf8');
  try { require('child_process').execFileSync(process.execPath, [path.join(__dirname, 'build-lang-pages.js'), OUT, dumpPath], { stdio: 'inherit' }); }
  finally { fs.rmSync(dumpPath, { force: true }); }
})();

const count = (function walk(d) {
  return fs.readdirSync(d, { withFileTypes: true })
    .reduce((n, e) => n + (e.isDirectory() ? walk(path.join(d, e.name)) : 1), 0);
})(OUT);
const kb = f => (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(0) + ' КБ';
console.log('папка: ' + OUT);
console.log('файлов: ' + count + ' (лимит drag&drop у Cloudflare — 1000)');
console.log('index.html: ' + kb('index.html') + ', app.js: ' + kb('app.js') + ' (?v=' + hash + ')');
console.log('текста первого экрана вшито: ' + prefilled + ' подписей');
console.log('дальше: node tools/check-deploy-folder.js "' + OUT + '"');
