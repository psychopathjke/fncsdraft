/* Переходник: вебсокет -> Durable Object -> lobby.js.
 *
 * Здесь не принимается ни одного решения. Всё, что этот файл делает, —
 * достаёт лобби по коду, отдаёт сообщение машине и рассылает то, что она
 * вернула. Логика живёт в lobby.js и проверяется без сети.
 *
 * СОКЕТЫ СПЯТ (WebSocket Hibernation API). 29 августа 2026 лобби легло на
 * весь день с «Exceeded allowed duration in Durable Objects free tier»:
 * каждое подключение держало объект в памяти, а бесплатный тариф считает
 * именно время жизни объекта — открытая вкладка с лобби тратила его
 * круглые сутки, и двух вкладок хватало, чтобы к вечеру квота кончилась и
 * ни одна команда не могла даже завестись. С гибернацией объект спит между
 * сообщениями, а сокеты держит платформа: спящее лобби не стоит ничего.
 *
 * Отсюда два правила. Память объекта между сообщениями НЕ переживает сон —
 * поэтому состояние лобби читается из storage на каждом пробуждении
 * (boot) и пишется после каждого сообщения (touch -> keep), а список
 * сокетов не хранится вовсе: его отдаёт платформа (getWebSockets), а кто
 * есть кто, лежит в attachment самого сокета. */
import { createLobby } from './lobby.js';
import { createBoard, REGIONS, TOP, OLD_CUP_PER_SEASON } from './board.js';
import { CODE_RE, MAX_ONE, MAX_ALL, MAX_KEYS, checkReq, parts } from './vault.js';
import { normalize as dailyRow, dayOf, DAY_RE, TOP as DAILY_TOP, badNick, bannedNick } from './daily.js';
import { normalize as errRow, keyOf as errKey, KEEP as ERR_KEEP } from './errlog.js';
import { normalize as gameRow, GAMES as MG_GAMES } from './games.js';

