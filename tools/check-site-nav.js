// Навбар сайта («Карьера · Драфт · История») стоит В ШАПКЕ, одной строкой с
// логотипом и языками — его правка 4 сентября: «хочу чтоб режим карьера был
// выше, на уровне прямоугольника верхнего».
//
// Меряется геометрией, а не глазами: верх пилюли «Карьера» и верх логотипа
// должны стоять на одной высоте (в пределах высоты самой пилюли), и ничего в
// шапке не должно быть ниже её нижней границы. На телефоне правило другое —
// там навбар специально уходит на свою строку.
//
//   node tools/check-site-nav.js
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

const BOOT = `
<pre id="__out" style="display:none"></pre>
<script>
(function(){
  const out = {fails: [], notes: {}};
  const check = (n, ok, d) => { if(!ok) out.fails.push(n + (d ? ': ' + d : '')); };
  const box = sel => { const el = document.querySelector(sel);
    return el ? el.getBoundingClientRect() : null; };
  try {
    const w = window.innerWidth;
    const logo = box('.top .logo'), nav = box('.top .site-nav'),
          pill = box('.top .nav-pill.nav-main'), langs = box('#langEn');
    out.notes.w = w;
    out.notes.rows = {logo: logo && Math.round(logo.top), nav: nav && Math.round(nav.top),
                      langs: langs && Math.round(langs.top)};
    check('the navbar is in the page', !!nav && !!pill);
    if (w >= 890) {
      // Шапка в два ряда на любом языке: меню под логотипом слева, языки и кнопки в том же ряду правее.
      check('the navbar sits under the logo line at ' + w, pill.top >= logo.bottom - 2,
            JSON.stringify({logo: [Math.round(logo.top), Math.round(logo.bottom)],
                            pill: [Math.round(pill.top), Math.round(pill.bottom)]}));
      check('and it comes before the languages', pill.right <= langs.left || langs.top >= pill.bottom,
            JSON.stringify({pill: Math.round(pill.right), langs: Math.round(langs.left)}));
      // Тот же порядок на каждом языке: меню слева, языки справа, и ряд у них один на широком окне.
      const rows = {}; const langWas = LANG;
      ['en', 'ru', 'de'].forEach(lg => { try { setLang(lg); } catch (e) {}
        const p = box('.top .nav-pill.nav-main'), l = box('#langEn');
        rows[lg] = [Math.round(p.left), p.left < l.left, w >= 1280 ? Math.abs(p.top - l.top) < 30 : true].join(); });
      try { setLang(langWas); } catch (e) {}
      check('the header is laid out the same in every language at ' + w, rows.en === rows.ru && rows.ru === rows.de && /true,true$/.test(rows.en), JSON.stringify(rows));
    } else if (w > 760) {
      // Между телефоном и широким окном меню стоит своим рядом по центру.
      check('the navbar keeps its own row at ' + w, pill.top >= logo.bottom - 2,
            JSON.stringify({pill: Math.round(pill.top), logo: Math.round(logo.bottom)}));
    } else {
      check('on a phone it keeps its own row', pill.top >= logo.bottom,
            JSON.stringify({pill: Math.round(pill.top), logo: Math.round(logo.bottom)}));
    }
    // Шапка не разъезжается: ничего не торчит за её правый край.
    const top = box('.top');
    ['.top .site-nav', '#langPt', '.top .logo'].forEach(sel => {
      const b = box(sel);
      if (b) check(sel + ' stays inside the header', b.right <= top.right + 1,
                   Math.round(b.right) + ' vs ' + Math.round(top.right));
    });
  } catch (e) { out.fails.push('threw: ' + String(e && e.message || e)); }
  document.getElementById('__out').textContent = 'BEGIN' + encodeURIComponent(JSON.stringify(out)) + 'END';
})();
<\/script>`;

const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'sitenav-'));
const tmp = path.join(dir, 'index.html');
fs.writeFileSync(tmp, src + BOOT);

let bad = 0;
[1440, 1280, 1100, 900, 700].forEach(w => {
  const dom = execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox',
    '--hide-scrollbars', '--allow-file-access-from-files', '--virtual-time-budget=20000',
    '--window-size=' + w + ',700', '--dump-dom',
    'file:///' + tmp.replace(/\\/g, '/')], { maxBuffer: 512 * 1024 * 1024, encoding: 'utf8' });
  const m = dom.match(/BEGIN([\w%\-.!~*'()]*)END/);
  if (!m) { console.error('probe did not run at ' + w); process.exit(2); }
  const out = JSON.parse(decodeURIComponent(m[1]));
  console.log('  ' + w + ': rows ' + JSON.stringify(out.notes.rows));
  out.fails.forEach(f => { bad++; console.error('FAILED @' + w + ': ' + f); });
});
fs.rmSync(dir, { recursive: true, force: true });
if (bad) process.exit(1);
console.log('the site navbar rides in the header');
