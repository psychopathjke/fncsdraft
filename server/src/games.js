/* Рекорды мини-игр (29.11, его «в мини-играх пишутся рекорды людей, на превью три маленьких ника»): у каждого браузера
 * по каждой игре один лучший результат за всё время. Сервер игру не считает, строку присылает клиент: здесь только
 * санитария, как у драфта дня. Проверка без сети: server/tools/check-games.js. */

const { cleanNick } = require('./board.js');
const { badNick } = require('./nick-filter.js');

const GAMES=['guess', 'hl', 'wq', 'mate', 'clubs', 'year'];
const MAX_SCORE=500;   // серия угадываний: больше не набрать честно

function bannedNick(id){ let h=2166136261; for(const ch of String(id)){ h^=ch.charCodeAt(0); h=Math.imul(h, 16777619)>>>0; } return 'user'+String(10000000+h%90000000); }

function normalize(e, now){
  if(!e || typeof e!=='object') return {err:'shape'};
  const game=String(e.game||'');
  if(GAMES.indexOf(game)<0) return {err:'game'};
  const id=String(e.id||'');
  if(!/^[a-z0-9-]{16,40}$/.test(id)) return {err:'id'};
  let nick=cleanNick(e.nick);
  if(!nick) return {err:'nick'};
  if(badNick(nick)) nick=bannedNick(id);
  const score=Math.round(Number(e.score));
  if(!Number.isFinite(score) || score<1 || score>MAX_SCORE) return {err:'score'};
  return {row:{game, id, nick, score, at:now}};
}

module.exports = { GAMES, MAX_SCORE, normalize, bannedNick };