export class Lobby {
  // Тридцать дней тишины — и лобби убирается. См. touch/alarm ниже.
  static TTL = 30*86400000;
  constructor(state, env){
    this.state=state; this.env=env;
    this.lobby=null;
    this.rate=new WeakMap();   // сокет -> {t, n}: сколько сообщений в текущем окне
  }
  async boot(){
    if(this.lobby) return;
    // Секреты мест (id -> k): отдельным ключом, клиентам не уходят никогда.
    this.keys=(await this.state.storage.get('keys'))||{};
    const saved=await this.state.storage.get('lobby');
    this.lobby=createLobby(saved||{});
    if(saved && saved.st) Object.assign(this.lobby.state, saved.st);
  }
  async keep(){
    // Лобби переживает выгрузку DO: состояние команды нельзя терять.
    const st=this.lobby.state;
    let rec={build:st.build, seed:st.seed, team:st.team, st:st};
    /* На значение хранилища 128 КиБ, и лента вечера в комнате на шестерых способна
       к нему подойти (см. FEED_MAX в lobby.js). Не влезло — сохраняем без ленты:
       команда, сид и вечер важнее догона, а без записи не пережил бы никто. */
    try{
      if(JSON.stringify(rec).length > 100*1024)
        rec={build:st.build, seed:st.seed, team:st.team, st:Object.assign({}, st, {feed:[]})};
    }catch(e){}
    await this.state.storage.put('lobby', rec);
  }
  /* Брошенное лобби убирается само.

     Месяц никто не заходил — это не пауза, а брошенная команда. Будильник
     Durable Object переставляется на каждом сообщении, поэтому живое лобби до
     него не доживает никогда, а мёртвое просыпается один раз и стирает себя.
     Срок проверяется не здесь, а в lobby.js подставными часами
     (server/tools/check-lobby.js): сюда настоящие часы и приходят. */
  async touch(){
    this.lobby.touch(Date.now());
    await this.state.storage.setAlarm(Date.now()+Lobby.TTL);
    await this.keep();
  }
  async alarm(){
    await this.boot();
    if(this.lobby.stale(Date.now(), Lobby.TTL)){
      await this.state.storage.deleteAll();
      return;
    }
    await this.state.storage.setAlarm(Date.now()+Lobby.TTL);
  }
  /* Кто сейчас на связи: id -> сокет.

     Один id — один живой сокет, последний по времени. Вкладка, которая
     переподключилась раньше, чем закрылся старый сокет (перезагрузка,
     повторный вход в карьеру), оставляет его висеть: раньше новый просто
     затирал старый в карте, и старый молчал до самой смерти. Здесь то же
     самое: старый помечается мёртвым в своём attachment (см. fetch) и в
     список не попадает. Закрывать его нельзя — клиент на закрытие отвечает
     переподключением, и два сокета гонялись бы друг за другом без конца. */
  socks(){
    const m=new Map();
    for(const ws of this.state.getWebSockets()){
      let a=null; try{ a=ws.deserializeAttachment(); }catch(e){}
      if(a && a.id && !a.dead) m.set(a.id, ws);
    }
    return m;
  }
  fanout(id, sends){
    const socks=this.socks();
    for(const s of sends){
      const raw=JSON.stringify(s.msg);
      if(s.to==='self'){ try{ socks.get(id)?.send(raw); }catch(e){} continue; }
      for(const [cid, sock] of socks){
        if(s.to==='peer' && cid===id) continue;
        // Сообщения команды — только её членам: отказанный третий не видит вечер пары.
        if(!(cid in this.lobby.state.cards)) continue;
        try{ sock.send(raw); }catch(e){}
      }
    }
  }
  async fetch(req){
    await this.boot();
    const url=new URL(req.url);
    const id=url.searchParams.get('id')||'';
    const build=url.searchParams.get('build')||'';
    /* СЕКРЕТ МЕСТА. id приходит из адреса и раньше ничем не проверялся: сосед по гонке входил с чужим id, старый сокет
       владельца глох, и дальше чужой говорил его голосом. Клиент с секретом (k, хранится в его браузере) занимает место;
       дальше это место открывается только тем же секретом. Клиент без секрета (старая вкладка) работает как раньше. */
    const k=url.searchParams.get('k')||'';
    if(this.keys[id]){ if(k!==this.keys[id]) return new Response('taken', {status:403}); }
    else if(id && /^[A-Za-z0-9]{16,64}$/.test(k)){ this.keys[id]=k; await this.state.storage.put('keys', this.keys); }
    /* Версия лобби переставляется, когда в лобби НИКОГО НЕТ.

       Проверка версий нужна ровно для одного: два клиента в одном вечере
       обязаны считать одинаково, значит и код у них обязан быть один. Она это
       и делает — но версия запоминалась НАВСЕГДА, с первого вошедшего, и
       переживала выкладку. После неё оба обновляли страницу, получали новый
       код, и лобби говорило обоим «у вас разные версии»: устарела не страница,
       а его собственная память. Его отчёт, 28 августа: «пишет, когда я с двух
       устройств обновил страницу, пытаюсь зайти на созданную карьеру но не
       могу» — то есть команда оказывалась запертой насмерть, и виноват был
       сторож, а не игроки.

       Поэтому версию ставит первый вошедший в ПУСТОЕ лобби. Гарантия при этом
       целая: пришедший вторым сверяется с ним и с чужой сборкой не проходит.
       Текущий клиент ещё не принят — он принимается ниже, — так что пустота
       означает именно «он первый». */
    if(!this.lobby.state.build || this.socks().size===0) this.lobby.state.build=build;
    // Прежний сокет этого же id — мёртв: см. socks.
    for(const old of this.state.getWebSockets(id)){
      try{ old.serializeAttachment({id:id, dead:true}); }catch(e){}
    }
    const pair=new WebSocketPair();
    const [client, server]=Object.values(pair);
    server.serializeAttachment({id:id});
    this.state.acceptWebSocket(server, [id]);
    return new Response(null, {status:101, webSocket:client});
  }
  async webSocketMessage(ws, data){
    await this.boot();
    let a=null; try{ a=ws.deserializeAttachment(); }catch(e){}
    if(!a || !a.id || a.dead) return;
    const id=a.id;
    // Потолок одного сообщения: карточка, строка гонки и книга мира весят десятки килобайт, мегабайтный мусор не разбираем.
    if((typeof data==='string' ? data.length : (data && data.byteLength)||0) > WS_MAX) return;
    /* Частота с одного сокета. Перемотка честно шлёт сотни сообщений за секунды, и потерянный ход подвешивает вечер
       у обоих, поэтому потолок высокий, а сверх него сокет закрывается: клиент переподключится и дочитает журнал (since). */
    { const now=Date.now(), r=this.rate.get(ws);
      if(!r || now-r.t>WS_RATE_MS) this.rate.set(ws, {t:now, n:1});
      else if(++r.n>WS_RATE){ try{ ws.close(1008, 'rate'); }catch(e){} return; } }
    let m=null; try{ m=JSON.parse(data); }catch(e){ return; }
    // Не член команды (третьему отказано: full) ничего не шлёт паре, кроме нового hello.
    if(!m || (m.t!=='hello' && !(id in this.lobby.state.cards))) return;
    let sends=[];
    if(m.t==='hello')       sends=this.lobby.join(id, m);
    else if(m.t==='card')   sends=this.lobby.card(id, m.card);
    else if(m.t==='team')   sends=this.lobby.team(id, m.team);
    else if(m.t==='ready')  sends=this.lobby.ready(id, m.day, m.kind);
    else if(m.t==='act')    sends=this.lobby.act(id, m.kind, m.payload);
    else if(m.t==='digest') sends=this.lobby.digest(id, m.hash, m.team);
    else if(m.t==='since')  { for(const e of this.lobby.since(id, m.n)) { try{ ws.send(JSON.stringify(e)); }catch(err){} } }
    else if(m.t==='part')   sends=this.lobby.part(id);
    this.fanout(id, sends);
    await this.touch();
  }
  async webSocketClose(ws, code, reason, wasClean){
    try{ ws.close(1000, 'closing'); }catch(e){}
  }
  async webSocketError(ws, err){
    try{ ws.close(1011, 'error'); }catch(e){}
  }
}

