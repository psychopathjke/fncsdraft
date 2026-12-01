// Spatial storm simulation for All FNCS duos.
//
// Pure by contract: this file touches no DOM, no globals from index.html, and
// no clock. Everything variable is passed in. That is what lets the same code
// run in the browser and under node, and it is what makes the calibration run
// in tools/zone-sim-test.js meaningful — it exercises the real engine, not a
// copy of it.
(function(root){
  'use strict';

  var VERSION = '1.0.0';

  // mulberry32. Small, fast, and good enough that 100k draws average 0.5 to
  // three decimals — which is the only property the simulation needs from it.
  // Seeded rather than Math.random so a game can be replayed exactly, which is
  // how a balance regression gets pinned to a specific lobby instead of being
  // argued about.
  function createRng(seed){
    var a = (seed >>> 0) || 1;
    return function(){
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // The storm table, read off the telemetry of one real Grand Final — FNCS 2026
  // EU, session f017a3a9, 49 duos. `tools/real-match.json` holds the extract and
  // `node tools/real-match.js` reprints every number below from it.
  //
  // Wait and shrink are seconds; dps is health per second; radius is world units
  // (percent of map width); surgeAt is the number of players who have to be
  // alive before Storm Surge starts.
  //
  // Eleven zones, not twelve, and the radii are not the ones this file used to
  // carry. Both of those were read off screenshots, and screenshots turned out
  // to be good to about zone 4 and badly wrong after it: the guessed zone 6 was
  // 19% of the first circle where the real one is 10.5%, zone 7 13.6% against
  // 5.3%, zone 8 9.2% against 2.6%. The late circles were two to three times too
  // wide, so the endgame never got dense enough to kill anybody, and the engine
  // had been tuned to make up the difference by having the lobby brawl in zone 1
  // instead. That is the whole reason the leader could not hold a placement.
  //
  // Scale: the elimination coordinates span 200,000 game units across the
  // island, and the app's own land mask spans 83 units of map width, so one
  // world unit is 2,410 game units. Every radius below is the logged one through
  // that conversion.
  //
  //   zone      1     2     3     4     5     6    7    8    9   10   11
  //   logged 95000 75000 52500 32500 20000 10000 5000 2500 1650 1100 1000  game units
  //   share   100%   79%   55%   34%   21%  10.5% 5.3% 2.6% 1.7% 1.2% 1.1%  of zone 1
  //
  // Durations are the gaps between logged zone updates, split into wait and
  // shrink on the published table's ratio for that zone. Damage and the surge
  // thresholds are the published columns and are unchanged — the log does not
  // contradict them.
  var PHASES = [
    {zone:1,  waitSec:66, shrinkSec:59,  dps:1,  radius:39.43, surgeAt:Infinity},
    {zone:2,  waitSec:98, shrinkSec:97,  dps:1,  radius:31.13, surgeAt:90},
    {zone:3,  waitSec:75, shrinkSec:75,  dps:2,  radius:21.79, surgeAt:90},
    {zone:4,  waitSec:80, shrinkSec:70,  dps:5,  radius:13.49, surgeAt:74},
    {zone:5,  waitSec:70, shrinkSec:85,  dps:8,  radius:8.30,  surgeAt:60},
    {zone:6,  waitSec:37, shrinkSec:73,  dps:10, radius:4.15,  surgeAt:50},
    {zone:7,  waitSec:0,  shrinkSec:110, dps:10, radius:2.08,  surgeAt:40},
    {zone:8,  waitSec:0,  shrinkSec:95,  dps:10, radius:1.04,  surgeAt:36},
    {zone:9,  waitSec:0,  shrinkSec:80,  dps:10, radius:0.68,  surgeAt:26},
    {zone:10, waitSec:0,  shrinkSec:55,  dps:10, radius:0.46,  surgeAt:26},
    {zone:11, waitSec:0,  shrinkSec:51,  dps:10, radius:0.42,  surgeAt:26}
  ];

  // How far the centre of the circle moves from one phase to the next, in world
  // units.
  //
  // Three of them settled it, and the answer is that the storm is on rails.
  // From zone 5 down the distance is the same in all three matches to the unit —
  // 32500, 20000, 15000, 12000, 10000, 7350 and 7350 game units — while the
  // direction is different every time. The schedule is fixed; only where it goes
  // is drawn.
  //
  // Zones 2 to 4 are the exception, and they are drawn: 5.2, 8.2, 6.1 / 7.8,
  // 3.7, 7.9 / 0.5, 6.9, 8.2 world units across the three, every one of them
  // inside the gap between the old radius and the new one, and several of them
  // right up against it. That is the nesting rule the first design guessed at,
  // and it is right — for those three zones. So the early circle closes inside
  // the one it came from and rotating is a choice of where to stand; from zone 5
  // the circle is smaller than its own drift and lands somewhere else entirely.
  //
  // null means "draw it inside the nesting budget".
  var DRIFT = [null, null, null, null, 13.49, 8.30, 6.23, 4.98, 4.15, 3.05, 3.05];

  /* ШТОРМ И СЮРДЖ ПО ГОДАМ (29.10.2026, его «в каждом чаптере были разные зоны и сюрдж правила»).
     Таблицы шторма только для соревновательных Epic не публиковала ни разу; по вики (Competitive
     (Gamemode)) соревновательный режим менял лишь движение кругов, а размеры и время брал из обычной
     таблицы. Поэтому:
       до 10.03.2023 (Глава 1 – Глава 4 S1) — обычная таблица того времени, 9 кругов (вики «The Storm»,
         старые правки): ждать 200 120 90 80 50 30 0 0 0, сжатие 180 (с 2020 — 240) 120 90 70 60 60 55
         45 75, урон 1 1 2 5 8 10 10 10 10. Первый круг — тот же, что у реплея 2026 (остров у каждой
         главы свой, абсолютный масштаб карт не сверен), дальше доли по вики, см. ниже.
         Движение — правило соревновательного режима (вики Competitive (Gamemode), Арена и турниры Глав 1–2;
         с v10.20 подвижные круги остались только в соревновательном): круги 2–4 внутри прошлого, 5-й
         «наполовину снаружи» (центр на краю прошлого круга), 6–9 «формируются снаружи» (центр за краем
         прошлого), у 7–9 ожидания нет. Размеры и сдвиги — таблица вики The Storm (старые правки, с v6.00
         2018 до C4S1; «м» вики = 100 игровых единиц, сверено с реплеем 2026): радиус 800 400 200 100 50
         25 16.5 10.9 0, сдвиг центра 0 0 0 0 100 143 127 74 130. Круг едет, а не прыгает (v5.00: «moves &
         shrinks to the new location») — движок так и рисует. Берётся доля от первого круга; направление
         случайное, по суше.
       с 10.03.2023 (Глава 4 S2, 12 кругов у Epic) — PHASES, реплей финала 2026: ближайшее измеренное.
     Пороги сюрджа (живых игроков больше N — бьёт):
       до 19.07.2022 — 70 70 50 50 30 (AMA Epic, июнь 2019; в Главе 2 изменений не нашлось),
       с 19.07.2022 — 64 54 44 40 30 (новость Epic C3S3),
       с 10.03.2023 — 90 90 78 64 54 44 40 30 (трио 90 90 78 63 54 42 39 30; FortniteStatus),
       с 20.02.2024 — 90 90 74 60 50 40 36 26 (FortniteStatus) — это и есть PHASES.
     Удар везде 25 за 5 секунд (в 2022 месяц было 10 секунд — не берём). Чистый урон (нанесённый минус
     полученный) — с 23.10.2025 во всех турнирах; до того сюрдж смотрел только на нанесённый.
     Источники и пробелы — tools/measured/storm-eras.md. */
  /* СИФОН ПО ЭПОХАМ (за элиминацию, не за нок; Reload — никогда). {hp, sh, hot}: hp — сколько всего, sh — может ли остаток уйти
     в щит, hot — даётся не сразу, а за столько секунд.
       14.11.2018 (Pop-Up Cup, v6.30) – 22.05.2023: 50 здоровья, на полном — в щит (вики Competitive (Gamemode): «50 health and/or
         shield»; Dexerto 04.12.2018); снят из турниров вместе с запуском Ranked (Fortnite Status 22.05.2023).
       22.05.2023 – 24.09.2024: нет.
       24.09 – 30.11.2024, Siphon Trials (fortnite.com, 24.09.2024), неделя — свой вариант: 40 эфф. здоровья, 50, 25, 75 здоровья
         за время без щита (хотфикс: 5 за тик 0.5 с, 7.1 с), 50 здоровья без щита, 25 здоровья + 25 щита (с 29.10 до конца главы).
       с 1.12.2024 (Chapter 6, FNCS Major 1 2025) и дальше: 75 здоровья за 5 секунд, щита нет (Epic, 02.12.2024; вики Ranked).
     Reload — отдельно, reloadPhasesFor: до 26.08.2025 без сифона.
     «Эффективное здоровье» — здоровье, остаток в щит. 25+25 — до 25 в каждое. */
  var SIPHON_ERAS = [
    ['2018-11-14', {hp:50, sh:true,  hot:0}],
    ['2023-05-22', null],
    ['2024-09-24', {hp:40, sh:true,  hot:0}],
    ['2024-10-01', {hp:50, sh:true,  hot:0}],
    ['2024-10-08', {hp:25, sh:true,  hot:0}],
    ['2024-10-15', {hp:75, sh:false, hot:7}],
    ['2024-10-22', {hp:50, sh:false, hot:0}],
    ['2024-10-29', {hp:25, sh:true,  hot:0, split:25}],
    ['2024-12-01', {hp:75, sh:false, hot:5}]
  ];
  function siphonFor(d){
    var out = null;
    for(var i=0;i<SIPHON_ERAS.length;i++) if(d >= SIPHON_ERAS[i][0]) out = SIPHON_ERAS[i][1];
    return out;
  }
  function withSurge(base, list){
    // list — пороги со второго круга; дальше последнего — последний.
    return base.map(function(ph, i){
      var at = i === 0 ? Infinity : list[Math.min(i - 1, list.length - 1)];
      return {zone:ph.zone, waitSec:ph.waitSec, shrinkSec:ph.shrinkSec, dps:ph.dps, radius:ph.radius, surgeAt:at};
    });
  }
  function oldStorm(shrink1){
    var r1 = PHASES[0].radius, size = [800, 400, 200, 100, 50, 25, 16.5, 10.9, 4];  // последний 0 у Epic, у движка — точка
    var wait = [200, 120, 90, 80, 50, 30, 0, 0, 0], shrink = [shrink1, 120, 90, 70, 60, 60, 55, 45, 75], dps = [1, 1, 2, 5, 8, 10, 10, 10, 10];
    return size.map(function(s, i){ return {zone:i + 1, waitSec:wait[i], shrinkSec:shrink[i], dps:dps[i], radius:r1 * s / 800, surgeAt:Infinity}; });
  }
  // day — 'YYYY-MM-DD'; squadSize 3 — трио. Возвращает таблицу кругов; .drift — измеренный дрейф или пусто,
  // .net — сюрдж по чистому урону. Без даты — нынешние правила.
  function phasesFor(day, squadSize){
    var d = String(day || '9999'), out;
    if(d < '2023-03-10'){
      out = withSurge(oldStorm(d < '2020-01-01' ? 180 : 240), d < '2022-07-19' ? [70, 70, 50, 50, 30] : [64, 54, 44, 40, 30]);
      // Сдвиг центра по вики (м), в долях первого круга; 1–4 — внутри прошлого.
      var MOVE = [null, null, null, null, 100, 143, 127, 74, 130], r1 = out[0].radius;
      out.drift = MOVE.map(function(m){ return m == null ? null : r1 * m / 800; });
    } else {
      out = d < '2024-02-20'
        ? withSurge(PHASES, squadSize === 3 ? [90, 90, 78, 63, 54, 42, 39, 30] : [90, 90, 78, 64, 54, 44, 40, 30])
        : PHASES.slice();
      out.drift = DRIFT;
    }
    out.net = d >= '2025-10-23';
    out.siphon = siphonFor(d);
    // Ребут по годам (см. REBOOT_RATE): фургонов нет до 10.04.2019 и 19.04–04.05.2019; карточка 270 с в Главе 2 S8.
    out.rebootUntil = (d < '2019-04-10' || (d >= '2019-04-19' && d < '2019-05-04')) ? 0 : Infinity;
    out.rebootCard = (d >= '2021-09-13' && d < '2021-12-05') ? 270 : 90;
    return out;
  }

  // Rejection-sample a point on the island. The landing rectangles already
  // describe where the playable ground is — they were placed POI by POI — so no
  // second map is needed. If the sampler cannot find land in 60 tries the
  // constraint is too tight to satisfy and the unconstrained point is returned;
  // that is rare and a circle centre slightly offshore is survivable.
  // `exact` picks the distance out of the caller's hands: the late storm moves a
  // measured distance and only chooses a direction, so the sampler turns rather
  // than reaches when it is looking for land.
  function sampleLand(rng, land, aspect, cx, cy, maxMove, exact){
    var fallbackX = cx, fallbackY = cy;
    for(var i=0;i<60;i++){
      var ang = rng() * Math.PI * 2;
      var rad = exact ? maxMove : Math.sqrt(rng()) * maxMove;  // sqrt for uniform area, not centre-heavy
      var x = cx + Math.cos(ang) * rad;
      var y = cy + Math.sin(ang) * rad;
      if(i === 0){ fallbackX = x; fallbackY = y; }
      var px = x, py = y / aspect;            // back to map percent to test the rectangles
      for(var j=0;j<land.length;j++){
        var r = land[j];
        if(px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h) return {x:x, y:y};
      }
    }
    return {x:fallbackX, y:fallbackY};
  }

  /* ШТОРМ RELOAD — свой. Двенадцать реплеев Reload Elite Series 4 EU (финал
     и первый хит, Tracker, 6 сентября 2026): 12 кругов, карта 102 700 на
     112 564 игровых единиц (БР — 234 000), сетка островов r1–r4 в приложении
     занимает 57 единиц мира по ширине — 1 800 игровых на единицу мира. Радиусы
     — куда сжимается круг фазы (NextRadius), ожидание и сжатие — из
     StartShrinkTime/FinishShrinkTime (совпали во всех двенадцати играх до
     секунды):
       круг      1     2     3     4     5     6     7     8     9    10    11
       радиус  60000 42500 32000 26500 20000 10000 5000  2500  1650  1090  1080
       ждать    120    90    95    90    50    50    50    35    20     0     0
       сжатие    90    90    95    90    70    66    63    60    60    55    50
     Сёрдж не бил ни разу (0 тиков по 25 в 12 играх, 40 игроков) — порогов
     нет. Урон шторма по кругу — таблица БР, реплей его не пишет. Живых
     отрядов на старте кругов (среднее 12 игр, из 20–21): 20.8 20.0 19.9 19.9
     19.8 19.7 19.3 18.8 18.3 16.8 14.1 10.8 — Reload-финал почти не теряет
     никого до девятого круга и решается в трёх последних. */
  var RELOAD_UNIT = 1800;
  var RELOAD_PHASES = [
    {zone:1,  waitSec:120, shrinkSec:90, dps:1,  radius:60000/RELOAD_UNIT, surgeAt:Infinity},
    {zone:2,  waitSec:90,  shrinkSec:90, dps:1,  radius:42500/RELOAD_UNIT, surgeAt:Infinity},
    {zone:3,  waitSec:95,  shrinkSec:95, dps:2,  radius:32000/RELOAD_UNIT, surgeAt:Infinity},
    {zone:4,  waitSec:90,  shrinkSec:90, dps:5,  radius:26500/RELOAD_UNIT, surgeAt:Infinity},
    {zone:5,  waitSec:50,  shrinkSec:70, dps:8,  radius:20000/RELOAD_UNIT, surgeAt:Infinity},
    {zone:6,  waitSec:50,  shrinkSec:66, dps:10, radius:10000/RELOAD_UNIT, surgeAt:Infinity},
    {zone:7,  waitSec:50,  shrinkSec:63, dps:10, radius:5000/RELOAD_UNIT,  surgeAt:Infinity},
    {zone:8,  waitSec:35,  shrinkSec:60, dps:10, radius:2500/RELOAD_UNIT,  surgeAt:Infinity},
    {zone:9,  waitSec:20,  shrinkSec:60, dps:10, radius:1650/RELOAD_UNIT,  surgeAt:Infinity},
    {zone:10, waitSec:0,   shrinkSec:55, dps:10, radius:1090/RELOAD_UNIT,  surgeAt:Infinity},
    {zone:11, waitSec:0,   shrinkSec:50, dps:10, radius:1080/RELOAD_UNIT,  surgeAt:Infinity}
  ];
  /* Движение кругов Reload (30.10, его «зоны должны быть динамические как в настоящей игре»). Без drift круги Reload
     сжимались каждый внутри прошлого — неподвижная мишень. Соревновательный шторм по вики (Competitive (Gamemode),
     tools/measured/storm-eras.md): с пятого круга центр уходит на край прошлого («half in, half out»), дальше круги
     едут целиком — то же правило, что у БР (DRIFT: сдвиг круга i = радиус круга i−1, замерено на трёх реплеях).
     Центры кругов в реплеях Reload не снимались, поэтому правило БР, а не своё число. */
  RELOAD_PHASES.drift = RELOAD_PHASES.map(function(ph, i){ return i >= 4 ? RELOAD_PHASES[i-1].radius : null; });
  /* Сифон в Reload. В Siphon Trials 2024 Epic прямо исключил Reload («Reload tournaments will not have Siphon»). 26.08.2025
     @FNCompetitive: «We've added Siphon in Ranked Reload» (вместе со штормом как на FNCS Pro-Am 2025). Про турниры Reload
     отдельного слова не нашлось; с 2023 у Epic правило «что в Ranked — то и в турнирах», поэтому с 26.08.2025 и здесь. Сколько
     давали в Reload — не сказано; берётся турнирный вариант того времени (75 здоровья за 5 с). Вывод, не факт. */
  var RELOAD_SIPHON_FROM = '2025-08-26';
  function reloadPhasesFor(day){
    var out = RELOAD_PHASES.slice();
    out.drift = RELOAD_PHASES.drift;
    out.siphon = String(day || '9999') >= RELOAD_SIPHON_FROM ? siphonFor(String(day || '9999')) : null;
    return out;
  }

  function generateZonePlan(opts){
    var rng = opts.rng, land = opts.land, aspect = opts.aspect;
    // Своя таблица шторма (Reload) — иначе БР. Дрейф центра у Reload не
    // измерен — рисуется где угодно внутри разницы радиусов, как у БР в 2–4.
    var phases = opts.phases || PHASES;
    var drift = opts.phases ? (opts.phases.drift || []) : DRIFT;

    // Zone 0 is the whole island: the centre of the bounding box of the land,
    // with a radius that reaches its corners.
    var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    land.forEach(function(r){
      if(r.x < minX) minX = r.x;
      if(r.x + r.w > maxX) maxX = r.x + r.w;
      if(r.y * aspect < minY) minY = r.y * aspect;
      if((r.y + r.h) * aspect > maxY) maxY = (r.y + r.h) * aspect;
    });
    var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    var radius = Math.hypot(maxX - minX, maxY - minY) / 2;

    var plan = [];
    for(var i=0;i<phases.length;i++){
      var ph = phases[i];
      // The first circle is placed on the island rather than drifted onto it —
      // there is no previous circle to drift from, and the three logged ones
      // landed 14, 10 and 8 world units off the centre of the island, which is
      // the room inside the island's own radius. Zones 2 to 4 drift anywhere
      // inside the gap between the radii. From zone 5 the distance is the
      // measured one and only the bearing is drawn.
      var scheduled = drift[i];
      var budget = i === 0 ? Math.max(0, radius - ph.radius)
                 : (scheduled == null ? Math.max(0, radius - ph.radius) : scheduled);
      var next = sampleLand(rng, land, aspect, cx, cy, budget, scheduled != null);
      plan.push({
        zone: ph.zone,
        cx: next.x, cy: next.y, radius: ph.radius,
        fromCx: cx, fromCy: cy, fromRadius: radius,
        waitSec: ph.waitSec, shrinkSec: ph.shrinkSec, dps: ph.dps, surgeAt: ph.surgeAt
      });
      cx = next.x; cy = next.y; radius = ph.radius;
    }
    return plan;
  }

  // World units per second, measured. Every team in the logged match reports the
  // ground distance it covered and how long it was alive; the median of the two
  // divided is 705 game units a second, which is 0.29 world units. The number
  // this file carried before the log arrived was 0.25, guessed from how long a
  // rotation ought to take, so this is a small correction to a good guess.
  //
  // It is net pace over a whole match, idling included, which is exactly what
  // the engine needs: the question here is when a squad arrives, not how fast it
  // can sprint. Everyone moves at it and nobody moves faster — in Fortnite
  // everybody has the same legs, and what separates squads is when they leave.
  // Making speed a skill would quietly turn END into "runs quicker".
  var SPEED = 0.29;

  // How many points a squad considers before committing to a rotation.
  var CANDIDATES = 12;

  // Weight of the crowding term against the travel term when scoring a
  // candidate. Crowding matters more: an empty spot you have to run to beats a
  // close spot with four squads already on it, which is the actual reasoning a
  // good team does.
  var CROWD_WEIGHT = 2.2;

  // Radius, as a fraction of the circle, inside which another squad counts as
  // crowding a candidate point.
  var CROWD_RADIUS = 0.4;

  // How far a squad's appetite for fights flips the crowding term from repulsion
  // to attraction. Zero in a final: there, empty ground is what everybody wants
  // and the leader's kills come from what walks into it.
  //
  // An open stage is the opposite. Its leader takes 9.8 to 12.8 eliminations a
  // match — six squads a game — and that is unreachable by engaging harder,
  // because after a kill or two there is simply nobody else within range. The
  // ceiling is spatial, not statistical. A squad that wants a kill race has to
  // rotate toward people, which is what this turns on.
  var CROWD_SEEK = 0;

  // How far a poor rotator's read of the map is smeared. Multiplied by
  // (1 - skill), so a perfect squad sees the map as it is and a hopeless one
  // sees noise. This is the main lever on how far apart good and bad squads
  // finish, and Task 8 of the plan is allowed to move it.
  var READ_NOISE = 8;

  function attr(team, key){
    var a = team.attrs || {};
    var v = a[key];
    return (typeof v === 'number') ? v : 50;
  }

  // One number in 0..1 standing for how well this squad rotates. END is the
  // share of points a team earns from placement rather than kills, so it is
  // already a measure of exactly this, and it carries the most weight. SUR is
  // average placement, which is the same thing observed from the other side.
  // Ping is deliberately absent: rotating and reading the storm play the same
  // on any connection, and ping's one job — winning trades — belongs to the
  // duel the caller injects.
  function rotationSkill(team){
    var end = attr(team, 'END'), sur = attr(team, 'SUR');
    return Math.max(0, Math.min(1, (end * 0.65 + sur * 0.35) / 100));
  }

  // How readily a squad goes looking for a fight. AIM is average eliminations
  // and CLU is Victory Royales per match — both are records of squads that took
  // fights and won them, which is exactly the disposition being modelled.
  function aggression(team){
    var aim = attr(team, 'AIM'), clu = attr(team, 'CLU');
    return Math.max(0, Math.min(1, (aim * 0.6 + clu * 0.4) / 100));
  }

  // How good this duo is overall, in 0..1 — all four attributes, because a duo
  // that rotates well and shoots well is one another squad would rather not
  // start something with. It decides who picks whom, never who wins: that stays
  // with the duel the caller injects.
  function strength(team){
    return Math.max(0, Math.min(1,
      (attr(team, 'END') + attr(team, 'SUR') + attr(team, 'AIM') + attr(team, 'CLU')) / 400));
  }

  function createSquads(teams, opts){
    var aspect = opts.aspect, startOf = opts.startOf;
    return teams.map(function(team){
      var p = startOf(team);
      // Киллы этой игры, видимые приложению по ходу (дуэль «лут с киллов», см. CC_KEY_LOOT в index.html).
      team._gElims = 0;
      // Пришла ли зона эндгейма к этому отряду (см. PULL_ZONE). Сброс, чтобы не осталась прошлая игра.
      team._zonePull = null;
      var size = (team.squad && team.squad.length) || 1;
      return {
        team: team,
        x: p.x, y: p.y * aspect,
        // Кто из отряда жив, по порядку team.squad (см. MEMBER_LOSS): отряд умирает целиком,
        // а игрок — и по одному, в выигранном файте.
        mAlive: (function(){ var a = []; for(var i=0;i<size;i++) a.push(true); return a; })(),
        mDiedAt: [],
        // Киллы каждого игрока (giveKill): кил получает один, не весь отряд.
        mK: (function(){ var a = []; for(var i=0;i<size;i++) a.push(0); return a; })(),
        lastK: -1,
        // Заводятся сразу, а не по ходу игры: поле, добавленное посреди игры в разном порядке у разных отрядов,
        // плодит формы объектов, и горячие циклы движка перестают оптимизироваться (замер 29.10: 12 → 38 мс на игру).
        _hit: 0, killedBy: null, mBy: null, mCard: (function(){ var a = []; for(var i=0;i<size;i++) a.push(0); return a; })(), reboots: 0, knocks: 0, revives: 0, siphoned: 0, busy: false, surgeNet: null, respawns: 0, droppedOut: false, leaveAt: null, held: null,
        // Щит и здоровье каждого игрока — для худа (memberVitals). Смерть решает общее hp отряда, как было.
        // Щит и здоровье игрока на полоске (memberVitals) и секунды без урона (с них начинается лечение).
        mSh: (function(){ var a = []; for(var i=0;i<size;i++) a.push(100); return a; })(),
        mHp: (function(){ var a = []; for(var i=0;i<size;i++) a.push(100); return a; })(),
        mQuiet: (function(){ var a = []; for(var i=0;i<size;i++) a.push(99); return a; })(),
        mDmg: 0,
        hp: 100,
        // The shield the HUD draws: drained by contact, refilled by the circle;
        // never part of dying. See CHIP_HP.
        shield: 100,
        alive: true,
        skill: rotationSkill(team),
        // _seekMul — план на вечер у своей команды (careerPlanAsk): «на элимы»
        // ищет драку чаще, «на место» реже. У всех остальных единица.
        seek: aggression(team) * (typeof team._seekMul === 'number' ? team._seekMul : 1),
        power: strength(team),
        target: null,
        heading: 0,
        deathCause: null,
        zoneReached: 0,
        place: 0,
        elims: 0,
        dealt: 0,
        taken: 0,
        // Health surge has taken off this squad over the game. Not read by the
        // engine; the surge-damage probe (career-surge-dmg-probe) sums it and
        // holds it against the 25-damage ticks counted in the real replays.
        surgeTaken: 0,
        // Seconds under the line since the last 5-second surge tick.
        surgeAcc: 0,
        // Under surge damage on the current tick. Read by the replay frame so
        // the kit panel on the map can say so; the engine itself never reads it.
        surged: false,
        // Which squad surge takes first when several have done equally little.
        // A stable per-squad draw rather than array order, because the callers
        // hand teams over in rating order and array order would quietly mean
        // surge always starts at the top of the table. simulateZoneGame fills
        // it from the game's own seed; left at zero it falls back to order.
        surgeTie: 0,
        feed: []
      };
    });
  }

  /* Сторона следующей зоны и удержание позиции (13.11, «делай, что реально нужно» про движок).
     after — круг ПОСЛЕ того, в который идём. Игрок его не видит, но про читают, куда тянет зона, и встают с её стороны:
     дальняя сторона — это потом долгая ротация через чужие отряды. Чтение — по навыку: ZONE_SIDE·skill за точку на стороне
     следующего центра, со своим шумом (READ_NOISE и так смазывает карту слабому). И своё место — тоже кандидат: если оно
     внутри круга, отряд может остаться (travel 0), как остаются в доме или в своих постройках, а не бегают каждый круг. */
  var ZONE_SIDE = 1.0, HOLD_IN = 0.9;
  /* Позиция по выбору игрока (team._pos, ccAskPos в index.html): только у людей, бота не касается.
       side   — со стороны следующей зоны, читает как сильнейший (вес ZONE_SIDE×POS_SIDE_MUL, навык 1);
       hold   — своё место, если оно внутри круга (как дом или свои постройки); снаружи — как обычно;
       center — к центру: край не тянет (edge с минусом), зато ближе к толпе. */
  var POS_SIDE_MUL = 2;
  function chooseTarget(squad, phase, squads, rng, after){
    var best = null, bestScore = -Infinity;
    var pos = squad.team && squad.team._pos;
    if(pos === 'hold' && Math.hypot(squad.x - phase.cx, squad.y - phase.cy) < phase.radius * HOLD_IN){
      rng(); return {x: squad.x, y: squad.y};
    }
    /* Точка, поставленная на карте (ccAskPath, 14.11): {x, y, cx, cy} — для того круга, центр которого cx/cy. В нём отряд
       идёт ровно туда, если точка внутри; в других кругах — как обычно. */
    if(pos && typeof pos === 'object' && Math.abs(pos.cx - phase.cx) < 0.5 && Math.abs(pos.cy - phase.cy) < 0.5 &&
       Math.hypot(pos.x - phase.cx, pos.y - phase.cy) < phase.radius){
      rng(); return {x: pos.x, y: pos.y};
    }
    if(pos && typeof pos === 'object') pos = null;
    var ax = 0, ay = 0, al = 0;
    if(after){ ax = after.cx - phase.cx; ay = after.cy - phase.cy; al = Math.hypot(ax, ay); }
    var stayIn = Math.hypot(squad.x - phase.cx, squad.y - phase.cy) < phase.radius * HOLD_IN;
    for(var i=0;i<CANDIDATES + (stayIn ? 1 : 0);i++){
      var x, y, rad;
      if(i === CANDIDATES){ x = squad.x; y = squad.y; rad = Math.hypot(x - phase.cx, y - phase.cy); }
      else {
        var ang = rng() * Math.PI * 2;
        rad = Math.sqrt(rng()) * phase.radius;
        x = phase.cx + Math.cos(ang) * rad;
        y = phase.cy + Math.sin(ang) * rad;
      }

      // Crowding: how many other living squads are already near this point.
      var crowd = 0;
      for(var j=0;j<squads.length;j++){
        var o = squads[j];
        if(o === squad || !o.alive) continue;
        var ox = o.x - x, oy = o.y - y, cr = phase.radius * CROWD_RADIUS;
        if(ox*ox + oy*oy < cr * cr) crowd++;
      }

      // Travel: how far this squad has to go, normalised so the term is
      // comparable across zone 1 and zone 9.
      var travel = Math.hypot(squad.x - x, squad.y - y) / Math.max(phase.radius, 0.001);

      // Edge: how far out in the circle the point is. Positive, because the
      // edge is where you want to be — behind you is storm rather than an enemy,
      // so it is one direction you do not have to hold.
      var edge = rad / Math.max(phase.radius, 0.001);
      if(pos === 'center') edge = -edge;

      var score = -(CROWD_WEIGHT - CROWD_SEEK * squad.seek) * crowd - travel + edge;
      // Сторона следующей зоны: +1 точно в её сторону от центра, −1 с противоположной, по краю круга.
      if(al > 1e-6) score += ZONE_SIDE * (pos === 'side' ? POS_SIDE_MUL : squad.skill) * ((x - phase.cx) * ax + (y - phase.cy) * ay) / (Math.max(phase.radius, 0.001) * al);

      // Noise scaled by the inverse of skill. A perfect rotator reads the map
      // as it is; a poor one reads a smeared version of it and picks the
      // crowded, far, central spot often enough that it shows up in placement.
      score += (rng() - 0.5) * READ_NOISE * (1 - squad.skill);

      if(score > bestScore){ bestScore = score; best = {x:x, y:y}; }
    }
    return best;
  }

  // Move every squad toward its target, and — when a circle is given — no
  // further than the storm allows.
  //
  // Without that clamp a squad walks straight at where the next circle is going
  // to be and stands there while the storm is still on its way, which in the
  // late zones means crossing open ground that is on fire. It cost six squads a
  // game to the zone-8 storm in a match where the storm takes about one death in
  // twenty. Nobody plays that way: you rotate with the circle, holding its edge,
  // and you arrive when it does.
  //
  // A squad already outside is not clamped. It has to run for the circle, and
  // being late is exactly what it should cost.
  function stepMovement(squads, seconds, circle){
    var maxStep = SPEED * seconds;
    var live = circle && circle.radius > 0;
    for(var i=0;i<squads.length;i++){
      var s = squads[i];
      if(!s.alive || !s.target) continue;

      var tx = s.target.x, ty = s.target.y;
      if(live){
        // Where the squad can actually stand right now: the point closest to
        // where it is going that is still inside the circle as it stands this
        // second. A squad that is already outside is not redirected — it has to
        // run for the circle, and being late is what that costs.
        var gx = tx - circle.cx, gy = ty - circle.cy;
        var gd = Math.hypot(gx, gy);
        if(gd > circle.radius && Math.hypot(s.x - circle.cx, s.y - circle.cy) <= circle.radius){
          var keep = circle.radius * 0.98;
          tx = circle.cx + gx / gd * keep;
          ty = circle.cy + gy / gd * keep;
        }
      }

      var dx = tx - s.x, dy = ty - s.y;
      var d = Math.hypot(dx, dy);
      if(d < 1e-9) continue;
      // На предмете мувмента круг проходится быстрее — см. speedMul в runPhase.
      var step = Math.min(d, maxStep * (s.speedMul || 1));
      s.x += dx / d * step;
      s.y += dy / d * step;
    }
  }

  // Health a squad puts back per second while it is inside the circle.
  //
  // Measured, and it is not a small correction. Every team in the logged match
  // reports the damage it took and how often it healed: the median team absorbs
  // 1,547 damage across the match while a duo has 200 health to lose, and heals
  // 134 times and shields 52 times doing it. Nearly eight full bars, put back
  // one syringe at a time, roughly once every five seconds.
  //
  // This engine had no healing at all, so storm damage was permanent and
  // cumulative: forty health lost crossing zone 3 was still gone in zone 9, and
  // a squad that had been caught out twice was dead whatever it did afterwards.
  // With the fighting pulled back to the rate a real match runs at, that became
  // the thing killing the lobby — the storm was taking half the field by zone 5
  // in a game where it accounts for about one death in twenty.
  //
  // The rate is the measurement on the engine's own scale: the storm table's
  // damage figures are per player, so the squad's 100 points stand for one
  // player's bar, and 1,547 over two players across 1,007 seconds is 0.77 a
  // second put back.
  var HEAL_RATE = 0.8;

  function applyHealing(squads, circle, seconds){
    for(var i=0;i<squads.length;i++){
      var s = squads[i];
      if(!s.alive) continue;
      // Only inside the circle. Out in the storm a squad is spending everything
      // it has just to stay standing, which is what makes being late expensive.
      var hx = s.x - circle.cx, hy = s.y - circle.cy;
      if(hx*hx + hy*hy > circle.radius * circle.radius) continue;
      // Игроки лечатся и тогда, когда общее hp отряда уже полное (иначе здоровье игрока не возвращалось никогда).
      memberVitals(s, -SHIELD_RATE * seconds, -HEAL_RATE * seconds, false);
      if(s.hp >= 100 && s.shield >= 100) continue;
      s.hp = Math.min(100, s.hp + HEAL_RATE * seconds);
      /* Щит возвращается быстрее здоровья. В игре его и правда чинят чаще: замер того же
         матча — 134 хилки против 52 щитов на команду, но щит ставится целиком одним
         предметом, а здоровье капает бинтами. Его слово 11.09: «по армору, чет
         нереалистично, почему-то всегда 0 почти» — замер (career-bars-probe) показал щит на
         нуле 69% времени и с третьего круга почти всегда. Возврат 0.8 в секунду против
         расхода 2.0 за очко контакта не оставлял ему шанса подняться. */
      s.shield = Math.min(100, (s.shield == null ? 100 : s.shield) + SHIELD_RATE * seconds);
    }
  }

  function applyStorm(squads, circle, dps, seconds, onDeath){
    for(var i=0;i<squads.length;i++){
      var s = squads[i];
      if(!s.alive) continue;
      var wx = s.x - circle.cx, wy = s.y - circle.cy;
      if(wx*wx + wy*wy <= circle.radius * circle.radius) continue;
      s.hp -= dps * seconds;
      memberVitals(s, 0, dps * seconds, false);
      if(s.hp <= 0){
        s.hp = 0;
        s.alive = false;
        s.deathCause = 'storm';
        onDeath(s);
      }
    }
  }

  // How close two squads have to be to shoot at each other, in world units.
  // Measured: the logged match records where the killer and the victim were
  // standing for all 146 eliminations that had a killer, and 90% of them are
  // inside 54 metres — 2.2 world units. Half are inside five metres, because a
  // fight that starts at range ends at a shotgun, so the far tail is the honest
  // read of how close two squads have to be for a fight to be possible at all.
  // The 1.2 this file used to carry was a guess at "about sixty metres" that
  // worked out to twenty-nine.
  //
  // This is an absolute distance and not a fraction of the current circle, and
  // the difference is the whole late game. Scaled to the circle, the expected
  // number of squads within range works out to a constant times the number
  // still alive: density rises exactly as fast as the range falls, they cancel,
  // and because the lobby is emptying the endgame ends up with *fewer* contacts
  // than the mid-game. Backwards. In Fortnite the circle shrinks and weapon
  // range does not, so the range is fixed here, density rises as N/R-squared,
  // and the pile-up in zone 8 happens on its own.
  var CONTACT_RANGE = 2.2;

  // Ground a squad needs to itself before being near somebody turns into
  // shooting them, in square world units — about 35 metres square per duo.
  //
  // This is the mechanism the engine was missing, and the log is what shows it.
  // Take the deaths in the logged match per squad per second, against the ground
  // the circle was leaving each squad at the time:
  //
  //   zone            1     2     3     4     5     6     7     8     9    10
  //   ground/squad  108    71    36    15    5.7   1.7   0.5  0.18  0.11  0.07
  //   deaths/sq/s   7e-4  2e-4  2e-4  5e-4  2e-4  17e-4 21e-4 39e-4 58e-4 81e-4
  //
  // Across zones 1 to 5 the ground available falls by nineteen times and the
  // death rate does not move. Then it turns over, and from zone 6 down it climbs
  // with every circle. Proximity cannot explain that — squads are far closer in
  // zone 5 than in zone 1 — but running out of room can. In the mid-game there
  // is still somewhere else to stand, so two duos that can see each other hold
  // their own ground and wait. When the circle can no longer give everybody a
  // piece, the same proximity is a fight nobody chose.
  //
  // Without this the engine had contacts in proportion to density and had to be
  // tuned down until the endgame was empty, or up until zone 1 was a bloodbath.
  // It was set up, and the leader averaged tenth.
  var ROOM = 2.0;

  // The floor under the pressure term: fights that happen because somebody went
  // looking, not because the circle made them. It is what the flat stretch
  // across zones 1-5 is made of.
  var PRESSURE_BASE = 0.15;

  // How sharply running out of room turns into fighting. Half, so the pressure
  // follows the distance between squads rather than the area — fitted against
  // the logged curve by tools/real-match.js, and the one number in this
  // mechanism that is fitted rather than read off.
  var PRESSURE_EXP = 0.35;

  // Where crowding stops buying anything. Taking half the remaining ground away
  // from a lobby that already has none does not double how fast it can fight:
  // past this point the rate is set by how long a fight takes, not by how close
  // the next squad is. Without the cap the last two circles ran the whole
  // endgame on their own — the engine was finishing inside circle 11, where the
  // logged matches still have nine squads standing when it closes and settle
  // them in the collapse afterwards.
  var PRESSURE_MAX = 3;

  // How crowded the circle is right now, as a multiplier on every pair's chance
  // of trading. One when each squad has exactly ROOM to itself.
  function roomPerSquad(circle, aliveCount){
    if(!circle || !(circle.radius > 0) || aliveCount < 1) return Infinity;
    return Math.PI * circle.radius * circle.radius / aliveCount;
  }

  function pressure(room){
    if(!isFinite(room)) return 1;
    return PRESSURE_BASE +
           Math.min(PRESSURE_MAX, Math.pow(ROOM / Math.max(room, 1e-6), PRESSURE_EXP));
  }

  // Damage a squad is credited with per second of standing in contact with
  // somebody. Only the ordering it produces is used, so the scale is arbitrary;
  // this is the logged median of 1.5 a second, kept so the number reads like the
  // thing it stands for.
  var CHIP_RATE = 1.5;

  // And the distance it is traded across: twice the range a kill lands in.
  var CHIP_RANGE = 4.4;
  // What a second of contact takes off the SHIELD. Chip damage used to be
  // bookkeeping for surge alone and the bars sat on 100 all game; his word,
  // 5 September: "the HP does not change". A trade now drains the shield at
  // CHIP_HP per credited point and the circle regenerates it (HEAL_RATE). The
  // shield is a display of the fighting, not a second life: hp — what the storm,
  // the surge and a lost duel take — is untouched, so the calibrated death rates
  // stay exactly where they were (taking it off hp put surge at 46% of deaths).
  var CHIP_HP = 2.0;
  /* ЧТО ДЕЛАЕТ КОНТАКТ, КОГДА ЩИТА УЖЕ НЕТ. Здоровье не трогал НИКТО, кроме шторма и сёрджа,
     и полоска здоровья стояла на сотне 97% времени (career-bars-probe) — его слово 11.09:
     «и 100 здоровья всегда». Теперь остаток пробивает щит и идёт в здоровье долей
     CHIP_TO_HP, но не ниже CHIP_HP_FLOOR: контактом отряд НЕ УБИВАЮТ. Смерти остаются там,
     где их калибровали, — дуэль, шторм, сёрдж, — а полоска наконец живёт. */
  var CHIP_TO_HP = 0.5;
  var CHIP_HP_FLOOR = 30;
  // Сколько щита возвращает круг за секунду (здоровье — HEAL_RATE).
  var SHIELD_RATE = 3.4;
  /* У КАЖДОГО ИГРОКА СВОИ ПОЛОСКИ (29.10, его «почему-то всегда одинаковые хп с тимейтом»). Движок решает
     смерти по общим hp/shield отряда, как калибровал; поверх — щит и здоровье игроков для худа. Перестрелку
     принимает на себя один из живых (по очереди с перемешкой, без бросков: поток rng не трогается), и он
     берёт урон за всех — у дуо вдвое, остаток переходит на соседа. Шторм и сюрдж бьют всех поровну, круг
     лечит всех. Ниже 1 здоровья не падает: умирают игроки только в файте (memberLoss) или вместе с отрядом. */
  // Без массивов и замыканий: зовётся на каждом тике для каждого отряда (замер 29.10: версия с ними
  // замедлила движок втрое, 12 → 38 мс на игру, и большой кап скипался десятки секунд).
  /* ПОЛОСКИ ИГРОКОВ ПО РЕПЛЕЯМ (29.10, его «посмотри в настоящих играх, как меняется хп и броня»). Реплеи трёх
     финалов FNCS 2026 EU (tools/real-matches.json, 149 дуо): за игру команда получает 1394 урона (топ-10 — 1650) и хилит
     здоровье 109 раз, щит 52 — около 700 урона на игрока, три с половиной полных запаса, и в здоровье его уходит больше,
     чем в щит. Секунда за секундой в реплее не записана, поэтому форма — правила игры: урон обмена принимает один игрок
     (MEMBER_STICK тиков подряд), сначала щит, потом здоровье; шторм и сюрдж — сразу в здоровье, мимо щита; лечатся после
     MEMBER_HEAL_DELAY с без урона и в круге: здоровье MEMBER_HP_HEAL/с, щит MEMBER_SH_HEAL/с. Объём урона — ×MEMBER_DMG_MUL
     к урону движка, подогнан под ~700 на игрока (проба в комментарии ниже). От обменов здоровье не ниже MEMBER_FLOOR:
     умирают игроки в файте (memberLoss) или вместе с отрядом. Только показ: смерти решает общее hp отряда. */
  var MEMBER_STICK = 40, MEMBER_DMG_MUL = 0.8, MEMBER_HEAL_DELAY = 3, MEMBER_HP_HEAL = 9, MEMBER_SH_HEAL = 10, MEMBER_FLOOR = 10;   // ×0.8: хп<100 27% времени, <70 17%, <40 8%, щит 0 27% (×1.8: 41/35/29/42)
  function memberVitals(s, dSh, dHp, focus){
    var ms = s.mSh;
    if(!ms || ms.length < 2) return;
    var mh = s.mHp, mq = s.mQuiet, ma = s.mAlive, n = ms.length, i, live = 0;
    for(i=0;i<n;i++) if(ma[i]) live++;
    if(!live) return;
    if(!focus && (dSh < 0 || dHp < 0)){
      // Тик лечения (круг): секунды без урона копятся, после паузы — здоровье, потом щит.
      var sec = -dHp / (HEAL_RATE || 1);
      for(i=0;i<n;i++){
        if(!ma[i]) continue;
        mq[i] += sec;
        if(mq[i] < MEMBER_HEAL_DELAY) continue;
        if(mh[i] < 100) mh[i] = Math.min(100, mh[i] + MEMBER_HP_HEAL * sec);
        else if(ms[i] < 100) ms[i] = Math.min(100, ms[i] + MEMBER_SH_HEAL * sec);
      }
      return;
    }
    if(!focus){
      // Шторм и сюрдж — всем, в здоровье, мимо щита (как в игре).
      for(i=0;i<n;i++){ if(!ma[i]) continue; mh[i] = Math.max(1, mh[i] - dHp); mq[i] = 0; }
      return;
    }
    s._hit = (s._hit || 0) + 1;
    var pick = (Math.floor(s._hit / MEMBER_STICK) * 7 + 3) % live, k = 0;
    for(i=0;i<n;i++){ if(!ma[i]) continue; if(pick === 0){ k = i; break; } pick--; }
    var rest = (dSh + dHp) * live * MEMBER_DMG_MUL;
    s.mDmg += rest;
    var tSh = ms[k] < rest ? ms[k] : rest; ms[k] -= tSh; rest -= tSh;
    if(rest > 0) mh[k] = Math.max(MEMBER_FLOOR, mh[k] - rest);
    mq[k] = 0;
  }
  function memberShown(s, k){ return [Math.round(s.mSh[k]), Math.round(Math.max(1, s.mHp[k]))]; }
  function chipTake(s, dmg){
    var take = dmg * CHIP_HP;
    var sh = (s.shield == null ? 100 : s.shield), hp0 = s.hp;
    var over = take - sh;
    s.shield = Math.max(0, sh - take);
    if(over > 0 && s.hp > CHIP_HP_FLOOR) s.hp = Math.max(CHIP_HP_FLOOR, s.hp - over * CHIP_TO_HP);
    memberVitals(s, sh - s.shield, hp0 - s.hp, true);
  }
  // Сколько соседей за тик обмениваются уроном с одним отрядом. См. resolveContacts.
  var CHIP_MAX = 2;
  /* Обмен уроном между двумя ОДИНОЧКАМИ — со своим множителем. Шкала урона
     движка снята с дуо-финала (1.5 в секунду контакта на отряд из двух), а в
     соло контактов на игрока столько же, и чистый урон комнаты выходил в
     полтора раза выше реплея: на седьмой зоне медиана 138 при реальных
     72–123 по четырём играм финала Solo Series EU (tools/career-surge-you-probe.js,
     7 сентября 2026). На выживание не влияет: чип снимает только щит и
     решает порядок сёрджа, а порядок от множителя не меняется. */
  var CHIP_SOLO_MUL = 0.85;   // при 0.7 на сильном поле медиана седьмой зоны падала до 69, p90 до 255 (реплей 72–123 / 354–454)
  /* Пол под множителем размера лобби для стычек: соло не половина дуо.
     Замер (tools/career-solo-alive-probe.js, 100 игр, против реплея финала
     Solo Series EU 24.01.2026): живых на старте 5/6/7-й зоны — реплей
     80/72/56, движок при поле 0.5: 88/77/66, при 0.75: 85/73/61, при 1: 83/69/58.
     Дуо и крупнее пол не трогает (их множитель ≥ 1), дуо-кривая и тесты
     движка стоят на месте. */
  /* 7 сентября 2026: поле финала соло стало сильнейшей сотней (careerSoloField
     со stage 'final'), а сильные карточки агрессивнее (seek = AIM/CLU), и при
     поле 1 движок терял на 5–8-й зонах на 6–10 игроков больше реплея
     (74/62/50/40 при реальных 80/72/56/45). Пол 0.7 возвращает кривую
     (79/67/55/43, средний разрыв 2.7 игрока по career-solo-alive-probe);
     дуо и крупнее пол не касается — их сырой множитель не меньше единицы. */
  var SIZE_SCALE_MIN = 0.7;
  /* Контестная высадка в соло — РЕЖЕ, чем у дуо. Множитель только для пары
     одиночек на высадке; дуо и крупнее — как были (DROP_PRESSURE подогнан по
     ним). Подогнан вместе с сеткой (CC_SOLO_GRID=60 в index.html, сорок
     коробок из шестидесяти на двоих) по реплею финала Solo Series EU
     24.01.2026, живых на старте зон 2/4/7 из 100 — реплей 88/87/56:
       множитель 3  →  64/62/46   (первая зона выкашивала треть)
       множитель 1  →  79/76/52
       множитель 0.5 → 86/82/55
       множитель 0.3 → 91/87/56  <- здесь, средний разрыв 3.5 игрока
     Одиночка на общей крыше чаще уходит, чем дерётся до конца: некому
     добить и некому поднять. Концовка соло (зоны 9–11) у движка на 5–9
     игроков беднее реплея — отдельный вопрос, не тронут. */
  var SOLO_DROP_MUL = 0.3;
  /* К чему опускается множитель размера соло в забитом круге, долей от
     сырого 0.5. Подогнан по концовке реплея финала Solo Series EU
     (tools/career-solo-alive-probe.js, живых на старте зон 9/10/11 —
     реплей 36/26/14):
       1    → 33/18/9    (к 0.5)
       0.7  → 34/19/10
       0.5  → 35/20/11
       0.3  → 37/22/12   <- здесь, средний разрыв по зонам 2.2 игрока
     Дуо и крупнее не касается: у них сырой множитель ≥ 1 и смесь стоит на
     единице. */
  var SOLO_LATE_SCALE = 0.3;
  /* СЛАБОЕ ЛОББИ ДЕРЁТСЯ РАНЬШЕ. Реплеи дивизионных капов S41 EU (Tracker,
     по одной игре на дивизион, 6 сентября 2026), отрядов на старте зон
     1/2/3/5/7 из 50:
       дивизион 1   45 39 39 37 32
       дивизион 2   49 45 38 33 27
       дивизион 3   48 42 38 34 29
       дивизион 4   49 36 32 27 24
       дивизион 5   48 38 35 28 18
     Ранг навыка внутри лобби решает, КОГО ловят, но не то, СКОЛЬКО дерутся:
     движок давал всем комнатам одну кривую (43 42 41 38 33). В пятом
     дивизионе за первую зону выбывают десять отрядов при шести в первом.
     Пол уловимости (exposure) поднимается от средней силы карточек лобби
     (team.pow, шкала приложения: комната D1 ≈ 86, D2 85, D3 79, D4 71,
     D5 64) на LOBBY_WEAK_K за каждые десять очков ниже эталона; при силе
     эталона и выше — как было. Поле zone-sim-test (pow 82…102, среднее 92)
     не задето. Множитель на шанс стычки пробовался первым (0.3 и 0.6) и
     кривую не двигал — раннюю кривую держит уловимость, не частота. */
  /* K подогнан по пятому дивизиону (tools/career-alive-curve-probe.js,
     DIV=5, 100 игр), отрядов на старте зон 2/3/5/7:
       реплей D5     38 35 28 18
       K 0.3         42 41 37 30   (надбавка не чувствуется)
       K 0.6         42 38 31 25
       K 0.7         42 38 29 24   <- здесь; с DROP_WEAK_K 0.4: 40 36 28 23
     Четвёртый дивизион при K 0.7 и DROP_WEAK_K 0.4: 40 37 33 27 против
     реплея 36 32 27 24; третий: 42 42 38 31 против 42 38 34 29; второй —
     как первый (сила 85 против 86), реплей D2 чуть злее (45 38 33 27).
     Реплеи — по одной игре на дивизион, шум велик; направление верное,
     точная подгонка требует по десятку игр на дивизион. */
  var LOBBY_REF_POW = 86;
  var LOBBY_WEAK_K = 0.7;
  /* Высадка у слабых: на дропе уловимость выключена по построению, и
     надбавка выше первой зоны не касается, а реплеи теряют там больше всех
     (D4 13, D5 10 отрядов против 6 у D1). Множитель на бросок контеста за
     каждые десять очков силы ниже эталона. */
  var DROP_WEAK_K = 0.4;
  /* ЕДИНИЦЫ СЛАБОСТИ — ЗАДАЮТСЯ СНАРУЖИ, когда лобби известно лучше, чем по
     силе карточек. Восемь реплеев на дивизион (tools/real-division-curves.json)
     показали, что сила комнаты раннюю кривую не объясняет: второй дивизион
     по силе почти первый (85 против 86), а за первую зону теряет 10 отрядов
     против 7, третий и четвёртый — 11, пятый — 8; средние отрядов на старте
     зон 2/3/5/7: D1 41 39 37 30, D2 38 33 27 23, D3 35 32 26 21, D4 35 31 24
     20, D5 39 35 29 25. Поэтому карьера передаёт единицы по дивизиону
     (CC_DIV_WEAK в index.html через tune), а формула по силе остаётся
     запасной для лобби без дивизиона. null — считать по силе. */
  var LOBBY_WEAK_UNITS = null;
  var DROP_WEAK_UNITS = null;
  function weakUnits(){ return LOBBY_WEAK_UNITS != null ? LOBBY_WEAK_UNITS : Math.max(0, (LOBBY_REF_POW - lobbyMeanPow) / 10); }
  function dropWeakUnits(){ return DROP_WEAK_UNITS != null ? DROP_WEAK_UNITS : weakUnits(); }
  // До какой зоны действует надбавка слабости (в первой — полная, дальше линейно к нулю).
  var LOBBY_WEAK_ZONES = 5;
  var lobbyMeanPow = LOBBY_REF_POW;   // ставится в simulateZoneGame на старте игры
  // Текущий круг для exposure — ставится runPhase; вне игры (unit-тесты) первая зона.
  var lobbyZone = 1;
  function currentZoneRef(){ return lobbyZone; }

  // What finishing a squad is worth against that, per player: a full bar.
  var KILL_DAMAGE = 100;

  // Rate at which two squads inside that range commit to a fight, per tick.
  // Not a probability despite the position it sits in: it is multiplied by two
  // sub-unit factors, one of them raised to ENGAGE_BIAS, so it has to be well
  // above 1 for anybody to fight at all. Squads standing near each other do not
  // trade every second — they hold, they rotate around, they wait for a third
  // party — and this is what buys that.
  var ENGAGE_CHANCE = 0.02;

  // How much a squad's rotation skill lets it decline a fight it does not want.
  // This is the zone engine's equivalent of SURVIVAL_BIAS in index.html, and it
  // is needed for the same reason: without it, being good bought nothing except
  // winning the trades you were already in, the field came out flat, and the
  // leader averaged 17th place — the exact failure the old engine's comment
  // records before that constant was raised.
  //
  // A pair's chance is scaled by both squads' exposure, so two good squads
  // circle each other and two poor ones brawl. EXPOSURE_FLOOR keeps even a
  // perfect squad reachable, because a squad that can never be forced into a
  // fight wins every tournament.
  var EXPOSURE_FLOOR = 0.18;
  var ENGAGE_BIAS = 8.5;
  /* Размах ранга навыка внутри лобби для уловимости — см. relSkill в
     simulateZoneGame. Подогнан по кривой выживания карьерной комнаты D1
     против трёх реплеев финала (tools/career-alive-curve-probe.js, 150 игр):

       размах     средний разрыв, отрядов   поле zone-sim-test, пунктов
       по навыку          5.0                        4.7
       0.65               2.6                        4.7
       0.8                0.8                        6.2   <- здесь
     При 0.8 седьмая зона сходится в ноль (29.9 против 29.9), концовка в
     пределах отряда; поле теста уходит на полтора пункта, при допуске
     двенадцать. */
  var RANK_SPREAD = 0.8;

  // How hard a squad weighs the matchup before starting something. Zero would
  // be the old behaviour, taking any fight going; the higher it is, the more a
  // strong squad restricts itself to fights it expects to win and the more a
  // weak one is the only party still willing to start them.
  var PICK_EXP = 3;

  // Chance, scaled by the winner's own appetite, that a squad which has just
  // won carries straight on into the next one. Up to three in a row, same cap
  // index.html uses.
  var CHAIN_CHANCE = 0.7;

  /* КИЛЛЫ ПО ОДНОМУ, А НЕ ВАЙПОМ. Бой в движке идёт отряд на отряд, и победитель забирал весь размер
     побеждённого разом: в трио счёт команды за игру был только 0, 3, 6, 9… — у Epic так не бывает, там
     каждый килл свой (Notion 24.10.26: «some teams top 1 with full kills, some without any kills», окна
     истории партий 6/0/0/3/0/30). Теперь каждый из элимов вайпа идёт победителю, а с долей THIRD_PARTY_SHARE
     его добирает ближайший живой отряд рядом (третья сторона, добив). Сумма киллов лобби та же до штуки —
     меняется только, у кого они. Доля — оценка, не замер: поигровых киллов трио в данных нет. */
  var THIRD_PARTY_SHARE = 0.22;
  var THIRD_PARTY_RANGE = 2 * CONTACT_RANGE;
  /* ИГРОКИ ОТРЯДА УМИРАЮТ И ПО ОДНОМУ (29.10, его «тимейты вообще не умирают либо сам игрок, чтоб досмотреть
     за ним, как в реальной жизни», «и боты тоже»). До этого отряд был одним целым и выбывал только весь.
     Замер по трём реплеям финалов FNCS 2026 EU (tools/real-matches.json, 149 дуо): смерти, у которых нет
     напарника в пределах 60 с и 40 м, — 74, то есть примерно у четверти дуо игрок умирал отдельно от
     тиммейта. Здесь это так: выигравший файт отряд теряет игрока с вероятностью MEMBER_LOSS × «насколько
     файт был равным» (2·min/(сумма сил), в равном 1) — подогнано пробой tools/check-member-deaths.js под ту
     же долю. Кил за него получает проигравший (обмен перед смертью). Неполный отряд в следующих файтах
     слабее: сила для дуэли × (живых/всех)^SHORT_EXP — 1 против 2 при равных картах ≈ четверть побед
     (ОЦЕНКА, замера нет). Здоровье и щит — общие на отряд, как было; шторм и сюрдж убивают отряд целиком. */
  var MEMBER_LOSS = 0.28, SHORT_EXP = 0.32;   // с кругами и ребутом (29.10): 0.30 → 0.27 дуо с отдельной смертью, 0.28 → 0.26, 0.25 → 0.23 (реплеи 0.25)
  /* По кругам — по реплеям (29.10, одиночные смерти финалов FNCS 2026 EU за игру по кругу: высадка и 1-й 7.0, 2-й 3.3,
     3-й 1.0, 4-й 2.3, 5-й 2.3, 6-й 4.0, 7-й 2.7, 8-й 1.0, 9–10-й 0, 11-й 1.0): игрока по одному теряют на высадке и в
     середине, в эндгейме выбивают отрядом. Множитель к MEMBER_LOSS по кругу, подогнан check-member-deaths.js. */
  var MEMBER_LOSS_ZONE = [2.5, 2.5, 3, 3, 3, 3, 2.2, 0.9, 0.35, 0.05, 0.05, 0.4, 0.4];   // 0.3 → 0.18 дуо с отдельной смертью, 0.45 → 0.24, 0.6 → 0.31 (реплеи 0.25)
  /* РЕБУТ (29.10, его «чтоб ребутаться можно было, как в реальном фортнайте»). Реплеи трёх финалов FNCS 2026 EU
     (tools/real-matches.json): смертей 102/105/107 при 98/100/100 игроках — то есть 6–9 ребутов за игру (смертей сверх
     игроков, минус живые победители). Карточка выбитого лежит REBOOT_CARD_SEC; пока она жива, напарник, не занятый файтом,
     в каждую секунду ребутает с шансом REBOOT_RATE (подогнан пробой tools/check-member-deaths.js под 6–9 за игру).
     Ребутнутый — со 100 здоровья и без щита. Круг, после которого ребута нет, — фазой (phases.rebootUntil, правила по
     годам; без неё — REBOOT_UNTIL). */
  /* Правила по годам (сверка 29.10, tools/measured/reboot-rules.md): отсечки по кругу в соревновательном нет — ребут, пока
     жива карточка; карточка 90 с (Глава 2 S8 — 270); фургонов нет до v8.30 (10.04.2019) и 19.04–04.05.2019 (Epic отключила
     в турнирах). REBOOT_UNTIL — круг-отсечка без даты: бесконечность. */
  var REBOOT_RATE = 0.02, REBOOT_CARD_SEC = 90, REBOOT_UNTIL = Infinity;   // с фургоном в зоне (REBOOT_VANS) и кругами MEMBER_LOSS_ZONE: 0.012 → 6.0 за игру, 0.016 → 6.4, 0.02 → 6.5–7 (реплеи 6–9)   // без отсечки: 0.01 → 5.5 ребута за игру, 0.014 → 6.8, 0.02 → 8.6 (реплеи 6–9)
  var REBOOT_CARD_NOW = REBOOT_CARD_SEC;   // 0.012 → 4.0 ребута за игру, 0.035 → 6.3, 0.05 → 6.6, 0.08 → 7.1 (реплеи 6–9)
  var REBOOT_ZONE_MAX = REBOOT_UNTIL;
  /* ФУРГОН ВНУТРИ ЗОНЫ. Первая версия ребутала где угодно, и больше половины ребутов выходило в эндгейме (круги
     7–10), где круг меньше любой точки острова и фургона в нём нет. Теперь шанс умножается на вероятность, что хоть один
     из REBOOT_VANS фургонов стоит внутри текущего круга: 1 − (1 − доля площади)^фургонов. Число фургонов на острове —
     ОЦЕНКА (в разных главах 10–15), по реплеям «кто ребутнул» не восстановить. */
  var REBOOT_VANS = 12;
  function applyReboots(squads, seconds, zone, areaShare){
    if(!(zone < REBOOT_ZONE_MAX)) return;
    var a = areaShare > 1 ? 1 : (areaShare > 0 ? areaShare : 0), vanIn = 1 - Math.pow(1 - a, REBOOT_VANS);
    if(!(vanIn > 0)) return;
    for(var i=0;i<squads.length;i++){
      var s = squads[i];
      if(!s.alive || !s.mCard || s.busy) continue;
      for(var k=0;k<s.mCard.length;k++){
        if(s.mAlive[k] || !(s.mCard[k] > 0)) continue;
        s.mCard[k] -= seconds;
        if(rngReboot() < REBOOT_RATE * vanIn * seconds){
          s.mAlive[k] = true; s.mCard[k] = 0; s.reboots++;
          // Ребут: 100 здоровья и без щита — сдвиг от общего.
          if(s.mSh){ s.mSh[k] = 0; s.mHp[k] = 100; s.mQuiet[k] = 0; }
          if(onRebootHook) onRebootHook(s, k);
        }
      }
    }
  }
  var rngReboot = Math.random, onRebootHook = null;
  function aliveOf(sq){
    if(!sq.mAlive) return (sq.team.squad && sq.team.squad.length) || 1;
    var n = 0; for(var i=0;i<sq.mAlive.length;i++) if(sq.mAlive[i]) n++;
    return n;
  }
  // Дуэль с поправкой на неполный отряд: сила на время броска умножается и возвращается.
  function shortDuel(duel, a, b, dropping){
    var ka = a.mAlive ? Math.pow(aliveOf(a) / a.mAlive.length, SHORT_EXP) : 1;
    var kb = b.mAlive ? Math.pow(aliveOf(b) / b.mAlive.length, SHORT_EXP) : 1;
    if(ka === 1 && kb === 1) return duel(a.team, b.team, dropping);
    var sa = [a.team._pc, a.team.pow], sb = [b.team._pc, b.team.pow];
    if(typeof a.team._pc === 'number') a.team._pc *= ka; if(typeof a.team.pow === 'number') a.team.pow *= ka;
    if(typeof b.team._pc === 'number') b.team._pc *= kb; if(typeof b.team.pow === 'number') b.team.pow *= kb;
    try { return duel(a.team, b.team, dropping); }
    finally { a.team._pc = sa[0]; a.team.pow = sa[1]; b.team._pc = sb[0]; b.team.pow = sb[1]; }
  }
  // Победитель файта мог потерять игрока. Кил — проигравшему; onMember пишет строку в ленту.
  /* НОК И ПОДНЯТИЕ. Игрок отряда, выигравшего файт, сначала нокнут. Реплеи трёх финалов FNCS 2026 EU (tools/real-matches.json,
     поле dbno): 166 ноков, из них без смерти рядом (90 с, 4000 единиц) поднято 15, при окнах 60 с / 1500 и 300 с / 10000 — 23 и 12,
     то есть 7–14% (RES_SHARE). Поднимают только на чистом месте: если рядом (THIRD_PARTY_RANGE) стоит третий отряд,
     поднять не дают. Смерти по одному не меняются (их бросок тот же). RES_FREE — доля поднятых на чистом месте: при 0.75 движок
     поднимает 7% всех ноков, ноков 57 за игру при 55 в реплеях (check-member-deaths.js). Поднятый встаёт с RES_HP здоровья без щита. */
  var RES_SHARE = 0.10, RES_FREE = 0.75, RES_HP = 30;
  var onReviveHook = null, SIPHON = null;
  function enemyNear(winner, loser, alive){
    if(!alive) return false;
    for(var i=0;i<alive.length;i++){
      var q = alive[i];
      if(q === winner || q === loser || !q.alive) continue;
      var dx = q.x - winner.x, dy = q.y - winner.y;
      if(dx*dx + dy*dy <= THIRD_PARTY_RANGE * THIRD_PARTY_RANGE) return true;
    }
    return false;
  }
  /* Сифон убийце (SIPHON — правило эпохи, siphonFor): здоровье, остаток в щит, если эпоха даёт щит; 25+25 — до 25 в каждое.
     «За время» (hot) движок даёт сразу: тик движка 1 с, а файт решается одним броском, растянуть некуда. */
  function siphon(sq, ks){
    if(!SIPHON || !sq || !ks || !ks.length) return;
    var S = SIPHON;
    var size = (sq.mSh && sq.mSh.length) || 1;
    for(var i=0;i<ks.length;i++){
      var k = ks[i];
      if(sq.mHp && sq.mAlive[k]){
        if(S.split){ sq.mHp[k] = Math.min(100, sq.mHp[k] + S.split); sq.mSh[k] = Math.min(100, sq.mSh[k] + S.split); }
        else { var add = S.hp, h = Math.min(100 - sq.mHp[k], add); sq.mHp[k] += h; add -= h; if(S.sh) sq.mSh[k] = Math.min(100, sq.mSh[k] + add); }
        sq.mQuiet[k] = 99;
      }
      var a2 = (S.split ? S.split : S.hp) / size, h2 = Math.min(100 - sq.hp, a2); sq.hp += h2; a2 = S.split ? S.split / size : a2 - h2;
      if(S.sh) sq.shield = Math.min(100, (sq.shield == null ? 100 : sq.shield) + a2);
    }
    sq.siphoned = (sq.siphoned || 0) + ks.length;
  }
  function memberLoss(winner, loser, rng, onMember, alive){
    if(!winner.mAlive || aliveOf(winner) < 2) return;
    var pw = winner.power || 1, pl = loser.power || 1;
    var even = 2 * Math.min(pw, pl) / (pw + pl);
    var zw = MEMBER_LOSS_ZONE[Math.min(MEMBER_LOSS_ZONE.length - 1, Math.max(0, currentZoneRef() || 0))];
    /* Отряд больше дуо: каждый лишний живой тиммейт — ещё одна возможность пасть в выигранной драке
       (1.12, игрок: «когда умирают тиммейты, умираю и я»; в скваде всё выглядело как смерть всем отрядом).
       Дуо как было (калибровка по реплеям дуо); трио и сквад — ОЦЕНКА, реплеев сквадов нет. */
    var p1 = MEMBER_LOSS * zw * even, extra = Math.max(0, aliveOf(winner) - 2);
    var pDie = Math.min(0.95, 1 - Math.pow(1 - Math.min(0.95, p1), 1 + extra)), pKnock = Math.min(0.97, pDie / (1 - RES_FREE));
    var roll = rng();
    if(roll >= pKnock) return;
    var left = []; for(var i=0;i<winner.mAlive.length;i++) if(winner.mAlive[i]) left.push(i);
    var k = left[Math.floor(rng() * left.length)];
    winner.knocks = (winner.knocks || 0) + 1;
    if(roll >= pDie){
      if(enemyNear(winner, loser, alive)){ winner.knocks--; return; }   // рядом третий: на чистом нок не случился, смерти — как в реплеях
      // Поднят: файт выигран, рядом никого, тиммейт успел. Кила нет: нок не элиминация.
      if(winner.mSh){ winner.mSh[k] = 0; winner.mHp[k] = Math.min(winner.mHp[k], RES_HP); winner.mQuiet[k] = 0; }
      winner.revives = (winner.revives || 0) + 1;
      if(onReviveHook) onReviveHook(winner, k, loser);
      return;
    }
    winner.mAlive[k] = false;
    if(winner.mCard) winner.mCard[k] = REBOOT_CARD_NOW;
    if(winner.mSh){ winner.mSh[k] = 0; winner.mHp[k] = 0; }   // выбит — сдвиг не нужен
    loser.elims += 1; siphon(loser, giveKill(loser, 1)); loser.team._gElims = loser.elims; loser.dealt += KILL_DAMAGE;
    winner.mBy = winner.mBy || []; winner.mBy[k] = loser.lastK;
    winner.taken += KILL_DAMAGE;
    if(onMember) onMember(winner, k, loser);
  }
  /* КИЛ — ОДНОМУ ИГРОКУ (29.10, его «в килфиде килл должен давать игроку, а не двум сразу»). Кому из живых —
     по весам team._killW (index: ccKillWeights — AIM и роль, фраггер берёт больше), «у кого больше долг по доле»,
     как killShare в zone-replay: без бросков, поток rng не трогается. Без весов — поровну. */
  function giveKill(sq, n){
    var got = [];
    if(!sq.mK || !(n > 0)) return got;
    var w = sq.team._killW, live = [];
    for(var i=0;i<sq.mK.length;i++) if(sq.mAlive[i]) live.push(i);
    if(!live.length) return got;
    for(var c=0;c<n;c++){
      var sum = 0, tot = 0, best = live[0], bd = -Infinity;
      for(var a=0;a<live.length;a++){ sum += Math.max(0.01, (w && w[live[a]]) || 1); tot += sq.mK[live[a]]; }
      for(var b=0;b<live.length;b++){
        var k = live[b], d = (Math.max(0.01, (w && w[k]) || 1) / sum) * (tot + 1) - sq.mK[k];
        if(d > bd + 1e-9){ bd = d; best = k; }
      }
      sq.mK[best]++; sq.lastK = best; got.push(best);
    }
    return got;
  }
  function creditKills(winner, loser, size, alive, rng){
    var near = null, best = THIRD_PARTY_RANGE * THIRD_PARTY_RANGE;
    if(size > 1 && alive){
      for(var i=0;i<alive.length;i++){
        var q = alive[i];
        if(q === winner || q === loser || !q.alive) continue;
        var dx = q.x - loser.x, dy = q.y - loser.y, d = dx*dx + dy*dy;
        if(d <= best){ best = d; near = q; }
      }
    }
    var mine = size, byN = [];
    if(near){
      for(var k=0;k<size;k++) if(rng() < THIRD_PARTY_SHARE) mine--;
      if(mine < size){
        near.elims += size - mine;
        var nk = giveKill(near, size - mine); siphon(near, nk);
        nk.forEach(function(k){ byN.push({s: near, k: k}); });
        near.team._gElims = near.elims;
        near.dealt += KILL_DAMAGE * (size - mine);
      }
    }
    winner.elims += mine;
    var wk = giveKill(winner, mine); siphon(winner, wk);
    loser.killedBy = wk.map(function(k){ return {s: winner, k: k}; }).concat(byN);
    winner.team._gElims = winner.elims;
    winner.dealt += KILL_DAMAGE * mine;
  }

  // How many kills a streak can run to. index.html caps it at three, and that
  // is right for a final. An open stage is not a final: its leader takes 9.8 to
  // 12.8 eliminations a match, which is six squads a game, and no amount of
  // engaging gets there when every fight is a separate roll — the kills spread
  // across the lobby instead of piling onto the squad that is winning them.
  // Concentration is what a kill race is.
  var CHAIN_MAX = 3;

  // How much a squad's fragging attributes make it go and look for a fight.
  //
  // Exposure alone could not fit the real finals, and the reason was a missing
  // mechanism rather than a badly set number. Exposure governs being caught and
  // getting kills at once, because engaging is the only way to get a kill — so
  // turning it down bought a leader 7th place and no eliminations, and turning
  // it up bought eliminations and a flat table. Neither is a real final, where
  // the winner takes 4.6 eliminations a match *and* averages 7th.
  //
  // A real leader does not avoid fights. It picks them: third-parties, takes
  // the weak squad, declines the even one. So seeking is its own term, and it
  // is driven by AIM and CLU rather than END and SUR. That also makes the
  // fragger and the IGL genuinely different players inside the simulation
  // instead of two labels on the same behaviour.

  // The ground a squad needs before it can still decline a fight. Below this
  // there is nowhere to decline to, and the best rotator in the lobby is as
  // catchable as anybody. Square world units, the same measure as ROOM.
  var NOWHERE_ROOM = 0.15;

  function exposure(squad){
    // Ранг навыка внутри лобби (relSkill, см. simulateZoneGame); сам навык —
    // только там, где отряды собраны без игры (unit-тесты resolveContacts).
    var sk = squad.relSkill != null ? squad.relSkill : squad.skill;
    /* Слабое лобби уловимее целиком: пол поднимается от средней силы лобби
       (LOBBY_WEAK_K, см. там). Шанс стычки (ENGAGE_CHANCE, множитель на
       бросок) кривую ранних зон не двигал — её держит именно уловимость. */
    /* Надбавка — ранним зонам: реплеи слабых дивизионов теряют отряды на
       высадке и в первых кругах (D5: 48 → 35 к третьей зоне при 45 → 39 у
       D1), а концовка у всех дивизионов одна (18…32 на седьмой). Постоянная
       надбавка (K 0.15…0.25) ранние зоны не трогала, зато выкашивала
       концовку (D5 на девятой 5…11 при реальных 15). Поэтому она полная в
       первой зоне и линейно уходит в ноль к LOBBY_WEAK_ZONES. */
    var earlyMix = Math.max(0, 1 - (currentZoneRef() - 1) / LOBBY_WEAK_ZONES);
    var floor = Math.min(0.9, EXPOSURE_FLOOR + earlyMix * LOBBY_WEAK_K * weakUnits());
    return floor + (1 - floor) * (1 - sk);
  }

  // Being hard to catch is bought with ground, and in the endgame there is none
  // to buy it with.
  //
  // Exposure on its own is a property of the squad and nothing else, so the best
  // rotator in the lobby was exactly as hard to corner inside a ten-metre circle
  // as it was across the whole island. It made the leader almost unkillable:
  // placement came out right at 7.85 and the same run had it winning half the
  // games it played, against two to four in twelve in a real Grand Final. A duo
  // that reads the map perfectly still cannot read its way out of a box with
  // nine other squads in it.
  //
  // So the same measured room that decides how hard the circle is pressing also
  // decides how much of a squad's edge survives. Across zones 1 to 6 almost all
  // of it does, which is what earns the placement. By zone 8 it is gone, and the
  // endgame is a fight the leader can lose — which is where the losses that make
  // up a real average placement come from.
  function caught(squad, room){
    var e = exposure(squad);
    // Measured in the same units as the room itself, so capping the pressure
    // cannot quietly switch this off — which is what happened when it was keyed
    // to the pressure instead: the cap held the pressure below the threshold
    // forever, the leader kept its edge into the last circle, and it won half
    // the tournaments it played.
    var nowhere = Math.max(0, Math.min(1, 1 - room / NOWHERE_ROOM));
    return e + (1 - e) * nowhere;
  }

  // The drop, in seconds from the start of the game.
  //
  // For this long, two squads on the same ground are fighting for a reason the
  // rest of the game never has: they chose it. The island is wide open and they
  // landed on each other anyway, so neither of the two things that hold the
  // mid-game apart applies — there is no room shortage, and there is nowhere to
  // decline to when somebody is on the same roof. Both are switched off and the
  // rate is high, which is what makes a contested drop settle in the first
  // seconds the way it does in a real match.
  //
  // Before this, contested drops were resolved by the app before the map ever
  // opened: a power-weighted coin flip, the losers deleted, and a game that
  // began with eighty-four of a hundred players already gone. The fight was
  // real, it was just happening somewhere nobody could see it.
  // What is switched off is the declining, not the rate — and the rate is low.
  // `tools/drop-calibration.js` measures it against the only thing the real
  // matches say about the drop: 7 of 149 duos are already out when the first
  // circle closes. Build the lobby the way the app builds one — every squad
  // picks a spot off the picker's own rectangles, and squads that pick the same
  // one stand on the same ground — and this value puts 4.2% of the field out on
  // the drop against a real 4.7%, with 95.2% still alive at the first circle
  // against a real 95%.
  //
  // The first guess was a hundred and thirty times this, on the reasoning that
  // two duos on the same roof have to fight. They do — but a fight at the drop
  // is two duos with grey guns and no shields, and it ends far more often with
  // one of them leaving than with a wipe. At that value the drop saturates: 28%
  // of the lobby out before the first circle closes, whatever the number is
  // raised to beyond it, which is the drop being treated as a decider when the
  // telemetry says it is a filter.
  //
  // It sits at 1.35 rather than the 0.18 the telemetry alone asks for, and that
  // is a decision rather than a measurement. The product owner asked repeatedly
  // for squads that land on each other to settle it, having watched a lobby
  // where nothing happened for five circles, and then asked for four contested
  // pairs in five. This is as close to that as the rest of the game survives:
  //
  //    DP    pairs settled   drop kills    z1    z2    z5   mean error
  //   0.18        14%            3.8%     96%   95%   82%      6.7
  //   1           62%           17.4%     83%   82%   75%      4.2
  //   1.35        71%           19.8%     80%   80%   73%      5.0   <- here
  //   1.5         74%           20.6%     79%   79%   73%      5.5   <- breaks below
  //   1.75        80%           22.4%     78%   77%   73%      6.4
  //   3           97%           27.1%     73%   73%   69%      8.5
  //   real         —             4.7%     95%   85%   75%
  //
  // The ceiling is not the curve, it is the tournament. From 1.5 up, the test
  // 'the standings have the shape of a tournament' fails every run on its last
  // assertion: the team that wins the Grand Final has not won a single game in
  // it. Twenty per cent of the lobby dying in the first forty seconds is a
  // filter; more than that and the drop is loud enough to out-shout twelve games
  // of placement, and the trophy stops meaning anything about who played well.
  // At 1.35 it holds across every run; at 1.5 it does not. That boundary was
  // measured, not guessed, and it is the reason this is not the 80% that was
  // asked for.
  //
  // Past 3 it saturates anyway: the drop takes 28% of the lobby however high the
  // number goes, which is the mistake this file already made once from the other
  // direction.
  var DROP_SEC = 40;
  var DROP_PRESSURE = 1.35;

  // How many squads have to be standing on one spot before the fight is a
  // certainty rather than a roll. Two was tried and it is what made the drop a
  // decider again: the app's picker puts about 28% of the field on a shared box,
  // in twos, so "two is a certainty" meant every one of those boxes produced a
  // body and the drop took 28% of the lobby against a logged 4.7%. It also made
  // DROP_PRESSURE dead — every contested pair skipped the roll it governs, so
  // the constant could be set to sixty and change nothing.
  //
  // It was done for a real reason: the finals table was too flat and deleting a
  // quarter of the lobby at the drop spread it out. That is the right symptom
  // and the wrong cure. A lobby has to lose those squads — it just has to lose
  // them where the log loses them, which is zones 6 to 11, not in the first
  // forty seconds. See survival-calibration.js.
  //
  // At three, two duos on the same roof roll for it at DROP_PRESSURE and a spot
  // that drew a third squad is a fight nobody gets out of.
  var STACK_MIN = 3;

  function resolveContacts(squads, circle, rng, duel, onDeath, dropping, elimsFor, onMember){
    // Цена смерти отряда в элимах — см. elimsFor у игры; без неё — весь отряд.
    if(!elimsFor) elimsFor = function(l){ return aliveOf(l); };
    var alive = [];
    for(var i=0;i<squads.length;i++) if(squads[i].alive) alive.push(squads[i]);

    // How hard the circle is pressing right now. Computed once a tick rather
    // than per pair: it is a property of the lobby, not of who is standing next
    // to whom.
    // Both of the mid-game brakes are off during the drop. `room` is the space
    // the circle leaves each squad, and it is what caught() reads to decide
    // whether a squad can decline a fight — at zero, nobody can, which is the
    // point: two duos on the same roof are not negotiating.
    // Counted in duos, not in squads.
    //
    // The circle leaves a squad of four the same ground it leaves a duo, but
    // there are half as many squads in the lobby — Fortnite seats a hundred
    // players whatever the mode, so a squad lobby is 25 teams where a duo lobby
    // is 50. Dividing the circle by the number of teams therefore said a squad
    // lobby was twice as roomy as a duo one, and roominess is what decides how
    // often anybody fights: trios and squads played their early game almost
    // without deaths. Zone 2 sat at 96% and 97% of the field alive against 94%
    // in duos and 85% in the real matches, which is the screenshot of a second
    // circle with every single team still in it.
    //
    // So the count is players over two — what this lobby would be if it were
    // duos. A fifty-duo lobby is unchanged to the last decimal, which matters:
    // the pressure curve underneath is calibrated against duo telemetry and
    // nothing here is allowed to move it.
    var equivalent = 0;
    for(var pi=0; pi<alive.length; pi++){
      var sq = alive[pi].team.squad;
      equivalent += (sq && sq.length ? sq.length : 2) / 2;
    }
    var room = dropping ? 0 : roomPerSquad(circle, alive.length);
    // How much more often a squad has to start something for the lobby to lose
    // players at the rate a duo lobby does.
    //
    // A hundred players is a hundred players, but in fours they are 25 teams
    // where in twos they are 50 — and pairs go as the square of the count, so
    // a squad lobby offers a quarter of the meetings. Each meeting is worth
    // twice as many players, which leaves the lobby losing people half as fast:
    // exactly what the early zones looked like, 97% of squads still alive when
    // the second circle closed.
    //
    // Multiplying the rate by half the squad size cancels it precisely — one
    // for duos, one and a half for trios, two for squads — because that is the
    // same ratio the other way round. Duos are multiplied by one and do not
    // move at all, which is the point: the curve underneath them is pinned to
    // real telemetry.
    /* Соло — не половина дуо. Формула выше даёт соло 0.5 (сто одиночек — это
       пятьдесят «дуо-эквивалентов»), и в соло-финале движок терял с первой по
       четвёртую зону четверых при реальных тринадцати (реплей финала Solo
       Series EU, 24 января 2026, 97 игроков: 96 → 85 → 85 → 84 на старте
       зон; tools/career-solo-alive-probe.js). SIZE_SCALE_MIN — пол под этим
       множителем; дуо и крупнее он не трогает (у них множитель ≥ 1). */
    var press = dropping ? DROP_PRESSURE : pressure(room);
    /* Множитель размера — по тесноте круга. В свободном круге стычку решает
       число отрядов, и соло не должно быть половиной дуо (SIZE_SCALE_MIN=1);
       в забитом — число пар, а их у тридцати одиночек вчетверо больше, чем у
       пятнадцати дуо, и при единице соло-концовка резала в полтора раза
       быстрее реплея (зоны 9–11: 31→16→9 при реальных 36→26→14). Поэтому
       при давлении PRESSURE_MAX множитель опускается к сырому
       equivalent/alive (0.5 у соло), а между ними — линейно по давлению.
       Дуо и крупнее: сырой множитель ≥ 1, и смесь единицы с ним не меньше
       единицы — их кривая не двигается. */
    var rawScale = alive.length ? equivalent / alive.length : 1;
    var floorScale = Math.max(SIZE_SCALE_MIN, rawScale);
    var crowdMix = dropping ? 0 : Math.max(0, Math.min(1, (press - 1) / Math.max(PRESSURE_MAX - 1, 1e-6)));
    var lateScale = rawScale < 1 ? rawScale * SOLO_LATE_SCALE : floorScale;
    var sizeScale = floorScale + (lateScale - floorScale) * crowdMix;

    // Shuffle so the pairing does not always favour whoever is earlier in the
    // array — with a fixed order the same squad would be first to every fight
    // in the lobby for the whole game.
    for(var k=alive.length-1;k>0;k--){
      var j = Math.floor(rng() * (k+1));
      var tmp = alive[k]; alive[k] = alive[j]; alive[j] = tmp;
    }

    // Damage traded just for being in contact, before anybody commits to
    // finishing it. The logged match makes it the main flow in the game: the
    // median team takes 1,547 damage and heals 134 times, against 200 health in
    // a duo, so almost all of the shooting is chip that gets healed back. This
    // engine only ever modelled the blow that killed, which left it with no
    // answer to the one question Storm Surge asks — who has been doing nothing.
    //
    // It is not applied to health, because the same log says it is healed back
    // as fast as it lands. What it leaves behind is the number, and the number
    // is what surge reads. A squad that has been near people is safe from surge;
    // a squad that has spent the game alone is not. That is the real rule, and
    // ranking on eliminations instead of this was killing the best squad in the
    // lobby one game in ten, because with almost nobody eliminated yet the whole
    // field was tied on zero and surge was picking at random.
    // Traded across a wider circle than a kill lands in — half the logged
    // eliminations end inside six metres, but the shooting that got them there
    // starts much further out, and the tail of that distribution runs past two
    // hundred. And scaled by the squad itself: put two duos on the same ground
    // and the better one does more of the damage, which is why in the logged
    // match the teams near the top of the table are also the ones with the
    // biggest damage numbers rather than the smallest.
    // Both sides of the trade are recorded, because Storm Surge is settled on
    // net damage — dealt minus taken — and not on dealt alone. Epic changed it
    // for a reason worth keeping in the model: under the old rule two squads
    // could stand in the open swapping shots and both came out safe, so the
    // mechanic that exists to punish sitting still was rewarding a ritual. On
    // net, the squad that loses the trade is exactly the one left exposed.
    //
    // Which is what falls out here: each side deals in proportion to how good
    // it is, so a contact between two squads nets the difference between them
    // and nets nothing between equals.
    /* Обмен уроном — не со всеми, кто в радиусе, а с CHIP_MAX ближайшими
       контактами за тик: стрелять в двадцать соседей разом нельзя. Без
       потолка в соло-финале, где сотня стоит в одном круге, чистый урон
       уходил в тысячи («6660 над порогом урона» на его скрине 6 сентября)
       при реальном максимуме около 800 и медиане 100 на седьмой зоне. */
    var chipN = new Array(alive.length);
    for(var cn=0; cn<alive.length; cn++) chipN[cn] = 0;
    for(var ci=0; ci<alive.length; ci++){
      for(var cj=ci+1; cj<alive.length; cj++){
        if(chipN[ci] >= CHIP_MAX) break;
        if(chipN[cj] >= CHIP_MAX) continue;
        var cdx = alive[ci].x - alive[cj].x, cdy = alive[ci].y - alive[cj].y;
        if(cdx*cdx + cdy*cdy > CHIP_RANGE * CHIP_RANGE) continue;
        chipN[ci]++; chipN[cj]++;
        // Пара одиночек — см. CHIP_SOLO_MUL.
        var soloPair = (!alive[ci].team.squad || alive[ci].team.squad.length === 1) &&
                       (!alive[cj].team.squad || alive[cj].team.squad.length === 1);
        var chipMul = soloPair ? CHIP_SOLO_MUL : 1;
        var hitA = CHIP_RATE * alive[ci].power * TICK_SEC * chipMul;
        var hitB = CHIP_RATE * alive[cj].power * TICK_SEC * chipMul;
        alive[ci].dealt += hitA; alive[cj].taken += hitA;
        alive[cj].dealt += hitB; alive[ci].taken += hitB;
        // ...и полоски двигаются: щит, а под ним здоровье. См. chipTake.
        chipTake(alive[ci], hitB);
        chipTake(alive[cj], hitA);
      }
    }

    // A flag on the squad rather than an array to scan: this is the hottest
    // loop in the engine — every tick of every game of every calibration run
    // passes through it — and an indexOf inside a nested loop made it cubic in
    // the lobby size for no reason.
    for(var f=0;f<alive.length;f++) alive[f].busy = false;

    // Who is standing in a crowd, counted once for the tick rather than per
    // pair. Only during the drop: it is the one moment the whole lobby is on the
    // ground at the same time and a spot can hold three squads at once.
    var crowd = null;
    if(dropping){
      crowd = new Array(alive.length);
      for(var ci2=0; ci2<alive.length; ci2++) crowd[ci2] = 1;
      for(var q=0; q<alive.length; q++){
        for(var r=q+1; r<alive.length; r++){
          var qdx = alive[q].x - alive[r].x, qdy = alive[q].y - alive[r].y;
          if(qdx*qdx + qdy*qdy <= CONTACT_RANGE * CONTACT_RANGE){ crowd[q]++; crowd[r]++; }
        }
      }
    }

    /* caught(отряд, room)^ENGAGE_BIAS — одно число на отряд за тик: exposure читает силу отряда, номер зоны и силу лобби,
       room задан на весь вызов. Было — два Math.pow на каждую пару в контакте (16.10, лаги: половина времени resolveContacts).
       Число то же самое, итоги игр — до бита (хеш 48 игр до и после). */
    var cbias = new Array(alive.length);
    function caughtB(i){ var v = cbias[i]; if(v === undefined) v = cbias[i] = Math.pow(caught(alive[i], room), ENGAGE_BIAS); return v; }
    for(var a=0;a<alive.length;a++){
      var s = alive[a];
      if(!s.alive || s.busy) continue;
      for(var b=a+1;b<alive.length;b++){
        var o = alive[b];
        if(!o.alive || o.busy) continue;
        var fdx = s.x - o.x, fdy = s.y - o.y;
        if(fdx*fdx + fdy*fdy > CONTACT_RANGE * CONTACT_RANGE) continue;
        // Squads that land on each other fight. Not "may fight, on a roll" —
        // they are on the same ground with nothing, and one of them leaves.
        //
        // This was first written as three or more, on a measurement taken from
        // the calibration harness, which drops squads on spots at random. The
        // app does not: buildBotLandingAssignment spreads the field on purpose,
        // so a stack of three happens 0.27 times a game in a trio lobby and the
        // rule almost never fired. What the app does produce is 4.7 shared boxes
        // a game in trios and 14.2 in duos, and those were the drops nobody was
        // dying on.
        var stacked = crowd && crowd[a] >= STACK_MIN && crowd[b] >= STACK_MIN;
        // Either squad can start it, and starting one is its own event. The
        // first version multiplied both squads' exposure, which made avoiding
        // fights and getting kills the same skill: a squad that learned not to
        // be caught stopped killing anybody, so the leader could have 7th place
        // or 4.6 eliminations and never both.
        //
        // A push is not something the target gets to decline. So each squad's
        // chance of starting it is its own appetite times how catchable the
        // other one is — never its own. An aggressive squad that rotates well
        // farms the squad that rotates badly, two good squads circle each other,
        // and two bad ones brawl. Which is the real shape of a lobby.
        // Declining the even fight. The design has always said a real leader
        // does not avoid fights, it picks them — third-parties, takes the weak
        // squad, declines the even one — and until now only half of that was in
        // the code: a squad picked on how catchable the other one was, never on
        // whether it would win. So the best duo in the lobby spent the endgame
        // starting coin flips, and lost three in ten of them. Its median finish
        // was eighth and its mean fifteenth, which is the signature of a squad
        // that either wins the game or throws it in one trade.
        //
        // One when the two are evenly matched, up toward two when the initiator
        // outguns the target, and toward zero when it is outgunned. It reads the
        // fragging attributes rather than the rating, because those are what the
        // engine is given and what the duel it hands off to broadly tracks.
        var pair = s.power + o.power;
        var eS = pair > 0 ? Math.pow(2 * s.power / pair, PICK_EXP) : 1;
        var eO = pair > 0 ? Math.pow(2 * o.power / pair, PICK_EXP) : 1;
        var pS = s.seek * caughtB(b) * eS;
        var pO = o.seek * caughtB(a) * eO;
        // Пара одиночек на высадке — см. SOLO_DROP_MUL.
        var dropMul = (dropping && (!s.team.squad || s.team.squad.length === 1) &&
                       (!o.team.squad || o.team.squad.length === 1)) ? SOLO_DROP_MUL : 1;
        // Слабое лобби и на высадке решает контест чаще — см. DROP_WEAK_K.
        if(dropping) dropMul *= 1 + DROP_WEAK_K * dropWeakUnits();
        if(!stacked && rng() >= ENGAGE_CHANCE * press * sizeScale * dropMul * (pS + pO)) continue;

        // The caller is told whether this fight is happening off the drop.
        // Nothing in here changes on the answer — the engine settles no fight
        // itself — but a fight in the first forty seconds is a different fight:
        // both squads landed with nothing, so the app quotes it different odds.
        var winnerTeam = shortDuel(duel, s, o, dropping);
        var winner = (winnerTeam === s.team) ? s : o;
        var loser  = (winner === s) ? o : s;
        memberLoss(winner, loser, rng, onMember, alive);
        var loserSize = elimsFor(loser);

        creditKills(winner, loser, loserSize, alive, rng);
        loser.taken += KILL_DAMAGE * loserSize;
        loser.alive = false;
        loser.hp = 0;
        loser.deathCause = winner.team.name;
        loser.busy = true;
        onDeath(loser);

        // Hot streak. index.html has this and documents it as how dominant real
        // squads rack up multi-kill games; moving the fight onto a map dropped
        // it, and dropping it showed up in the calibration as a leader who
        // could not out-kill the field. A squad that has just won is still
        // standing, still holding the ground, and the next squad to walk into
        // it walks into a fight already in progress.
        var streaker = winner, chains = 0;
        while(chains < CHAIN_MAX && rng() < CHAIN_CHANCE * streaker.seek){
          // Who the streak runs into next goes through the same reading of the
          // lobby as any other fight. It used to take the first squad in range,
          // whoever that was, which meant a squad on a heater could walk through
          // the one duo in the lobby that never gets caught — the streak was a
          // hole straight through the exposure model, and it was where the best
          // squad in the field was dying.
          var victim = null;
          for(var c=0;c<alive.length;c++){
            var v = alive[c];
            if(v === streaker || !v.alive || v.busy) continue;
            var sdx = streaker.x - v.x, sdy = streaker.y - v.y;
            if(sdx*sdx + sdy*sdy > CONTACT_RANGE * CONTACT_RANGE) continue;
            var vp = streaker.power + v.power;
            if(rng() >= caughtB(c) *
                        (vp > 0 ? Math.pow(2 * streaker.power / vp, PICK_EXP) : 1)) continue;
            victim = v; break;
          }
          if(!victim) break;
          var cwTeam = shortDuel(duel, streaker, victim, dropping);
          var cw = (cwTeam === streaker.team) ? streaker : victim;
          var cl = (cw === streaker) ? victim : streaker;
          memberLoss(cw, cl, rng, onMember, alive);
          var clSize = elimsFor(cl);
          creditKills(cw, cl, clSize, alive, rng);
          cl.taken += KILL_DAMAGE * clSize;
          cl.alive = false; cl.hp = 0; cl.deathCause = cw.team.name; cl.busy = true;
          onDeath(cl);
          if(cw !== streaker) break;   // the streak broke — the streaker went down
          chains++;
        }
        winner.busy = true;
        break;
      }
    }
  }

  // Storm Surge damage, in the game's own ticks: 25 health every 5 seconds to
  // a squad below the damage line, health only (the storm's scale, so 100 hp
  // is one life). But not every tick lands. The replays count the 25-damage
  // ticks with no attacker (tools/real-stage-curves.json, third field): a
  // Major 2 heat averages 45 a game, a lobby-wide 6 squad-lives — while a
  // squad simply left under the line for the whole of zone 5 would take 30 on
  // its own. Real squads answer the warning: they tag, the line moves, and the
  // damage lands on the few who did not. The engine has no such reaction, so
  // the reaction is the duty cycle: a tick lands with probability SURGE_DUTY.
  // Continuous 1 hp/s, the old model, put 40 squad-lives of surge into a heat
  // (career-surge-dmg-probe): six times the replays, hidden by in-circle
  // healing. SURGE_DUTY is calibrated against the tick counts by that probe.
  // 0.03: Major 2 heats 6.3 squad-lives of surge a game in the replays against
  // 6.3 in the engine at this value (8.4 at 0.04, 17 at 0.08); the final 5.3
  // against 6.5. Surge deaths come out at a few in a hundred games.
  var SURGE_HIT = 25, SURGE_TICK = 5, SURGE_DUTY = 0.03;
  var SURGE_NET = true;   // на игру из opts.phases.net (phasesFor), иначе чистый урон

  function applySurge(squads, surgeAt, seconds, onDeath, rng){
    if(!isFinite(surgeAt)) return;
    var alive = [];
    var players = 0;
    for(var i=0;i<squads.length;i++){
      var s = squads[i];
      s.surged = false;
      // Net damage as surge saw it this tick. The frame is recorded after the
      // fights of the same tick, so the number it shows next to the surge line
      // has to be the one the line was drawn against.
      s.surgeNet = Math.round(s.dealt - (SURGE_NET ? s.taken : 0));
      if(!s.alive) continue;
      alive.push(s);
      players += aliveOf(s);
    }
    if(players <= surgeAt || !alive.length) return null;

    // Surge is aimed at the excess, not at everybody under the average. The
    // average was what this used to use, and it had a hole underneath it: in a
    // lobby where nobody has killed anybody yet, nobody is under the average,
    // so the code fell back to damaging the whole field at once. That was
    // invisible while the engine was tuned to fight constantly, and the moment
    // the fighting was pulled back to the rate a real match runs at, surge went
    // from a footnote to the cause of three deaths in four — thirty-eight
    // squads wiped in zone 2, before the circle had done anything.
    //
    // The real mechanic sets a damage threshold so that roughly the players the
    // lobby is over by are the ones being pressured. That is what this does: the
    // squads that have done the least, and only as many of them as the count is
    // above the threshold. It cannot take the field, and it never has nothing to
    // aim at.
    var over = players - surgeAt;
    // Ranked by NET damage, dealt minus taken. That is the competitive rule
    // since 2 October 2025 (Fortnite Competitive: "Storm Surge will change from
    // total damage dealt to net damage"), brought in against the surge towers
    // of Chapter 6 where lobbies traded tickle damage back and forth. Before
    // that it was damage dealt alone, and the HUD's "above damage threshold"
    // is now a net figure too.
    // До 23.10.2025 (phasesFor .net) — только нанесённый.
    alive.sort(function(a, b){
      return SURGE_NET ? (((a.dealt - a.taken) - (b.dealt - b.taken)) || (a.surgeTie - b.surgeTie))
                       : ((a.dealt - b.dealt) || (a.surgeTie - b.surgeTie));
    });

    var below = [], covered = 0;
    for(var b=0; b<alive.length && covered < over; b++){
      below.push(alive[b]);
      covered += aliveOf(alive[b]);
    }

    for(var k=0;k<below.length;k++){
      var t = below[k];
      t.surged = true;
      t.surgeAcc += seconds;
      while(t.surgeAcc >= SURGE_TICK){
        t.surgeAcc -= SURGE_TICK;
        if((rng ? rng() : Math.random()) < SURGE_DUTY){
          t.hp -= SURGE_HIT;
          memberVitals(t, 0, SURGE_HIT, false);
          t.surgeTaken += SURGE_HIT;
        }
      }
      if(t.hp <= 0){
        t.hp = 0;
        t.alive = false;
        t.deathCause = 'surge';
        onDeath(t);
      }
    }
    // The damage threshold as the game's HUD states it: the net damage of the
    // first squad surge does not reach. "269 above damage threshold" on a real
    // screen is a squad's net damage minus this line. Returned for the frame.
    var edge = alive[below.length] || alive[alive.length - 1];
    return edge ? Math.round(edge.dealt - edge.taken) : null;
  }

  // Simulation granularity. Two seconds is fine enough that nobody teleports
  // through a fight and coarse enough that a 21-minute game is ~630 ticks.
  var TICK_SEC = 2;

  // Frames actually kept for the replay. 630 ticks is far more than anyone can
  // watch, so every Nth is recorded; the simulation itself is unaffected.
  var RECORD_EVERY = 8;

  // After zone 9 the circle collapses to nothing, which guarantees the game
  // ends however passive the last squads are.
  var COLLAPSE_SEC = 60;

  // The largest share of a phase a squad will spend standing still before it
  // sets off, at zero rotation skill. Multiplied by (1 - skill) and jittered,
  // so a good squad leaves almost at once and a poor one leaves with the storm
  // already on top of it.
  var LINGER_MAX = 0.3;
  // Круг, с которого считается «зона пришла к тебе»: шестой, первый круг эндгейма (радиус вдвое меньше пятого,
  // дальше круги двигаются). Так считают игроки в постах «pulled 1/12 zones»: игра, где финал лёг на твою точку.
  // PULL_SLACK — запас: отряды держат край пятого круга, и строго внутри шестого оказывалось 13% доживших (проба
  // check-career-zone-luck); в полтора радиуса от центра — около четверти. Настройка ленты, не замер.
  var PULL_ZONE = 6, PULL_SLACK = 1.5;
  // Во сколько раз быстрее идёт круг на предмете мувмента (шоквейв, краш-пад,
  // слайдеры). ДОГАДКА, не замер: реплей не пишет, чем ехали. Больше единицы
  // ровно настолько, чтобы поздний выход на предмете не стоил здоровья.
  var MOVE_ITEM_SPEED = 1.8;
  // Доля пути шторма, после которой выходит «поздний» отряд. См. runPhase.
  var LATE_SHRINK = 0.15;

  // Squads that have not reached their departure time yet stay where they are.
  // Implemented by parking the target on the spot rather than by a flag, so
  // stepMovement stays a single unconditional loop.
  function holdLate(squads, elapsed){
    for(var i=0;i<squads.length;i++){
      var s = squads[i];
      if(!s.alive || s.leaveAt == null) continue;
      if(elapsed < s.leaveAt){ s.held = s.held || s.target; s.target = {x: s.x, y: s.y}; }
      else if(s.held){ s.target = s.held; s.held = null; }
    }
  }

  function simulateZoneGame(teams, opts){
    var rng = opts.rng, aspect = opts.aspect, duel = opts.duel, record = !!opts.record;
    var plan = generateZonePlan({rng: rng, land: opts.land, aspect: aspect, phases: opts.phases});
    // Радиус всего острова (круг 0) — для доли площади текущего круга (applyReboots).
    var ISLAND_R = (plan[0] && plan[0].fromRadius) || 50;
    SURGE_NET = !(opts.phases && opts.phases.net === false);
    // Ребут: бросок из потока игры; круг-отсечка — из правил года (phasesFor .rebootUntil), Reload — без ребута (там возрождение).
    rngReboot = rng;
    REBOOT_ZONE_MAX = opts.respawnUntilZone ? 0
                    : (opts.phases && opts.phases.rebootUntil != null) ? opts.phases.rebootUntil : REBOOT_UNTIL;
    REBOOT_CARD_NOW = (opts.phases && opts.phases.rebootCard) || REBOOT_CARD_SEC;
    onRebootHook = function(sq, k){
      var who = sq.team.squad && sq.team.squad[k] && sq.team.squad[k].handle;
      pendingEvents.push('reboot:' + sq.team.name + ' ##' + (who || ('#' + (k + 1))));
    };
    // Поднятый нокнутый — строка ленты 'revive:отряд ##ник' (zone-replay рисует её как ребут, своим значком).
    onReviveHook = function(sq, k){
      var who = sq.team.squad && sq.team.squad[k] && sq.team.squad[k].handle;
      pendingEvents.push('revive:' + sq.team.name + ' ##' + (who || ('#' + (k + 1))));
    };
    SIPHON = (opts.phases && opts.phases.siphon) || null;
    var squads = createSquads(teams, {aspect: aspect, startOf: opts.startOf});
    for(var st=0; st<squads.length; st++) squads[st].surgeTie = rng();
    // Средняя сила лобби по карточкам — для LOBBY_WEAK_K, см. resolveContacts.
    (function(){
      var sum = 0, n = 0;
      for(var i=0; i<teams.length; i++){ var pw = Number(teams[i].pow); if(isFinite(pw) && pw > 0){ sum += pw; n++; } }
      lobbyMeanPow = n ? sum / n : LOBBY_REF_POW;
    })();
    /* УЛОВИМОСТЬ — ОТНОСИТЕЛЬНО ЛОББИ, а не по абсолютному навыку. 6 сентября
       2026, по кривой выживания карьерной комнаты против трёх реплеев финала
       Major 2 EU (tools/career-alive-curve-probe.js; реплеи —
       tools/real-matches.json, те же игры):

         отрядов на старте зоны   5     6     7     8     9    10    11
         реплеи                  37.6  34.6  29.9  23.5  18.5  14.1   9.1
         комната D1, по навыку   41.4  41.3  41.2  35.9  30.7  16.1   8.4

       В комнате первого дивизиона все отряды сильные, exposure у всех у
       самого пола — и с третьей по седьмую зону не умирал никто, 41 отряд
       стоял ровно, а концовка вырезала по пятнадцать за круг. Давление круга
       (PRESSURE_BASE 0.15…0.6) кривую не двигало вовсе, тяга к людям и шанс
       стычки — почти; двигал только пол уловимости, но пол 0.5 ломал
       смешанный мир zone-sim-test (16 пунктов против 4.8). Реальный финал —
       тоже лобби из одних сильных, и в нём умирают по три отряда за зону:
       кого ловят, решает не абсолютный навык, а место среди тех, кто в этом
       же лобби. Поэтому exposure читает ранг навыка внутри игры (0 у худшего
       ротатора лобби, 1 у лучшего), а не сам навык. В смешанном поле теста
       ранг и навык почти совпадают, и его кривая не сдвигается; в элитной
       комнате ранг раскрывает разницу, которую навык прятал. Время выхода
       (leaveAt) и чтение карты по-прежнему от абсолютного навыка.

       Голый ранг (0…1) бил слишком сильно: смешанное поле теста уходило на
       11.8 пункта от реплеев (было 4.8), комната D1 теряла на семь отрядов
       больше реплеев к седьмой зоне. Ранг растягивается на RANK_SPREAD вокруг
       среднего навыка лобби — ровно тот размах (0.3…0.95), какой абсолютный
       навык имел в поле теста, где кривая и была подогнана; там ранг с таким
       размахом воспроизводит навык почти точно, а в элитной комнате
       раскрывает её изнутри. */
    (function(){
      var byv = squads.slice().sort(function(a, b){ return a.skill - b.skill; });
      var n = byv.length, mean = 0;
      for(var m=0; m<n; m++) mean += byv[m].skill;
      mean = n ? mean / n : 0.5;
      /* Центр сдвигается так, чтобы весь размах помещался в 0…1: у комнаты
         первого дивизиона средний навык около 0.9, и без сдвига половина
         лобби упиралась в единицу — в ту же плоскую середину (41 отряд до
         седьмой зоны при 30 в реплеях). Смысл тот же, что у ранга: лучший
         ротатор лобби у пола, худший — на RANK_SPREAD ниже, кто бы ни сидел
         в комнате. */
      mean = Math.min(mean, 1 - RANK_SPREAD / 2);
      mean = Math.max(mean, RANK_SPREAD / 2);
      for(var i=0; i<n; i++){
        // Равные навыки делят ранг поровну: без этого порядок массива решал бы, кто уловимее.
        var j = i; while(j+1 < n && byv[j+1].skill === byv[i].skill) j++;
        var r = n > 1 ? ((i + j) / 2) / (n - 1) : 0.5;
        var sk = Math.max(0, Math.min(1, mean + (r - 0.5) * RANK_SPREAD));
        for(var k=i; k<=j; k++) byv[k].relSkill = sk;
        i = j;
      }
    })();

    var eliminationOrder = [];   // first out, first in
    var pendingEvents = [];
    var timeline = [];
    var currentZone = 1;
    // Круг этого тика — куда Reload высаживает возрождённых (см. onDeath).
    var liveCircle = null;
    // The surge threshold of the phase being played, for the frame. Infinity
    // while surge is off (zone 1), and a frame carries 0 for that.
    var currentSurgeAt = Infinity;
    // The damage line surge is drawn at on the current tick, null while surge
    // is not hitting anybody. See applySurge.
    var currentSurgeLine = null;
    // True only inside the first DROP_SEC of the game. Deaths that happen then
    // are landing fights, and the app needs to be able to tell them apart from
    // the rest of zone 1 — it awards a bonus for winning your drop and it
    // writes a different line in the feed.
    var inDrop = false;

    /* Сколько элимов стоит смерть отряда. Пока в Reload идут возрождения, отряд
       не выбывает, и его «смерть» в движке — это один упавший, а не вайп: второй
       жив и поднимает. Считать за неё полный размер отряда значило удваивать счёт.
       Замерено (tools/ewc-rows.generated.js, Reload Elite Series 1–4 EU, финалы
       и хиты, 20 дуо × 8 игр): 51–68 элимов на лобби за игру, лучший отряд
       в среднем 3.6–5.3 за игру; движок давал 100 на лобби и до 36 у одного
       отряда — отсюда «198 kills in reload finals and didn't place in top 10
       once» (страница «bags 13.09»). После — 55–60 на лобби, как в реплеях.
       Когда возрождения гаснут, смерть снова стоит весь отряд — как в игре. */
    function elimsFor(loser){
      if(opts.respawnUntilZone && currentZone < opts.respawnUntilZone) return 1;
      return aliveOf(loser);
    }
    // Игрок отряда выбит, отряд жив: строка ленты «убийца:отряд ##ник» (zone-replay рисует ник цветом отряда).
    // «Отряд ##ник» убийцы, если ник известен.
    function killerTag(sq, k){
      var who = (k != null && k >= 0 && sq.team.squad && sq.team.squad[k]) ? sq.team.squad[k].handle : null;
      return sq.team.name + (who ? ' ##' + who : '');
    }
    function onMember(sq, k, by){
      sq.mDiedAt[k] = tickIndex * TICK_SEC;
      var who = sq.team.squad && sq.team.squad[k] && sq.team.squad[k].handle;
      pendingEvents.push(killerTag(by, sq.mBy && sq.mBy[k]) + ':' + sq.team.name + ' ##' + (who || ('#' + (k + 1))));
    }
    function onDeath(sq){
      /* RELOAD: ВОЗРОЖДЕНИЕ. В Reload убитый возвращается в бой, пока
         возрождения включены, и отряд не выбывает; выбывать начинают, когда
         они гаснут. Двенадцать реплеев Reload Elite Series 4 EU: 20 отрядов,
         живых на старте кругов 20.8 20.0 19.9 19.9 19.8 19.7 19.3 18.8 18.3
         16.8 14.1 10.8 — первые выбывшие только к восьмому кругу. Без этого
         движок на своём же шторме Reload терял по отряду с первого круга и
         приходил к одиннадцатому с девятью. Элим убийце уже засчитан (он
         считается до этого вызова) — как и в игре, где кил есть, а команда
         жива. Смерть в ленту не пишется: строки «выбит» для того, кто вернулся,
         быть не должно. */
      if(opts.respawnUntilZone && currentZone < opts.respawnUntilZone){
        sq.alive = true; sq.hp = 100; sq.shield = 100; sq.deathCause = null; sq.busy = true;
        if(sq.mAlive) for(var ma=0; ma<sq.mAlive.length; ma++){ sq.mAlive[ma] = true; if(sq.mSh){ sq.mSh[ma] = 100; sq.mHp[ma] = 100; } }
        sq.respawns = (sq.respawns || 0) + 1;
        /* И ВОЗРОЖДАЕТСЯ С НЕБА, А НЕ НА МЕСТЕ СМЕРТИ (Notion 26.10.26, Pro-Am Dallas: «очень много киллов, хотя умер
           в топ-20»). Отряд вставал там же, с полным HP, рядом с убийцей, и две команды на одной точке фармили друг
           друга до девятого круга. В игре убитый прыгает заново с неба в другое место круга — здесь точка выбирается
           тем же правилом, что и ротация (chooseTarget: внутри круга, где пусто). Замер вечера Pro-Am с настройкой
           Reload (tools/check-career-proam-elims.js): без переноса 65–67 элимов на лобби и 2.9–4.0 у пяти последних,
           с ним 54–57 и 1.6–2.6 — середина реплеев Reload Elite Series (51–68). */
        if(liveCircle){
          var spot = chooseTarget(sq, liveCircle, squads, rng);
          if(spot){ sq.x = spot.x; sq.y = spot.y; sq.target = chooseTarget(sq, liveCircle, squads, rng) || spot; }
        }
        return;
      }
      sq.zoneReached = currentZone;
      if(inDrop) sq.droppedOut = true;
      eliminationOrder.push(sq);
      // Where this squad finished, known the moment it goes down: as many
      // places from the bottom as there are squads already out. Recorded here
      // rather than worked out from the frames afterwards, because three squads
      // dying between two frames leaves the frames unable to say which of them
      // took sixth and which took eighth. The engine knows.
      sq.place = squads.length - eliminationOrder.length + 1;
      /* КИЛФИД ПО ИГРОКАМ (29.10, его «игрок убивает состав, а не игрока — в фортнайте он только одного»). Строка
         на каждого игрока, выбитого вместе с отрядом: 'отряд ##убийца:отряд ##!убитый' (! — отряд выбыл этой
         строкой, без ! — пал один игрок, см. onMember). Кто кого — по порядку киллов (killedBy); шторм и сюрдж —
         'storm:отряд ##!ник'. Без ников (ботам их не дали) — '##!N', лента пишет имя отряда. */
      var killer = null;
      for(var kq=0; kq<squads.length; kq++) if(squads[kq].team.name === sq.deathCause){ killer = squads[kq]; break; }
      var by = sq.killedBy || [], left = [];
      if(sq.mAlive) for(var mi=0; mi<sq.mAlive.length; mi++) if(sq.mAlive[mi]) left.push(mi);
      if(!left.length) left.push(0);
      for(var li=0; li<left.length; li++){
        var vk = left[li], vn = sq.team.squad && sq.team.squad[vk] && sq.team.squad[vk].handle;
        var kb = by[li] || by[by.length - 1];
        var cause = kb ? killerTag(kb.s, kb.k) : (killer ? killerTag(killer, null) : sq.deathCause);
        pendingEvents.push(cause + ':' + sq.team.name + ' ##!' + (vn || ('#' + (vk + 1))));
      }
      sq.killedBy = null;
    }

    // Take a death back out of the feed: for the squad that dies on the same
    // tick as the last one standing and is handed the win because of it. The
    // line is usually still waiting to be drawn, but the tick it died on can
    // have been a recorded one, so the last frame is checked too.
    function unsay(name){
      var mark = ':' + name + ' ##!';
      function drop(list){
        var hit = false;
        for(var i=list.length-1;i>=0;i--)
          if(list[i].indexOf(mark) !== -1){ list.splice(i, 1); hit = true; }
        return hit;
      }
      if(drop(pendingEvents)) return;
      if(timeline.length) drop(timeline[timeline.length-1].events || []);
    }

    function aliveCount(){
      var n = 0;
      for(var i=0;i<squads.length;i++) if(squads[i].alive) n++;
      return n;
    }

    // Players, not squads. The real overlay counts both — a lobby of 46 squads
    // and 88 players says something a squad count alone does not, because in
    // duos the two diverge the moment anybody is left playing alone.
    function alivePlayers(){
      var n = 0;
      for(var i=0;i<squads.length;i++){
        if(!squads[i].alive) continue;
        n += aliveOf(squads[i]);
      }
      return n;
    }

    var tickIndex = 0;
    // force is for the closing frame: it has to be kept whatever the tick count
    // happens to be, because it is the one that shows a single squad left.
    function frame(circle, next, secondsLeft, force){
      tickIndex++;
      if(!record){ pendingEvents = []; return; }
      // A death on a tick that is not kept waits for the one that is, rather
      // than being thrown away with the frame. Only every RECORD_EVERY-th tick
      // is recorded, so clearing here dropped seven eliminations in eight: a
      // fifty-duo game logs about forty-nine and the kill feed was printing
      // four of them. Nothing else read this list, which is why it went unseen
      // — the placements and the death causes come off the squads themselves.
      if(!force && (tickIndex % RECORD_EVERY) !== 0) return;
      timeline.push({
        zone: currentZone,
        secondsLeft: Math.max(0, Math.round(secondsLeft)),
        alive: aliveCount(),
        players: alivePlayers(),
        // The surge threshold in players for this phase, 0 when surge is off.
        // With `players` above, a viewer can see how far the lobby is over it.
        surgeAt: isFinite(currentSurgeAt) ? currentSurgeAt : 0,
        // Net damage at which surge is cut this tick, null while it hits nobody.
        surgeLine: currentSurgeLine,
        // World units, not map percent. World space is isotropic — that is the
        // whole reason it exists — so a circle drawn in it is round and a
        // rotated marker is not sheared. Converting back to percent-of-height
        // handed the renderer an anisotropic space and quietly made every zone
        // circle a slight ellipse. The caller sizes its viewBox to match by
        // taking the map's own aspect.
        circle: {cx: circle.cx, cy: circle.cy, radius: circle.radius},
        next: next ? {cx: next.cx, cy: next.cy, radius: next.radius} : null,
        dots: squads.map(function(s){
          // Which way the squad is facing: straight at wherever it is rotating
          // to. Held rather than reset when it is standing still, so a parked
          // squad keeps pointing the way it last travelled instead of snapping
          // north.
          var hx = s.target ? s.target.x - s.x : 0;
          var hy = s.target ? s.target.y - s.y : 0;
          if(hx || hy) s.heading = Math.atan2(hy, hx) * 180 / Math.PI;
          // Health rides along because the replay draws the game's own
          // nameplate, and a nameplate without the bar under it is half of one.
          // It is the storm and the surge that move it — a lost duel is not
          // damage, it is a death — so what the bar shows is a squad that is
          // out of position or under surge, which is exactly what it shows in
          // the game.
          // Never rounded down to nothing while the squad is still standing: a
          // squad on half a point of health is alive, and an empty bar over a
          // live arrow reads as a bug rather than as a squad about to die.
          return {x: s.x, y: s.y, alive: s.alive, a: s.heading,
                  h: s.alive ? Math.max(1, Math.round(s.hp)) : 0,
                  // The shield, for the HUD's upper bar. See CHIP_HP.
                  sh: s.alive ? Math.round(s.shield == null ? 100 : s.shield) : 0,
                  e: s.elims, p: s.alive ? 0 : (s.place || 0),
                  // Живые игроки отряда по порядку team.squad (1/0), если кто-то уже выбит.
                  m: (s.alive && s.mAlive && aliveOf(s) < s.mAlive.length) ? s.mAlive.map(function(v){ return v ? 1 : 0; }) : null,
                  // Щит и здоровье каждого игрока (memberVitals) — у отрядов от двух.
                  ms: (s.alive && s.mSh && s.mSh.length > 1) ? s.mSh.map(function(v, k){ return s.mAlive[k] ? memberShown(s, k)[0] : 0; }) : null,
                  // Киллы каждого игрока (giveKill).
                  mk: (s.mK && s.mK.length > 1) ? s.mK.slice() : null,
                  // Секунды карточки ребута у выбитых (0 — карточки нет), если кто-то выбит.
                  mc: (s.alive && s.mCard && aliveOf(s) < s.mCard.length) ? s.mCard.map(function(v){ return v > 0 ? Math.ceil(v) : 0; }) : null,
                  mh: (s.alive && s.mHp && s.mHp.length > 1) ? s.mHp.map(function(v, k){ return s.mAlive[k] ? memberShown(s, k)[1] : 0; }) : null,
                  // Under surge right now, and net damage (dealt minus taken):
                  // the two numbers surge itself is decided on.
                  u: (s.alive && s.surged) ? 1 : 0,
                  n: s.surgeNet != null ? s.surgeNet : Math.round(s.dealt - s.taken)};
        }),
        events: pendingEvents
      });
      pendingEvents = [];
    }

    // One phase: hold the old circle while everyone rotates, then close it onto
    // the new one. Damage is always taken against the circle as it is right now,
    // which is what makes leaving late expensive rather than merely untidy.
    function runPhase(from, to, phase){
      currentZone = phase.zone;
      lobbyZone = phase.zone;
      currentSurgeAt = phase.surgeAt;
      var total = phase.waitSec + phase.shrinkSec;
      // Зона пришла к тебе: когда показан круг эндгейма, отряд уже внутри него и ехать не надо.
      // Только отметка для ленты (удача зон, index.html ccZoneLuckPost), на игру не влияет и бросков не тратит.
      // Считаются только дожившие до эндгейма: 1 — внутри, 0 — снаружи; у выбывших раньше остаётся null.
      if(phase.zone === PULL_ZONE) for(var q=0;q<squads.length;q++){
        var sq = squads[q];
        if(!sq.alive) continue;
        var px = sq.x - to.cx, py = sq.y - to.cy;
        sq.team._zonePull = (px*px + py*py <= to.radius * to.radius * PULL_SLACK * PULL_SLACK) ? 1 : 0;
      }
      for(var i=0;i<squads.length;i++) if(squads[i].alive){
        var s0 = squads[i];
        s0.target = chooseTarget(s0, {cx: to.cx, cy: to.cy, radius: to.radius}, squads, rng, phase.after || null);
        // When a squad leaves, which is the thing END was always supposed to
        // mean and did not. Everybody used to set off the instant the circle
        // appeared, so nobody was ever caught and the storm killed 0.3% of the
        // field — in a game where being caught out by a zone is a normal way to
        // die. A poor squad now sits on its ground, farms, takes one more fight,
        // and leaves with the storm already moving.
        s0.leaveAt = LINGER_MAX * total * (1 - s0.skill) * (0.5 + rng());
        /* Стиль ротации своей команды — ответ игрока на четвёртой зоне
           (ccAskRot в index.html, поле team._rot). Бота это не касается: у
           него время выхода — от навыка, как и было.
             early — выходим, как только круг показан (так уходят 81% отрядов
                     финала Major 2 EU по реплеям);
             with  — выходим, когда круг пошёл: приезжаем вместе со штормом;
             late  — пережидаем, идём, когда шторм уже прошёл LATE_SHRINK пути:
                     здоровье платит по таблице шторма, зато на входе тише;
             move  — то же, что late, но на предмете мувмента: в этот круг
                     скорость выше (MOVE_ITEM_SPEED), предмет сгорает, и
                     дальше команда ходит как early.
           Поздний выход — на LATE_SHRINK пути шторма, не дальше. Проба
           (tools/career-rot-probe.js) на 0.35 давала 16% доживших до седьмой
           зоны против 60% у раннего — шторм догонял на открытом. В реплеях
           поздние выходят редко (3%), но доживают: они уходят, когда до
           круга близко. 0.15 — то, при чём поздний выход остаётся риском,
           а не самоубийством; это настройка движка, не замер. */
        var rot = s0.team && s0.team._rot;
        s0.speedMul = 1;
        if(rot === 'early') s0.leaveAt = 0;
        else if(rot === 'with') s0.leaveAt = phase.waitSec;
        else if(rot === 'late') s0.leaveAt = phase.waitSec + phase.shrinkSec * LATE_SHRINK;
        else if(rot === 'move'){
          s0.leaveAt = phase.waitSec + phase.shrinkSec * LATE_SHRINK;
          s0.speedMul = MOVE_ITEM_SPEED;
          s0.moveUsedZone = phase.zone;   // для проверок: на каком круге предмет сгорел
          s0.team._rot = 'early';
        }
        // Nobody rotates out of their drop. The first circle is not even drawn
        // yet for most of this, and holdLate already knows how to keep a squad
        // on its ground — so the drop is expressed as "everyone is late for the
        // first forty seconds", which also keeps two squads that landed on the
        // same POI standing on it long enough to settle it.
        if(phase.zone === 1) s0.leaveAt = Math.max(s0.leaveAt, DROP_SEC);
      }

      var t;
      for(t = 0; t < phase.waitSec; t += TICK_SEC){
        inDrop = phase.zone === 1 && t < DROP_SEC;
        liveCircle = from;
        holdLate(squads, t);
        stepMovement(squads, TICK_SEC, from);
        applyHealing(squads, from, TICK_SEC);
        applyReboots(squads, TICK_SEC, phase.zone, Math.pow(from.radius / ISLAND_R, 2));
        applyStorm(squads, from, phase.dps, TICK_SEC, onDeath);
        currentSurgeLine = applySurge(squads, phase.surgeAt, TICK_SEC, onDeath, rng);
        resolveContacts(squads, from, rng, duel, onDeath, inDrop, elimsFor, onMember);
        frame(from, to, phase.waitSec - t + phase.shrinkSec);
        if(aliveCount() <= 1) return;
      }
      inDrop = false;
      for(t = 0; t < phase.shrinkSec; t += TICK_SEC){
        holdLate(squads, phase.waitSec + t);
        var k = Math.min(1, t / Math.max(phase.shrinkSec, 1));
        var cur = {
          cx: from.cx + (to.cx - from.cx) * k,
          cy: from.cy + (to.cy - from.cy) * k,
          radius: from.radius + (to.radius - from.radius) * k
        };
        liveCircle = cur;
        stepMovement(squads, TICK_SEC, cur);
        applyHealing(squads, cur, TICK_SEC);
        applyReboots(squads, TICK_SEC, phase.zone, Math.pow(cur.radius / ISLAND_R, 2));
        applyStorm(squads, cur, phase.dps, TICK_SEC, onDeath);
        currentSurgeLine = applySurge(squads, phase.surgeAt, TICK_SEC, onDeath, rng);
        resolveContacts(squads, cur, rng, duel, onDeath, false, elimsFor, onMember);
        frame(cur, to, phase.shrinkSec - t);
        if(aliveCount() <= 1) return;
      }
    }

    /* The circles, one at a time — and stoppable between them.

       The game used to run its whole plan inside one call, which is all a
       spectator needs and not enough for a player: the career asks what to do
       at the loot phase and again on the high ground, and a question can only
       be asked while the game is standing still. So the loop is a method, and
       playPhases(untilZone) returns as soon as the next circle to run is the
       one the caller wants to be asked about. Everything the phases build —
       squads, timeline, elimination order, the circle itself — lives in this
       closure and simply waits.

       Nothing about a full run changes: simulateZoneGame calls it once with no
       limit and finishes, which is what every existing caller does. */
    var circle = {cx: plan[0].fromCx, cy: plan[0].fromCy, radius: plan[0].fromRadius};
    var phaseAt = 0;
    function playPhases(untilZone){
      for(; phaseAt<plan.length && aliveCount() > 1; phaseAt++){
        var ph = plan[phaseAt];
        if(untilZone != null && ph.zone >= untilZone) return false;   // ждём решения
        // Круг после этого — для стороны следующей зоны в chooseTarget.
        var nx = plan[phaseAt + 1]; ph.after = nx ? {cx: nx.cx, cy: nx.cy} : null;
        runPhase(circle, {cx: ph.cx, cy: ph.cy, radius: ph.radius}, ph);
        circle = {cx: ph.cx, cy: ph.cy, radius: ph.radius};
      }
      return true;
    }
    // В пошаговом режиме ничего не играем до первого playTo: вся суть в том,
    // что вопрос задаётся раньше круга, о котором спрашивают.
    if(!opts.stepwise) playPhases(opts.untilZone);
    if(opts.stepwise) return {
      // Доиграть остаток и собрать результат — тем же кодом, что и полный
      // прогон: хвост ниже вынесен в finish(), а не скопирован.
      playTo: function(zone){ return playPhases(zone); },
      // Круг, который движок сыграет следующим (на остановке вопроса): в него и ставит точку ccAskPath.
      upcoming: function(){ var ph = plan[phaseAt]; return ph ? {cx: ph.cx, cy: ph.cy, radius: ph.radius} : null; },
      finish: function(){ playPhases(null); return finish(); },
      aliveCount: aliveCount,
      // Кадры, записанные к этой секунде. Растут по мере игры, поэтому вызвавший
      // может показать ровно тот кусок, который только что просчитан, — на этом
      // стоит показ игры между вопросами.
      frames: function(){ return timeline; },
      // И подписи к точкам — те же, что отдаёт finish(). Нужны раньше него:
      // показ первого куска идёт задолго до конца матча, а рисовать дот без
      // имени нельзя.
      roster: function(){ return buildRoster(); },
      squads: squads,
      // Кто где стоит сейчас — по этому карьера считает, у кого высокое место
      // и кто рядом, когда спрашивает игрока на восьмой зоне.
      circle: function(){ return circle; },
      zone: function(){ return currentZone; },
      // The living squad standing closest to a team — who a squad that goes
      // looking for a fight actually runs into. Null when nobody else is left.
      nearest: function(team){
        var me = null, best = null, bd = Infinity;
        for(var i=0;i<squads.length;i++) if(squads[i].team === team) me = squads[i];
        if(!me) return null;
        for(var j=0;j<squads.length;j++){
          var s = squads[j];
          if(s === me || !s.alive) continue;
          var d = (s.x-me.x)*(s.x-me.x) + (s.y-me.y)*(s.y-me.y);
          if(d < bd){ bd = d; best = s; }
        }
        return best ? best.team : null;
      },
      // A fight the app settles itself: the player's mid-game "go fight" choice
      // (6 September 2026). It goes through the same bookkeeping as the engine's
      // own duels — elims, KILL_DAMAGE on both sides, the feed line, the place —
      // so a death chosen on a menu reads exactly like a death by contact.
      // Returns false when the loser is already gone; a winner that is gone
      // still gets the kill written to it, the feed names it either way.
      eliminate: function(team, byTeam){
        var loser = null, winner = null;
        for(var i=0;i<squads.length;i++){
          if(squads[i].team === team) loser = squads[i];
          if(squads[i].team === byTeam) winner = squads[i];
        }
        if(!loser || !loser.alive || !winner || winner === loser) return false;
        var loserSize = elimsFor(loser);
        winner.elims += loserSize;
        loser.killedBy = giveKill(winner, loserSize).map(function(k){ return {s: winner, k: k}; });
        winner.team._gElims = winner.elims;
        winner.dealt += KILL_DAMAGE * loserSize;
        loser.taken += KILL_DAMAGE * loserSize;
        loser.alive = false;
        loser.hp = 0;
        loser.deathCause = winner.team.name;
        loser.busy = true;
        onDeath(loser);
        return true;
      }
    };
    return finish();

    /* ---- хвост игры: коллапс, чемпион, запись результата --------------------
       Вынесен в функцию, чтобы им заканчивались оба пути — и полный прогон, и
       пошаговый; раньше это был просто конец simulateZoneGame. Объявление
       поднимается, поэтому оно может стоять ниже своего вызова и хвост читается
       там же, где читался всегда. */
    function finish(){

    // The collapse. Zone 9 is a box, but two squads can still both be standing
    // in it, so the circle closes to zero and the last contact settles it.
    var last = plan[plan.length-1];
    // The collapse is its own phase and is numbered as one. Counting its deaths
    // against the last circle made the two indistinguishable, and they are not:
    // the logged matches still have nine squads standing when circle 11 closes
    // and settle them afterwards. With them folded together the engine looked
    // like it was finishing the game two circles early when it was not.
    currentZone = plan.length + 1;
    for(var c=0; c < COLLAPSE_SEC && aliveCount() > 1; c += TICK_SEC){
      var f = 1 - (c / COLLAPSE_SEC);
      var shrinking = {cx: last.cx, cy: last.cy, radius: last.radius * f};
      for(var q=0;q<squads.length;q++) if(squads[q].alive){
        squads[q].target = {x: last.cx, y: last.cy};
      }
      stepMovement(squads, TICK_SEC, shrinking);
      applyHealing(squads, shrinking, TICK_SEC);
      applyStorm(squads, shrinking, last.dps, TICK_SEC, onDeath);
      resolveContacts(squads, shrinking, rng, duel, onDeath, false, elimsFor);
      frame(shrinking, null, COLLAPSE_SEC - c);
    }

    // Anyone still standing after the collapse is ordered by power, so a tie
    // cannot hand the win to whoever happened to be later in the array.
    var survivors = squads.filter(function(s){ return s.alive; });
    survivors.sort(function(a, b){ return (b.team.pow || 0) - (a.team.pow || 0); });

    // Nobody left. Storm and surge both sweep the whole field in a single call,
    // so the last two squads can die on the same tick and leave the game with
    // no winner at all. The one who went last took the win — that is how a real
    // lobby resolves it, and placement here is elimination order anyway.
    if(!survivors.length && eliminationOrder.length){
      var revived = eliminationOrder.pop();
      revived.alive = true;
      revived.deathCause = null;
      survivors = [revived];
      // Its death was announced a moment ago and has just been taken back, so
      // the line has to come out of the feed as well — a champion listed among
      // the eliminations reads as a bug whatever the placements say.
      unsay(revived.team.name);
    }
    // Through onDeath, like every other elimination. Written out by hand here,
    // it did everything onDeath does except announce itself, so the last kill
    // of the game — the one that decides it — was the one death the kill feed
    // never printed.
    for(var s2 = survivors.length - 1; s2 >= 1; s2--){
      survivors[s2].deathCause = survivors[0].team.name;
      survivors[s2].alive = false;
      onDeath(survivors[s2]);
    }
    var champion = survivors[0];
    champion.zoneReached = currentZone;
    champion.place = 1;
    if(record) frame({cx: last.cx, cy: last.cy, radius: last.radius}, null, 0, true);

    // Write the results back onto the caller's team objects, in the shape the
    // rest of the app already reads.
    squads.forEach(function(s){
      s.team._elims = s.elims;
      // Киллы по игрокам отряда (giveKill), в порядке team.squad — личная статистика вечера (аналитик в карьере).
      s.team._mK = (s.mK && s.mK.length > 1) ? s.mK.slice() : null;
      s.team._feed = s.feed;
      s.team._deathCause = s.deathCause;
      s.team._zoneReached = s.zoneReached;
      s.team._droppedOut = !!s.droppedOut;
    });

    var order = [champion.team];
    for(var e = eliminationOrder.length - 1; e >= 0; e--) order.push(eliminationOrder[e].team);

    // The roster is index-parallel with every frame's dots, so a name and a
    // colour are carried once rather than restamped onto fifty dots eighty-five
    // times. Sent even when nothing is recorded — it costs one small array and
    // it means a caller never has to reach back into the teams to label a dot.
    return {order: order, timeline: timeline, roster: buildRoster(), aspect: aspect};
    }

    /* Подписи к точкам: индекс в индекс с dots каждого кадра, поэтому имя и
       размер отряда несутся один раз, а не штампуются на пятьдесят точек по
       восемьдесят пять раз за матч. Вынесено из finish(), потому что показ
       матча кусками просит их задолго до его конца.

       totalSquads/totalPlayers — то, от чего считает шапка, и по умолчанию это
       просто отряды этого вызова. Что неверно, как только вызвавший выкинул
       часть лобби до движка: проигравший высадку уходит раньше, и шапка
       считала бы лобби по остатку, а не по тому, чем оно было. Вызвавший знает
       настоящий размер и может его назвать. */
    function buildRoster(){
      var totalPlayers = 0;
      for(var tp=0; tp<squads.length; tp++)
        totalPlayers += (squads[tp].team.squad && squads[tp].team.squad.length) || 1;
      var roster = squads.map(function(s){
        return {name: s.team.name, you: !!s.team.isYou, club: !!s.team.isClub,
                size: (s.team.squad && s.team.squad.length) || 1};
      });
      roster.totalSquads = (opts.lobbySquads != null) ? opts.lobbySquads : squads.length;
      roster.totalPlayers = (opts.lobbyPlayers != null) ? opts.lobbyPlayers : totalPlayers;
      return roster;
    }
  }

  // Stage profiles. index.html already carries this idea for the engine being
  // replaced — it swaps SURVIVAL_BIAS and FORM_SPREAD depending on whether the
  // stage scores on placement — and it carries it because the real results
  // demand it. The same players behave completely differently by stage:
  //
  //                        elims/match   avg place
  //   Play-In leader          9.8-12.8   16.9-17.8
  //   Grand Finals leader      4.5-4.75    6.8-8.0
  //
  // An open stage is a kill race across a huge loose field where even the best
  // duo farms eliminations and dies mid-pack; a final is played for placement.
  // One setting fits one of them and wrecks the other. So the open profile
  // engages far more often and separates far less — nobody gets to sit out of
  // fights in a lobby that is trying to farm.
  var PROFILES = {
    finals: {ENGAGE_CHANCE: 0.02, ENGAGE_BIAS: 8.5, EXPOSURE_FLOOR: 0.18,
             CHAIN_CHANCE: 0.7, CHAIN_MAX: 3, CROWD_SEEK: 0},
    // The open profile used to run at ENGAGE_BIAS 2 and EXPOSURE_FLOOR 0.8,
    // which between them raised every pair's chance of trading by two orders of
    // magnitude — 0.8 squared against 0.18 to the eight and a half. It emptied
    // the lobby by zone 5: 21% of the field alive when the third circle closed
    // against 81% in a real match, and two of the three open stages showed it
    // on screen. The rate was never the lever; those two were.
    //
    // They now match the finals profile, and what makes this a kill race is
    // what should have been making it one all along: a higher engagement rate,
    // longer streaks, and rotating toward people instead of away from them.
    open:   {ENGAGE_CHANCE: 0.03, ENGAGE_BIAS: 8.5, EXPOSURE_FLOOR: 0.18,
             CHAIN_CHANCE: 0.85, CHAIN_MAX: 5, CROWD_SEEK: 8}
  };
  var CURRENT_PROFILE = 'finals';

  function profile(name){
    var p = PROFILES[name];
    if(!p) return CURRENT_PROFILE;
    CURRENT_PROFILE = name;
    ENGAGE_CHANCE = p.ENGAGE_CHANCE;
    ENGAGE_BIAS = p.ENGAGE_BIAS;
    EXPOSURE_FLOOR = p.EXPOSURE_FLOOR;
    CHAIN_CHANCE = p.CHAIN_CHANCE;
    CHAIN_MAX = p.CHAIN_MAX;
    CROWD_SEEK = p.CROWD_SEEK;
    return CURRENT_PROFILE;
  }

  // Calibration hook. The four constants below are the only ones tools may move
  // — the storm table, the move budgets and the surge thresholds are published
  // measurements and are deliberately not reachable from here.
  function tune(v){
    if(v.READ_NOISE     != null) READ_NOISE     = v.READ_NOISE;
    if(v.CROWD_WEIGHT   != null) CROWD_WEIGHT   = v.CROWD_WEIGHT;
    if(v.CROWD_SEEK     != null) CROWD_SEEK     = v.CROWD_SEEK;
    if(v.ENGAGE_CHANCE  != null) ENGAGE_CHANCE  = v.ENGAGE_CHANCE;
    if(v.ENGAGE_BIAS    != null) ENGAGE_BIAS    = v.ENGAGE_BIAS;
    if(v.CHAIN_CHANCE   != null) CHAIN_CHANCE   = v.CHAIN_CHANCE;
    if(v.CHAIN_MAX      != null) CHAIN_MAX      = v.CHAIN_MAX;
    if(v.EXPOSURE_FLOOR != null) EXPOSURE_FLOOR = v.EXPOSURE_FLOOR;
    if(v.RANK_SPREAD    != null) RANK_SPREAD    = v.RANK_SPREAD;
    if(v.CHIP_MAX       != null) CHIP_MAX       = v.CHIP_MAX;
    if(v.CHIP_SOLO_MUL  != null) CHIP_SOLO_MUL  = v.CHIP_SOLO_MUL;
    if(v.SIZE_SCALE_MIN != null) SIZE_SCALE_MIN = v.SIZE_SCALE_MIN;
    if(v.SOLO_DROP_MUL  != null) SOLO_DROP_MUL  = v.SOLO_DROP_MUL;
    if(v.SOLO_LATE_SCALE!= null) SOLO_LATE_SCALE= v.SOLO_LATE_SCALE;
    if(v.LOBBY_WEAK_K   != null) LOBBY_WEAK_K   = v.LOBBY_WEAK_K;
    if(v.LOBBY_REF_POW  != null) LOBBY_REF_POW  = v.LOBBY_REF_POW;
    if(v.LOBBY_WEAK_ZONES!= null) LOBBY_WEAK_ZONES= v.LOBBY_WEAK_ZONES;
    if(v.DROP_WEAK_K    != null) DROP_WEAK_K    = v.DROP_WEAK_K;
    // Единицы слабости можно и снять (null): 'LOBBY_WEAK_UNITS' in v — значит трогаем.
    if('LOBBY_WEAK_UNITS' in v) LOBBY_WEAK_UNITS = v.LOBBY_WEAK_UNITS;
    if('DROP_WEAK_UNITS' in v)  DROP_WEAK_UNITS  = v.DROP_WEAK_UNITS;
    if(v.LINGER_MAX     != null) LINGER_MAX     = v.LINGER_MAX;
    if(v.SURGE_DUTY     != null) SURGE_DUTY     = v.SURGE_DUTY;
    if(v.SURGE_HIT      != null) SURGE_HIT      = v.SURGE_HIT;
    if(v.SURGE_TICK     != null) SURGE_TICK     = v.SURGE_TICK;
    if(v.MEMBER_LOSS    != null) MEMBER_LOSS    = v.MEMBER_LOSS;
    if(v.RES_FREE       != null) RES_FREE       = v.RES_FREE;
    if(v.REBOOT_RATE    != null) REBOOT_RATE    = v.REBOOT_RATE;
    if(v.MEMBER_DMG_MUL != null) MEMBER_DMG_MUL = v.MEMBER_DMG_MUL;
    if(v.REBOOT_UNTIL   != null) REBOOT_UNTIL   = v.REBOOT_UNTIL;
    if(v.SHORT_EXP      != null) SHORT_EXP      = v.SHORT_EXP;
    if(v.ROOM           != null) ROOM           = v.ROOM;
    if(v.PRESSURE_BASE  != null) PRESSURE_BASE  = v.PRESSURE_BASE;
    if(v.PRESSURE_EXP   != null) PRESSURE_EXP   = v.PRESSURE_EXP;
    if(v.PRESSURE_MAX   != null) PRESSURE_MAX   = v.PRESSURE_MAX;
    if(v.DROP_SEC       != null) DROP_SEC       = v.DROP_SEC;
    if(v.DROP_PRESSURE  != null) DROP_PRESSURE  = v.DROP_PRESSURE;
    if(v.STACK_MIN      != null) STACK_MIN      = v.STACK_MIN;
    if(v.PICK_EXP       != null) PICK_EXP       = v.PICK_EXP;
    if(v.NOWHERE_ROOM   != null) NOWHERE_ROOM   = v.NOWHERE_ROOM;
    if(v.CHIP_RATE      != null) CHIP_RATE      = v.CHIP_RATE;
    if(v.HEAL_RATE      != null) HEAL_RATE      = v.HEAL_RATE;
    if(v.CHIP_HP        != null) CHIP_HP        = v.CHIP_HP;
    if(v.CHIP_TO_HP     != null) CHIP_TO_HP     = v.CHIP_TO_HP;
    if(v.CHIP_HP_FLOOR  != null) CHIP_HP_FLOOR  = v.CHIP_HP_FLOOR;
    if(v.SHIELD_RATE    != null) SHIELD_RATE    = v.SHIELD_RATE;
    return {READ_NOISE:READ_NOISE, CROWD_WEIGHT:CROWD_WEIGHT, CROWD_SEEK:CROWD_SEEK, ENGAGE_CHANCE:ENGAGE_CHANCE,
            ENGAGE_BIAS:ENGAGE_BIAS, CHAIN_CHANCE:CHAIN_CHANCE, EXPOSURE_FLOOR:EXPOSURE_FLOOR,
            CHAIN_MAX:CHAIN_MAX, LINGER_MAX:LINGER_MAX, SURGE_DUTY:SURGE_DUTY, SURGE_HIT:SURGE_HIT, SURGE_TICK:SURGE_TICK, MEMBER_LOSS:MEMBER_LOSS, RES_FREE:RES_FREE, SHORT_EXP:SHORT_EXP, REBOOT_RATE:REBOOT_RATE, REBOOT_UNTIL:REBOOT_UNTIL,
            ROOM:ROOM, PRESSURE_BASE:PRESSURE_BASE, PRESSURE_EXP:PRESSURE_EXP,
            PICK_EXP:PICK_EXP, CHIP_RATE:CHIP_RATE, HEAL_RATE:HEAL_RATE, CHIP_HP:CHIP_HP,
            CHIP_TO_HP:CHIP_TO_HP, CHIP_HP_FLOOR:CHIP_HP_FLOOR, SHIELD_RATE:SHIELD_RATE,
            DROP_SEC:DROP_SEC, DROP_PRESSURE:DROP_PRESSURE, STACK_MIN:STACK_MIN};
  }

  var ZoneSim = {
    VERSION: VERSION,
    PROFILES: PROFILES,
    profile: profile,
    tune: tune,
    simulateZoneGame: simulateZoneGame,
    SURGE_HIT: SURGE_HIT, SURGE_TICK: SURGE_TICK, SURGE_DUTY: SURGE_DUTY,
    applySurge: applySurge,
    createRng: createRng,
    PHASES: PHASES,
    RELOAD_PHASES: RELOAD_PHASES,
    reloadPhasesFor: reloadPhasesFor,
    phasesFor: phasesFor,
    DRIFT: DRIFT,
    siphonFor: siphonFor,
    generateZonePlan: generateZonePlan,
    SPEED: SPEED,
    applyStorm: applyStorm,
    applyHealing: applyHealing,
    CONTACT_RANGE: CONTACT_RANGE,
    ENGAGE_CHANCE: ENGAGE_CHANCE,
    resolveContacts: resolveContacts,
    createSquads: createSquads,
    chooseTarget: chooseTarget,
    stepMovement: stepMovement
  };

  root.ZoneSim = ZoneSim;
  if(typeof module !== 'undefined' && module.exports) module.exports = ZoneSim;
})(typeof globalThis !== 'undefined' ? globalThis : this);
