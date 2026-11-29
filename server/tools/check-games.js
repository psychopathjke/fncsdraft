// Рекорды мини-игр: что сервер принимает и что отбрасывает. Без сети.
//   node server/tools/check-games.js
const { normalize, GAMES } = require('../src/games.js');
const fails = []; const check = (n, ok) => { if (!ok) fails.push(n); };
const id = 'abcdef0123456789abcd', now = 1;
check('a normal row passes', !normalize({game:'hl', id, nick:'Probe', score:12}, now).err);
check('every game is known', GAMES.every(g => !normalize({game:g, id, nick:'P', score:1}, now).err));
check('an unknown game is refused', normalize({game:'x', id, nick:'P', score:1}, now).err === 'game');
check('a bad id is refused', normalize({game:'hl', id:'short', nick:'P', score:1}, now).err === 'id');
check('an empty nick is refused', normalize({game:'hl', id, nick:'  ', score:1}, now).err === 'nick');
check('zero and huge scores are refused', normalize({game:'hl', id, nick:'P', score:0}, now).err === 'score' && normalize({game:'hl', id, nick:'P', score:99999}, now).err === 'score');
check('markup is cut from the nick', normalize({game:'hl', id, nick:'<b>x</b>', score:3}, now).row.nick.indexOf('<') < 0);
if (fails.length) { fails.forEach(f => console.error('FAIL ' + f)); process.exit(1); }
console.log('рекорды мини-игр: принимает и режет как надо');
