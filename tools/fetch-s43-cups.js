// Сезон S43 (One Piece) для карточек: таблицы мест соревновательных турниров ПК, кроме финала Solo Reload (он в
// comp-results): отбор Solo Reload (третий раунд), два хита, Last Chance; Trios Cash Cup и Squads Victory Cup (финальные
// раунды). Скин-капы, мобильные, консольные, Zero Build, Arena и Ranked не берутся. eucompetitive APISYSTEMV2,
// eventId и windowId из calendar.php. Таблица, где у всех 0 очков (снята до игр), не сохраняется.
//   node tools/fetch-s43-cups.js   → tools/measured/s43-cups.json {windowId: {k, region, top: [[rank, pts, ids, names, cc]]}}
const fs = require('fs'), path = require('path');
const OUT = path.join(__dirname, 'measured', 's43-cups.json');
const API = 'https://eucompetitive.com/APISYSTEMV2';
const UA = { headers: { 'User-Agent': 'Mozilla/5.0 fncsdraft' } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const KIND = w =>
  /^S43_FNCSSoloReloadQualifiers_Qual1Round3_/.test(w) ? 'qual' :
  /^S43_FNCSSoloReload_HeatsStage_Heat\d_/.test(w) ? 'heat' :
  /^S43_FNCSSoloReload_LastChanceQualifier_/.test(w) ? 'lcq' :
  /^S43_TriosCashCup_Event\d+_/.test(w) ? 'cup' :
  /^S43_SquadsVictoryCup_Event\d+_Round2_/.test(w) ? 'cup' : null;
(async () => {
  const have = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
  const c = await (await fetch(API + '/calendar.php?season=S43&region=ALL', UA)).json();
  const arr = Array.isArray(c) ? c : Object.values(c).find(Array.isArray);
  const jobs = arr.filter(x => KIND(x.windowId) && x.status === 'ended' && !(have[x.windowId] && have[x.windowId].top.length));
  console.log('окон к закачке: ' + jobs.length);
  for (const x of jobs) {
    const j = await (await fetch(API + '/leaderboard.php?eventId=' + encodeURIComponent(x.eventId) + '&eventWindowId=' + encodeURIComponent(x.windowId), UA)).json().catch(() => null);
    const e = ((j && j.entries) || []).slice(0, 100);
    if (e.length && e.some(y => y.pointsEarned > 0)) {
      have[x.windowId] = { k: KIND(x.windowId), region: x.region, top: e.map(y => [y.rank, y.pointsEarned, y.teamAccountIds || [],
        (y.customNames && y.customNames.some(Boolean) ? y.customNames : y.teamAccountDisplayNames) || [], (y.customCountries || []).map(s => s ? String(s).toLowerCase() : null)]) };
    }
    console.log('  ' + x.windowId + ' ' + e.length);
    await sleep(2500);
  }
  fs.writeFileSync(OUT, JSON.stringify(have));
  console.log('всего окон: ' + Object.keys(have).length);
})().catch(e => { console.error(e.message); process.exit(1); });