/* Общая таблица карьер — один объект на весь сайт, строки в его SQLite.
 *
 * id карьеры — секрет клиента: по нему строка обновляется и удаляется, поэтому
 * наружу он не уходит никогда. Свою строку клиент узнаёт, передав id в ?me=,
 * и получает в ответ только флаг и место. Решения о строке — в board.js. */
export class Board {
  constructor(state, env){
    this.state=state; this.env=env; this.board=createBoard();
    this.sql=state.storage.sql;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS rows(
      id TEXT PRIMARY KEY, nick TEXT, region TEXT, country TEXT, seasons INTEGER, earn INTEGER,
      ovr INTEGER, div INTEGER, titles INTEGER, year INTEGER, best TEXT, bestEv TEXT, at INTEGER)`);
    this.sql.exec('CREATE INDEX IF NOT EXISTS rows_earn ON rows(earn DESC)');
    try{ this.sql.exec('ALTER TABLE rows ADD COLUMN spent INTEGER DEFAULT 0'); }catch(e){}   // 15.10: «Потрачено»
    // 2.11: все призы (свои турниры и бонусы за подпись); у старых строк — их earn.
    try{ this.sql.exec('ALTER TABLE rows ADD COLUMN earnall INTEGER'); this.sql.exec('UPDATE rows SET earnall=earn WHERE earnall IS NULL'); }catch(e){}
    try{ this.sql.exec('ALTER TABLE rows ADD COLUMN v2 INTEGER DEFAULT 0'); }catch(e){}
    try{ this.sql.exec('ALTER TABLE rows ADD COLUMN income INTEGER'); }catch(e){}   // 19.11: весь доход карьеры   // строка от клиента со счётом «только турниры»
    // Последние отказы (Notion 15.10: строку с >500 титулами сервер молча выбрасывал неделю). Ник и
    // причина видны по GET /board?rejects=1, id не хранится.
    this.sql.exec('CREATE TABLE IF NOT EXISTS rejects(at INTEGER, nick TEXT, err TEXT, body TEXT)');
    // Драфт дня (16.10): одна строка на браузер в день, первая попытка не перезаписывается. См. daily.js.
    this.sql.exec(`CREATE TABLE IF NOT EXISTS daily(day TEXT, id TEXT, nick TEXT, country TEXT, score INTEGER,
      place INTEGER, field INTEGER, team TEXT, at INTEGER, PRIMARY KEY(day, id))`);
    try{ this.sql.exec('ALTER TABLE daily ADD COLUMN power INTEGER DEFAULT 0'); }catch(e){}   // 16.10: самый сильный состав дня
    try{ this.sql.exec('ALTER TABLE daily ADD COLUMN p100 INTEGER DEFAULT 0'); }catch(e){}    // 16.10: точная сила (сотые) с синергией
    try{ this.sql.exec('ALTER TABLE daily ADD COLUMN syn INTEGER DEFAULT 0'); }catch(e){}
    // Журнал ошибок игроков (22.10, см. errlog.js): одинаковые — одной строкой со счётчиком n.
    // Реестр кодов облака (22.10): объекты Vault по одному на код, перечислить их у Cloudflare нельзя — для резервной
    // копии код записывается здесь при каждом сохранении. Только внутренний путь /vreg, снаружи сюда не попасть.
    this.sql.exec('CREATE TABLE IF NOT EXISTS vcodes(code TEXT PRIMARY KEY, at INTEGER)');
    // Рекорды мини-игр (29.11, games.js): лучший результат браузера по каждой игре; mg_dbg для debug и локальных сборок.
    this.sql.exec('CREATE TABLE IF NOT EXISTS mg(game TEXT, id TEXT, nick TEXT, score INTEGER, at INTEGER, PRIMARY KEY(game, id))');
    this.sql.exec('CREATE TABLE IF NOT EXISTS mg_dbg(game TEXT, id TEXT, nick TEXT, score INTEGER, at INTEGER, PRIMARY KEY(game, id))');
    this.sql.exec('CREATE TABLE IF NOT EXISTS errs(k TEXT PRIMARY KEY, kind TEXT, build TEXT, msg TEXT, src TEXT, ctx TEXT, ua TEXT, n INTEGER, first INTEGER, at INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS daily_dbg(day TEXT, id TEXT, nick TEXT, country TEXT, score INTEGER, place INTEGER, field INTEGER, team TEXT, at INTEGER, power INTEGER DEFAULT 0, p100 INTEGER DEFAULT 0, syn INTEGER DEFAULT 0, PRIMARY KEY(day, id))');
  }
  /* /daily: POST — строка дня, GET ?day=&me= — верх дня и своё место. Старше 60 дней — стираются. */
  async daily(req, url){
    // 17.10: ?t=dbg — таблица debug и локальных сборок (daily_dbg), тестовые драфты не встают в настоящий топ.
    const T=url.searchParams.get('t')==='dbg' ? 'daily_dbg' : 'daily';
    if(req.method==='POST'){
      let e=null; try{ e=await req.json(); }catch(err){ return json({err:'json'}, 400); }
      // 17.10: убрать тестовых ботов (id «dbgbot-…») — только из таблицы debug, настоящую это не трогает.
      if(e && e.dropBots && T==='daily_dbg'){ this.sql.exec("DELETE FROM daily_dbg WHERE id LIKE 'dbgbot-%'"); return json({ok:true}); }
      const now=Date.now(), r=dailyRow(e, now);
      if(r.err) return json({err:r.err}, 400);
      const w=r.row;
      // Страны карьеры нет — флаг по IP (заголовок ставит воркер, см. fetch ниже).
      if(!w.country){ const cc=String(req.headers.get('X-Fd-Country')||''); if(/^[a-z]{2}$/.test(cc)) w.country=cc; }
      this.sql.exec('INSERT OR IGNORE INTO '+T+'(day,id,nick,country,score,place,field,team,power,p100,syn,at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)',
        w.day, w.id, w.nick, w.country, w.score, w.place, w.field, w.team, w.power, w.p100, w.syn, w.at);
      this.sql.exec('DELETE FROM '+T+' WHERE day < ?', dayOf(now-60*864e5));
      return json({ok:true, nick:w.nick});
    }
    const day=DAY_RE.test(String(url.searchParams.get('day')||'')) ? url.searchParams.get('day') : dayOf(Date.now());
    // 16.10, его слово «только сила»: таблица дня — по силе состава (средний рейтинг карточек), очки — при равенстве.
    // Строки с ником из nick-filter.js (попавшие до фильтра 19.10) переименовываются при чтении в «user» с цифрами.
    const bad=this.sql.exec('SELECT id, nick FROM '+T+' WHERE day=?', day).toArray().filter(r=>badNick(r.nick));
    bad.forEach(r=>this.sql.exec('UPDATE '+T+' SET nick=? WHERE day=? AND id=?', bannedNick(r.id), day, r.id));
    const rows=this.sql.exec('SELECT * FROM '+T+' WHERE day=? ORDER BY p100 DESC, score DESC, at ASC LIMIT '+DAILY_TOP, day).toArray();
    const total=this.sql.exec('SELECT COUNT(*) AS n FROM '+T+' WHERE day=?', day).toArray()[0].n;
    const me=String(url.searchParams.get('me')||'');
    let you=null;
    const mine=/^[a-z0-9-]{16,40}$/.test(me) ? this.sql.exec('SELECT * FROM '+T+' WHERE day=? AND id=?', day, me).toArray()[0] : null;
    if(mine){
      const above=this.sql.exec('SELECT COUNT(*) AS n FROM '+T+' WHERE day=? AND (p100>? OR (p100=? AND (score>? OR (score=? AND at<?))))',
        day, mine.p100||0, mine.p100||0, mine.score, mine.score, mine.at).toArray()[0].n;
      you={rank:above+1, row:strip(mine)};
    }
    /* МЕДАЛИ (20.10, его слово «медальки давать в таблице рядом с ником… 3 медальки 1 2 3»): сколько раз этот браузер
       был 1-м, 2-м и 3-м в прошлые дни (до запрошенного, в хранимых 60 днях). Порядок дня — тот же, что у таблицы. */
    const medals={};
    try{
      this.sql.exec('SELECT id, rk FROM (SELECT id, ROW_NUMBER() OVER (PARTITION BY day ORDER BY p100 DESC, score DESC, at ASC) AS rk FROM '+T+' WHERE day < ?) WHERE rk<=3', day)
        .toArray().forEach(m=>{ const a=medals[m.id]||(medals[m.id]=[0,0,0]); a[m.rk-1]++; });
    }catch(err){}
    const med=id=>medals[id] ? {medals:medals[id]} : {};
    if(you && mine) Object.assign(you.row, med(mine.id));
    return json({day, total, rows:rows.map(r=>Object.assign(strip(r), med(r.id), r.id===me ? {you:true} : {})), you});
  }
  /* /games: POST — результат мини-игры (остаётся лучший), GET ?me= — три лучших по каждой игре и свой рекорд с местом. */
  async games(req, url){
    const T=url.searchParams.get('t')==='dbg' ? 'mg_dbg' : 'mg';
    if(req.method==='POST'){
      let e=null; try{ e=await req.json(); }catch(err){ return json({err:'json'}, 400); }
      const r=gameRow(e, Date.now()); if(r.err) return json({err:r.err}, 400);
      const w=r.row, had=this.sql.exec('SELECT score FROM '+T+' WHERE game=? AND id=?', w.game, w.id).toArray()[0];
      if(!had) this.sql.exec('INSERT INTO '+T+'(game,id,nick,score,at) VALUES(?,?,?,?,?)', w.game, w.id, w.nick, w.score, w.at);
      else if(w.score>had.score) this.sql.exec('UPDATE '+T+' SET nick=?, score=?, at=? WHERE game=? AND id=?', w.nick, w.score, w.at, w.game, w.id);
      else this.sql.exec('UPDATE '+T+' SET nick=? WHERE game=? AND id=?', w.nick, w.game, w.id);
      return json({ok:true, nick:w.nick});
    }
    const me=String(url.searchParams.get('me')||''), out={};
    MG_GAMES.forEach(g=>{
      const top=this.sql.exec('SELECT nick, score, id FROM '+T+' WHERE game=? ORDER BY score DESC, at ASC LIMIT 3', g).toArray()
        .map(r=>Object.assign({nick:r.nick, score:r.score}, r.id===me ? {you:true} : {}));
      const total=this.sql.exec('SELECT COUNT(*) AS n FROM '+T+' WHERE game=?', g).toArray()[0].n;
      let you=null;
      if(/^[a-z0-9-]{16,40}$/.test(me)){ const m=this.sql.exec('SELECT score, at FROM '+T+' WHERE game=? AND id=?', g, me).toArray()[0];
        if(m) you={score:m.score, rank:this.sql.exec('SELECT COUNT(*) AS n FROM '+T+' WHERE game=? AND (score>? OR (score=? AND at<?))', g, m.score, m.score, m.at).toArray()[0].n+1}; }
      out[g]={top, total, you};
    });
    return json({games:out});
  }
  /* /errlog: POST — запись о поломке; GET — последние (?kind=, ?build=, ?limit= до 200). */
  async errlog(req, url){
    if(req.method==='POST'){
      let e=null; try{ e=JSON.parse(await req.text()); }catch(err){ return json({err:'json'}, 400); }
      const r=errRow(e, Date.now()); if(r.err) return json({err:r.err}, 400);
      const w=r.row, k=errKey(w);
      const had=this.sql.exec('SELECT n FROM errs WHERE k=?', k).toArray()[0];
      if(had) this.sql.exec('UPDATE errs SET n=n+1, at=?, ctx=?, ua=? WHERE k=?', w.at, w.ctx, w.ua, k);
      else this.sql.exec('INSERT INTO errs(k,kind,build,msg,src,ctx,ua,n,first,at) VALUES(?,?,?,?,?,?,?,1,?,?)', k, w.kind, w.build, w.msg, w.src, w.ctx, w.ua, w.at, w.at);
      // У каждого вида записей свой запас: шаги игроков и поломки не вытесняют сообщения о багах, и наоборот.
      const keep=w.kind==='bug' ? ["kind='bug'", 1000] : w.kind==='ev' ? ["kind='ev'", 2000] : ["kind NOT IN ('bug','ev')", ERR_KEEP];
      this.sql.exec('DELETE FROM errs WHERE '+keep[0]+' AND at < (SELECT MIN(at) FROM (SELECT at FROM errs WHERE '+keep[0]+' ORDER BY at DESC LIMIT '+keep[1]+'))');
      return json({ok:true});
    }
    const where=[], args=[];
    const kind=String(url.searchParams.get('kind')||''); if(/^[a-z]{2,6}$/.test(kind)){ where.push('kind=?'); args.push(kind); }
    const build=String(url.searchParams.get('build')||''); if(/^[0-9a-f]{6,12}$/.test(build)){ where.push('build=?'); args.push(build); }
    const lim=Math.max(1, Math.min(200, Number(url.searchParams.get('limit'))||50));
    const rows=this.sql.exec('SELECT kind,build,msg,src,ctx,ua,n,first,at FROM errs'+(where.length?' WHERE '+where.join(' AND '):'')+' ORDER BY at DESC LIMIT '+lim, ...args).toArray();
    return json({errs:rows});
  }
  one(id){ return this.sql.exec('SELECT * FROM rows WHERE id=?', id).toArray()[0]||null; }
  async fetch(req){
    const url=new URL(req.url);
    if(url.pathname==='/daily') return this.daily(req, url);
    if(url.pathname==='/errlog') return this.errlog(req, url);
    if(url.pathname==='/games') return this.games(req, url);
    // Внутренние пути (зовёт только воркер, см. /vault и /backup в fetch ниже): наружу маршрута нет.
    if(url.pathname==='/vreg'){ let e=null; try{ e=await req.json(); }catch(err){ return json({err:'json'}, 400); }
      if(e && CODE_RE.test(String(e.code||''))) this.sql.exec('INSERT OR REPLACE INTO vcodes(code, at) VALUES(?,?)', String(e.code), Date.now());
      return json({ok:true}); }
    if(url.pathname==='/vcodes') return json({codes:this.sql.exec('SELECT code, at FROM vcodes ORDER BY at DESC').toArray()});
    if(url.pathname==='/bdump') return json({at:Date.now(),
      rows:this.sql.exec('SELECT * FROM rows').toArray(), daily:this.sql.exec('SELECT * FROM daily').toArray(),
      rejects:this.sql.exec('SELECT * FROM rejects').toArray(), errs:this.sql.exec('SELECT * FROM errs').toArray()});
    if(req.method==='POST'){
      let e=null; try{ e=await req.json(); }catch(err){ return json({err:'json'}, 400); }
      if(e && e.del){
        if(/^[a-z0-9-]{16,40}$/.test(String(e.id||''))) this.sql.exec('DELETE FROM rows WHERE id=?', String(e.id));
        return json({ok:true});
      }
      const now=Date.now();
      const r=this.board.accept(e, this.one(String((e&&e.id)||'')), now);
      if(r.err){
        const b=Object.assign({}, e||{}); delete b.id;
        this.sql.exec('INSERT INTO rejects(at,nick,err,body) VALUES(?,?,?,?)', now, String((e&&e.nick)||'').slice(0,24), r.err, JSON.stringify(b).slice(0,600));
        this.sql.exec('DELETE FROM rejects WHERE at < (SELECT MIN(at) FROM (SELECT at FROM rejects ORDER BY at DESC LIMIT 200))');
        return json({err:r.err}, 400);
      }
      if(r.skip) return json({ok:true, skip:r.skip});
      const w=r.row;
      this.sql.exec(`INSERT OR REPLACE INTO rows(id,nick,region,country,seasons,earn,ovr,div,titles,year,best,bestEv,at,spent,earnall,v2,income)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`, w.id, w.nick, w.region, w.country, w.seasons, w.earn,
        w.ovr, w.div, w.titles, w.year, w.best, w.bestEv, w.at, w.spent||0, w.earnAll!=null ? w.earnAll : w.earn, w.v2||0, w.income!=null ? w.income : null);
      return json({ok:true});
    }
    if(url.searchParams.get('rejects'))
      return json({rejects:this.sql.exec('SELECT at,nick,err,body FROM rejects ORDER BY at DESC LIMIT 50').toArray()});
    const region=REGIONS.indexOf(url.searchParams.get('region'))>=0 ? url.searchParams.get('region') : null;
    const me=String(url.searchParams.get('me')||'');
    // Сортировка: по призовым (как было) или по тратам. Имя колонки — только из этого списка.
    const sortQ=url.searchParams.get('sort');
    const col=sortQ==='spent' ? 'spent' : sortQ==='all' ? 'earnall' : sortQ==='inc' ? 'income' : 'earn';
    // Страницы по TOP строк (2.11, «и они листаются»).
    const page=Math.max(0, Math.min(1000, Math.floor(Number(url.searchParams.get('page'))||0)));
    // Вкладка турниров: старые строки с невозможной суммой не показываются (OLD_CUP_PER_SEASON в board.js).
    const conds=[], args=[];
    if(region){ conds.push('region=?'); args.push(region); }
    if(col==='earn'){ conds.push('(v2=1 OR earn<=seasons*?)'); args.push(OLD_CUP_PER_SEASON); }
    // Вкладка всех призов: лежащие строки со своими турнирами не показываются, новая строка игры их заменит.
    if(col==='earnall'){ conds.push('earnall<=earn+seasons*?'); args.push(OLD_CUP_PER_SEASON); }
    // Вкладка дохода: только строки новых клиентов, которые его прислали.
    if(col==='income') conds.push('income IS NOT NULL');
    const where=conds.length ? ' WHERE '+conds.join(' AND ') : '';
    const rows=this.sql.exec('SELECT * FROM rows'+where+' ORDER BY '+col+' DESC, at ASC LIMIT '+TOP+' OFFSET '+(page*TOP), ...args).toArray();
    const total=this.sql.exec('SELECT COUNT(*) AS n FROM rows'+where, ...args).toArray()[0].n;
    let you=null;
    const mine=/^[a-z0-9-]{16,40}$/.test(me) ? this.one(me) : null;
    if(mine && (!region || mine.region===region)){
      const above=this.sql.exec('SELECT COUNT(*) AS n FROM rows WHERE ('+col+'>? OR ('+col+'=? AND at<?))'+conds.map(c=>' AND '+c).join(''),
        mine[col]||0, mine[col]||0, mine.at, ...args).toArray()[0].n;
      you={rank:above+1, row:strip(mine)};
    }
    return json({total, page, per:TOP, rows:rows.map(r=>Object.assign(strip(r), r.id===me ? {you:true} : {})), you});
  }
}
function strip(r){ const o=Object.assign({}, r); delete o.id; delete o.v2; if('earnall' in o){ o.earnAll=o.earnall!=null ? o.earnall : o.earn; delete o.earnall; } return o; }

/* Облачные сохранения — один объект на код (см. vault.js). Таблицы: meta (ключ, когда, размер, подпись для списка)
 * и parts (куски строки). put заменяет запись целиком; лимиты на запись и на весь код — в vault.js. */
export class Vault {
  constructor(state, env){
    this.state=state; this.sql=state.storage.sql;
    this.sql.exec('CREATE TABLE IF NOT EXISTS meta(key TEXT PRIMARY KEY, at INTEGER, size INTEGER, info TEXT)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS parts(key TEXT, n INTEGER, data TEXT, PRIMARY KEY(key, n))');
  }
  async fetch(req){
    // Резервная копия (только из /backup воркера): все сейвы кода как есть — куски и подписи.
    if(new URL(req.url).pathname==='/vdump') return json({meta:this.sql.exec('SELECT key, at, size, info FROM meta').toArray(),
      parts:this.sql.exec('SELECT key, n, data FROM parts ORDER BY key, n').toArray()});
    let b=null; try{ b=await req.json(); }catch(e){ return json({err:'json'}, 400); }
    const r=checkReq(b);
    if(r.err) return json({err:r.err}, 400);
    if(r.op==='list')
      return json({saves:this.sql.exec('SELECT key, at, size, info FROM meta ORDER BY key').toArray()});
    if(r.op==='get'){
      const ps=this.sql.exec('SELECT data FROM parts WHERE key=? ORDER BY n', r.key).toArray();
      if(!ps.length) return json({err:'none'}, 404);
      const m=this.sql.exec('SELECT at, info FROM meta WHERE key=?', r.key).toArray()[0]||{};
      return json({key:r.key, at:m.at||0, info:m.info||'{}', data:ps.map(p=>p.data).join('')});
    }
    if(r.op==='del'){
      this.sql.exec('DELETE FROM parts WHERE key=?', r.key);
      this.sql.exec('DELETE FROM meta WHERE key=?', r.key);
      return json({ok:true});
    }
    // put: лимиты на число ключей и на общий объём — по остальным записям этого кода.
    const others=this.sql.exec('SELECT COUNT(*) AS n, COALESCE(SUM(size),0) AS s FROM meta WHERE key<>?', r.key).toArray()[0];
    if(others.n>=MAX_KEYS) return json({err:'keys'}, 413);
    if(others.s+r.data.length>MAX_ALL) return json({err:'full'}, 413);
    this.sql.exec('DELETE FROM parts WHERE key=?', r.key);
    parts(r.data).forEach((p, i)=>this.sql.exec('INSERT INTO parts(key, n, data) VALUES(?,?,?)', r.key, i, p));
    this.sql.exec('INSERT OR REPLACE INTO meta(key, at, size, info) VALUES(?,?,?,?)', r.key, r.at||Date.now(), r.data.length, r.info);
    return json({ok:true});
  }
}
const CORS={'Access-Control-Allow-Origin':'*', 'Access-Control-Allow-Methods':'GET, POST, OPTIONS',
            'Access-Control-Allow-Headers':'Content-Type'};
function json(o, status){
  return new Response(JSON.stringify(o), {status:status||200,
    headers:Object.assign({'Content-Type':'application/json', 'Cache-Control':'no-store'}, CORS)});
}

const WS_MAX=900*1024, WS_RATE=5000, WS_RATE_MS=10000;
/* ЧАСТОТА С ОДНОГО АДРЕСА (привязки RL_* в wrangler.toml, счётчик у Cloudflare, сам адрес нигде не пишется).
   Каждый запрос будит Durable Object, и один скрипт мог выбить дневную квоту всем. Потолки с запасом на живую игру:
   запись строки, чтение таблиц, облако (восстановление читает до 24 сейвов подряд) и вход в лобби. Без привязки
   (локальный запуск) и при сбое счётчика запрос проходит. */
async function overRate(env, name, req){
  const rl=env[name]; if(!rl || typeof rl.limit!=='function') return false;
  try{ const r=await rl.limit({key:req.headers.get('CF-Connecting-IP')||'-'}); return !r.success; }catch(e){ return false; }
}
function tooMany(){ return new Response(JSON.stringify({err:'rate'}), {status:429, headers:Object.assign({'Content-Type':'application/json', 'Retry-After':'60', 'Cache-Control':'no-store'}, CORS)}); }
// Журнал поломок и отказы таблицы читает только владелец: тем же ключом, что резервная копия. Без ключа пути как будто нет.
function keyOk(env, req){ const key=env.BACKUP_KEY||''; return key.length>=24 && (req.headers.get('X-Fd-Key')||'')===key; }
export default {
  async fetch(req, env){
    const url=new URL(req.url);
    if(url.pathname==='/board' || url.pathname==='/daily' || url.pathname==='/errlog' || url.pathname==='/games'){
      if(req.method==='OPTIONS') return new Response(null, {status:204, headers:CORS});
      if(req.method!=='GET' && req.method!=='POST') return new Response('no', {status:405, headers:CORS});
      if(req.method==='GET' && (url.pathname==='/errlog' || url.searchParams.get('rejects')) && !keyOk(env, req)) return new Response('no', {status:404, headers:CORS});
      if(await overRate(env, req.method==='POST' ? 'RL_WRITE' : 'RL_READ', req)) return tooMany();
      // Тело не больше пары килобайт: строка карьеры столько и весит.
      // Без Content-Length (chunked) тело читалось бы целиком внутри объекта: такой POST не принимаем.
      if(req.method==='POST' && !(Number(req.headers.get('Content-Length'))>0)) return json({err:'size'}, 411);
      if(req.method==='POST' && Number(req.headers.get('Content-Length')||0) > 4096) return json({err:'size'}, 413);
      const stub=env.BOARD.get(env.BOARD.idFromName('global'));
      /* Страна по IP для таблицы дня (17.10, его «давай по ip»): Cloudflare знает страну запроса (req.cf.country), сам IP
         никуда не пишется. Заголовок ставит только этот воркер — присланный клиентом перезаписывается. Объект берёт её,
         если браузер не прислал страну карьеры. XX/T1 (неизвестно, Tor) — без флага. */
      if(url.pathname==='/daily' && req.method==='POST'){
        const cc=String((req.cf && req.cf.country) || '').toLowerCase();
        const h=new Headers(req.headers); h.set('X-Fd-Country', /^[a-z]{2}$/.test(cc) && cc!=='xx' && cc!=='t1' ? cc : '');
        return stub.fetch(new Request(req, {headers:h}));
      }
      return stub.fetch(req);
    }
    if(url.pathname==='/vault'){
      if(req.method==='OPTIONS') return new Response(null, {status:204, headers:CORS});
      if(req.method!=='POST') return new Response('no', {status:405, headers:CORS});
      if(await overRate(env, 'RL_VAULT', req)) return tooMany();
      if(!(Number(req.headers.get('Content-Length'))>0) || Number(req.headers.get('Content-Length')) > MAX_ONE+64*1024) return json({err:'size'}, 413);
      // Код читается из тела ещё раз внутри объекта; здесь — только чтобы выбрать объект. Тело читается один раз.
      const text=await req.text();
      let code=''; try{ code=String(JSON.parse(text).code||''); }catch(e){ return json({err:'json'}, 400); }
      if(!CODE_RE.test(code)) return json({err:'code'}, 400);
      const stub=env.VAULT.get(env.VAULT.idFromName('v:'+code));
      const res=await stub.fetch(new Request(req.url, {method:'POST', body:text, headers:{'Content-Type':'application/json'}}));
      // Код — в реестр для резервной копии (после удачного put; ошибка реестра ответ игроку не портит).
      try{ let op=''; try{ op=String(JSON.parse(text).op||''); }catch(e){}
        if(res.ok && op==='put'){ const board=env.BOARD.get(env.BOARD.idFromName('global'));
          await board.fetch(new Request('https://do/vreg', {method:'POST', body:JSON.stringify({code}), headers:{'Content-Type':'application/json'}})); } }catch(e){}
      return res;
    }
    /* РЕЗЕРВНАЯ КОПИЯ (22.10): таблица карьер, драфт дня, журналы и облачные сейвы — на его ПК ночью (tools/backup-pull.js).
       Только с ключом BACKUP_KEY (секрет воркера, wrangler secret put); без ключа или с чужим — 404, как будто пути нет. */
    if(url.pathname==='/backup'){
      const key=env.BACKUP_KEY||'', got=req.headers.get('X-Fd-Key')||'';
      if(key.length<24 || got!==key) return new Response('no', {status:404});
      const part=url.searchParams.get('part');
      const board=env.BOARD.get(env.BOARD.idFromName('global'));
      if(part==='board') return board.fetch(new Request('https://do/bdump'));
      if(part==='vaults') return board.fetch(new Request('https://do/vcodes'));
      if(part==='vault'){ const code=String(url.searchParams.get('code')||''); if(!CODE_RE.test(code)) return json({err:'code'}, 400);
        return env.VAULT.get(env.VAULT.idFromName('v:'+code)).fetch(new Request('https://do/vdump')); }
      return json({err:'part'}, 400);
    }
    const m=url.pathname.match(/^\/lobby\/([A-Z0-9]{6})$/);
    if(!m) return new Response('no', {status:404});
    if(req.headers.get('Upgrade')!=='websocket')
      return new Response('websocket only', {status:426});
    if(await overRate(env, 'RL_LOBBY', req)) return new Response('rate', {status:429});
    const stub=env.LOBBY.get(env.LOBBY.idFromName(m[1]));
    return stub.fetch(req);
  }
};
