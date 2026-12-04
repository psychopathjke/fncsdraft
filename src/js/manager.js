/*@@PART js/manager.js@@*/
/*@@MGR-FROM@@*/
/* ============================================================================
   FORTNITE MANAGER (его идея 1.10: «режим fortnite manager», «как football manager»). Спека —
   docs/specs/2026-10-01-fortnite-manager.md. Этап 1 (MVP): выбор года и настоящего клуба → команды из его
   реального состава → календарь капов года → матчевый день: все команды клуба в одном лобби, карта
   подсвечивает каждую (isClub), за первой — камера; призовые в кассу, зарплаты раз в месяц.

   Движок карьеры завязан на CAREER (год, регион, сид, сцена), поэтому менеджер держит ТЕНЕВУЮ карьеру
   (MGR.shadow, флаг _mgr): пока открыт режим, CAREER указывает на неё, и сцена, поле капа, карта и
   выплаты считаются теми же функциями, что в карьере. careerSave её не пишет в слоты карьеры — сохраняет
   mgrSave в свой ключ.
   ============================================================================ */
const MGR_KEY='fncsdraft_manager';
let MGR=null, MGR_ACTIVE=false, MGR_PREV_CAREER=null;
const MGR_YEAR_SET={2019:'h1', 2020:'i1', 2021:'j1', 2022:'k1', 2023:'e1', 2024:'f1', 2025:'t1', 2026:'m1'};
const MGR_CUT=0.3;          // доля клуба с призовых команд
const MGR_MAX_TEAMS=3;
function mgrT(){
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  return ru ? {
    title:'Fortnite Manager', newH:'Новый клуб', year:'Год', region:'Регион', pickClub:'Выбери клуб — его настоящий состав этого года',
    players:'игроков', avg:'средний', take:'Возглавить', cash:'Касса', teams:'Команды', bench:'Запас', next:'Ближайший турнир',
    play:'Матчевый день', skipEv:'Пропустить турнир', noEvent:'Турниров до конца сезона больше нет', home:'На главную', newClub:'Другой клуб',
    calendar:'Календарь', results:'Результаты', place:'место', prize:'призовые', clubGets:'клубу', salaries:'Зарплаты',
    month:'в месяц', back:'В клуб', nightDone:'Итог вечера', noTeamFmt:'Нет команды этого формата — турнир пропущен',
    season:'Сезон', earned:'Заработано за сезон', none:'Пока ничего', moveUp:'↑', moveDown:'↓', swap:'Поменять местами',
    heroTag:'Режим 2 · Карьера менеджера', careerBtn:'Карьера менеджера', navBtn:'Менеджер', heroTitle:'Собери клуб.', heroTitle2:'Веди его через сезон.', heroSub:'Ты Head of Fortnite: настоящий клуб и состав года, турниры по реальному календарю, смотришь вечера и решаешь между играми.',
    heroBtn:'Стать менеджером', sponsor:'спонсоры', drop:'Высадка', dQuiet:'Тихая', dNorm:'Обычная', dHot:'Горячая', press:'Пресс-конференция', prPraise:'Похвалить команду', prCrit:'Раскритиковать', prNone:'Без комментариев', prDone:'Сказано', rep:'Репутация', tStats:'Статистика', stNights:'вечеров', stKills:'киллов', stBest:'лучшее', stPrize:'призовые', talents:'таланты ≤75', dev:'рост', ewcNeed4:'На EWC нужна четвёрка — в клубе меньше четырёх игроков', ewcNoSlot:'Клуба нет среди 16 EWC, а слот региона держит команда сильнее — EWC без нас', ewcIn:(s)=>'Клуб едет в Эр-Рияд: слот «'+s+'»', ewcPlace:p=>'Место на EWC: '+p, acad:'Академия', acadHint:'До 4 талантов: четверть зарплаты, растут вдвое быстрее, в турнирах не играют', toAcad:'В академию', promote:'В основу', acadFull:'Академия полна', acadOnly:'В академию берут только до 75', scout:(n,r)=>'Скаут: нашёл талант '+n+' ('+r+') — забрать в академию?', preH:'Перед вечером', style:'Установка', stPlace:'Плейсмент', stBal:'Баланс', stAggr:'Агрессия', view:'Показ', vKey:'Ключевые моменты', vExt:'Расширенный', vFull:'Весь вечер', vRes:'Только итог', speed:'Скорость', start:'Начать вечер', breakH:g=>'Перерыв · после игры '+g, cont:'Продолжить', talk:'Разговор', tkCalm:'Спокойно', tkDemand:'Требовательно', tkPraise:'Похвалить', rankNow:'сейчас', lastG:'прошлая игра', asst:'Ассистент', tDeadEarly:n=>n+' рано вылетает — точку контестят. Уходи в плейсмент или смени спот', tFightLow:n=>n+' много дерётся, а места низкие — переведи на плейсмент', tPlaceNoKill:n=>n+' стабильно доживает, но мало киллов — можно агрессию', tHot:n=>n+' в огне — похвали, не ломай', tCold:n=>n+' две игры подряд мимо — разговор нужен', talkSaid:'сказано', fmt:{2:'дуо', 3:'трио', 4:'сквад'}, focus:'Камера на', resume:'Продолжить сезон'
  } : ({fr:()=>({
    title:'Fortnite Manager', newH:'Nouveau club', year:'Année', region:'Région', pickClub:'Choisis un club — son vrai effectif de cette année',
    players:'joueurs', avg:'moy.', take:'Reprendre', cash:'Cash', teams:'Équipes', bench:'Banc', next:'Prochain événement',
    play:'Jour de match', skipEv:'Passer cet événement', noEvent:'Plus d’événements cette saison', home:'Accueil', newClub:'Un autre club',
    calendar:'Calendrier', results:'Résultats', place:'place', prize:'gain', clubGets:'pour le club', salaries:'Salaires',
    month:'par mois', back:'Retour au club', nightDone:'Bilan de la soirée', noTeamFmt:'Aucune équipe dans ce format — événement passé',
    season:'Saison', earned:'Gagné cette saison', none:'Rien pour l’instant', moveUp:'↑', moveDown:'↓', swap:'Échanger',
    heroTag:'Mode 2 · Carrière de manager', careerBtn:'Carrière de manager', navBtn:'Manager', heroTitle:'Construis un club.', heroTitle2:'Mène-le pendant une saison.', heroSub:'Tu es Head of Fortnite : un vrai club et son effectif de l’année, des événements au vrai calendrier, tu regardes les soirées et tu décides entre les games.',
    heroBtn:'Devenir manager', sponsor:'sponsors', drop:'Drop', dQuiet:'Calme', dNorm:'Normal', dHot:'Chaud', press:'Conférence de presse', prPraise:'Féliciter l’équipe', prCrit:'Critiquer', prNone:'Sans commentaire', prDone:'Dit', rep:'Réputation', tStats:'Stats', stNights:'soirées', stKills:'kills', stBest:'meilleur', stPrize:'gains', talents:'talents ≤75', dev:'progression', ewcNeed4:'L’EWC demande une squad de quatre — le club a moins de quatre joueurs', ewcNoSlot:'Le club n’est pas parmi les 16 équipes de l’EWC et une équipe plus forte tient la place de la région — pas d’EWC pour nous', ewcIn:(s)=>'Le club part à Riyad : place « '+s+' »', ewcPlace:p=>'Résultat EWC : '+p, acad:'Académie', acadHint:'Jusqu’à 4 talents : un quart du salaire, progressent deux fois plus vite, ne jouent pas les événements', toAcad:'À l’académie', promote:'Promouvoir', acadFull:'L’académie est pleine', acadOnly:'Seuls les joueurs jusqu’à 75 vont à l’académie', scout:(n,r)=>'Scout : talent trouvé '+n+' ('+r+') — l’intégrer à l’académie ?', preH:'Avant la soirée', style:'Approche', stPlace:'Placement', stBal:'Équilibré', stAggr:'Agressif', view:'Regarder', vKey:'Moments clés', vExt:'Étendu', vFull:'Soirée complète', vRes:'Résultat seul', speed:'Vitesse', start:'Lancer la soirée', breakH:g=>'Pause · après la game '+g, cont:'Continuer', talk:'Discours d’équipe', tkCalm:'Calme', tkDemand:'Exigeant', tkPraise:'Éloges', rankNow:'maintenant', lastG:'dernière game', asst:'Assistant', tDeadEarly:n=>n+' meurent tôt — le spot est disputé. Passe en placement ou change de spot', tFightLow:n=>n+' se battent beaucoup mais finissent bas — passe en placement', tPlaceNoKill:n=>n+' survivent bien mais font peu de kills — essaie l’agressif', tHot:n=>n+' sont en feu — félicite-les, ne casse pas la dynamique', tCold:n=>n+' ont raté deux games de suite — il faut leur parler', talkSaid:'dit', fmt:{2:'duos', 3:'trios', 4:'squads'}, focus:'Caméra sur', resume:'Reprendre la saison'
  }), it:()=>({
    title:'Fortnite Manager', newH:'Nuovo club', year:'Anno', region:'Regione', pickClub:'Scegli un club — il suo vero roster di quell’anno',
    players:'giocatori', avg:'media', take:'Rileva', cash:'Cash', teams:'Squadre', bench:'Panchina', next:'Prossimo evento',
    play:'Giorno di gara', skipEv:'Salta questo evento', noEvent:'Niente più eventi in questa stagione', home:'Home', newClub:'Un altro club',
    calendar:'Calendario', results:'Risultati', place:'posto', prize:'premio', clubGets:'al club', salaries:'Stipendi',
    month:'al mese', back:'Torna al club', nightDone:'Resoconto della serata', noTeamFmt:'Nessuna squadra in questo formato — evento saltato',
    season:'Stagione', earned:'Guadagnato in stagione', none:'Ancora niente', moveUp:'↑', moveDown:'↓', swap:'Scambia',
    heroTag:'Modalità 2 · Carriera da manager', careerBtn:'Carriera da manager', navBtn:'Manager', heroTitle:'Costruisci un club.', heroTitle2:'Guidalo per una stagione.', heroSub:'Sei Head of Fortnite: un vero club e il suo roster dell’anno, eventi nel calendario reale, guardi le serate e decidi tra una partita e l’altra.',
    heroBtn:'Diventa manager', sponsor:'sponsor', drop:'Drop', dQuiet:'Tranquillo', dNorm:'Normale', dHot:'Caldo', press:'Conferenza stampa', prPraise:'Elogia la squadra', prCrit:'Critica', prNone:'Nessun commento', prDone:'Detto', rep:'Reputazione', tStats:'Statistiche', stNights:'serate', stKills:'kill', stBest:'migliore', stPrize:'premi', talents:'talenti ≤75', dev:'crescita', ewcNeed4:'L’EWC richiede una squad da quattro — il club ha meno di quattro giocatori', ewcNoSlot:'Il club non è tra le 16 squadre dell’EWC e una squadra più forte ha il posto della regione — niente EWC per noi', ewcIn:(s)=>'Il club va a Riyad: slot «'+s+'»', ewcPlace:p=>'Piazzamento EWC: '+p, acad:'Accademia', acadHint:'Fino a 4 talenti: un quarto dello stipendio, crescono il doppio più in fretta, non giocano gli eventi', toAcad:'In accademia', promote:'Promuovi', acadFull:'L’accademia è piena', acadOnly:'In accademia vanno solo giocatori fino a 75', scout:(n,r)=>'Scout: trovato un talento '+n+' ('+r+') — lo porti in accademia?', preH:'Prima della serata', style:'Approccio', stPlace:'Piazzamento', stBal:'Equilibrato', stAggr:'Aggressivo', view:'Guarda', vKey:'Momenti chiave', vExt:'Esteso', vFull:'Serata completa', vRes:'Solo risultato', speed:'Velocità', start:'Inizia la serata', breakH:g=>'Pausa · dopo la partita '+g, cont:'Continua', talk:'Discorso alla squadra', tkCalm:'Calmo', tkDemand:'Esigente', tkPraise:'Elogio', rankNow:'ora', lastG:'ultima partita', asst:'Assistente', tDeadEarly:n=>n+' muoiono presto — lo spot è conteso. Vai di piazzamento o cambia spot', tFightLow:n=>n+' combattono tanto ma si piazzano in basso — passa al piazzamento', tPlaceNoKill:n=>n+' sopravvivono con costanza ma fanno poche kill — prova l’aggressivo', tHot:n=>n+' sono in fiamme — elogiali, non rompere il ritmo', tCold:n=>n+' hanno mancato due partite di fila — serve parlarci', talkSaid:'detto', fmt:{2:'duo', 3:'trio', 4:'squad'}, focus:'Camera su', resume:'Riprendi la stagione'
  }), pt:()=>({
    title:'Fortnite Manager', newH:'Novo clube', year:'Ano', region:'Região', pickClub:'Escolha um clube — o elenco real dele naquele ano',
    players:'jogadores', avg:'média', take:'Assumir', cash:'Cash', teams:'Times', bench:'Reservas', next:'Próximo evento',
    play:'Dia de jogo', skipEv:'Pular este evento', noEvent:'Não há mais eventos nesta temporada', home:'Início', newClub:'Outro clube',
    calendar:'Calendário', results:'Resultados', place:'lugar', prize:'prêmio', clubGets:'para o clube', salaries:'Salários',
    month:'por mês', back:'Voltar ao clube', nightDone:'Relatório da noite', noTeamFmt:'Nenhum time neste formato — evento pulado',
    season:'Temporada', earned:'Ganho na temporada', none:'Nada ainda', moveUp:'↑', moveDown:'↓', swap:'Trocar',
    heroTag:'Modo 2 · Carreira de manager', careerBtn:'Carreira de manager', navBtn:'Manager', heroTitle:'Monte um clube.', heroTitle2:'Comande-o por uma temporada.', heroSub:'Você é o Head of Fortnite: um clube real e o elenco dele no ano, eventos no calendário real, você assiste às noites e decide entre as partidas.',
    heroBtn:'Virar manager', sponsor:'patrocinadores', drop:'Drop', dQuiet:'Tranquilo', dNorm:'Normal', dHot:'Quente', press:'Coletiva de imprensa', prPraise:'Elogiar o time', prCrit:'Criticar', prNone:'Sem comentários', prDone:'Dito', rep:'Reputação', tStats:'Stats', stNights:'noites', stKills:'kills', stBest:'melhor', stPrize:'prêmios', talents:'talentos ≤75', dev:'evolução', ewcNeed4:'A EWC exige uma squad de quatro — o clube tem menos de quatro jogadores', ewcNoSlot:'O clube não está entre os 16 times da EWC e um time mais forte ocupa a vaga da região — sem EWC para nós', ewcIn:(s)=>'O clube vai a Riade: vaga "'+s+'"', ewcPlace:p=>'Resultado na EWC: '+p, acad:'Academia', acadHint:'Até 4 talentos: um quarto do salário, evoluem duas vezes mais rápido, não jogam eventos', toAcad:'Para a academia', promote:'Promover', acadFull:'A academia está cheia', acadOnly:'Só jogadores até 75 vão para a academia', scout:(n,r)=>'Scout: achou um talento '+n+' ('+r+') — levar para a academia?', preH:'Antes da noite', style:'Abordagem', stPlace:'Posicionamento', stBal:'Equilibrado', stAggr:'Agressivo', view:'Assistir', vKey:'Momentos-chave', vExt:'Estendido', vFull:'Noite completa', vRes:'Só o resultado', speed:'Velocidade', start:'Começar a noite', breakH:g=>'Intervalo · após a partida '+g, cont:'Continuar', talk:'Conversa com o time', tkCalm:'Calma', tkDemand:'Exigente', tkPraise:'Elogio', rankNow:'agora', lastG:'última partida', asst:'Assistente', tDeadEarly:n=>n+' morrem cedo — o spot está disputado. Jogue no posicionamento ou mude de spot', tFightLow:n=>n+' brigam muito mas terminam mal — mude para posicionamento', tPlaceNoKill:n=>n+' sobrevivem bem mas fazem poucos kills — tente o agressivo', tHot:n=>n+' estão pegando fogo — elogie, não quebre o ritmo', tCold:n=>n+' perderam duas partidas seguidas — precisam de uma conversa', talkSaid:'dito', fmt:{2:'duos', 3:'trios', 4:'squads'}, focus:'Câmera em', resume:'Continuar a temporada'
  }), de:()=>({
    title:'Fortnite Manager', newH:'Neuer Club', year:'Jahr', region:'Region', pickClub:'Wähle einen Club — sein echter Kader aus diesem Jahr',
    players:'Spieler', avg:'Ø', take:'Übernehmen', cash:'Cash', teams:'Teams', bench:'Bank', next:'Nächstes Event',
    play:'Spieltag', skipEv:'Dieses Event überspringen', noEvent:'Keine Events mehr in dieser Saison', home:'Start', newClub:'Anderer Club',
    calendar:'Kalender', results:'Ergebnisse', place:'Platz', prize:'Preisgeld', clubGets:'für den Club', salaries:'Gehälter',
    month:'pro Monat', back:'Zurück zum Club', nightDone:'Abendbericht', noTeamFmt:'Kein Team in diesem Format — Event übersprungen',
    season:'Saison', earned:'Diese Saison verdient', none:'Noch nichts', moveUp:'↑', moveDown:'↓', swap:'Tauschen',
    heroTag:'Modus 2 · Manager-Karriere', careerBtn:'Manager-Karriere', navBtn:'Manager', heroTitle:'Bau einen Club auf.', heroTitle2:'Führ ihn durch eine Saison.', heroSub:'Du bist Head of Fortnite: ein echter Club mit seinem Kader des Jahres, Events im echten Kalender, du schaust die Abende und entscheidest zwischen den Games.',
    heroBtn:'Manager werden', sponsor:'Sponsoren', drop:'Drop', dQuiet:'Ruhig', dNorm:'Normal', dHot:'Heiß', press:'Pressekonferenz', prPraise:'Team loben', prCrit:'Kritisieren', prNone:'Kein Kommentar', prDone:'Gesagt', rep:'Ruf', tStats:'Stats', stNights:'Abende', stKills:'Kills', stBest:'Bestes', stPrize:'Preisgeld', talents:'Talente ≤75', dev:'Entwicklung', ewcNeed4:'Die EWC braucht eine Squad aus vier — der Club hat weniger als vier Spieler', ewcNoSlot:'Der Club gehört nicht zu den 16 EWC-Teams und ein stärkeres Team hält den Regionsplatz — keine EWC für uns', ewcIn:(s)=>'Der Club fliegt nach Riad: Platz „'+s+'“', ewcPlace:p=>'EWC-Platzierung: '+p, acad:'Akademie', acadHint:'Bis zu 4 Talente: ein Viertel des Gehalts, wachsen doppelt so schnell, spielen keine Events', toAcad:'In die Akademie', promote:'Hochziehen', acadFull:'Die Akademie ist voll', acadOnly:'Nur Spieler bis 75 kommen in die Akademie', scout:(n,r)=>'Scout: Talent '+n+' gefunden ('+r+') — in die Akademie holen?', preH:'Vor dem Abend', style:'Ansatz', stPlace:'Platzierung', stBal:'Ausgewogen', stAggr:'Aggressiv', view:'Zuschauen', vKey:'Schlüsselmomente', vExt:'Erweitert', vFull:'Ganzer Abend', vRes:'Nur Ergebnis', speed:'Tempo', start:'Abend starten', breakH:g=>'Pause · nach Game '+g, cont:'Weiter', talk:'Teamansprache', tkCalm:'Ruhig', tkDemand:'Fordernd', tkPraise:'Lob', rankNow:'jetzt', lastG:'letztes Game', asst:'Assistent', tDeadEarly:n=>n+' sterben früh — der Spot ist umkämpft. Spiel auf Platzierung oder wechsle den Spot', tFightLow:n=>n+' kämpfen viel, landen aber weit hinten — wechsle auf Platzierung', tPlaceNoKill:n=>n+' überleben stabil, machen aber wenig Kills — probier es aggressiv', tHot:n=>n+' sind on fire — lob sie, bring sie nicht raus', tCold:n=>n+' haben zwei Games in Folge verpatzt — sie brauchen ein Gespräch', talkSaid:'gesagt', fmt:{2:'Duos', 3:'Trios', 4:'Squads'}, focus:'Kamera auf', resume:'Saison fortsetzen'
  }), es:()=>({
    title:'Fortnite Manager', newH:'Nuevo club', year:'Año', region:'Región', pickClub:'Elige un club — su plantilla real de ese año',
    players:'jugadores', avg:'media', take:'Tomar el mando', cash:'Cash', teams:'Equipos', bench:'Banquillo', next:'Próximo evento',
    play:'Día de partido', skipEv:'Saltar este evento', noEvent:'No quedan más eventos esta temporada', home:'Inicio', newClub:'Otro club',
    calendar:'Calendario', results:'Resultados', place:'puesto', prize:'premio', clubGets:'para el club', salaries:'Salarios',
    month:'al mes', back:'Volver al club', nightDone:'Informe de la noche', noTeamFmt:'No hay equipo en este formato — evento saltado',
    season:'Temporada', earned:'Ganado esta temporada', none:'Nada todavía', moveUp:'↑', moveDown:'↓', swap:'Cambiar',
    heroTag:'Modo 2 · Carrera de manager', careerBtn:'Carrera de manager', navBtn:'Manager', heroTitle:'Construye un club.', heroTitle2:'Llévalo durante una temporada.', heroSub:'Eres el Head of Fortnite: un club real y su plantilla del año, eventos en el calendario real, ves las noches y decides entre partidas.',
    heroBtn:'Hacerte manager', sponsor:'patrocinadores', drop:'Drop', dQuiet:'Tranquilo', dNorm:'Normal', dHot:'Caliente', press:'Rueda de prensa', prPraise:'Elogiar al equipo', prCrit:'Criticar', prNone:'Sin comentarios', prDone:'Dicho', rep:'Reputación', tStats:'Stats', stNights:'noches', stKills:'kills', stBest:'mejor', stPrize:'premios', talents:'talentos ≤75', dev:'crecimiento', ewcNeed4:'La EWC pide una squad de cuatro — el club tiene menos de cuatro jugadores', ewcNoSlot:'El club no está entre los 16 equipos de la EWC y un equipo más fuerte tiene la plaza de la región — no hay EWC para nosotros', ewcIn:(s)=>'El club viaja a Riad: plaza «'+s+'»', ewcPlace:p=>'Resultado en la EWC: '+p, acad:'Academia', acadHint:'Hasta 4 talentos: un cuarto del salario, crecen el doble de rápido, no juegan eventos', toAcad:'A la academia', promote:'Ascender', acadFull:'La academia está llena', acadOnly:'Solo jugadores hasta 75 van a la academia', scout:(n,r)=>'Scout: encontró un talento '+n+' ('+r+') — ¿llevarlo a la academia?', preH:'Antes de la noche', style:'Enfoque', stPlace:'Posicionamiento', stBal:'Equilibrado', stAggr:'Agresivo', view:'Ver', vKey:'Momentos clave', vExt:'Ampliado', vFull:'Noche completa', vRes:'Solo resultado', speed:'Velocidad', start:'Empezar la noche', breakH:g=>'Descanso · tras la partida '+g, cont:'Continuar', talk:'Charla de equipo', tkCalm:'Calma', tkDemand:'Exigente', tkPraise:'Elogio', rankNow:'ahora', lastG:'última partida', asst:'Asistente', tDeadEarly:n=>n+' mueren pronto — el spot está disputado. Juega al posicionamiento o cambia de spot', tFightLow:n=>n+' pelean mucho pero acaban abajo — pasa a posicionamiento', tPlaceNoKill:n=>n+' sobreviven con regularidad pero hacen pocos kills — prueba lo agresivo', tHot:n=>n+' están on fire — elógialos, no rompas la racha', tCold:n=>n+' fallaron dos partidas seguidas — necesitan una charla', talkSaid:'dicho', fmt:{2:'duos', 3:'trios', 4:'squads'}, focus:'Cámara en', resume:'Continuar la temporada'
  })}[LANG]||(()=>({
    title:'Fortnite Manager', newH:'New club', year:'Year', region:'Region', pickClub:'Pick a club — its real roster of that year',
    players:'players', avg:'avg', take:'Take over', cash:'Cash', teams:'Teams', bench:'Bench', next:'Next event',
    play:'Match day', skipEv:'Skip this event', noEvent:'No more events this season', home:'Home', newClub:'Another club',
    calendar:'Calendar', results:'Results', place:'place', prize:'prize', clubGets:'to the club', salaries:'Wages',
    month:'a month', back:'Back to club', nightDone:'Night report', noTeamFmt:'No team in this format — event skipped',
    season:'Season', earned:'Earned this season', none:'Nothing yet', moveUp:'↑', moveDown:'↓', swap:'Swap',
    heroTag:'Mode 2 · Manager career', careerBtn:'Manager career', navBtn:'Manager', heroTitle:'Build a club.', heroTitle2:'Run it through a season.', heroSub:'You are Head of Fortnite: a real club and its roster of the year, events on the real calendar, you watch the nights and decide between games.',
    heroBtn:'Become a manager', sponsor:'sponsors', drop:'Drop', dQuiet:'Quiet', dNorm:'Normal', dHot:'Hot', press:'Press conference', prPraise:'Praise the team', prCrit:'Criticise', prNone:'No comment', prDone:'Said', rep:'Reputation', tStats:'Stats', stNights:'nights', stKills:'kills', stBest:'best', stPrize:'prize', talents:'talents ≤75', dev:'growth', ewcNeed4:'EWC needs a squad of four — the club has fewer than four players', ewcNoSlot:'The club is not among the 16 EWC teams and a stronger team holds the region slot — no EWC for us', ewcIn:(s)=>'The club goes to Riyadh: slot "'+s+'"', ewcPlace:p=>'EWC finish: '+p, acad:'Academy', acadHint:'Up to 4 talents: a quarter of the wage, grow twice as fast, do not play events', toAcad:'To the academy', promote:'Promote', acadFull:'The academy is full', acadOnly:'Only players up to 75 go to the academy', scout:(n,r)=>'Scout: found a talent '+n+' ('+r+') — take them into the academy?', preH:'Before the night', style:'Approach', stPlace:'Placement', stBal:'Balanced', stAggr:'Aggressive', view:'Watch', vKey:'Key moments', vExt:'Extended', vFull:'Full night', vRes:'Result only', speed:'Speed', start:'Start the night', breakH:g=>'Break · after game '+g, cont:'Continue', talk:'Team talk', tkCalm:'Calm', tkDemand:'Demanding', tkPraise:'Praise', rankNow:'now', lastG:'last game', asst:'Assistant', tDeadEarly:n=>n+' die early — the spot is contested. Go placement or change the spot', tFightLow:n=>n+' fight a lot but place low — switch to placement', tPlaceNoKill:n=>n+' survive steadily but get few kills — try aggressive', tHot:n=>n+' are on fire — praise them, do not break it', tCold:n=>n+' missed two games in a row — they need a talk', talkSaid:'said', fmt:{2:'duos', 3:'trios', 4:'squads'}, focus:'Camera on', resume:'Continue season'
  })))();
}
/* СЛОТЫ МЕНЕДЖЕРА, КАК У КАРЬЕРЫ ИГРОКА (его слово 8.10: «когда нажимаешь стать менеджером, не дают на выбор карьеру и
   сохранять нельзя — нужно по аналогии с карьерой игрока»). Шесть слотов; №1 — прежний ключ fncsdraft_manager, так что
   старый сейв остаётся на месте. Вкладка помнит свой слот (MGR_SLOT_TAB), как CC_SLOT_TAB у карьеры. */
const MGR_SLOTS=10;   // как у карьеры игрока (9.10, «до 10 давай»)
const MGR_LS_SLOT=n=>n===1 ? MGR_KEY : 'fncsdraft_manager_s'+n;
const MGR_LS_ACTIVE='fncsdraft_manager_active';
let MGR_SLOT_TAB=null, MGR_SLOT_ARMED=null;
function mgrSlot(){
  if(MGR_SLOT_TAB) return MGR_SLOT_TAB;
  let n=1; try{ n=parseInt(localStorage.getItem(MGR_LS_ACTIVE)||'1', 10); }catch(e){}
  return (n>=1 && n<=MGR_SLOTS) ? n : 1;
}
function mgrSlotUse(n){ MGR_SLOT_TAB=n; try{ localStorage.setItem(MGR_LS_ACTIVE, String(n)); }catch(e){} }
function mgrSlotRead(n){ try{ return ccSaveParse(localStorage.getItem(MGR_LS_SLOT(n))); }catch(e){ return null; } }
function mgrSlotCard(n){
  const m=mgrSlotRead(n); if(!m || !m.club) return null;
  const sh=m.shadow||{}, cr=sh.career||{};
  return {club:m.club.name, own:!!m.club.own, year:m.year, region:m.region, day:cr.day||null, season:cr.season||1,
          cash:m.club.cash||0, fans:m.club.fans||null, avg:m.club.avg||0, earned:m.club.earned||0};
}
function mgrSlotsFilled(){ let k=0; for(let n=1;n<=MGR_SLOTS;n++) if(mgrSlotCard(n)) k++; return k; }
function mgrLoad(){ try{ MGR=ccSaveParse(localStorage.getItem(MGR_LS_SLOT(mgrSlot()))); }catch(e){ MGR=null; } return MGR; }
const MGR_SAVE_LZ_FROM=60000;
function mgrSave(){
  if(!MGR) return;
  const key=MGR_LS_SLOT(mgrSlot());
  /* Сжатие сразу, а не когда кончилась квота (8.10): таблицы мира — до 60 капов по ~5,5 КБ, сейв за сезон ~350 КБ,
     в lz-string — в 7 раз меньше (замер 120 дней: 177 КБ → 25 КБ). Шесть слотов менеджера и шесть карьер делят одни
     5 МБ localStorage — маленький сейв так и пишется обычным JSON. */
  const raw=JSON.stringify(MGR), lz=raw.length>MGR_SAVE_LZ_FROM && typeof LZString!=='undefined';
  try{ localStorage.setItem(key, lz ? CC_SAVE_LZ+LZString.compressToUTF16(raw) : raw); }
  catch(e){ try{ localStorage.setItem(key, CC_SAVE_LZ+LZString.compressToUTF16(raw)); }catch(e2){} }
  try{ if(typeof ccCloudSoon==='function') ccCloudSoon(); }catch(e){}
}
function mgrSlotT(){
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  return ru ? {h:'Карьеры менеджера', sub:'Каждая карьера сохраняется сама — в своём слоте', open:'Продолжить', del:'Удалить', sure:'Точно удалить?', nw:'Новая карьера', free:n=>'свободно слотов: '+n, season:'Сезон', cash:'Касса', slots:'Карьеры'}
            : ({fr:()=>({h:'Carrières de manager', sub:'Chaque carrière se sauvegarde seule — dans son propre slot', open:'Continuer', del:'Supprimer', sure:'Supprimer pour de bon ?', nw:'Nouvelle carrière', free:n=>'slots libres : '+n, season:'Saison', cash:'Cash', slots:'Carrières'}), it:()=>({h:'Carriere da manager', sub:'Ogni carriera si salva da sola — nel suo slot', open:'Continua', del:'Elimina', sure:'Eliminare davvero?', nw:'Nuova carriera', free:n=>'slot liberi: '+n, season:'Stagione', cash:'Cash', slots:'Carriere'}), pt:()=>({h:'Carreiras de manager', sub:'Cada carreira salva sozinha — no próprio slot', open:'Continuar', del:'Excluir', sure:'Excluir de vez?', nw:'Nova carreira', free:n=>'slots livres: '+n, season:'Temporada', cash:'Cash', slots:'Carreiras'}), de:()=>({h:'Manager-Karrieren', sub:'Jede Karriere speichert sich selbst — in ihrem eigenen Slot', open:'Weiter', del:'Löschen', sure:'Wirklich löschen?', nw:'Neue Karriere', free:n=>'freie Slots: '+n, season:'Saison', cash:'Cash', slots:'Karrieren'}), es:()=>({h:'Carreras de manager', sub:'Cada carrera se guarda sola — en su propio slot', open:'Continuar', del:'Eliminar', sure:'¿Eliminar de verdad?', nw:'Nueva carrera', free:n=>'slots libres: '+n, season:'Temporada', cash:'Cash', slots:'Carreras'})}[LANG]||(()=>({h:'Manager careers', sub:'Every career saves itself — in its own slot', open:'Continue', del:'Delete', sure:'Delete for sure?', nw:'New career', free:n=>'free slots: '+n, season:'Season', cash:'Cash', slots:'Careers'})))();
}
function mgrOpenSlots(){
  mgrCloneHubCss();
  const T=mgrSlotT(), here=mgrSlot();
  { const top=document.getElementById('mgTop'), tabs=document.getElementById('mgTabs');
    if(top) top.hidden=true; if(tabs) tabs.hidden=true; MGR_DREW=null; }
  const cells=[]; let free=0, firstFree=0;
  for(let n=1;n<=MGR_SLOTS;n++){
    const c=mgrSlotCard(n);
    if(!c){ free++; if(!firstFree) firstFree=n; continue; }
    const meta=[String(c.year||''), esc(c.region||''), c.day ? esc(ccDayLabel(c.day)) : '', c.fans ? '👥 '+ccFollowers(c.fans) : '', c.earned ? '$'+ccNum(c.earned) : ''].filter(Boolean).join('<span style="opacity:.4"> · </span>');
    cells.push('<div class="cc-car'+(n===here ? ' on' : '')+'">'+
      '<span class="cc-car-face mg-slot-logo">'+mgrLogo(c.club, false)+'</span>'+
      '<div class="cc-car-id"><b>'+esc(c.club)+'</b><em>'+meta+'</em></div>'+
      '<div class="cc-car-ovr"><small>'+esc(T.cash)+'</small>'+mgrMoney(c.cash)+'</div>'+
      '<div class="cc-car-div"><small>'+esc(T.season)+'</small>'+c.season+'</div>'+
      '<div class="cc-car-go"><button class="'+(n===here ? 'ch-play' : 'cc-car-open')+'" onclick="mgrSlotOpen('+n+')">'+esc(T.open)+'</button>'+
        '<button class="cc-car-del'+(MGR_SLOT_ARMED===n ? ' armed' : '')+'" title="'+esc(T.del)+'" onclick="mgrSlotDrop('+n+')">'+(MGR_SLOT_ARMED===n ? esc(T.sure) : '&times;')+'</button></div></div>');
  }
  if(free) cells.push('<button class="cc-car cc-car-new" onclick="mgrSlotNew('+firstFree+')"><span><b>'+esc(T.nw)+'</b><em>'+esc(T.free(free))+'</em></span><span class="cc-car-free">+</span></button>');
  document.getElementById('mgBody').innerHTML='<div class="mgn-headtile"><h4>Fortnite Manager · '+esc(T.h)+'</h4><div class="ch-hint">'+esc(T.sub)+'</div></div>'+
    '<div class="cc-slot-grid mg-slots">'+cells.join('')+'</div>';
  const foot=document.getElementById('mgFoot'); if(foot) foot.innerHTML='<button class="cc-back" onclick="mgrHome()">'+esc(mgrT().home)+'</button>';
  show('screen-manager');
  try{ window.scrollTo(0,0); }catch(e){}
}
function mgrSlotSwitchOut(){ if(MGR) mgrSave(); mgrLeave(); }
function mgrSlotOpen(n){
  mgrSlotSwitchOut(); MGR_SLOT_ARMED=null;
  mgrSlotUse(n); mgrLoad();
  if(MGR && MGR.club) mgrOpenHub(); else { MGR=null; mgrOpenNew(MGR_NEW_YEAR); }
}
function mgrSlotNew(n){
  mgrSlotSwitchOut(); MGR_SLOT_ARMED=null;
  mgrSlotUse(n); MGR=null;
  mgrOpenNew(MGR_NEW_YEAR);
}
function mgrSlotDrop(n){
  if(MGR_SLOT_ARMED!==n){ MGR_SLOT_ARMED=n; mgrOpenSlots(); return; }
  MGR_SLOT_ARMED=null;
  try{ localStorage.removeItem(MGR_LS_SLOT(n)); }catch(e){}
  if(n===mgrSlot()){ mgrLeave(); MGR=null; }
  mgrOpenSlots();
}
function mgrToSlots(){ mgrSlotSwitchOut(); mgrOpenSlots(); }
// Теневая карьера года: игрок-заглушка (в поле не выходит), первый день года, первый дивизион.
/* ПОСЛЕ 2026-ГО (его выбор 7.10, пункт 1): сезоны идут дальше, как в карьере за игрока —
   календарь 2026-го со сдвигом сезона (ccYearShift считает его из season − 1), люди — 2026-го
   с тем, что они наиграли у тебя (MGR.dev), возраст растёт на год за сезон. */
const MGR_LAST_DATA_YEAR=2026;
function mgrDataYear(){ return Math.min(MGR && MGR.year || MGR_LAST_DATA_YEAR, MGR_LAST_DATA_YEAR); }
function mgrShadow(year, region){
  const after=Math.max(0, year-MGR_LAST_DATA_YEAR);
  if(after) year=MGR_LAST_DATA_YEAR;
  const sh={v:1, _mgr:true,
    player:{nick:'Manager', age:30, source:'rookie', country:'de', countryPing:15, closeRangeEdge:0, region:region, ovr:50, role:'roleIGL',
            attrs:ccRookieAttrs(50, 'roleIGL'), ageEdge:0, photo:null, handle:null, cardRegion:null, nat:null},
    career:{season:1+after, year:year, year0:year, day:'2026-01-01', division:1, earnings:0, balance:0, reach:0, tokens:[], log:[], news:[], seed:'mgr-'+(year+after)+'-'+region}};
  /* Размер состава года — как у карьеры игрока (ccYearRosterSize). Игрок 10.10: «when its trio fncs, it shows my teams as
     only duos … its trios and duos in the same tournament» — тень его не ставила, и 2021/2025 шли дуо: календарь клуба —
     дуо-вечера, составы клуба по двое, а поле трио-FNCS — из настоящих троек. */
  sh.career.size=ccYearRosterSize(year);
  const was=CAREER; CAREER=sh;
  try{ sh.career.day=careerStartDay(); }catch(e){}
  CAREER=was;
  return sh;
}
function mgrEnter(){
  if(!MGR_ACTIVE){ MGR_PREV_CAREER=CAREER; MGR_ACTIVE=true; }
  // Сейв до 10.10: в тени нет размера года — ставим, и неполные составы трио-года добирают третьего сами (mgrGuestAuto).
  if(MGR && MGR.shadow && MGR.shadow.career && MGR.shadow.career.size==null && MGR.teams){
    MGR.shadow.career.size=ccYearRosterSize(MGR.shadow.career.year); MGR_CAR_CACHE=null;
    if(MGR.shadow.career.size>2){ const was=CAREER; CAREER=MGR.shadow; try{ mgrGuestAuto(); }catch(e){} CAREER=was; }
  }
  if(MGR && MGR.shadow){ MGR.shadow._mgr=true; CAREER=MGR.shadow; try{ ccWorldReset(); }catch(e){} try{ if(MGR.teams) mgrPhaseSync(); }catch(e){} }
  if(MGR && MGR.tswap){ try{ mgrTeamOut(); }catch(e){ MGR.tswap=null; } }
}
function mgrLeave(){
  if(!MGR_ACTIVE) return;
  MGR_ACTIVE=false; CAREER=MGR_PREV_CAREER; MGR_PREV_CAREER=null;
  try{ ccWorldReset(); }catch(e){}
}
function mgrHome(){ mgrSave(); mgrLeave(); show('screen-mode'); }
function mgrLeaveIfActive(){ try{ if(MGR_ACTIVE){ if(MGR) mgrSave(); mgrLeave(); } }catch(e){} }
function mgrHeroText(){
  try{ ccHeroCareerText(); }catch(e){}
  try{ const T=mgrT(); const set=(id,v)=>{ const e=document.getElementById(id); if(e) e.textContent=v; };
    set('mgHeroTag', T.heroTag); set('mgHeroSub', T.heroSub); set('mgHeroBtn', T.heroBtn); set('mgCareerBtn', T.careerBtn); set('mgNavBtn', T.navBtn);
    const h=document.getElementById('heroMgrTitle'); if(h) h.innerHTML=esc(T.heroTitle)+' <em>'+esc(T.heroTitle2)+'</em>'; }catch(e){}
}
setTimeout(mgrHeroText, 0);
function mgrStart(){
  if(!mgrAllowed()) return;
  // Есть хоть одна карьера — сперва выбор, как у карьеры игрока (careerStart → openCareerSlots).
  if(mgrSlotsFilled()){ mgrOpenSlots(); return; }
  mgrSlotUse(1); mgrLoad(); if(MGR && MGR.club) mgrOpenHub(); else mgrOpenNew(MGR_NEW_YEAR);
}

/* ---- Выбор года и клуба ---------------------------------------------------- */
// Новый менеджер открывается на текущем годе — 2026 (его слово 9.10: «сразу 24 год пишет, а не 26»); прошлые годы — вкладками.
let MGR_NEW_YEAR=2026, MGR_NEW_REGION='EU';
// atIso: составы на эту дату (экран выбора клуба: сезон старта), а не на конец года.
function mgrClubsFor(year, region, atIso){
  const sh=mgrShadow(year, region);
  const was=CAREER; CAREER=sh;
  let scene=[];
  try{ ccWorldReset(); scene=ccSceneRoster(region)||[]; }catch(e){ scene=[]; }
  CAREER=was; try{ ccWorldReset(); }catch(e){}
  const by={};
  const ridx=atIso ? mgrRealIdx(Math.min(year, MGR_LAST_DATA_YEAR), region) : null;
  const orgAt=c=>{ if(ridx){ const o=mgrRealOrgAt(ridx, hKey(c), atIso); if(o!==undefined) return o; } return mgrOrgOf(c); };
  scene.forEach(c=>{ const o=c && orgAt(c); if(!c || !o) return; (by[o]=by[o]||[]).push(c); });
  /* Клубы-новички по просьбе (CC_ORG_NEW newcomer: Team Eldia, Drayko…) — весь состав из всех регионов (его слово 8.10:
     «нужно добавить всех игроков организации» — у Eldia игроки в EU, ME, BR и NAC, а в EU-выборе было двое). */
  try{ (typeof CC_ORG_NEW!=='undefined' ? CC_ORG_NEW : []).filter(o=>o && o.newcomer && (o.tier||99)<=80).forEach(o=>{   // только любительские (Eldia, Drayko, Shimo, Loyalty), не Falcons/FaZe
    const have=new Set((by[o.name]||[]).map(c=>hKey(c)));
    PLAYERS.filter(p=>p && p.org===o.name && !have.has(hKey(p)) && (typeof ccCardYear!=='function' || ccCardYear(p)<=year)).forEach(p=>{ (by[o.name]=by[o.name]||[]).push(Object.assign({}, p)); have.add(hKey(p)); });
  }); }catch(e){}
  const list=Object.keys(by).map(name=>{
    const ps=by[name].slice().sort((a,b)=>(ccCardOvr(b)||0)-(ccCardOvr(a)||0));
    const top=ps.slice(0, 6).map(c=>ccCardOvr(c)||0);
    const sq=top.length ? Math.round(top.reduce((s,v)=>s+v, 0)/top.length) : 0;
    /* РЕЙТИНГ КЛУБА — тем же правилом, что в карьере (ccOrgTier; его слово 8.10: «посмотри орги рейтинг и тд обнови
       если не так»). Было: средний шести лучших — клуб из двух звёзд (Galaxy Racer 2023, FUSION 2021) вставал на 5★,
       а Sentinels с Bugha в 2019-м и Liquid — на 2.5–3★, потому что длинный состав с академией тянул вниз. Теперь:
       ядро — три лучших; клубу из топ-100 по призовым Fortnite (esportsearnings) ядро смешивается с весом клуба
       пополам, клубу без призовых малый состав прижимается к полу 78 (двое — наполовину, трое-пятеро — на четверть).
       Призовые — снимок 30.08.2026 за всё время, поэтому для ранних годов это вес клуба «вообще», а не на тот год. */
    const avg=mgrClubLevel(name, ps.map(c=>ccCardOvr(c)||0), year);
    return {name, players:ps.map(c=>c.handle), n:ps.length, avg, sq, star:ps[0] ? ps[0].handle : null,
            budget:mgrClubBudget(name, ps.slice(0, 6).reduce((s,c)=>s+mgrSalary(c), 0), avg)};
  });
  /* Сорок сильнейших (от двух игроков) — как раньше, с ожиданием совета по месту среди них; за ними — все остальные
     организации региона того года, и клуб из одного игрока тоже (его слово 8.10: «и маленькие орги, которые были —
     их нет, тоже можно добавить»). Небольшим совет ждёт «выжить». */
  /* Организации, которые он добавлял в карьеру по просьбам игроков (CC_ORG_NEW: Shimo, Drayko Esport, Team Eldia,
     Loyalty Gamer, TSM, Gambit, Eleven, COOLER, Liquid и др.; его слово 8.10: «я про те, которые я добавлял организации в
     карьеру, когда меня просили люди»). Своего состава в снимке сцены у них нет — клуб берётся «без состава»: уровень —
     tier из карьеры, бюджет — по нему, игроков подписываешь сам. Есть в снимке — уже в списке, не дублируется. */
  /* Только организации, которые в этом году уже были (его слово 8.10: «пусть в каждом те организации, которые были в этих
     годах»): год основания (BetBoom 2022, PARIVISION 2023, Tundra 2021, Drayko и Eldia 2026 — из их профилей и открытых
     данных); любительские (уровень ≤80) — только в годах, где у них есть игроки в данных. */
  const MGR_ORG_FROM={'BetBoom Team':2022, 'PARIVISION':2026, 'Team Spirit':2026, 'Tundra Esports':2021, 'Drayko Esport':2026, 'Team Eldia':2026, 'Kraven Esport':2026};
  try{ (typeof CC_ORG_NEW!=='undefined' ? CC_ORG_NEW : []).forEach(o=>{
    if(!o || !o.name || list.some(c=>c.name===o.name)) return;
    // Ещё не было в этом году — не прячем, а в отдельный раздел «вне истории» (его слово 8.10: «для клубов, которых нет, — отдельный режим»).
    const fantasy=(MGR_ORG_FROM[o.name]||0)>year || ((o.tier||99)<=80 && !PLAYERS.some(p=>p && p.org===o.name && (typeof ccCardYear!=='function' || ccCardYear(p)<=year)));
    if(fantasy){ list.push({name:o.name, players:[], n:0, avg:o.tier||78, sq:0, star:null, budget:mgrClubBudget(o.name, 0, o.tier||78), requested:true, fantasy:true}); return; }
    list.push({name:o.name, players:[], n:0, avg:o.tier||78, sq:0, star:null, budget:mgrClubBudget(o.name, 0, o.tier||78), requested:true});
  }); }catch(e){}
  const all=list.sort((a,b)=>b.avg-a.avg || b.n-a.n);
  const big=all.filter(c=>c.n>=2).slice(0, 40);
  big.forEach((c,i)=>Object.assign(c, {expect:mgrExpect(i, big.length)}));
  /* Клубы без состава в Fortnite (CC_ORG_NEW: Liquid, Spirit, NaVi…, его слово 8.10: «smaller organisations — Team Spirit,
     Team Liquid, NaVi не подходят под это определение») — свой раздел, по уровню; совет у крупных ждёт финала. */
  const req=all.filter(c=>c.requested && big.indexOf(c)<0).map(c=>Object.assign(c, {expect:c.avg>=90 ? 'final' : 'survive'}));
  const small=all.filter(c=>big.indexOf(c)<0 && !c.requested).map(c=>Object.assign(c, {expect:'survive', small:true}));
  return big.concat(req, small);
}
/* ПОДПИСЧИКИ КЛУБОВ (его слово 8.10: «добавь фоловеров оргам»). Основной аккаунт клуба в X: число и месяц снимка.
   Сняты 8.10.2026 через api.fxtwitter.com (профиль X без входа) и проверены по имени и описанию аккаунта; NRG и
   Gambit — последние найденные (2023-07). Чужие аккаунты с тем же именем (Wave, BIG, Kungarna, Valiant…) не взяты.
   Клуб без числа получает ОЦЕНКУ (на экране «≈»), подобранную по этим же 91 клубу: с призовыми топ-100 —
   lg f = 1.963 + 0.607·lg(призовые) (50 клубов), без них — lg f = −4.654 + 0.1068·уровень клуба (41 клуб). */
// Подписчики клубов — общие с карьерой: CC_ORG_FOL / ccOrgFollowers (там же источник и оценка).
function mgrOrgFollowers(name, rate){ return ccOrgFollowers(name, rate); }
function mgrFolText(f){ return (f.est ? '≈' : '')+ccNum(f.n); }
/* Подписчики своего клуба живут в сейве (MGR.club.fans) и растут от результатов: победа вечера +3%, подиум +1.5%,
   топ-10 +0.5% (оценка режима). Свой новый клуб начинает с тысячи. Спонсору аудитория важна: множитель
   0.85 + 0.1·lg(подписчики / 30 тыс.), от 0.8 до 1.25 (оценка режима). */
function mgrFans(){
  const c=MGR && MGR.club; if(!c) return 0;
  if(c.fans==null){ c.fans=c.own ? 1000 : mgrOrgFollowers(c.name, c.avg).n; c.fansEst=c.own ? false : mgrOrgFollowers(c.name, c.avg).est; }
  return c.fans;
}
function mgrFansMul(){ const f=mgrFans(); return f>0 ? Math.max(0.8, Math.min(1.25, 0.85+0.1*Math.log10(f/30000))) : 1; }
function mgrFansNight(row){
  const best=Math.min(...((row && row.teams)||[]).map(t=>t.place)); if(!isFinite(best)) return;
  const k=best===1 ? 0.03 : best<=3 ? 0.015 : best<=10 ? 0.005 : 0;
  if(k) MGR.club.fans=Math.round(mgrFans()*(1+k));
}
/* УРОВЕНЬ КЛУБА (его вопрос 8.10: «почему BIG так далеко»). Первая версия брала ccOrgTier карьеры как есть, и сильный
   действующий дуэт BIG (vic0 + Malibuca, ядро 96) получал 87: два человека считались «малым составом», а $31.5k
   призовых (клуб в Fortnite недавно) тянули к 78. Теперь:
   — ядро = лучшие столько, сколько выходит на турнир года (дуо 2, трио 3; ccYearRosterSize);
   — срез к полу 78 — только когда людей МЕНЬШЕ, чем нужно на турнир (половина лишнего над 78 при одном не хватающем);
   — призовые — история клуба: смешиваются с ядром пополам, но только поднимают, не опускают
     (Sentinels 2019: ядро 78 + вес $3.3M → 86; BIG 2026: остаётся 96). */
function mgrClubLevel(name, ovrs, year){
  const size=ccYearRosterSize(Math.min(year||2026, 2026));
  const top=ovrs.slice().sort((a,b)=>b-a).slice(0, size);
  if(!top.length) return 0;
  let core=top.reduce((s,v)=>s+v, 0)/top.length;
  if(top.length<size) core-=Math.max(0, core-CC_ORG_EARN_FLOOR)*0.5;
  const usd=typeof ccOrgEarn==='function' ? ccOrgEarn(name) : null;
  const lvl=usd!=null ? Math.max(core, (core+ccOrgEarnLevel(usd))/2) : core;
  return Math.min(96, Math.round(lvl));
}
// Уровень клуба звёздами, как в FC: 60 → 0.5, 95 → 5, шаг 0.5 (оценка режима).
function mgrClubStars(avg){ return Math.max(0.5, Math.min(5, Math.round(((avg-60)/35*4.5+0.5)*2)/2)); }
// Ожидание совета — по месту клуба по силе в своём регионе: верх 15% — титул, верхняя половина — финал.
function mgrExpect(rank, n){ return rank<Math.max(1, Math.round(n*0.15)) ? 'title' : rank<Math.round(n*0.5) ? 'final' : 'survive'; }
function mgrStarsHTML(s){ let h=''; for(let i=1;i<=5;i++) h+='<i class="mgn-st'+(s>=i?' on':s>=i-0.5?' half':'')+'">★</i>'; return '<span class="mgn-stars">'+h+'</span>'; }
let MGR_NEW_SIDE='real', MGR_NEW_SORT='stars';
function mgrOpenNew(year){
  MGR_NEW_YEAR=year||MGR_NEW_YEAR;
  mgrCloneHubCss();
  const T=mgrT(), T9=mgrT9();
  { const top=document.getElementById('mgTop'), tabs=document.getElementById('mgTabs'), foot=document.getElementById('mgFoot');
    if(top) top.hidden=true; if(tabs) tabs.hidden=true; if(foot) foot.innerHTML=''; MGR_DREW=null; }
  // Сезон старта решает составы: клубы и игроки на дату выбранной точки (mgrRealOrgAt).
  let atIso=null; try{ atIso=mgrNewSeasonDay() || mgrShadow(MGR_NEW_YEAR, MGR_NEW_REGION).career.day; }catch(e){ atIso=null; }
  const clubs=mgrClubsFor(MGR_NEW_YEAR, MGR_NEW_REGION, MGR_NEW_YEAR<=MGR_LAST_DATA_YEAR ? atIso : null);
  if(MGR_NEW_SORT==='budget') clubs.sort((a,b)=>b.budget.transfer-a.budget.transfer);
  MGR_NEW_LIST=clubs;
  // Первый шаг новой игры — сам менеджер (имя, страна, прошлое), потом выбор клуба. После увольнения шага нет.
  if(!MGR_CARRY && !MGR_NEW_ME.done){
    const TM=mgrTMe();
    try{ const fc=window.MGR_FROM_CAREER; if(fc && fc.name && !MGR_NEW_ME.name) MGR_NEW_ME.name=String(fc.name).slice(0, 24); }catch(e){}
    document.getElementById('mgBody').innerHTML='<div class="mgn-headtile"><h4>'+esc(T.title)+' · '+esc(TM.step)+'</h4><p class="mg-hint">'+esc(TM.stepHint)+'</p></div>'+
      mgrNewMeHTML(true)+
      '<div class="mgn-me-go"><button class="hero-btn hero-btn-go" onclick="mgrNewMeNext()">'+esc(TM.next)+'</button></div>'+
      '<div class="ch-foot"><button class="cc-back" onclick="mgrHome()">'+esc(T.home)+'</button></div>';
    show('screen-manager');
    try{ mgrWorldDraw(); }catch(e){ console.error('mgrWorldDraw', e); }
    return;
  }
  const sub=(on, click, label)=>'<button class="ch-subtab'+(on?' on':'')+'" onclick="'+click+'">'+esc(label)+'</button>';
  const years=mgrYearTilesHTML();
  // Регион — кнопками, как годы (Notion «20.10»: белый системный список; см. «без белых системных списков»).
  const regs=['EU','NAC','BR','OCE','ASIA','ME'].map(r=>sub(r===MGR_NEW_REGION, "MGR_NEW_REGION='"+r+"';mgrOpenNew()", (typeof ccRegShort==='function' ? ccRegShort(r) : r)||r)).join('');
  const side='<div class="ch-subtabs mgn-side">'+sub(MGR_NEW_SIDE==='real', "MGR_NEW_SIDE='real';mgrOpenNew()", T9.real)+
    sub(MGR_NEW_SIDE==='own', "MGR_NEW_SIDE='own';mgrOpenNew()", T9.own)+'</div>';
  // Весь состав лицами (его слово 8.10: «пусть на превью команды будут все игроки»; было — четыре сильнейших).
  const faces=c=>(c.players||[]).map(h=>{ let cd=null; try{ cd=(typeof ccWhoCard==='function' ? ccWhoCard(h) : null); }catch(e){} if(!cd) cd=PLAYERS.find(p=>p && p.handle===h)||null; /* игрок другого региона (Eldia) */ let u=null; try{ u=cd ? photoURL(cd) : null; }catch(e){}
    return '<span class="mgn-face">'+(u ? '<img src="'+esc(u)+'" alt="" loading="lazy" onerror="this.remove()">' : '')+'<i>'+esc(String(h).slice(0,2).toUpperCase())+'</i><small>'+esc(h)+'</small></span>'; }).join('');
  const fansOf=c=>{ const f=mgrOrgFollowers(c.name, c.avg); return (f.est ? '≈' : '')+ccFollowers(f.n); };
  const tileNew=(c,i)=>'<div class="ch-tile mgn-club mgn-card" data-i="'+i+'" onclick="mgrTake('+i+')">'+
    '<div class="mgn-top"><span class="mgn-crest">'+mgrLogo(c.name, true, 64)+'</span>'+
      '<span class="mgn-id"><b>'+esc(c.name)+'</b>'+mgrStarsHTML(mgrClubStars(c.avg))+'<small>👥 '+fansOf(c)+' · '+c.n+' '+esc(T.players)+'</small></span>'+
      '<span class="mgn-big"><b>'+c.avg+'</b><small>OVR</small></span></div>'+
    '<div class="mgn-faces">'+faces(c)+'</div>'+
    '<div class="mgn-cells"><span><small>'+esc(T9.transfer)+'</small><b>'+mgrMoney(c.budget.transfer)+'</b></span>'+
      '<span><small>'+esc(T9.wageCap)+'</small><b>'+mgrMoney(c.budget.wageCap)+'</b></span>'+
      '<span><small>'+esc(T9.star)+'</small><b>'+esc(c.star||'-')+'</b></span></div>'+
    '<div class="mgn-exp">'+esc(T9.expect[c.expect])+'</div></div>';
  const tile=(c,i)=>'<div class="ch-tile mgn-club" data-i="'+i+'" onclick="mgrTake('+i+')">'+
    '<div class="mgn-head"><span class="mg-logo">'+mgrLogo(c.name, false)+'</span>'+
      '<span class="mgn-name"><b>'+esc(c.name)+'</b><span class="mgn-sub">'+mgrStarsHTML(mgrClubStars(c.avg))+(f=>'<em class="mgn-fans"'+(f.est ? ' title="'+esc(T9.fansEst)+'"' : '')+'>👥 '+(f.est ? '≈' : '')+ccFollowers(f.n)+'</em>')(mgrOrgFollowers(c.name, c.avg))+'</span></span><b class="mgn-ovr">'+c.avg+'</b></div>'+
    '<div class="mgn-row"><em>'+esc(T9.transfer)+'</em><b>'+mgrMoney(c.budget.transfer)+'</b></div>'+
    '<div class="mgn-row"><em>'+esc(T9.wageCap)+'</em><b>'+mgrMoney(c.budget.wageCap)+' '+esc(T.month)+'</b></div>'+
    '<div class="mgn-row"><em>'+esc(T9.fans)+'</em><b'+(mgrOrgFollowers(c.name, c.avg).est ? ' title="'+esc(T9.fansEst)+'"' : '')+'>'+(mgrOrgFollowers(c.name, c.avg).est ? '≈' : '')+ccFollowers(mgrOrgFollowers(c.name, c.avg).n)+'</b></div>'+
    '<div class="mgn-row"><em>'+esc(T9.star)+'</em><b>'+esc(c.star||'-')+' · '+c.n+' '+esc(T.players)+'</b></div>'+
    '<div class="mgn-exp">'+esc(T9.expect[c.expect])+'</div></div>';
  const real='<div class="ch-subtabs mgn-sort">'+sub(MGR_NEW_SORT==='stars', "MGR_NEW_SORT='stars';mgrOpenNew()", T9.byStars)+
      sub(MGR_NEW_SORT==='budget', "MGR_NEW_SORT='budget';mgrOpenNew()", T9.byBudget)+'</div>'+
    '<div class="mgn-grid mgn-grid2">'+(clubs.filter(c=>!c.small && !c.requested).map(c=>tileNew(c, clubs.indexOf(c))).join('') || '<div class="ch-empty">'+esc(T.none)+'</div>')+'</div>'+
    (clubs.some(c=>c.requested && !c.fantasy) ? '<h3 class="cc-sect-h mgn-small-h">'+esc((typeof LANG!=='undefined' && LANG==='ru') ? 'Без состава в Fortnite — игроков подписываешь сам' : ({fr:()=>('Pas d’effectif Fortnite — tu signes les joueurs'), it:()=>('Nessun roster Fortnite — firmi tu i giocatori'), pt:()=>('Sem elenco de Fortnite — você contrata os jogadores'), de:()=>('Kein Fortnite-Kader — du verpflichtest die Spieler selbst'), es:()=>('Sin plantilla de Fortnite — tú fichas a los jugadores')}[LANG]||(()=>('No Fortnite roster — you sign the players')))())+' · '+clubs.filter(c=>c.requested && !c.fantasy).length+'</h3><div class="mgn-grid mgn-grid2">'+clubs.filter(c=>c.requested && !c.fantasy).map(c=>tileNew(c, clubs.indexOf(c))).join('')+'</div>' : '')+
    (clubs.some(c=>c.fantasy) ? '<h3 class="cc-sect-h mgn-small-h">'+esc(({ru:'Вне истории — клубов ещё не было в этом году', en:'What if — clubs that did not exist yet this year', fr:'Et si — clubs qui n’existaient pas encore cette année', it:'E se — club che quest’anno non esistevano ancora', pt:'E se — clubes que ainda não existiam neste ano', de:'Was wäre wenn — Klubs, die es in diesem Jahr noch nicht gab', es:'¿Y si…? — clubes que aún no existían este año'})[typeof LANG!=='undefined' ? LANG : 'en']||'What if')+' · '+clubs.filter(c=>c.fantasy).length+'</h3><div class="mgn-grid mgn-grid2">'+clubs.filter(c=>c.fantasy).map(c=>tileNew(c, clubs.indexOf(c))).join('')+'</div>' : '')+
    (clubs.some(c=>c.small) ? '<h3 class="cc-sect-h mgn-small-h">'+esc((typeof LANG!=='undefined' && LANG==='ru') ? 'Небольшие организации' : ({fr:()=>('Petites organisations'), it:()=>('Organizzazioni più piccole'), pt:()=>('Organizações menores'), de:()=>('Kleinere Organisationen'), es:()=>('Organizaciones más pequeñas')}[LANG]||(()=>('Smaller organisations')))())+' · '+clubs.filter(c=>c.small).length+'</h3><div class="mgn-grid mgn-grid2 mgn-small">'+clubs.filter(c=>c.small).map(c=>tileNew(c, clubs.indexOf(c))).join('')+'</div>' : '');
  const own=typeof mgrOwnFormHTML==='function' ? mgrOwnFormHTML() : '';
  document.getElementById('mgBody').innerHTML='<div class="mgn-headtile"><h4>'+esc(T.title)+' · '+esc(T.newH)+'</h4>'+
    '<div class="cc-year-panel mgn-yp"><div class="cc-chips">'+years+'</div></div>'+
    '<div class="mgn-reg"><em>'+esc(T.region)+'</em><div class="ch-subtabs mgn-regs">'+regs+'</div></div>'+side+'</div>'+
    mgrNewMeHTML()+mgrNewOptsHTML()+(MGR_NEW_SIDE==='own' ? own : real)+
    '<div class="ch-foot"><button class="cc-back" onclick="mgrHome()">'+esc(T.home)+'</button>'+(mgrSlotsFilled() ? '<button class="cc-back" onclick="mgrToSlots()">'+esc(mgrSlotT().slots)+'</button>' : '')+'</div>';
  show('screen-manager');
}
let MGR_NEW_LIST=[];
/* Сложность менеджера: меняет деньги и терпение совета, силу игроков не трогает.
   sp спонсоры, cash стартовая касса и трансферный бюджет, wage запрос зарплаты на переговорах,
   up/down рост и падение доверия, sack порог увольнения. Числа подобраны, не замерены. */
const MGR_DIFFS=[{id:'easy', sp:1, cash:1, wage:1, up:1, down:1, sack:10},
  {id:'pro', sp:0.85, cash:0.85, wage:1.1, up:0.8, down:1.25, sack:15},
  {id:'legend', sp:0.7, cash:0.7, wage:1.2, up:0.6, down:1.5, sack:20}];
let MGR_NEW_DIFF='easy';
function mgrDiff(){ return MGR_DIFFS.find(d=>d.id===(MGR && MGR.diff)) || MGR_DIFFS[0]; }
function mgrDiffName(id){ const T=L(); return {easy:T.ccDiffEasy, pro:T.ccDiffPro, legend:T.ccDiffLegend}[id] || id; }
// Новый клуб получает кассу и трансферный бюджет по сложности.
function mgrDiffCash(){
  const k=mgrDiff().cash, c=MGR && MGR.club; if(!c || k===1) return;
  c.cash=Math.round((c.cash||0)*k/100)*100;
  if(c.transfer!=null) c.transfer=Math.round(c.transfer*k/100)*100;
}
const MGR_DIFF_TX={
  ru:{easy:'Обычные деньги, совет терпелив', hard:(m,w)=>'Спонсоры и стартовый бюджет '+m+', зарплаты на переговорах '+w+', совет теряет доверие быстрее'},
  en:{easy:'Normal money, a patient board', hard:(m,w)=>'Sponsors and starting budget '+m+', wage demands '+w+', the board loses trust faster'},
  fr:{easy:'Argent normal, direction patiente', hard:(m,w)=>'Sponsors et budget de départ '+m+', salaires demandés '+w+', la direction perd confiance plus vite'},
  it:{easy:'Soldi normali, dirigenza paziente', hard:(m,w)=>'Sponsor e budget iniziale '+m+', stipendi richiesti '+w+', la dirigenza perde fiducia più in fretta'},
  pt:{easy:'Dinheiro normal, diretoria paciente', hard:(m,w)=>'Patrocínios e orçamento inicial '+m+', salários pedidos '+w+', a diretoria perde confiança mais rápido'},
  de:{easy:'Normales Geld, geduldiger Vorstand', hard:(m,w)=>'Sponsoren und Startbudget '+m+', Gehaltsforderungen '+w+', der Vorstand verliert schneller das Vertrauen'},
  es:{easy:'Dinero normal, directiva paciente', hard:(m,w)=>'Patrocinios y presupuesto inicial '+m+', salarios pedidos '+w+', la directiva pierde confianza más rápido'}};
function mgrDiffNote(id){
  const X=MGR_DIFF_TX[(typeof LANG!=='undefined' && MGR_DIFF_TX[LANG]) ? LANG : 'en'], d=MGR_DIFFS.find(x=>x.id===id) || MGR_DIFFS[0];
  const pct=v=>(v>1 ? '+' : '−')+Math.round(Math.abs(v-1)*100)+'%';
  return d.sp===1 ? X.easy : X.hard(pct(d.sp), pct(d.wage));
}
function mgrDiffRowHTML(){
  return '<div class="mg-mrow"><small>'+esc(L().ccDiff)+'</small><div class="mg-seg">'+MGR_DIFFS.map(d=>'<button class="'+(d.id===MGR_NEW_DIFF?'on':'')+
    '" onclick="MGR_NEW_DIFF=\''+d.id+'\';mgrOpenNew()">'+esc(mgrDiffName(d.id))+'</button>').join('')+'</div>'+
    '<small>'+esc(mgrDiffNote(MGR_NEW_DIFF))+'</small></div>';
}
function mgrNewOptsHTML(){
  const T7=mgrT7();
  if(MGR_CARRY) return '';   // после увольнения — с того же дня, без выбора точки
  let pts=[]; try{ pts=mgrStartPoints(MGR_NEW_YEAR, MGR_NEW_REGION); }catch(e){ pts=[]; }
  if(!pts.some(p=>p.k===MGR_NEW_START)) MGR_NEW_START=0;
  return '<div class="mg-newopts">'+mgrDiffRowHTML()+'<div class="mg-mrow" hidden><small>'+T7.start+'</small><div class="mg-seg">'+pts.map(p=>'<button class="'+(p.k===MGR_NEW_START?'on':'')+'" onclick="MGR_NEW_START='+p.k+';mgrOpenNew()">'+esc(p.label)+(p.day ? ' <small>'+esc(ccDayLabel(p.day))+'</small>' : '')+'</button>').join('')+'</div></div>'+
    '<label class="mg-mrow"><small>'+T7.ch+'</small><select class="mg-move" onchange="MGR_NEW_CH=this.value"><option value="">'+T7.chNone+'</option>'+
      MGR_CHALLENGES.map(id=>'<option value="'+id+'"'+(MGR_NEW_CH===id?' selected':'')+'>'+esc(T7.chNames[id])+'</option>').join('')+'</select></label></div>';
}
function mgrTake(i){
  const c=MGR_NEW_LIST[i]; if(!c) return;
  const sh=mgrShadow(MGR_NEW_YEAR, MGR_NEW_REGION);
  MGR={v:1, year:MGR_NEW_YEAR, region:MGR_NEW_REGION, shadow:sh, diff:MGR_CARRY ? (MGR_CARRY.diff||'easy') : MGR_NEW_DIFF,
       club:{name:c.name, avg:c.avg, cash:Math.round(20000+Math.max(0, c.avg-70)*4000), earned:0, paidMonth:sh.career.day.slice(0, 7)},
       teams:[], bench:[], log:[], skipped:[]};
  mgrEnter();
  MGR.season0=sh.career.day;
  // Академисты настоящего клуба (карточка academy:true) — в академию, а не в основу (Notion «0910», Team Eldia).
  const acadOf=h=>{ const k=mgrCard(h); return !!(k && k.academy); };
  mgrBuildTeams(c.players.filter(h=>!acadOf(h)));
  MGR.contracts={}; mgrAll().forEach(h=>mgrContract(h));
  MGR.academy=c.players.filter(acadOf).slice(0, MGR_ACAD_MAX).map(h=>{ const k=mgrCard(h);
    MGR.contracts[hKey(k.handle)]={salary:Math.round(mgrSalary(k)*MGR_ACAD_WAGE), since:CAREER.career.day, until:MGR.year+1, clause:0};
    return k.handle; });
  { const b=mgrClubBudget(c.name, mgrWageBill(), c.avg);
    Object.assign(MGR.club, {turnover:b.turnover, transfer:b.transfer, wageCap:b.wageCap, cash:Math.max(MGR.club.cash, b.transfer)}); }
  mgrDiffCash();
  MGR.fncsCal=mgrFncsDays().map(x=>x.day);
  MGR.inbox=[]; MGR.morale={}; mgrBoardInit();
  mgrRivalsInit();
  if(MGR_NEW_CH && mgrChallengesFor(c.avg).includes(MGR_NEW_CH)) MGR.challenge={id:MGR_NEW_CH, cash0:MGR.club.cash, year:MGR.year};
  if(MGR_CARRY){
    MGR.history=MGR_CARRY.history||[]; MGR.trophies=MGR_CARRY.trophies||[]; if(MGR_CARRY.me) MGR.me=MGR_CARRY.me;
    if(MGR_CARRY.day>CAREER.career.day && MGR_CARRY.day<=ccYearTo()){ CAREER.career.day=MGR_CARRY.day; MGR.season0=MGR_CARRY.day; MGR.club.paidMonth=MGR_CARRY.day.slice(0, 7); MGR.fncsCal=(MGR.fncsCal||[]).filter(d=>d>MGR_CARRY.day); }
    MGR_CARRY=null;
  } else if(mgrNewSeasonDay()) mgrApplyStartDay(mgrNewSeasonDay());
  try{ mgrMeApplyNew(); }catch(e){}
  try{ mgrRealSeed(CAREER.career.day); }catch(e){}
  mgrSave();
  mgrOpenHub();
}
/* СВОЙ КЛУБ (его слово 7.10: «выбрать реальную или создать… у каждой свой бюджет»). Три уровня
   старта — оценка режима: полоса рейтинга свободных агентов, касса, множитель бюджета. Состав —
   свободные агенты года и региона (без клуба по mgrOrgOf), сильнейшие в полосе; если в полосе не
   хватает на команду формата — из всех свободных. */
const MGR_OWN_TIERS={rookie:{lo:65, hi:72, cash:40000, k:1}, mid:{lo:72, hi:78, cash:90000, k:1.8}, amb:{lo:78, hi:84, cash:180000, k:3}};
const MGR_CREST_SHAPES={shield:'M20 2 L36 8 V20 C36 30 28 36 20 39 C12 36 4 30 4 20 V8 Z', round:'M20 2 A18 18 0 1 1 19.9 2 Z', hex:'M20 2 L36 11 V29 L20 38 L4 29 V11 Z'};
const MGR_CREST_COLORS=['#ffd400','#ff5a5a','#7aa2ff','#8be9fd','#b07dff','#6bdc8a'];
function mgrCrestSVG(cr, size){
  cr=cr||{};
  const s=size||40, col=/^#[0-9a-f]{6}$/i.test(cr.color||'') ? cr.color : '#ffd400';
  const d=MGR_CREST_SHAPES[cr.shape]||MGR_CREST_SHAPES.shield, ini=esc(String(cr.ini||'').slice(0, 3).toUpperCase());
  return '<svg width="'+s+'" height="'+s+'" viewBox="0 0 40 40"><path d="'+d+'" fill="'+col+'" stroke="rgba(0,0,0,.5)" stroke-width="1.5"/>'+
    '<text x="20" y="25" text-anchor="middle" font-family="Oswald,sans-serif" font-weight="700" font-size="12" fill="#111">'+ini+'</text></svg>';
}
/* Герб клуба (его слово 8.10: «когда организацию выбираешь — нет логотипов, всё в кучке»): брал clubLogoHTML — иконку
   строки таблицы высотой 10–12 px со встроенным стилем, поэтому на плитках герб был крошкой. Теперь — файл из logos/
   (если он есть в CAREER_CRESTS) размером px атрибутами (CSS контейнера их перекрывает), иначе — герб с инициалами. */
function mgrLogo(name, big, px){
  px=px||(big ? 44 : 26);
  if(MGR && MGR.club && MGR.club.own && MGR.club.name===name) return mgrCrestSVG(MGR.club.crest, px);
  const f=name && typeof clubLogoFile==='function' ? clubLogoFile(name) : null;
  if(f && typeof ccHasCrest==='function' && ccHasCrest(f)) return '<img class="mg-crest-img" src="'+LOGO_DIR+f+'" alt="" width="'+px+'" height="'+px+'" style="object-fit:contain;max-width:100%;max-height:100%;" onerror="this.remove()">';
  // Логотипа в файлах нет — герб с инициалами, цвет от названия (тот же у клуба всегда).
  const ini=String(name||'').split(/\s+/).filter(Boolean).map(w=>w[0]).join('').slice(0, 3) || '?';
  return mgrCrestSVG({color:MGR_CREST_COLORS[ccHashStr(String(name))%MGR_CREST_COLORS.length], shape:'shield', ini:ini}, px);
}
function mgrCleanName(s){ return String(s||'').replace(/[\u0000-\u001f<>"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24); }
function mgrCreateOwn(o){
  const name=mgrCleanName(o && o.name); if(!name) return 'name';
  const tier=MGR_OWN_TIERS[o.tier]||MGR_OWN_TIERS.rookie, region=o.region||MGR_NEW_REGION;
  const sh=mgrShadow(MGR_NEW_YEAR, region);
  const ini=name.split(' ').map(w=>w[0]||'').join('').slice(0, 3) || name.slice(0, 2);
  MGR={v:1, year:MGR_NEW_YEAR, region:region, shadow:sh, diff:MGR_CARRY ? (MGR_CARRY.diff||'easy') : MGR_NEW_DIFF,
       club:{name:name, own:true, crest:{color:o.color, shape:o.shape, ini:ini}, avg:0, cash:tier.cash, earned:0, paidMonth:sh.career.day.slice(0, 7), rep:30},
       teams:[], bench:[], log:[], skipped:[]};
  mgrEnter();
  MGR.season0=sh.career.day;
  const size=Math.max(2, careerSquadSize());
  let free=[]; try{ free=(ccSceneRoster(region)||[]).filter(c=>c && c.handle && !mgrOrgOf(c)); }catch(e){ free=[]; }
  const inBand=free.filter(c=>{ const v=ccCardOvr(c)||0; return v>=tier.lo && v<=tier.hi; });
  const pick=(inBand.length>=size ? inBand : free).slice().sort((a,b)=>(ccCardOvr(b)||0)-(ccCardOvr(a)||0)).slice(0, size*2);
  mgrBuildTeams(pick.map(c=>c.handle));
  MGR.club.avg=pick.length ? Math.round(pick.reduce((s,c)=>s+(ccCardOvr(c)||0), 0)/pick.length) : tier.lo;
  MGR.contracts={}; mgrAll().forEach(h=>mgrContract(h));
  { const b=mgrClubBudget("", mgrWageBill(), MGR.club.avg);
    Object.assign(MGR.club, {turnover:Math.round(b.turnover*tier.k), transfer:Math.round(b.transfer*tier.k), wageCap:Math.max(b.wageCap, Math.round(b.wageCap*tier.k))}); }
  mgrDiffCash();
  MGR.fncsCal=mgrFncsDays().map(x=>x.day);
  MGR.inbox=[]; MGR.morale={}; mgrBoardInit();
  mgrRivalsInit();
  // После увольнения — тот же перенос, что у настоящего клуба (mgrTake): история, шкаф и день.
  if(MGR_CARRY){
    MGR.history=MGR_CARRY.history||[]; MGR.trophies=MGR_CARRY.trophies||[]; if(MGR_CARRY.me) MGR.me=MGR_CARRY.me;
    if(MGR_CARRY.day>CAREER.career.day && MGR_CARRY.day<=ccYearTo()){ CAREER.career.day=MGR_CARRY.day; MGR.season0=MGR_CARRY.day; MGR.club.paidMonth=MGR_CARRY.day.slice(0, 7); MGR.fncsCal=(MGR.fncsCal||[]).filter(d=>d>MGR_CARRY.day); }
    MGR_CARRY=null;
  } else if(mgrNewSeasonDay()) mgrApplyStartDay(mgrNewSeasonDay());
  try{ mgrMeApplyNew(); }catch(e){}
  try{ mgrRealSeed(CAREER.career.day); }catch(e){}
  mgrSave();
  return true;
}
let MGR_OWN_PICK={color:'#ffd400', shape:'shield', tier:'rookie'};
function mgrOwnFormHTML(){
  const T9=mgrT9(), p=MGR_OWN_PICK;
  const nm=(document.getElementById('mgnName')||{}).value||'';
  const cols=MGR_CREST_COLORS.map(c=>'<button class="mgn-col'+(p.color===c?' on':'')+'" style="background:'+c+'" onclick="MGR_OWN_PICK.color=\''+c+'\';mgrOpenNew()"></button>').join('');
  const shapes=Object.keys(MGR_CREST_SHAPES).map(s=>'<button class="mgn-shape'+(p.shape===s?' on':'')+'" onclick="MGR_OWN_PICK.shape=\''+s+'\';mgrOpenNew()">'+
    mgrCrestSVG({color:p.color, shape:s, ini:''}, 30)+'</button>').join('');
  const tiers=Object.keys(MGR_OWN_TIERS).map(k=>'<button class="ch-subtab'+(p.tier===k?' on':'')+'" onclick="MGR_OWN_PICK.tier=\''+k+'\';mgrOpenNew()">'+esc(T9.tiers[k])+'</button>').join('');
  return '<div class="ch-tile mgn-own"><h4>'+esc(T9.own)+'</h4>'+
    '<label class="mgn-field"><em>'+esc(T9.ownName)+'</em><input id="mgnName" maxlength="24" value="'+esc(nm)+'" oninput="this.classList.remove(\'err\')"></label>'+
    '<div class="mgn-field"><em>'+esc(T9.crest)+'</em><div class="mgn-cols">'+cols+'</div><div class="mgn-shapes">'+shapes+'</div></div>'+
    '<div class="mgn-field"><em>'+esc(T9.tier)+'</em><div class="ch-subtabs">'+tiers+'</div><small>'+esc(T9.tierHint[p.tier])+'</small></div>'+
    '<button class="ch-play" onclick="mgrOwnGo()">'+esc(T9.ownGo)+'</button></div>';
}
function mgrOwnGo(){
  const el=document.getElementById('mgnName');
  const r=mgrCreateOwn(Object.assign({name:el ? el.value : '', region:MGR_NEW_REGION}, MGR_OWN_PICK));
  if(r!==true){ if(el) el.classList.add('err'); return; }
  mgrOpenHub();
}
/* СОСТАВЫ — НАСТОЯЩИЕ ДУО (его слово 8.10: «в оргах, где два игрока или больше, они должны играть со своими дуо, а не с
   тиммейтами по орге; орги могут взять одного игрока, и он выбирает, с кем играть, как в игре»). Каждый игрок клуба садится
   со своими настоящими напарниками сезона (ccSquadMatesOf): напарник тоже в клубе — один состав; напарник в другой
   организации — игрок своим составом, напарник придёт гостем сам (mgrGuestAuto: ★ настоящий тиммейт первым). Составов —
   до MGR_MAX_TEAMS4, лишние в запас. Раньше команды собирались из одноклубников по рейтингу и ролям. */
function mgrBuildTeams(handles){
  const size=Math.max(2, careerSquadSize());
  const pool=handles.slice().sort((x,y)=>(ccCardOvr(mgrCard(y))||0)-(ccCardOvr(mgrCard(x))||0));
  const used=new Set();
  MGR.teams=[];
  pool.forEach(h=>{
    if(used.has(hKey(h)) || MGR.teams.length>=MGR_MAX_TEAMS4) return;
    const team=[h]; used.add(hKey(h));
    let mates=[]; try{ mates=ccSquadMatesOf(h)||[]; }catch(e){ mates=[]; }
    mates.forEach(c=>{ const m=pool.find(x=>hKey(x)===hKey(c)); if(m && !used.has(hKey(m)) && team.length<size){ team.push(m); used.add(hKey(m)); } });
    MGR.teams.push({id:'t'+(MGR.teams.length+1), cards:team});
  });
  /* Неполные составы сливаются: у клуба после осенних переходов люди без настоящей пары (Gentle Mates 30.11:
     Sky&Scroll и шесть одиночек) стояли составами из одного. Сильнейшие одиночки вместе, по порядку силы. */
  const full=MGR.teams.filter(t=>t.cards.length>=size), loose=MGR.teams.filter(t=>t.cards.length<size).flatMap(t=>t.cards);
  if(loose.length){
    MGR.teams=full;
    for(let i=0; i<loose.length; i+=size){
      const part=loose.slice(i, i+size);
      if(MGR.teams.length>=MGR_MAX_TEAMS4 || (part.length<size && MGR.teams.length)){ part.forEach(h=>used.delete(hKey(h))); continue; }
      MGR.teams.push({id:'', cards:part});
    }
    MGR.teams.forEach((t, i)=>{ t.id='t'+(i+1); });
  }
  MGR.bench=pool.filter(h=>!used.has(hKey(h)));
  try{ mgrGuestAuto(); }catch(e){}
}
function mgrCardBase(h){
  // Люди вне сцены своего региона (отчёт скаута о чужом регионе, выдуманная молодёжь) — снимком в сейве.
  // Своя сцена — первой: тёзка из чужого региона не подменяет своего, подписанный получает карточку нового года.
  const ext=MGR && MGR.ext && MGR.ext[hKey(h)];
  if(ext && ext._youth) return ext;
  try{
    const own=careerRosterNowEU().find(x=>hKey(x)===hKey(h)) || ccSceneRoster(MGR.region).find(x=>hKey(x)===hKey(h));
    if(own) return own;
  }catch(e){}
  if(ext) return ext;
  try{ return PLAYERS.find(x=>hKey(x)===hKey(h)) || null; }catch(e){ return null; }
}
/* Снимок карточки для сейва — без тяжёлых полей таблиц (у карточки года ~10 КБ на _t1 и соседях):
   то, что нужно для силы, роли, флага и клуба. Атрибуты считаются один раз и кладутся в _attrs. */
function mgrSnap(c){
  const a=Object.assign({}, attrsFor(c));
  return {handle:c.handle, nat:c.nat||null, region:c.region||null, org:c.org||null, rating:c.rating, _targetOvr:Math.round(ccCardOvr(c)||c.rating||0),
          _attrs:a, _roleKey:a.roleKey, date:c.date||'-', event:c.event||'', tier:c.tier||null, rarity:c.rarity||null, placement:c.placement||null};
}
function mgrCard(h){
  const c=mgrCardBase(h);
  // Рост в клубе (MGR.dev, единицы рейтинга) — тем же подъёмом, что у напарников карьеры.
  const dv=MGR && MGR.dev ? (MGR.dev[hKey(h)]||0) : 0;
  let out=c;
  // Выдуманному молодому подъём собирает профиль заново той же ролью: ccMateLift снимает _attrs,
  // а восстановить его выдуманной карточке не из чего (роль слетала, атрибуты становились ровными).
  if(c && dv && c._youth){
    const r=Math.min(99, (c._targetOvr||c.rating||50)+dv), rk=(c._attrs||{}).roleKey||'roleFRG';
    out=Object.assign({}, c, {rating:r, _targetOvr:r, _attrs:ccRookieAttrs(r, rk)});
  }
  else if(c && dv && typeof ccMateLift==='function'){ try{ out=ccMateLift(c, dv); }catch(e){} }
  // План развития сменил роль — карточка играет новую половину (attrsFor читает _roleKey).
  const role=MGR && MGR.roles ? MGR.roles[hKey(h)] : null;
  // _attrs закэширован на карточке с прежней ролью — копия атрибутов с новой.
  if(out && role) out=Object.assign({}, out, {_roleKey:role, _attrs:Object.assign({}, attrsFor(out), {roleKey:role})});
  /* Клуб на карточке — наш, если игрок подписан (его Notion 8.10: «я подписал игрока, у него не сменилось лого клуба»);
     у чужих — клуб после трансферов мира (MGR.moves). Карточка года помнила клуб года. */
  if(out && MGR && MGR.club){
    let org;
    try{ org=mgrOwned().some(x=>hKey(x)===hKey(h)) ? MGR.club.name : mgrOrgOf(out); }catch(e){ org=out.org; }
    if(org!==out.org) out=Object.assign({}, out, {org:org||null});
  }
  return out;
}
/* ПЛАН РАЗВИТИЯ, как в FC: роль-цель — через 8 недель тренировок карточка играет новую роль;
   «упор в рост» — шанс роста в mgrDevelop ×1.5. По отдельным атрибутам карточки не хранятся,
   поэтому упор — это скорость, а не атрибут (решение части 2). */
const MGR_PLAN_DAYS=56, MGR_PLAN_FOCUS=1.5;
function mgrPlanSet(h, field, v){
  MGR.plan=MGR.plan||{};
  const k=hKey(h), p=MGR.plan[k]||{};
  if(field==='role'){ p.role=(v==='roleIGL'||v==='roleFRG') ? v : null; p.since=CAREER.career.day; }
  else if(field==='focus') p.focus=!!v;
  MGR.plan[k]=p; mgrSave();
}
function mgrPlanLeft(h){ const p=(MGR.plan||{})[hKey(h)]; return p && p.role ? Math.max(0, MGR_PLAN_DAYS-ccDaysBetween(p.since, CAREER.career.day)) : null; }
function mgrPlanWeek(d){
  const plan=MGR.plan||{}; MGR.roles=MGR.roles||{};
  Object.keys(plan).forEach(k=>{ const p=plan[k]; if(!p || !p.role) return;
    if(ccDaysBetween(p.since, d)>=MGR_PLAN_DAYS){
      MGR.roles[k]=p.role;
      const h=mgrOwned().find(x=>hKey(x)===k)||k;
      MGR.inbox=MGR.inbox||[]; MGR.inbox.unshift({id:'pl'+k+d, day:d, kind:'info', done:'info', plan:true, text:mgrT9().planDone(h, L()[p.role]||'')});
      p.role=null; } });
}
/* Раз в месяц: игроки растут — чем ниже рейтинг, тем вероятнее (+1), с моралью выше; топы держат уровень.
   Таланты (≤75) с рынка — главная ставка: дешёвые и растут быстрее всех. Оценка режима, не замер. */
function mgrDevelop(monthKey){
  MGR.dev=MGR.dev||{};
  mgrAllAcad().concat(MGR.loanOut||[]).forEach(h=>{
    const c=mgrCard(h); if(!c) return;
    const r=ccCardOvr(c)||70, rnd=careerRng(ccHashStr('mgrdev|'+h+'|'+monthKey))();
    // Академия растёт почти вдвое быстрее: тренируется каждый день, а не ездит по турнирам.
    const p=((r<76 ? 0.6 : r<84 ? 0.4 : r<90 ? 0.2 : 0.06)+mgrMorale(h)*0.05)*(mgrInAcad(h) ? 1.6 : 1)*(mgrTrain()==='creative' ? 1.3 : 1)*(1+0.15*mgrCoachTierOf(h))*(1+0.1*mgrFac('house'))*(mgrFatigue()>80 ? 0.6 : 1)*(((MGR.plan||{})[hKey(h)]||{}).focus ? MGR_PLAN_FOCUS : 1)*(mgrOnLoan(h) ? MGR_LOAN_GROW : 1)*(mgrInAcad(h) ? 1+0.1*mgrSkill('youth') : 1);
    if(rnd<p && r<Math.min(97, mgrPot(h)||97)){ MGR.dev[hKey(h)]=(MGR.dev[hKey(h)]||0)+1; }
  });
}
/* ЗАРПЛАТА ИГРОКА В МЕСЯЦ (его слово 8.10: «зп более реалистичные, баланс — фортнайт цены»). Публичных контрактов
   Fortnite почти нет; опоры — сводные оценки (headphonesaddict / wealthvieu, 2026): низовой про ≈ $27,5 тыс. в год
   (≈ $2 300/мес), средний ≈ $46,9 тыс. (≈ $3 900), топ ≈ $77 тыс. (≈ $6 400), верх первого эшелона — до $150 тыс. в год
   (≈ $12 500). Точки рейтинга под них (80 / 87 / 93 / 99) — оценка режима; ниже 70 — академический уровень. Было
   (рейтинг−70)×$240 из карьеры: $200 профи и $7 тыс. потолок. */
const MGR_WAGE_PTS=[[60,400],[70,700],[80,2300],[87,3900],[93,6400],[99,12500]];
function mgrSalary(c){
  const a=Math.round(ccCardOvr(c)||70), p=MGR_WAGE_PTS;
  if(a<=p[0][0]) return p[0][1];
  for(let i=1;i<p.length;i++){ const [x0,y0]=p[i-1], [x1,y1]=p[i]; if(a<=x1) return Math.round((y0+(y1-y0)*(a-x0)/(x1-x0))/50)*50; }
  return p[p.length-1][1];
}
/* БЮДЖЕТ КЛУБА — из его призовых в Fortnite за всё время (CC_ORG_EARN, esportsearnings; по годам
   этих чисел нет, поэтому год их не меняет). Оборот = K × призовые с полом; K=0.15 — оценка режима:
   Cooler (3.3 млн) → ~$500к в год, клуб вне списка — пол. Как в FC, два бюджета: трансферный (40%
   оборота, тратится отступными) и потолок зарплат в месяц — не ниже нынешней ведомости с запасом 15%
   и не ниже половины оборота на 12 месяцев. Подписание сверх потолка совет не пропускает. */
/* Призовые в списке есть у меньшинства клубов года (у Karmine Corp $259к, у HEROIC нет), и одна доля
   призовых давала сорок клубов на одном полу. Поэтому оборот = база + доля призовых + надбавка за
   силу состава (за сильный состав кто-то платит, даже если призовые клуба в Fortnite малы). */
const MGR_TURNOVER_K=0.15, MGR_TURNOVER_FLOOR=40000, MGR_TURNOVER_BASE=20000, MGR_TURNOVER_PER_OVR=3000;
function mgrClubBudget(name, wageNow, avg){
  const earn=(name && typeof ccOrgEarn==='function' ? ccOrgEarn(name) : 0)||0;
  const strength=Math.max(0, (avg||70)-70)*MGR_TURNOVER_PER_OVR;
  const turnover=Math.max(MGR_TURNOVER_FLOOR, Math.round((MGR_TURNOVER_BASE+earn*MGR_TURNOVER_K+strength)/1000)*1000);
  const transfer=Math.round(turnover*0.4);
  const wageCap=Math.max(Math.round((wageNow||0)/0.85), Math.round(turnover*0.5/12/100)*100);
  return {turnover, transfer, wageCap};
}
function mgrWageBill(){ return mgrAll().concat(MGR.academy||[], MGR.loanOut||[]).reduce((s,h)=>s+mgrWage(h), 0); }
function mgrWageRoom(){ return ((MGR.club && MGR.club.wageCap)||0)-mgrWageBill(); }
// Трансферный бюджет пополняют продажи целиком и призовые наполовину (доля, решённая советом).
function mgrTransferAdd(v){ if(MGR && MGR.club && MGR.club.transfer!=null && v>0) MGR.club.transfer+=Math.round(v); }
// Старый сейв (до бюджетов) досчитывает их от того, что у клуба есть сейчас.
function mgrBudgetMigrate(){
  const c=MGR && MGR.club; if(!c || c.wageCap!=null) return;
  const b=mgrClubBudget(c.own ? '' : c.name, mgrWageBill(), c.avg);
  c.turnover=b.turnover; c.transfer=b.transfer; c.wageCap=b.wageCap;
}
function mgrT9(){
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  return ru ? {
    fans:'Подписчики X', fansEst:'Оценка: точного числа не нашли', benchOut:'Вне состава (все составы заняты)', newRoster:'Новый состав',
    overCap:s=>'Совет против: потолок зарплат '+s+' в месяц', overTransfer:s=>'Совет против: в трансферном бюджете '+s, capNo:'Не влезает в бюджет зарплат — по умолчанию уходит', transfer:'Трансферный бюджет', wageCap:'Бюджет зарплат',
    renewCap:h=>h+' уходит: продление не влезло в бюджет зарплат',
    real:'Настоящий клуб', own:'Создать свой', star:'Звезда состава', byStars:'По звёздам', byBudget:'По бюджету',
    expect:{title:'Совет ждёт титул', final:'Совет ждёт финал', survive:'Совет ждёт удержаться'},
    ownName:'Название клуба', crest:'Герб', tier:'Уровень старта', ownGo:'Основать клуб',
    tiers:{rookie:'Новичок', mid:'Средний', amb:'Амбициозный'},
    tierHint:{rookie:'Малый бюджет, свободные агенты 65–72', mid:'Средний бюджет, свободные агенты 72–78', amb:'Большой бюджет, свободные агенты 78–84, совет строже'},
    tabs:{centre:'Центр', squad:'Состав', transfers:'Трансферы', inbox:'Входящие', sponsors:'Спонсоры', club:'Клуб', calendar:'Календарь', tables:'Таблицы'}, calNext:'Ближайшие турниры', toCal:'Весь календарь',
    conf:'Доверие совета', morale:'Мораль состава', board:'Совет', teamOvr:'Первая команда',
    goals:'Цели совета', dev:'Развитие', devNone:'Рост виден раз в месяц', fatigue:'Усталость', news:'Новости клуба', toTables:'Трофеи и статистика', toTrain:'К тренировкам',
    role:'Роль', until:'Контракт', where:'Где играет', moveTo:'Перевести…',
    market:'Рынок', short:'Шортлист', deals:'Переговоры', shortEmpty:'Отметь игроков звёздочкой на рынке', dealsEmpty:'Переговоров и предложений нет', offersIn:'Предложения и просьбы', negNow:'Идут переговоры', open:'Открыть', wageRoom:'Свободно под потолком',
    trait:'Характер', traits:{ambitious:'Амбициозный', loyal:'Лояльный', star:'Звезда', pro:'Профи', hothead:'Вспыльчивый', calm:'Спокойный'}, traitN:{ambitious:'просит больше, подиум поднимает мораль', loyal:'продлевается дешевле', star:'в запасе мораль падает', pro:'команда меньше устаёт', hothead:'химия с ним ниже', calm:'мораль не ниже −1'}, dlOffer:(c,h,s)=>'Дедлайн: '+c+' срочно предлагает '+s+' за '+h, dlAvail:(h,c,s)=>'Дедлайн: '+h+' ('+c+') срочно доступен — отступные '+s+' (−30%)', dlSoon:n=>n ? 'До дедлайна трансферов: '+n+' дн.' : 'Сегодня дедлайн трансферов!', natCall:l=>'Вызов в сборные: '+l, acadCup:(p,h)=>'Кап академий: #'+p+' из 32'+(h ? ' — '+h+' прибавил' : ''), lastCup:'Последний кап академий', fReg:'Регион', fNat:'Любая страна', fOmin:'Рейтинг от', fOmax:'Рейтинг до', fPmin:'Потенциал от', fClub:'Любой клуб', sFit:'Под уровень клуба', sOvr:'По рейтингу', sPot:'По потенциалу', sAge:'Моложе', sWage:'Дешевле зарплата', sBuyout:'Дешевле отступные', fReset:'Сбросить фильтры', fFound:n=>'Найдено: '+n, fNone:'Никого — ослабь фильтры', ffWeek:'Неделя ▸', ffMonth:'Месяц ▸▸', ffHere:'Перемотать до этого дня', ffAsk:d=>'Перемотать до '+d+'? Турниры клуба по дороге сыграются без просмотра.', wEvents:'Турниры', wClubs:'Клубы', wMedia:'Медиа мира', wNone:'Пока пусто — турниры сезона появятся по мере игры', wPlayed:'сыграно клубом', wSim:'итог мира', wTeam:'Команда', wOrg:'Клуб', wPts:'Очки', wClubsH:'Клубы по призовым сезона', wEvN:'Турниров', wpost:{win:d=>'🏆 '+d.ev+': побеждает '+d.n+(d.orgs ? ' ('+d.orgs+')' : ''), transfer:d=>'🔁 Трансфер: '+d.h+' → '+d.to+(d.from ? ' (из '+d.from+')' : '')}, guest:'Гость', guestOut:'Убрать из состава', guestAdd:'Напарник из другой организации', guestPick:'Выбрать (★ — его настоящий тиммейт)', sAgent:'Менеджер по трансферам', sAgentN:'договаривается с клубами и игроками: дешевле отступные и зарплаты, соглашаются сильнее', ageH:'Возраст', autoIn:h=>h+' встаёт в состав', shortTitle:(n,s)=>'Состав неполный: '+n+' из '+s, shortText:e=>'На «'+e+'» не хватает игрока. Взять напарника из другой организации, собрать состав самому или пропустить турнир?', shortGuest:'Взять напарника из другой организации', shortSquad:'Открыть состав', coachPick:'Выбрать тренера', coachChange:'Сменить', teamCoach:'Тренер состава', noCoach:'Без личного тренера (главный)', mail:'Почта', feed:'Лента клуба', feedEmpty:'Постов пока нет', post:{sign:d=>'Добро пожаловать, '+d.h+'! 🤝', sell:d=>d.h+' переходит'+(d.club ? ' в '+d.club : '')+'. Спасибо за всё!', night:d=>(d.names ? d.names+' — ' : '')+d.ev+': #'+d.place+(d.of ? ' из '+d.of : '')+(d.pts ? ', '+d.pts+' очков' : '')+(d.kills ? ', '+d.kills+' киллов' : '')+(d.mvp ? '. MVP: '+d.mvp : ''), award:d=>'🏆 '+d.text, creator:d=>d.h+' теперь с нами! 🎥', rumor:d=>'Слух: '+d.club+' интересуется '+d.h+' 👀', deadline:d=>'⏰ Дедлайн трансферов! Последний день окна', retire:d=>d.h+' завершает карьеру. Легенда клуба'}, retired:(h,a)=>h+' завершил карьеру ('+a+' лет)', creators:'Криэйторы', crNet:'чистыми', crFee:'Ставка', crInc:'Доход', crSign:'Подписать', crDrop:'Расторгнуть', crNo:n=>n+': «пока не наш уровень» — нужна репутация повыше', hire:'Нанять', train:'Тренировки и штаб', base:'База', sponsor:'Спонсор', press:'Пресса и события', stats:'Статистика', trophies:'Трофеи', managers:'Менеджеры',
    scouting:'Скаутинг', scouts:'Скауты', reports:'Отчёты скаутов', noScouts:'Скаутов нет — найми, и они поедут по регионам', noReports:'Отчёты приходят раз в неделю', fire:'Уволить', anyRole:'Любая роль', anyAge:'Любой возраст', ageTo:n=>'до '+n+' лет', anyOvr:'Любой рейтинг', now:'Сейчас', potW:'Потенциал', views:n=>'отчётов: '+n, scoutLv:[null,'Скаут','Опытный скаут','Главный скаут'], scoutRep:(r,l)=>'Скаут ('+r+'): '+l,
    youth:'Молодёжь', yscout:'Молодёжный скаут', yHire:'Нанять молодёжного скаута', noYScouts:'Молодёжных скаутов нет', found:'Найденные таланты', noYouth:'Находки приходят раз в месяц', toAcad:'В академию', age:n=>n+' лет', youthRep:l=>'Молодёжный скаут нашёл: '+l,
    plan:'План развития', planRole:'Роль-цель', planNone:'Без смены роли', planFocus:'Упор в рост', planOn:'Вкл', planOff:'Выкл', planLeft:n=>'осталось '+n+' дн.', planDone:(h,r)=>h+' переучился: теперь '+r,
    loanH:'В аренде', toLoan:'Отдать в аренду на 4 недели', loanTo:(c,d)=>'в '+c+' до '+d, loanBack:(h,c,g)=>h+' вернулся из аренды ('+c+')'+(g>0 ? ': +'+g+' к рейтингу' : ''),
    awards:'Награды сезона', pom:(h,k)=>'Игрок месяца: '+h+' ('+k+' киллов)', poy:h=>'Игрок года: '+h, ypy:h=>'Молодой игрок года: '+h, moy:y=>'Менеджер года '+y
  } : ({fr:()=>({
    fans:'abonnés X', fansEst:'Estimation : pas de chiffre exact trouvé', benchOut:'Dans aucun effectif (tous les effectifs sont pleins)', newRoster:'Nouvel effectif',
    overCap:s=>'Le board refuse : budget salaires '+s+' par mois', overTransfer:s=>'Le board refuse : le budget transferts est de '+s, capNo:'Ne rentre pas dans le budget salaires — part par défaut', transfer:'Budget transferts', wageCap:'Budget salaires',
    renewCap:h=>h+' part : le nouveau contrat ne rentrait pas dans le budget salaires',
    real:'Club réel', own:'Crée le tien', star:'Joueur star', byStars:'Par stars', byBudget:'Par budget',
    expect:{title:'Le board attend un titre', final:'Le board attend une finale', survive:'Le board attend le maintien'},
    ownName:'Nom du club', crest:'Blason', tier:'Niveau de départ', ownGo:'Fonder le club',
    tiers:{rookie:'Débutant', mid:'Moyen', amb:'Ambitieux'},
    tierHint:{rookie:'Petit budget, agents libres 65–72', mid:'Budget moyen, agents libres 72–78', amb:'Gros budget, agents libres 78–84, board plus strict'},
    tabs:{centre:'Centre', squad:'Effectif', transfers:'Transferts', inbox:'Messages', sponsors:'Sponsors', club:'Club', calendar:'Calendrier', tables:'Classements'}, calNext:'Événements à venir', toCal:'Calendrier complet',
    conf:'Confiance du board', morale:'Moral de l’effectif', board:'Board', teamOvr:'Équipe première',
    goals:'Objectifs du board', dev:'Développement', devNone:'La progression apparaît une fois par mois', fatigue:'Fatigue', news:'Actus du club', toTables:'Trophées et stats', toTrain:'À l’entraînement',
    role:'Rôle', until:'Contrat', where:'Joue en', moveTo:'Déplacer vers…',
    market:'Marché', short:'Liste de suivi', deals:'Négociations', shortEmpty:'Des joueurs stars sur le marché pour les mettre en liste de suivi', dealsEmpty:'Pas de négociations ni d’offres', offersIn:'Offres et demandes', negNow:'Négociations en cours', open:'Ouvrir', wageRoom:'Marge sous le plafond',
    trait:'Personnalité', traits:{ambitious:'Ambitieux', loyal:'Loyal', star:'Star', pro:'Professionnel', hothead:'Tête brûlée', calm:'Calme'}, traitN:{ambitious:'demande plus, un podium booste le moral', loyal:'prolonge à moindre prix', star:'perd du moral sur le banc', pro:'l’équipe se fatigue moins', hothead:'alchimie plus faible avec lui', calm:'moral jamais sous −1'}, dlOffer:(c,h,s)=>'Deadline : '+c+' offrent d’urgence '+s+' pour '+h, dlAvail:(h,c,s)=>'Deadline : '+h+' ('+c+') est disponible maintenant — rachat '+s+' (−30 %)', dlSoon:n=>n ? 'Deadline des transferts dans '+n+' jours' : 'Dernier jour des transferts !', natCall:l=>'Convocations en équipe nationale : '+l, acadCup:(p,h)=>'Coupe de l’académie : #'+p+' sur 32'+(h ? ' — '+h+' a progressé' : ''), lastCup:'Dernière coupe de l’académie', fReg:'Région', fNat:'Tous pays', fOmin:'Note à partir de', fOmax:'Note jusqu’à', fPmin:'Potentiel à partir de', fClub:'Tous clubs', sFit:'Convient au club', sOvr:'Par note', sPot:'Par potentiel', sAge:'Plus jeunes', sWage:'Salaire le plus bas', sBuyout:'Rachat le moins cher', fReset:'Réinitialiser les filtres', fFound:n=>'Trouvés : '+n, fNone:'Personne — assouplis les filtres', ffWeek:'Semaine ▸', ffMonth:'Mois ▸▸', ffHere:'Avancer jusqu’à ce jour', ffAsk:d=>'Avancer jusqu’au '+d+' ? Les événements du club en chemin sont joués sans que tu les regardes.', wEvents:'Événements', wClubs:'Clubs', wMedia:'Médias du monde', wNone:'Vide pour l’instant — les événements de la saison apparaissent à mesure qu’ils sont joués', wPlayed:'joué par le club', wSim:'résultat du monde', wTeam:'Équipe', wOrg:'Club', wPts:'Pts', wClubsH:'Clubs par gains de la saison', wEvN:'Événements', wpost:{win:d=>'🏆 '+d.ev+' : '+d.n+' gagne'+(d.orgs ? ' ('+d.orgs+')' : ''), transfer:d=>'🔁 Transfert : '+d.h+' → '+d.to+(d.from ? ' (depuis '+d.from+')' : '')}, guest:'Invité', guestOut:'Retirer de l’équipe', guestAdd:'Coéquipier d’une autre org', guestPick:'Choisir (★ — vrai coéquipier)', sAgent:'Responsable transferts', sAgentN:'négocie avec les clubs et les joueurs : rachats et salaires moins chers, les joueurs plus forts acceptent', ageH:'Âge', autoIn:h=>h+' rejoint l’équipe', shortTitle:(n,s)=>'Équipe incomplète : '+n+' sur '+s, shortText:e=>'Il manque un joueur pour « '+e+' ». Prendre un coéquipier d’une autre org, composer l’équipe toi-même ou passer l’événement ?', shortGuest:'Prendre un coéquipier d’une autre org', shortSquad:'Ouvrir l’effectif', coachPick:'Choisir un coach', coachChange:'Changer', teamCoach:'Coach de l’équipe', noCoach:'Pas de coach d’équipe (head coach)', mail:'Messages', feed:'Fil du club', feedEmpty:'Pas encore de posts', post:{sign:d=>'Bienvenue, '+d.h+' ! 🤝', sell:d=>d.h+' part'+(d.club ? ' à '+d.club : '')+'. Merci pour tout !', night:d=>(d.names ? d.names+' — ' : '')+d.ev+' : #'+d.place+(d.of ? ' sur '+d.of : '')+(d.pts ? ', '+d.pts+' pts' : '')+(d.kills ? ', '+d.kills+' kills' : '')+(d.mvp ? '. MVP : '+d.mvp : ''), award:d=>'🏆 '+d.text, creator:d=>d.h+' nous rejoint ! 🎥', rumor:d=>'Rumeur : '+d.club+' s’intéresse à '+d.h+' 👀', deadline:d=>'⏰ Dernier jour des transferts ! Dernier jour du mercato', retire:d=>d.h+' prend sa retraite. Une légende du club'}, retired:(h,a)=>h+' prend sa retraite (âge '+a+')', creators:'Créateurs', crNet:'net', crFee:'Frais', crInc:'Revenus', crSign:'Signer', crDrop:'Libérer', crNo:n=>n+' : « pas encore notre niveau » — il faut plus de réputation', hire:'Embaucher', train:'Entraînement et staff', base:'Installations', sponsor:'Sponsor', press:'Presse et événements', stats:'Stats', trophies:'Trophées', managers:'Managers',
    scouting:'Scouting', scouts:'Scouts', reports:'Rapports de scouts', noScouts:'Pas de scouts — embauches-en un et envoie-le', noReports:'Les rapports arrivent une fois par semaine', fire:'Licencier', anyRole:'Tout rôle', anyAge:'Tout âge', ageTo:n=>'jusqu’à '+n, anyOvr:'Toute note', now:'Actuel', potW:'Potentiel', views:n=>'rapports : '+n, scoutLv:[null,'Scout','Scout senior','Scout en chef'], scoutRep:(r,l)=>'Scout ('+r+') : '+l,
    youth:'Jeunes', yscout:'Scout jeunes', yHire:'Embaucher un scout jeunes', noYScouts:'Pas de scouts jeunes', found:'Talents trouvés', noYouth:'Les trouvailles arrivent une fois par mois', toAcad:'À l’académie', age:n=>'âge '+n, youthRep:l=>'Le scout jeunes a trouvé : '+l,
    plan:'Plan de développement', planRole:'Rôle visé', planNone:'Garder le rôle', planFocus:'Axe de progression', planOn:'Activé', planOff:'Désactivé', planLeft:n=>n+' jours restants', planDone:(h,r)=>h+' s’est reconverti : désormais '+r,
    loanH:'En prêt', toLoan:'Prêter pour 4 semaines', loanTo:(c,d)=>'à '+c+' jusqu’au '+d, loanBack:(h,c,g)=>h+' revient de prêt ('+c+')'+(g>0 ? ' : +'+g+' de note' : ''),
    awards:'Récompenses de la saison', pom:(h,k)=>'Joueur du mois : '+h+' ('+k+' kills)', poy:h=>'Joueur de l’année : '+h, ypy:h=>'Jeune joueur de l’année : '+h, moy:y=>'Manager de l’année '+y
  }), it:()=>({
    fans:'follower su X', fansEst:'Stima: nessun dato esatto trovato', benchOut:'In nessun roster (tutti i roster sono pieni)', newRoster:'Nuovo roster',
    overCap:s=>'Il board dice no: budget stipendi '+s+' al mese', overTransfer:s=>'Il board dice no: il budget trasferimenti è '+s, capNo:'Non rientra nel budget stipendi — se ne va di default', transfer:'Budget trasferimenti', wageCap:'Budget stipendi',
    renewCap:h=>h+' se ne va: il nuovo contratto non rientrava nel budget stipendi',
    real:'Club reale', own:'Creane uno tuo', star:'Giocatore star', byStars:'Per star', byBudget:'Per budget',
    expect:{title:'Il board si aspetta un titolo', final:'Il board si aspetta una finale', survive:'Il board si aspetta la salvezza'},
    ownName:'Nome del club', crest:'Stemma', tier:'Livello iniziale', ownGo:'Fonda il club',
    tiers:{rookie:'Esordiente', mid:'Medio', amb:'Ambizioso'},
    tierHint:{rookie:'Budget piccolo, free agent 65–72', mid:'Budget medio, free agent 72–78', amb:'Budget grande, free agent 78–84, board più severo'},
    tabs:{centre:'Centro', squad:'Rosa', transfers:'Trasferimenti', inbox:'Posta', sponsors:'Sponsor', club:'Club', calendar:'Calendario', tables:'Classifiche'}, calNext:'Prossimi eventi', toCal:'Calendario completo',
    conf:'Fiducia del board', morale:'Morale della rosa', board:'Board', teamOvr:'Prima squadra',
    goals:'Obiettivi del board', dev:'Sviluppo', devNone:'La crescita compare una volta al mese', fatigue:'Fatica', news:'Notizie del club', toTables:'Trofei e statistiche', toTrain:'All’allenamento',
    role:'Ruolo', until:'Contratto', where:'Gioca in', moveTo:'Sposta in…',
    market:'Mercato', short:'Lista osservati', deals:'Trattative', shortEmpty:'Giocatori star sul mercato da mettere in lista', dealsEmpty:'Nessuna trattativa né offerta', offersIn:'Offerte e richieste', negNow:'Trattative in corso', open:'Apri', wageRoom:'Margine sotto il tetto',
    trait:'Personalità', traits:{ambitious:'Ambizioso', loyal:'Leale', star:'Star', pro:'Professionista', hothead:'Testa calda', calm:'Calmo'}, traitN:{ambitious:'chiede di più, un podio alza il morale', loyal:'rinnova a meno', star:'perde morale in panchina', pro:'la squadra si stanca meno', hothead:'chimica più bassa con lui', calm:'morale mai sotto −1'}, dlOffer:(c,h,s)=>'Deadline: '+c+' offrono d’urgenza '+s+' per '+h, dlAvail:(h,c,s)=>'Deadline: '+h+' ('+c+') è disponibile ora — riscatto '+s+' (−30%)', dlSoon:n=>n ? 'Deadline dei trasferimenti tra '+n+' giorni' : 'Ultimo giorno di mercato!', natCall:l=>'Convocazioni in nazionale: '+l, acadCup:(p,h)=>'Coppa dell’accademia: #'+p+' su 32'+(h ? ' — '+h+' è migliorato' : ''), lastCup:'Ultima coppa dell’accademia', fReg:'Regione', fNat:'Qualsiasi paese', fOmin:'Valutazione da', fOmax:'Valutazione fino a', fPmin:'Potenziale da', fClub:'Qualsiasi club', sFit:'Adatti al club', sOvr:'Per valutazione', sPot:'Per potenziale', sAge:'Più giovani', sWage:'Stipendio più basso', sBuyout:'Riscatto più basso', fReset:'Azzera i filtri', fFound:n=>'Trovati: '+n, fNone:'Nessuno — allarga i filtri', ffWeek:'Settimana ▸', ffMonth:'Mese ▸▸', ffHere:'Avanza fino a questo giorno', ffAsk:d=>'Avanzare fino al '+d+'? Gli eventi del club lungo la strada vengono giocati senza guardarli.', wEvents:'Eventi', wClubs:'Club', wMedia:'Media mondiali', wNone:'Vuoto per ora — gli eventi della stagione compaiono man mano che si giocano', wPlayed:'giocato dal club', wSim:'risultato del mondo', wTeam:'Squadra', wOrg:'Club', wPts:'Pt', wClubsH:'Club per premi della stagione', wEvN:'Eventi', wpost:{win:d=>'🏆 '+d.ev+': '+d.n+' vince'+(d.orgs ? ' ('+d.orgs+')' : ''), transfer:d=>'🔁 Trasferimento: '+d.h+' → '+d.to+(d.from ? ' (da '+d.from+')' : '')}, guest:'Ospite', guestOut:'Togli dalla squadra', guestAdd:'Compagno di un’altra org', guestPick:'Scegli (★ — compagno reale)', sAgent:'Responsabile trasferimenti', sAgentN:'tratta con club e giocatori: riscatti e stipendi più bassi, i giocatori più forti accettano', ageH:'Età', autoIn:h=>h+' entra in squadra', shortTitle:(n,s)=>'Squadra incompleta: '+n+' su '+s, shortText:e=>'Manca un giocatore per «'+e+'». Prendere un compagno da un’altra org, comporre la squadra da solo o saltare l’evento?', shortGuest:'Prendi un compagno da un’altra org', shortSquad:'Apri la rosa', coachPick:'Scegli un coach', coachChange:'Cambia', teamCoach:'Coach della squadra', noCoach:'Nessun coach di squadra (head coach)', mail:'Posta', feed:'Feed del club', feedEmpty:'Ancora nessun post', post:{sign:d=>'Benvenuto, '+d.h+'! 🤝', sell:d=>d.h+' va avanti'+(d.club ? ' a '+d.club : '')+'. Grazie di tutto!', night:d=>(d.names ? d.names+' — ' : '')+d.ev+': #'+d.place+(d.of ? ' su '+d.of : '')+(d.pts ? ', '+d.pts+' pt' : '')+(d.kills ? ', '+d.kills+' kill' : '')+(d.mvp ? '. MVP: '+d.mvp : ''), award:d=>'🏆 '+d.text, creator:d=>d.h+' si unisce a noi! 🎥', rumor:d=>'Voce: '+d.club+' è interessato a '+d.h+' 👀', deadline:d=>'⏰ Ultimo giorno di mercato! Ultimo giorno della finestra', retire:d=>d.h+' si ritira. Una leggenda del club'}, retired:(h,a)=>h+' si è ritirato (età '+a+')', creators:'Creator', crNet:'netto', crFee:'Compenso', crInc:'Entrate', crSign:'Firma', crDrop:'Libera', crNo:n=>n+': «non ancora il nostro livello» — serve più reputazione', hire:'Assumi', train:'Allenamento e staff', base:'Strutture', sponsor:'Sponsor', press:'Stampa ed eventi', stats:'Statistiche', trophies:'Trofei', managers:'Manager',
    scouting:'Scouting', scouts:'Scout', reports:'Report degli scout', noScouts:'Nessuno scout — assumine uno e mandalo in giro', noReports:'I report arrivano una volta a settimana', fire:'Licenzia', anyRole:'Qualsiasi ruolo', anyAge:'Qualsiasi età', ageTo:n=>'fino a '+n, anyOvr:'Qualsiasi valutazione', now:'Ora', potW:'Potenziale', views:n=>'report: '+n, scoutLv:[null,'Scout','Scout senior','Capo scout'], scoutRep:(r,l)=>'Scout ('+r+'): '+l,
    youth:'Giovani', yscout:'Scout giovanile', yHire:'Assumi uno scout giovanile', noYScouts:'Nessuno scout giovanile', found:'Talenti trovati', noYouth:'Le scoperte arrivano una volta al mese', toAcad:'In accademia', age:n=>'età '+n, youthRep:l=>'Lo scout giovanile ha trovato: '+l,
    plan:'Piano di sviluppo', planRole:'Ruolo obiettivo', planNone:'Mantieni il ruolo', planFocus:'Focus di crescita', planOn:'Attivo', planOff:'Spento', planLeft:n=>n+' giorni rimasti', planDone:(h,r)=>h+' si è riqualificato: ora '+r,
    loanH:'In prestito', toLoan:'Dai in prestito per 4 settimane', loanTo:(c,d)=>'presso '+c+' fino al '+d, loanBack:(h,c,g)=>h+' torna dal prestito ('+c+')'+(g>0 ? ': +'+g+' di valutazione' : ''),
    awards:'Premi della stagione', pom:(h,k)=>'Giocatore del mese: '+h+' ('+k+' kill)', poy:h=>'Giocatore dell’anno: '+h, ypy:h=>'Giovane giocatore dell’anno: '+h, moy:y=>'Manager dell’anno '+y
  }), pt:()=>({
    fans:'seguidores no X', fansEst:'Estimativa: número exato não encontrado', benchOut:'Fora de qualquer elenco (todos os elencos estão cheios)', newRoster:'Novo elenco',
    overCap:s=>'A diretoria disse não: orçamento salarial de '+s+' por mês', overTransfer:s=>'A diretoria disse não: o orçamento de transferências é '+s, capNo:'Não cabe no orçamento salarial — sai por padrão', transfer:'Orçamento de transferências', wageCap:'Orçamento salarial',
    renewCap:h=>h+' sai: o novo contrato não coube no orçamento salarial',
    real:'Clube real', own:'Crie o seu', star:'Jogador estrela', byStars:'Por estrelas', byBudget:'Por orçamento',
    expect:{title:'A diretoria espera um título', final:'A diretoria espera uma final', survive:'A diretoria espera permanecer'},
    ownName:'Nome do clube', crest:'Escudo', tier:'Nível inicial', ownGo:'Fundar o clube',
    tiers:{rookie:'Novato', mid:'Médio', amb:'Ambicioso'},
    tierHint:{rookie:'Orçamento pequeno, agentes livres 65–72', mid:'Orçamento médio, agentes livres 72–78', amb:'Orçamento grande, agentes livres 78–84, diretoria mais rígida'},
    tabs:{centre:'Central', squad:'Elenco', transfers:'Transferências', inbox:'Caixa de entrada', sponsors:'Patrocinadores', club:'Clube', calendar:'Calendário', tables:'Tabelas'}, calNext:'Próximos eventos', toCal:'Calendário completo',
    conf:'Confiança da diretoria', morale:'Moral do elenco', board:'Diretoria', teamOvr:'Time principal',
    goals:'Metas da diretoria', dev:'Desenvolvimento', devNone:'A evolução aparece uma vez por mês', fatigue:'Cansaço', news:'Notícias do clube', toTables:'Troféus e stats', toTrain:'Ir ao treino',
    role:'Função', until:'Contrato', where:'Joga em', moveTo:'Mover para…',
    market:'Mercado', short:'Lista de observação', deals:'Negociações', shortEmpty:'Jogadores estrelas no mercado para pôr na lista', dealsEmpty:'Sem negociações nem ofertas', offersIn:'Ofertas e pedidos', negNow:'Negociações em andamento', open:'Abrir', wageRoom:'Folga sob o teto',
    trait:'Personalidade', traits:{ambitious:'Ambicioso', loyal:'Leal', star:'Estrela', pro:'Profissional', hothead:'Esquentado', calm:'Calmo'}, traitN:{ambitious:'pede mais, um pódio sobe a moral', loyal:'renova mais barato', star:'perde moral no banco', pro:'o time cansa menos', hothead:'entrosamento menor com ele', calm:'moral nunca abaixo de −1'}, dlOffer:(c,h,s)=>'Prazo final: '+c+' oferecem com urgência '+s+' por '+h, dlAvail:(h,c,s)=>'Prazo final: '+h+' ('+c+') está disponível agora — multa '+s+' (−30%)', dlSoon:n=>n ? 'Prazo das transferências em '+n+' dias' : 'Último dia das transferências!', natCall:l=>'Convocações para a seleção: '+l, acadCup:(p,h)=>'Copa da academia: #'+p+' de 32'+(h ? ' — '+h+' evoluiu' : ''), lastCup:'Última copa da academia', fReg:'Região', fNat:'Qualquer país', fOmin:'Overall a partir de', fOmax:'Overall até', fPmin:'Potencial a partir de', fClub:'Qualquer clube', sFit:'Combina com o clube', sOvr:'Por overall', sPot:'Por potencial', sAge:'Mais jovens', sWage:'Menor salário', sBuyout:'Menor multa', fReset:'Limpar filtros', fFound:n=>'Encontrados: '+n, fNone:'Ninguém — afrouxe os filtros', ffWeek:'Semana ▸', ffMonth:'Mês ▸▸', ffHere:'Avançar até este dia', ffAsk:d=>'Avançar até '+d+'? Os eventos do clube no caminho serão jogados sem você assistir.', wEvents:'Eventos', wClubs:'Clubes', wMedia:'Mídia mundial', wNone:'Vazio por enquanto — os eventos da temporada aparecem conforme são jogados', wPlayed:'jogado pelo clube', wSim:'resultado do mundo', wTeam:'Time', wOrg:'Clube', wPts:'Pts', wClubsH:'Clubes por prêmios da temporada', wEvN:'Eventos', wpost:{win:d=>'🏆 '+d.ev+': '+d.n+' vence'+(d.orgs ? ' ('+d.orgs+')' : ''), transfer:d=>'🔁 Transferência: '+d.h+' → '+d.to+(d.from ? ' (vindo de '+d.from+')' : '')}, guest:'Convidado', guestOut:'Tirar do time', guestAdd:'Companheiro de outra org', guestPick:'Escolher (★ — companheiro real)', sAgent:'Gerente de transferências', sAgentN:'negocia com clubes e jogadores: multas e salários mais baratos, jogadores mais fortes aceitam', ageH:'Idade', autoIn:h=>h+' entra no time', shortTitle:(n,s)=>'Time incompleto: '+n+' de '+s, shortText:e=>'Falta um jogador para "'+e+'". Pegar um companheiro de outra org, montar o time você mesmo ou pular o evento?', shortGuest:'Pegar um companheiro de outra org', shortSquad:'Abrir elenco', coachPick:'Escolher um coach', coachChange:'Trocar', teamCoach:'Coach do time', noCoach:'Sem coach do time (head coach)', mail:'Mensagens', feed:'Feed do clube', feedEmpty:'Ainda sem posts', post:{sign:d=>'Boas-vindas, '+d.h+'! 🤝', sell:d=>d.h+' segue em frente'+(d.club ? ' para '+d.club : '')+'. Obrigado por tudo!', night:d=>(d.names ? d.names+' — ' : '')+d.ev+': #'+d.place+(d.of ? ' de '+d.of : '')+(d.pts ? ', '+d.pts+' pts' : '')+(d.kills ? ', '+d.kills+' kills' : '')+(d.mvp ? '. MVP: '+d.mvp : ''), award:d=>'🏆 '+d.text, creator:d=>d.h+' chegou ao time! 🎥', rumor:d=>'Rumor: '+d.club+' tem interesse em '+d.h+' 👀', deadline:d=>'⏰ Último dia das transferências! Último dia da janela', retire:d=>d.h+' se aposenta. Uma lenda do clube'}, retired:(h,a)=>h+' se aposentou (idade '+a+')', creators:'Creators', crNet:'líquido', crFee:'Cachê', crInc:'Receita', crSign:'Contratar', crDrop:'Dispensar', crNo:n=>n+': "ainda não é o nosso nível" — precisa de mais reputação', hire:'Contratar', train:'Treino e comissão', base:'Estrutura', sponsor:'Patrocinador', press:'Imprensa e eventos', stats:'Stats', trophies:'Troféus', managers:'Managers',
    scouting:'Scouting', scouts:'Scouts', reports:'Relatórios dos scouts', noScouts:'Sem scouts — contrate um e mande a campo', noReports:'Os relatórios chegam uma vez por semana', fire:'Demitir', anyRole:'Qualquer função', anyAge:'Qualquer idade', ageTo:n=>'até '+n, anyOvr:'Qualquer overall', now:'Agora', potW:'Potencial', views:n=>'relatórios: '+n, scoutLv:[null,'Scout','Scout sênior','Scout-chefe'], scoutRep:(r,l)=>'Scout ('+r+'): '+l,
    youth:'Base', yscout:'Scout da base', yHire:'Contratar um scout da base', noYScouts:'Sem scouts da base', found:'Talentos encontrados', noYouth:'As descobertas chegam uma vez por mês', toAcad:'Para a academia', age:n=>'idade '+n, youthRep:l=>'O scout da base encontrou: '+l,
    plan:'Plano de desenvolvimento', planRole:'Função-alvo', planNone:'Manter a função', planFocus:'Foco de evolução', planOn:'Ligado', planOff:'Desligado', planLeft:n=>'faltam '+n+' dias', planDone:(h,r)=>h+' se requalificou: agora '+r,
    loanH:'Emprestado', toLoan:'Emprestar por 4 semanas', loanTo:(c,d)=>'em '+c+' até '+d, loanBack:(h,c,g)=>h+' voltou do empréstimo ('+c+')'+(g>0 ? ': +'+g+' de overall' : ''),
    awards:'Prêmios da temporada', pom:(h,k)=>'Jogador do mês: '+h+' ('+k+' kills)', poy:h=>'Jogador do ano: '+h, ypy:h=>'Jovem jogador do ano: '+h, moy:y=>'Manager do ano '+y
  }), de:()=>({
    fans:'X-Follower', fansEst:'Schätzung: keine genaue Zahl gefunden', benchOut:'In keinem Kader (alle Kader voll)', newRoster:'Neuer Kader',
    overCap:s=>'Der Vorstand lehnt ab: Gehaltsbudget '+s+' pro Monat', overTransfer:s=>'Der Vorstand lehnt ab: Transferbudget ist '+s, capNo:'Passt nicht ins Gehaltsbudget — geht standardmäßig', transfer:'Transferbudget', wageCap:'Gehaltsbudget',
    renewCap:h=>h+' geht: der neue Vertrag passte nicht ins Gehaltsbudget',
    real:'Echter Club', own:'Eigenen gründen', star:'Starspieler', byStars:'Nach Stars', byBudget:'Nach Budget',
    expect:{title:'Der Vorstand erwartet einen Titel', final:'Der Vorstand erwartet ein Finale', survive:'Der Vorstand erwartet den Klassenerhalt'},
    ownName:'Clubname', crest:'Wappen', tier:'Startniveau', ownGo:'Club gründen',
    tiers:{rookie:'Neuling', mid:'Mittel', amb:'Ehrgeizig'},
    tierHint:{rookie:'Kleines Budget, Free Agents 65–72', mid:'Mittleres Budget, Free Agents 72–78', amb:'Großes Budget, Free Agents 78–84, strengerer Vorstand'},
    tabs:{centre:'Zentrale', squad:'Kader', transfers:'Transfers', inbox:'Posteingang', sponsors:'Sponsoren', club:'Club', calendar:'Kalender', tables:'Tabellen'}, calNext:'Kommende Events', toCal:'Voller Kalender',
    conf:'Vertrauen des Vorstands', morale:'Kadermoral', board:'Vorstand', teamOvr:'Erste Mannschaft',
    goals:'Ziele des Vorstands', dev:'Entwicklung', devNone:'Wachstum zeigt sich einmal im Monat', fatigue:'Müdigkeit', news:'Club-News', toTables:'Trophäen und Stats', toTrain:'Zum Training',
    role:'Rolle', until:'Vertrag', where:'Spielt in', moveTo:'Verschieben nach…',
    market:'Markt', short:'Merkliste', deals:'Verhandlungen', shortEmpty:'Starspieler auf dem Markt, die du auf die Merkliste setzen kannst', dealsEmpty:'Keine Verhandlungen oder Angebote', offersIn:'Angebote und Anfragen', negNow:'Laufende Verhandlungen', open:'Öffnen', wageRoom:'Luft unter dem Limit',
    trait:'Persönlichkeit', traits:{ambitious:'Ehrgeizig', loyal:'Loyal', star:'Star', pro:'Profi', hothead:'Hitzkopf', calm:'Ruhig'}, traitN:{ambitious:'fordert mehr, ein Podium hebt die Moral', loyal:'verlängert günstiger', star:'verliert auf der Bank an Moral', pro:'das Team wird weniger müde', hothead:'schwächere Chemie mit ihm', calm:'Moral nie unter −1'}, dlOffer:(c,h,s)=>'Deadline: '+c+' bieten dringend '+s+' für '+h, dlAvail:(h,c,s)=>'Deadline: '+h+' ('+c+') ist jetzt verfügbar — Ausstiegsklausel '+s+' (−30 %)', dlSoon:n=>n ? 'Transfer-Deadline in '+n+' Tagen' : 'Transfer-Deadline heute!', natCall:l=>'Nationalmannschaftsnominierungen: '+l, acadCup:(p,h)=>'Akademie-Cup: #'+p+' von 32'+(h ? ' — '+h+' hat sich verbessert' : ''), lastCup:'Letzter Akademie-Cup', fReg:'Region', fNat:'Jedes Land', fOmin:'Wertung ab', fOmax:'Wertung bis', fPmin:'Potenzial ab', fClub:'Jeder Club', sFit:'Passt zum Club', sOvr:'Nach Wertung', sPot:'Nach Potenzial', sAge:'Jüngste', sWage:'Niedrigstes Gehalt', sBuyout:'Günstigste Ablöse', fReset:'Filter zurücksetzen', fFound:n=>'Gefunden: '+n, fNone:'Niemand — lockere die Filter', ffWeek:'Woche ▸', ffMonth:'Monat ▸▸', ffHere:'Bis zu diesem Tag vorspulen', ffAsk:d=>'Bis zum '+d+' vorspulen? Club-Events auf dem Weg werden gespielt, ohne dass du zuschaust.', wEvents:'Events', wClubs:'Clubs', wMedia:'Weltmedien', wNone:'Noch leer — Saison-Events erscheinen, sobald sie gespielt wurden', wPlayed:'vom Club gespielt', wSim:'Weltergebnis', wTeam:'Team', wOrg:'Club', wPts:'Pkt', wClubsH:'Clubs nach Saison-Preisgeld', wEvN:'Events', wpost:{win:d=>'🏆 '+d.ev+': '+d.n+' gewinnt'+(d.orgs ? ' ('+d.orgs+')' : ''), transfer:d=>'🔁 Transfer: '+d.h+' → '+d.to+(d.from ? ' (von '+d.from+')' : '')}, guest:'Gast', guestOut:'Aus dem Team nehmen', guestAdd:'Teamkollege aus einer anderen Org', guestPick:'Wählen (★ — echter Teamkollege)', sAgent:'Transfermanager', sAgentN:'verhandelt mit Clubs und Spielern: günstigere Ablösen und Gehälter, stärkere Spieler sagen zu', ageH:'Alter', autoIn:h=>h+' kommt ins Team', shortTitle:(n,s)=>'Team unvollständig: '+n+' von '+s, shortText:e=>'Für „'+e+'“ fehlt ein Spieler. Einen Teamkollegen aus einer anderen Org nehmen, das Team selbst bauen oder das Event überspringen?', shortGuest:'Teamkollegen aus einer anderen Org nehmen', shortSquad:'Kader öffnen', coachPick:'Coach wählen', coachChange:'Wechseln', teamCoach:'Teamcoach', noCoach:'Kein Teamcoach (Head Coach)', mail:'Post', feed:'Club-Feed', feedEmpty:'Noch keine Posts', post:{sign:d=>'Willkommen, '+d.h+'! 🤝', sell:d=>d.h+' zieht weiter'+(d.club ? ' zu '+d.club : '')+'. Danke für alles!', night:d=>(d.names ? d.names+' — ' : '')+d.ev+': #'+d.place+(d.of ? ' von '+d.of : '')+(d.pts ? ', '+d.pts+' Pkt' : '')+(d.kills ? ', '+d.kills+' Kills' : '')+(d.mvp ? '. MVP: '+d.mvp : ''), award:d=>'🏆 '+d.text, creator:d=>d.h+' stößt zu uns! 🎥', rumor:d=>'Gerücht: '+d.club+' interessiert sich für '+d.h+' 👀', deadline:d=>'⏰ Transfer-Deadline heute! Letzter Tag des Fensters', retire:d=>d.h+' beendet die Karriere. Eine Club-Legende'}, retired:(h,a)=>h+' hat die Karriere beendet (Alter '+a+')', creators:'Creator', crNet:'netto', crFee:'Gage', crInc:'Einnahmen', crSign:'Verpflichten', crDrop:'Freigeben', crNo:n=>n+': „noch nicht unser Niveau“ — braucht mehr Ruf', hire:'Einstellen', train:'Training und Staff', base:'Einrichtungen', sponsor:'Sponsor', press:'Presse und Events', stats:'Stats', trophies:'Trophäen', managers:'Manager',
    scouting:'Scouting', scouts:'Scouts', reports:'Scout-Berichte', noScouts:'Keine Scouts — stell einen ein und schick ihn los', noReports:'Berichte kommen einmal pro Woche', fire:'Entlassen', anyRole:'Jede Rolle', anyAge:'Jedes Alter', ageTo:n=>'bis '+n, anyOvr:'Jede Wertung', now:'Aktuell', potW:'Potenzial', views:n=>'Berichte: '+n, scoutLv:[null,'Scout','Senior-Scout','Chefscout'], scoutRep:(r,l)=>'Scout ('+r+'): '+l,
    youth:'Jugend', yscout:'Jugendscout', yHire:'Jugendscout einstellen', noYScouts:'Keine Jugendscouts', found:'Gefundene Talente', noYouth:'Funde kommen einmal im Monat', toAcad:'In die Akademie', age:n=>'Alter '+n, youthRep:l=>'Der Jugendscout hat gefunden: '+l,
    plan:'Entwicklungsplan', planRole:'Zielrolle', planNone:'Rolle behalten', planFocus:'Wachstumsfokus', planOn:'An', planOff:'Aus', planLeft:n=>'noch '+n+' Tage', planDone:(h,r)=>h+' hat umgeschult: jetzt '+r,
    loanH:'Verliehen', toLoan:'Für 4 Wochen verleihen', loanTo:(c,d)=>'bei '+c+' bis '+d, loanBack:(h,c,g)=>h+' ist zurück vom Leihen ('+c+')'+(g>0 ? ': +'+g+' Wertung' : ''),
    awards:'Saison-Auszeichnungen', pom:(h,k)=>'Spieler des Monats: '+h+' ('+k+' Kills)', poy:h=>'Spieler des Jahres: '+h, ypy:h=>'Nachwuchsspieler des Jahres: '+h, moy:y=>'Manager des Jahres '+y
  }), es:()=>({
    fans:'seguidores en X', fansEst:'Estimación: no se encontró una cifra exacta', benchOut:'En ninguna plantilla (todas las plantillas están llenas)', newRoster:'Nueva plantilla',
    overCap:s=>'La directiva dice que no: presupuesto salarial de '+s+' al mes', overTransfer:s=>'La directiva dice que no: el presupuesto de fichajes es '+s, capNo:'No cabe en el presupuesto salarial — se va por defecto', transfer:'Presupuesto de fichajes', wageCap:'Presupuesto salarial',
    renewCap:h=>h+' se va: el nuevo contrato no cabía en el presupuesto salarial',
    real:'Club real', own:'Crea el tuyo', star:'Jugador estrella', byStars:'Por estrellas', byBudget:'Por presupuesto',
    expect:{title:'La directiva espera un título', final:'La directiva espera una final', survive:'La directiva espera mantener la categoría'},
    ownName:'Nombre del club', crest:'Escudo', tier:'Nivel inicial', ownGo:'Fundar el club',
    tiers:{rookie:'Novato', mid:'Medio', amb:'Ambicioso'},
    tierHint:{rookie:'Presupuesto pequeño, agentes libres 65–72', mid:'Presupuesto medio, agentes libres 72–78', amb:'Presupuesto grande, agentes libres 78–84, directiva más estricta'},
    tabs:{centre:'Centro', squad:'Plantilla', transfers:'Fichajes', inbox:'Bandeja', sponsors:'Patrocinadores', club:'Club', calendar:'Calendario', tables:'Tablas'}, calNext:'Próximos eventos', toCal:'Calendario completo',
    conf:'Confianza de la directiva', morale:'Moral de la plantilla', board:'Directiva', teamOvr:'Primer equipo',
    goals:'Objetivos de la directiva', dev:'Desarrollo', devNone:'El crecimiento aparece una vez al mes', fatigue:'Cansancio', news:'Noticias del club', toTables:'Trofeos y stats', toTrain:'Al entrenamiento',
    role:'Rol', until:'Contrato', where:'Juega en', moveTo:'Mover a…',
    market:'Mercado', short:'Lista de seguimiento', deals:'Negociaciones', shortEmpty:'Jugadores estrella en el mercado para añadir a la lista', dealsEmpty:'Sin negociaciones ni ofertas', offersIn:'Ofertas y peticiones', negNow:'Negociaciones en curso', open:'Abrir', wageRoom:'Margen bajo el tope',
    trait:'Personalidad', traits:{ambitious:'Ambicioso', loyal:'Leal', star:'Estrella', pro:'Profesional', hothead:'Cabeza caliente', calm:'Tranquilo'}, traitN:{ambitious:'pide más, un podio sube la moral', loyal:'renueva más barato', star:'pierde moral en el banquillo', pro:'el equipo se cansa menos', hothead:'menos química con él', calm:'moral nunca por debajo de −1'}, dlOffer:(c,h,s)=>'Fecha límite: '+c+' ofrecen con urgencia '+s+' por '+h, dlAvail:(h,c,s)=>'Fecha límite: '+h+' ('+c+') está disponible ahora — cláusula '+s+' (−30 %)', dlSoon:n=>n ? 'Fecha límite de fichajes en '+n+' días' : '¡Último día de fichajes!', natCall:l=>'Convocatorias a la selección: '+l, acadCup:(p,h)=>'Copa de la academia: #'+p+' de 32'+(h ? ' — '+h+' ha mejorado' : ''), lastCup:'Última copa de la academia', fReg:'Región', fNat:'Cualquier país', fOmin:'Valoración desde', fOmax:'Valoración hasta', fPmin:'Potencial desde', fClub:'Cualquier club', sFit:'Encaja en el club', sOvr:'Por valoración', sPot:'Por potencial', sAge:'Más jóvenes', sWage:'Salario más bajo', sBuyout:'Cláusula más barata', fReset:'Restablecer filtros', fFound:n=>'Encontrados: '+n, fNone:'Nadie — afloja los filtros', ffWeek:'Semana ▸', ffMonth:'Mes ▸▸', ffHere:'Avanzar hasta este día', ffAsk:d=>'¿Avanzar hasta el '+d+'? Los eventos del club por el camino se juegan sin que los veas.', wEvents:'Eventos', wClubs:'Clubes', wMedia:'Medios del mundo', wNone:'Vacío por ahora — los eventos de la temporada aparecen a medida que se juegan', wPlayed:'jugado por el club', wSim:'resultado del mundo', wTeam:'Equipo', wOrg:'Club', wPts:'Pts', wClubsH:'Clubes por premios de la temporada', wEvN:'Eventos', wpost:{win:d=>'🏆 '+d.ev+': gana '+d.n+(d.orgs ? ' ('+d.orgs+')' : ''), transfer:d=>'🔁 Fichaje: '+d.h+' → '+d.to+(d.from ? ' (desde '+d.from+')' : '')}, guest:'Invitado', guestOut:'Quitar del equipo', guestAdd:'Compañero de otra org', guestPick:'Elegir (★ — compañero real)', sAgent:'Responsable de fichajes', sAgentN:'negocia con clubes y jugadores: cláusulas y salarios más baratos, los jugadores más fuertes aceptan', ageH:'Edad', autoIn:h=>h+' entra al equipo', shortTitle:(n,s)=>'Equipo incompleto: '+n+' de '+s, shortText:e=>'Falta un jugador para «'+e+'». ¿Tomar un compañero de otra org, armar el equipo tú mismo o saltar el evento?', shortGuest:'Tomar un compañero de otra org', shortSquad:'Abrir plantilla', coachPick:'Elegir un coach', coachChange:'Cambiar', teamCoach:'Coach del equipo', noCoach:'Sin coach de equipo (head coach)', mail:'Correo', feed:'Feed del club', feedEmpty:'Aún no hay posts', post:{sign:d=>'¡Bienvenido, '+d.h+'! 🤝', sell:d=>d.h+' sigue su camino'+(d.club ? ' a '+d.club : '')+'. ¡Gracias por todo!', night:d=>(d.names ? d.names+' — ' : '')+d.ev+': #'+d.place+(d.of ? ' de '+d.of : '')+(d.pts ? ', '+d.pts+' pts' : '')+(d.kills ? ', '+d.kills+' kills' : '')+(d.mvp ? '. MVP: '+d.mvp : ''), award:d=>'🏆 '+d.text, creator:d=>'¡'+d.h+' se une a nosotros! 🎥', rumor:d=>'Rumor: '+d.club+' está interesado en '+d.h+' 👀', deadline:d=>'⏰ ¡Último día de fichajes! Último día de la ventana', retire:d=>d.h+' se retira. Una leyenda del club'}, retired:(h,a)=>h+' se retiró (edad '+a+')', creators:'Creators', crNet:'neto', crFee:'Tarifa', crInc:'Ingresos', crSign:'Fichar', crDrop:'Liberar', crNo:n=>n+': «aún no es nuestro nivel» — necesita más reputación', hire:'Contratar', train:'Entrenamiento y staff', base:'Instalaciones', sponsor:'Patrocinador', press:'Prensa y eventos', stats:'Stats', trophies:'Trofeos', managers:'Managers',
    scouting:'Scouting', scouts:'Scouts', reports:'Informes de scouts', noScouts:'Sin scouts — contrata uno y mándalo a buscar', noReports:'Los informes llegan una vez por semana', fire:'Despedir', anyRole:'Cualquier rol', anyAge:'Cualquier edad', ageTo:n=>'hasta '+n, anyOvr:'Cualquier valoración', now:'Ahora', potW:'Potencial', views:n=>'informes: '+n, scoutLv:[null,'Scout','Scout sénior','Jefe de scouts'], scoutRep:(r,l)=>'Scout ('+r+'): '+l,
    youth:'Cantera', yscout:'Scout de cantera', yHire:'Contratar un scout de cantera', noYScouts:'Sin scouts de cantera', found:'Talentos encontrados', noYouth:'Los hallazgos llegan una vez al mes', toAcad:'A la academia', age:n=>'edad '+n, youthRep:l=>'El scout de cantera encontró: '+l,
    plan:'Plan de desarrollo', planRole:'Rol objetivo', planNone:'Mantener el rol', planFocus:'Foco de crecimiento', planOn:'Activado', planOff:'Desactivado', planLeft:n=>'quedan '+n+' días', planDone:(h,r)=>h+' se reconvirtió: ahora '+r,
    loanH:'Cedido', toLoan:'Ceder por 4 semanas', loanTo:(c,d)=>'en '+c+' hasta el '+d, loanBack:(h,c,g)=>h+' vuelve de la cesión ('+c+')'+(g>0 ? ': +'+g+' de valoración' : ''),
    awards:'Premios de la temporada', pom:(h,k)=>'Jugador del mes: '+h+' ('+k+' kills)', poy:h=>'Jugador del año: '+h, ypy:h=>'Jugador joven del año: '+h, moy:y=>'Manager del año '+y
  })}[LANG]||(()=>({
    fans:'X followers', fansEst:'Estimate: no exact number found', benchOut:'Not in a roster (all rosters full)', newRoster:'New roster',
    overCap:s=>'The board says no: wage budget '+s+' a month', overTransfer:s=>'The board says no: transfer budget is '+s, capNo:'Does not fit the wage budget — leaves by default', transfer:'Transfer budget', wageCap:'Wage budget',
    renewCap:h=>h+' leaves: the new deal did not fit the wage budget',
    real:'Real club', own:'Create your own', star:'Star player', byStars:'By stars', byBudget:'By budget',
    expect:{title:'Board expects a title', final:'Board expects a final', survive:'Board expects to survive'},
    ownName:'Club name', crest:'Crest', tier:'Starting level', ownGo:'Found the club',
    tiers:{rookie:'Rookie', mid:'Mid', amb:'Ambitious'},
    tierHint:{rookie:'Small budget, free agents 65–72', mid:'Mid budget, free agents 72–78', amb:'Big budget, free agents 78–84, stricter board'},
    tabs:{centre:'Centre', squad:'Squad', transfers:'Transfers', inbox:'Inbox', sponsors:'Sponsors', club:'Club', calendar:'Calendar', tables:'Tables'}, calNext:'Upcoming events', toCal:'Full calendar',
    conf:'Board trust', morale:'Squad morale', board:'Board', teamOvr:'First team',
    goals:'Board goals', dev:'Development', devNone:'Growth shows once a month', fatigue:'Fatigue', news:'Club news', toTables:'Trophies and stats', toTrain:'To training',
    role:'Role', until:'Contract', where:'Plays in', moveTo:'Move to…',
    market:'Market', short:'Shortlist', deals:'Negotiations', shortEmpty:'Star players on the market to shortlist them', dealsEmpty:'No talks or offers', offersIn:'Offers and requests', negNow:'Talks in progress', open:'Open', wageRoom:'Room under the cap',
    trait:'Personality', traits:{ambitious:'Ambitious', loyal:'Loyal', star:'Star', pro:'Professional', hothead:'Hothead', calm:'Calm'}, traitN:{ambitious:'asks for more, a podium lifts morale', loyal:'renews cheaper', star:'loses morale on the bench', pro:'team tires less', hothead:'lower chemistry with him', calm:'morale never below −1'}, dlOffer:(c,h,s)=>'Deadline: '+c+' urgently offer '+s+' for '+h, dlAvail:(h,c,s)=>'Deadline: '+h+' ('+c+') is available now — buyout '+s+' (−30%)', dlSoon:n=>n ? 'Transfer deadline in '+n+' days' : 'Transfer deadline day!', natCall:l=>'National team call-ups: '+l, acadCup:(p,h)=>'Academy cup: #'+p+' of 32'+(h ? ' — '+h+' improved' : ''), lastCup:'Last academy cup', fReg:'Region', fNat:'Any country', fOmin:'Rating from', fOmax:'Rating to', fPmin:'Potential from', fClub:'Any club', sFit:'Fits the club', sOvr:'By rating', sPot:'By potential', sAge:'Youngest', sWage:'Cheapest wage', sBuyout:'Cheapest buyout', fReset:'Reset filters', fFound:n=>'Found: '+n, fNone:'Nobody — loosen the filters', ffWeek:'Week ▸', ffMonth:'Month ▸▸', ffHere:'Fast-forward to this day', ffAsk:d=>'Fast-forward to '+d+'? Club events on the way are played without watching.', wEvents:'Events', wClubs:'Clubs', wMedia:'World media', wNone:'Empty for now — season events appear as they are played', wPlayed:'played by the club', wSim:'world result', wTeam:'Team', wOrg:'Club', wPts:'Pts', wClubsH:'Clubs by season prize money', wEvN:'Events', wpost:{win:d=>'🏆 '+d.ev+': '+d.n+' win'+(d.orgs ? ' ('+d.orgs+')' : ''), transfer:d=>'🔁 Transfer: '+d.h+' → '+d.to+(d.from ? ' (from '+d.from+')' : '')}, guest:'Guest', guestOut:'Remove from the team', guestAdd:'Teammate from another org', guestPick:'Pick (★ — real teammate)', sAgent:'Transfer manager', sAgentN:'negotiates with clubs and players: cheaper buyouts and wages, stronger players agree', ageH:'Age', autoIn:h=>h+' joins the team', shortTitle:(n,s)=>'Team incomplete: '+n+' of '+s, shortText:e=>'A player is missing for "'+e+'". Take a teammate from another org, build the team yourself or skip the event?', shortGuest:'Take a teammate from another org', shortSquad:'Open squad', coachPick:'Pick a coach', coachChange:'Change', teamCoach:'Team coach', noCoach:'No team coach (head coach)', mail:'Mail', feed:'Club feed', feedEmpty:'No posts yet', post:{sign:d=>'Welcome, '+d.h+'! 🤝', sell:d=>d.h+' moves on'+(d.club ? ' to '+d.club : '')+'. Thank you for everything!', night:d=>(d.names ? d.names+' — ' : '')+d.ev+': #'+d.place+(d.of ? ' of '+d.of : '')+(d.pts ? ', '+d.pts+' pts' : '')+(d.kills ? ', '+d.kills+' kills' : '')+(d.mvp ? '. MVP: '+d.mvp : ''), award:d=>'🏆 '+d.text, creator:d=>d.h+' joins us! 🎥', rumor:d=>'Rumour: '+d.club+' are interested in '+d.h+' 👀', deadline:d=>'⏰ Transfer deadline day! Last day of the window', retire:d=>d.h+' retires. A club legend'}, retired:(h,a)=>h+' retired (age '+a+')', creators:'Creators', crNet:'net', crFee:'Fee', crInc:'Income', crSign:'Sign', crDrop:'Release', crNo:n=>n+': "not our level yet" — needs more reputation', hire:'Hire', train:'Training and staff', base:'Facilities', sponsor:'Sponsor', press:'Press and events', stats:'Stats', trophies:'Trophies', managers:'Managers',
    scouting:'Scouting', scouts:'Scouts', reports:'Scout reports', noScouts:'No scouts — hire one and send them out', noReports:'Reports arrive once a week', fire:'Fire', anyRole:'Any role', anyAge:'Any age', ageTo:n=>'up to '+n, anyOvr:'Any rating', now:'Now', potW:'Potential', views:n=>'reports: '+n, scoutLv:[null,'Scout','Senior scout','Chief scout'], scoutRep:(r,l)=>'Scout ('+r+'): '+l,
    youth:'Youth', yscout:'Youth scout', yHire:'Hire a youth scout', noYScouts:'No youth scouts', found:'Talents found', noYouth:'Finds arrive once a month', toAcad:'To academy', age:n=>'age '+n, youthRep:l=>'Youth scout found: '+l,
    plan:'Development plan', planRole:'Target role', planNone:'Keep role', planFocus:'Growth focus', planOn:'On', planOff:'Off', planLeft:n=>n+' days left', planDone:(h,r)=>h+' retrained: now '+r,
    loanH:'On loan', toLoan:'Loan out for 4 weeks', loanTo:(c,d)=>'at '+c+' until '+d, loanBack:(h,c,g)=>h+' is back from loan ('+c+')'+(g>0 ? ': +'+g+' rating' : ''),
    awards:'Season awards', pom:(h,k)=>'Player of the month: '+h+' ('+k+' kills)', poy:h=>'Player of the year: '+h, ypy:h=>'Young player of the year: '+h, moy:y=>'Manager of the year '+y
  })))();
}

/* ---- Календарь: капы года из архива Tracker, в формате команд клуба ---------- */
/* НАПАРНИКИ ИЗ ДРУГИХ ОРГАНИЗАЦИЙ (его слово 7.10: «тимейт может быть из другой организации… я могу
   подписать игрока, но он может играть с игроком из другой организации»). Как в настоящем FNCS:
   в составе команды клуба могут стоять гости — игроки чужих клубов или свободные, без контракта и
   зарплаты. Клубу идёт доля призовых только своих игроков (mgrOwnShare). На стыке сезона гости не
   переносятся — состав собирается заново. */
function mgrTeamPeople(t){ return t.cards.concat(t.guests||[]); }
function mgrTeamSize(t){ return mgrTeamPeople(t).length; }
/* ДОМАШНИЙ РЕГИОН СОСТАВА (игрок 10.10: «when you sign players from other regions, they come to the region the org is based
   on. shouldnt it be where they usually play?»). Как у настоящих клубов — у европейской орги бывает состав на NA: игрок
   остаётся на своей сцене. Регион состава — большинство регионов СВОИХ игроков клуба (гости не решают), при равенстве —
   регион клуба. Вечер состава идёт в его регионе (mgrTeamIn ставит player.region), в общее лобби клуба садятся только
   составы того же региона (mgrCarNight), гостей зовут со сцены региона состава (mgrGuestCands). */
function mgrRegOfCard(c){ const r=c && (c.region||c.cardRegion); return (r && MGR_REGIONS.indexOf(r)>=0) ? r : MGR.region; }
function mgrTeamRegion(t){
  const n={}; (t && t.cards || []).forEach(h=>{ const r=mgrRegOfCard(mgrCard(h)); n[r]=(n[r]||0)+1; });
  let best=MGR.region, bn=n[MGR.region]||0;
  Object.keys(n).forEach(r=>{ if(n[r]>bn){ best=r; bn=n[r]; } });
  return best;
}
function mgrOwnShare(teamId){ const t=MGR.teams.find(x=>x.id===teamId); return t && mgrTeamSize(t) ? t.cards.length/mgrTeamSize(t) : 1; }
function mgrGuestCands(t){
  const own=new Set(mgrOwned().map(hKey)), taken=new Set(MGR.teams.flatMap(x=>(x.guests||[]).map(hKey)));
  const drop=new Set(t.gdrop||[]);
  const ok=c=>c && c.handle && !own.has(hKey(c)) && !taken.has(hKey(c)) && !drop.has(hKey(c)) && mgrOrgOf(c)!==MGR.club.name;
  const real=[]; t.cards.forEach(h=>{ try{ (ccSquadMatesOf(h)||[]).forEach(c=>{ if(ok(c) && !real.some(x=>hKey(x)===hKey(c))) real.push(c); }); }catch(e){} });
  const lvl=t.cards.length ? t.cards.reduce((s,h)=>s+(ccCardOvr(mgrCard(h))||0), 0)/t.cards.length : (MGR.club.avg||80);
  let scene=[]; try{ scene=(ccSceneRoster(mgrTeamRegion(t))||[]).filter(c=>ok(c) && !real.some(x=>hKey(x)===hKey(c))); }catch(e){}
  scene.sort((a,b)=>Math.abs((ccCardOvr(a)||0)-lvl)-Math.abs((ccCardOvr(b)||0)-lvl));
  return real.map(c=>Object.assign({}, c, {_real:true})).concat(scene.slice(0, 40));
}
function mgrGuestAdd(teamId, h){
  const t=MGR.teams.find(x=>x.id===teamId); if(!t) return false;
  if(mgrTeamSize(t)>=Math.max(2, careerSquadSize())) return false;
  const c=mgrGuestCands(t).find(x=>hKey(x)===hKey(h)); if(!c) return false;
  t.guests=(t.guests||[]).concat([c.handle]); t.gorg=Object.assign({}, t.gorg, {[hKey(c)]:mgrOrgOf(c)||null}); mgrSave(); return true;
}
/* НАПАРНИКА ВЫБИРАЕТ САМ ИГРОК (его Notion 8.10: «не я должен выбирать тиммейта, он сам решает, с кем играть, мы смотрим за
   нашим игроком»). Неполная команда клуба — игрок зовёт сам: первым настоящего тиммейта (★), иначе свободного или из
   другой организации своего уровня. Менеджер не выбирает и не выгоняет — в почте письмо, кого он позвал. */
function mgrGuestAuto(){
  if(!MGR || !MGR.teams) return 0;
  const size=Math.max(2, careerSquadSize()), ru=(typeof LANG!=='undefined' && LANG==='ru');
  let n=0;
  MGR.teams.forEach(t=>{
    if(!t.cards || !t.cards.length) return;
    for(let k=0; k<4 && mgrTeamSize(t)<size; k++){
      const c=mgrGuestCands(t)[0]; if(!c) break;
      t.guests=(t.guests||[]).concat([c.handle]); t.gorg=Object.assign({}, t.gorg, {[hKey(c)]:mgrOrgOf(c)||null});
      const who=t.cards[0], org=mgrOrgOf(c)||(ru ? 'свободный' : ({fr:()=>('agent libre'), it:()=>('free agent'), pt:()=>('agente livre'), de:()=>('Free Agent'), es:()=>('agente libre')}[LANG]||(()=>('free agent')))());
      MGR.inbox=MGR.inbox||[];
      MGR.inbox.unshift({id:'ga'+CAREER.career.day+'_'+hKey(c), day:CAREER.career.day, kind:'info', done:'info',
        text:ru ? who+' сам позвал напарника: '+c.handle+' ('+org+')'+(c._real ? ' — его настоящий тиммейт' : '')
                : ({fr:()=>(who+' a choisi son coéquipier lui-même : '+c.handle+' ('+org+')'+(c._real ? ' — son vrai coéquipier' : '')), it:()=>(who+' ha scelto da solo il compagno: '+c.handle+' ('+org+')'+(c._real ? ' — il suo vero compagno' : '')), pt:()=>(who+' escolheu o parceiro por conta própria: '+c.handle+' ('+org+')'+(c._real ? ' — seu parceiro de verdade' : '')), de:()=>(who+' hat sich seinen Mitspieler selbst ausgesucht: '+c.handle+' ('+org+')'+(c._real ? ' — sein echter Mitspieler' : '')), es:()=>(who+' eligió a su compañero por su cuenta: '+c.handle+' ('+org+')'+(c._real ? ' — su compañero de verdad' : ''))}[LANG]||(()=>(who+' picked a teammate himself: '+c.handle+' ('+org+')'+(c._real ? ' — his real teammate' : ''))))()});
      n++;
    }
  });
  if(n) mgrSave();
  return n;
}
/* Плохие вечера — игрок сам меняет напарника (его слово 8.10: «если результаты не очень, он может сменить тиммейта, мы не
   влияем»). Три вечера подряд в нижней половине — гость уходит, игрок зовёт следующего (ушедших не зовёт до конца сезона).
   Свои игроки клуба остаются в том составе, что собрал менеджер. */
const MGR_GUEST_BAD=3;
function mgrGuestNight(row){
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  (row.teams||[]).forEach(rt=>{
    const t=MGR.teams.find(x=>x.id===rt.id); if(!t || !(t.guests||[]).length || !rt.of) return;
    t.gbad=rt.place>rt.of*0.5 ? (t.gbad||0)+1 : 0;
    if(t.gbad<MGR_GUEST_BAD) return;
    t.gbad=0;
    const gone=t.guests.slice();
    t.gdrop=(t.gdrop||[]).concat(gone.map(hKey));
    t.guests=[];
    mgrGuestAuto();
    const now=(t.guests||[]).join(', ')||'-', who=t.cards[0]||'';
    MGR.inbox=MGR.inbox||[];
    MGR.inbox.unshift({id:'gs'+row.day+'_'+t.id, day:row.day, kind:'info', done:'info',
      text:ru ? who+' меняет напарника после трёх слабых вечеров: '+gone.join(', ')+' → '+now : ({fr:()=>(who+' change de coéquipier après trois mauvaises soirées : '+gone.join(', ')+' → '+now), it:()=>(who+' cambia compagno dopo tre serate deboli: '+gone.join(', ')+' → '+now), pt:()=>(who+' troca de parceiro após três noites fracas: '+gone.join(', ')+' → '+now), de:()=>(who+' wechselt den Mitspieler nach drei schwachen Abenden: '+gone.join(', ')+' → '+now), es:()=>(who+' cambia de compañero tras tres noches flojas: '+gone.join(', ')+' → '+now)}[LANG]||(()=>(who+' changes teammate after three weak nights: '+gone.join(', ')+' → '+now)))()});
  });
}
function mgrEvents(){
  const cr=CAREER.career, from=cr.day, to=ccYearTo();
  // Формат сезона — всегда: неполный состав не отменяет турниры (раньше убрал игрока — «сезон закончен»).
  const sizes=new Set(MGR.teams.map(mgrTeamSize).concat([careerSquadSize()]));
  if(MGR.teams.some(t=>(t.cards||[]).length)) sizes.add(1);   // соло — каждый игрок клуба
  const fm={solo:1, duo:2, trio:3, squad:4};
  // Календарь капов года — тот же, что у карьеры (ccVictoryList: база года + архив Tracker + плейсмент-капы).
  let all=[]; try{ all=(ccVictoryList()||[]).concat(mgrFncsDays(), mgrSoloWorldDays()); }catch(e){ all=[]; }
  return all.filter(ev=>ev && ev.day>=from && ev.day<=to && !ev.invite && !ev.zb && !ev.ewc24 && !ev.reshuffle &&
    !/Console|Playstation|PlayStation|Mobile|Platform|PC\b|Xbox|Switch|Influencer/i.test(ev.id+' '+(ev.name||'')) &&
    fm[ev.mode] && sizes.has(fm[ev.mode]) && ev.kind!=='fncs' && ev.kind!=='fncsSolo' && (MGR.skipped||[]).indexOf(ev.id+'|'+ev.day)<0)
    .map(ev=>Object.assign({}, ev, {name:mgrEvName(ev)}))
    .concat(mgrEwcEvents(all, from, to))
    .concat(mgrCarEvents(from, to))
    .sort((a,b)=>a.day<b.day ? -1 : a.day>b.day ? 1 : 0);
}
/* EWC 2024 клубами (Esports World Cup — клубный зачёт): основное событие года (ev.ewc24===true, не отборы).
   Клуб выставляет четвёрку сильнейших; слот — свой, если клуб среди 16, иначе слот своего региона, если
   четвёрка сильнее его хозяина. Группы и плей-офф — движком EWC карьеры (ewc24Group/ewc24Play). */
function mgrEwcEvents(all, from, to){
  if(typeof EWC24==='undefined' || mgrAll().length<4) return [];
  return (all||[]).filter(ev=>ev && ev.ewc24===true && ev.day>=from && ev.day<=to && (MGR.skipped||[]).indexOf(ev.id+'|'+ev.day)<0)
    .map(ev=>({day:ev.day, kind:'ewc', id:ev.id, name:'Esports World Cup 2024', mode:'squad'}));
}
async function mgrPlayEwc(ev){
  const T=mgrT(), T2=mgrT2(), T3=mgrT(), L0=L();
  await mgrWorldCatchUpLive(ev.day);
  mgrAdvanceTo(ev.day);
  const best=mgrAll().map(mgrCard).filter(Boolean).sort((a,b)=>(ccCardOvr(b)||0)-(ccCardOvr(a)||0)).slice(0, 4);
  const skip=msg=>{ mgrToast(msg); MGR.skipped=(MGR.skipped||[]).concat([ev.id+'|'+ev.day]); mgrSave(); mgrOpenHub(); };
  if(best.length<4) return skip(T3.ewcNeed4);
  const you={squad:best.map(c=>Object.assign({}, c, {_ovr:ccCardOvr(c)||c.rating})), label:MGR.club.name, isYou:true};
  you.name=you.squad.map(c=>c.handle).join(' & '); you.pow=ewc24Pow(you.squad);
  const regKey={EU:'EU', NAC:'NAC', BR:'BR/LATAM', OCE:'OCE', ASIA:'ASIA (JP)', ME:'ME'}[MGR.region]||MGR.region;
  let slot=EWC24.teams.findIndex(t=>t.n.toLowerCase()===String(MGR.club.name).toLowerCase());
  if(slot<0){
    const c=EWC24.teams.map((t,i)=>({i, pow:ewc24Pow(ewc24Team(t, you, t.r).squad)})).filter(x=>EWC24.teams[x.i].r===regKey).sort((a,b)=>a.pow-b.pow);
    if(c.length && you.pow>=c[0].pow) slot=c[0].i;
  }
  if(slot<0) return skip(T3.ewcNoSlot);
  const teams=EWC24.teams.map((t,i)=>{ if(i===slot){ you.g=t.g; return you; } const x=ewc24Team(t, you, t.r); x.g=t.g; return x; });
  const rng=careerRng(ccHashStr('mgrewc|'+MGR.club.name+'|'+ev.day));
  if(typeof EWC24_LIVE_BIG!=='undefined') EWC24_LIVE_BIG=true;
  const card=ewc24Begin();
  card(L0.ewc24Title||ev.name, '<div class="stage-detail">'+esc(T3.ewcIn(EWC24.teams[slot].n))+'</div>'+ewc24RosterLine(you));
  const gRes={};
  for(const g of ['A','B','C','D']){
    const r=await ewc24Group(teams.filter(t=>t.g===g), rng); gRes[g]=r;
    if(r.order.indexOf(you)>=0) card((L0.ewc24Group ? L0.ewc24Group(g) : 'Group '+g), r.series.map(ewc24SeriesHTML).join('')+'<div class="ewc-table">'+r.order.map((t,i)=>'<div class="'+(t===you?'you':'')+'"><i>'+(i+1)+'</i>'+ewc24Nm(t)+'</div>').join('')+'</div>');
  }
  const g1=g=>gRes[g].order[0], g2=g=>gRes[g].order[1];
  const qf=[];
  for(const [x, y] of [['A','B'], ['D','C'], ['B','A'], ['C','D']]) qf.push(await ewc24Play(g1(x), g2(y), 7, rng, null, 'qf'));
  const sf=[await ewc24Play(qf[0].win, qf[1].win, 7, rng, null, 'sf'), await ewc24Play(qf[2].win, qf[3].win, 7, rng, null, 'sf')];
  const fin=await ewc24Play(sf[0].win, sf[1].win, 7, rng, null, 'final');
  if(qf.some(x=>x.A===you||x.B===you)) card(L0.ewc24Playoffs||'Playoffs', [qf, sf, [fin]].map(list=>list.map(ewc24SeriesHTML).join('')).join(''));
  // Место клуба: 1–2 финал, 3–4 полуфинал, 5–8 четвертьфинал, 9–12 третьи в группах, 13–16 четвёртые.
  let place=16;
  if(fin.win===you) place=1; else if(fin.lose===you) place=2;
  else if(sf.some(x=>x.lose===you)) place=3;
  else if(qf.some(x=>x.lose===you)) place=5;
  else { const g=you.g, o=gRes[g].order.indexOf(you); place=o===2 ? 9 : 13; }
  const prize=ewc24Pay(place), clubGot=Math.round(prize*0.5);   // EWC платит клубам: половина — клубу
  removeSkipButton();
  const row={day:ev.day, kind:'night', name:ev.name, ewc:true, teams:[{id:(MGR.teams[0]||{}).id, name:MGR.club.name+' ('+you.squad.map(c=>c.handle).join(', ')+')', place, of:16, pts:0, elims:0, wins:0, prize}]};
  mgrAfterResults(ev, row, clubGot);
  mgrReportBox(ev.name, row.teams, clubGot, esc(T3.ewcPlace(place)));
  CAREER_RUN=false;
  mgrSave();
}
/* Настоящее имя капа — первым (его вопрос 9.10: «кап называется solo victory, хотя в те сезоны этого не было»):
   Victory Cups у Epic с апреля 2023-го, до того Solo Cash Cup, Daily Trios Cup и т. п. Слово режима — только у записи без имени. */
function mgrEvName(ev){ if(ev.kind==='fncs') return ev.name; if(ev.lan) return ev.lan; if(ev.name) return ev.name+(ev.n ? ' '+ev.n : ''); { const byMode={solo:'calVictorySolo', duo:'calVictoryDuo', trio:'calVictoryTrio'}[ev.mode]; if(byMode && L()[byMode]) return L()[byMode]; } try{ if(typeof ccVictoryCupName==='function'){ const n=ccVictoryCupName(ev); if(n) return String(n).replace(/<[^>]+>/g, ''); } }catch(e){} return ev.name||ev.title||ev.label||ev.id; }
// Призовые команды за место: таблица Epic (payT) — на игрока × размер; иначе выплата карьеры на состав сезона, приведённая к своему размеру.
function mgrPrize(ev, place, size){
  if(ev.payT) return ccPay24(ev.payT, place)*size;
  try{ const per=ccVictoryPayOf(ev, place)/Math.max(1, careerSquadSize()); return Math.round(per*size); }catch(e){ return 0; }
}
// Спонсоры: настоящие орги живут не с призовых, а с контрактов. Уровень клуба — средний рейтинг состава при входе.
/* НАСТОЯЩИЕ СПОНСОРЫ, НЕСКОЛЬКО СЛОТОВ (его слова 8.10: «может настоящих спонсоров добавить с логотипами, и их же
   несколько может быть, и чем больше фоловеров, тем больше спонсоров» → выбрал вариант «настоящие названия и логотипы»).
   Бренды — те, что спонсируют киберспорт; букмекеров и крипты нет. Логотипы — из инфобоксов их статей в Википедии
   (photos/sp_*.png, 8.10.2026). Слоты — по подписчикам клуба (mgrFans): 1 / 2 от 50 тыс. / 3 от 200 тыс. / 4 от 500 тыс. /
   5 от 1 млн. Уровень бренда открывается аудиторией: средние — от 100 тыс., топ — от 500 тыс. Каждый платит в месяц долю
   базы спонсора клуба (mgrSponsorBase: уровень, репутация, аудитория, SMM): начальный 35%, средний 60%, топ 100%, ±10% у
   бренда. Всё это — оценка режима. Старый одиночный контракт (MGR.deal) в старых сейвах продолжает платить. */
/* ПОРОГ У КАЖДОГО БРЕНДА (его слово 8.10: «спонсоры от 100к только, хотя пишет, что открывается от 50, но ни одного
   спонсора от 50к нет»). Было три уровня: начальные с 0, средние сразу со 100 тыс., топ с 500 тыс. — второй слот (50 тыс.)
   стоял пустым. Теперь у каждого свой порог подписчиков клуба, ступенька каждые ~1,3–1,5 раза; уровень доли (35/60/100%)
   — от порога. Пороги — оценка режима. */
const MGR_SP_BRANDS=[
  {id:'gfuel',name:'G FUEL',need:0},{id:'prime',name:'PRIME',need:10000},{id:'secretlab',name:'Secretlab',need:25000},
  {id:'steelseries',name:'SteelSeries',need:50000},{id:'logitech',name:'Logitech G',need:50000},{id:'corsair',name:'Corsair',need:75000},
  {id:'hyperx',name:'OMEN',need:100000},{id:'razer',name:'Razer',need:100000},{id:'vodafone',name:'Vodafone',need:150000},
  {id:'kitkat',name:'KitKat',need:150000},{id:'amd',name:'AMD',need:200000},{id:'alienware',name:'Alienware',need:250000},
  {id:'monster',name:'Monster Energy',need:300000},{id:'lenovo',name:'Lenovo Legion',need:350000},{id:'intel',name:'Intel',need:400000},{id:'nike',name:'Nike',need:400000},
  {id:'samsung',name:'Samsung',need:500000},{id:'redbull',name:'Red Bull',need:500000},{id:'nvidia',name:'NVIDIA',need:600000},
  {id:'dhl',name:'DHL',need:700000},{id:'mastercard',name:'Mastercard',need:800000},{id:'cocacola',name:'Coca-Cola',need:900000},
  {id:'bmw',name:'BMW',need:1000000},{id:'mercedes',name:'Mercedes-Benz',need:1200000}];
MGR_SP_BRANDS.forEach(b=>{ b.tier=b.need<50000 ? 1 : b.need<400000 ? 2 : 3; });
const MGR_SP_SHARE={1:0.35, 2:0.6, 3:1.0};
function mgrSpLogo(b){ return 'photos/sp_'+b.id+'.png'; }
function mgrSpSlots(){ const f=typeof mgrFans==='function' ? mgrFans() : 0; return f>=1e6 ? 5 : f>=5e5 ? 4 : f>=2e5 ? 3 : f>=5e4 ? 2 : 1; }
function mgrSpNextSlotAt(){ const f=typeof mgrFans==='function' ? mgrFans() : 0; return [5e4,2e5,5e5,1e6].find(x=>x>f)||null; }
function mgrSpSigned(){ return (MGR.sponsors||[]).filter(x=>MGR_SP_BRANDS.some(b=>b.id===x.id)); }
function mgrSpOffer(b){
  const v=0.9+((ccHashStr('sp|'+b.id+'|'+(MGR.club && MGR.club.name)+'|'+MGR.year)%21)/100);
  return Math.round(mgrSponsorBase()*MGR_SP_SHARE[b.tier]*v/100)*100;
}
function mgrSpOpen(b){ return (typeof mgrFans==='function' ? mgrFans() : 0)>=(b.need||0); }
function mgrSpSign(id){
  const b=MGR_SP_BRANDS.find(x=>x.id===id); if(!b || !mgrSpOpen(b)) return false;
  if(mgrSpSigned().some(x=>x.id===id) || mgrSpSigned().length>=mgrSpSlots()) return false;
  MGR.sponsors=mgrSpSigned().concat([{id, monthly:mgrSpOffer(b), since:CAREER.career.day}]);
  MGR.inbox=MGR.inbox||[]; const ru=(typeof LANG!=='undefined' && LANG==='ru');
  MGR.inbox.unshift({id:'sp'+id+CAREER.career.day, day:CAREER.career.day, kind:'info', done:'info', sp:id,
    text:(ru ? b.name+' — новый спонсор клуба: ' : ({fr:()=>(b.name+' est le nouveau sponsor du club : '), it:()=>(b.name+' è il nuovo sponsor del club: '), pt:()=>(b.name+' é o novo patrocinador do clube: '), de:()=>(b.name+' ist der neue Sponsor des Clubs: '), es:()=>(b.name+' es el nuevo patrocinador del club: ')}[LANG]||(()=>(b.name+' is the club\'s new sponsor: ')))())+mgrMoney(MGR.sponsors.slice(-1)[0].monthly)+(ru ? ' в месяц' : ({fr:()=>(' par mois'), it:()=>(' al mese'), pt:()=>(' por mês'), de:()=>(' pro Monat'), es:()=>(' al mes')}[LANG]||(()=>(' a month')))())});
  mgrSave(); mgrRenderHub('sponsors'); return true;
}
function mgrSpDrop(id){ MGR.sponsors=mgrSpSigned().filter(x=>x.id!==id); mgrSave(); mgrRenderHub('sponsors'); }
function mgrSponsorsBrandsHTML(){
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  const T=ru ? {slots:'Спонсоры клуба', free:'Свободный слот', lock:n=>'Откроется с '+n+' подписчиков', offers:'Предложения брендов', sign:'Подписать', drop:'Расторгнуть',
                 mo:'в месяц', tier:{1:'начальный',2:'средний',3:'топ'}, need:n=>'нужно '+n+' подписчиков', full:'Все слоты заняты'}
             : ({fr:()=>({slots:'Sponsors du club', free:'Emplacement libre', lock:n=>'Se débloque à '+n+' followers', offers:'Offres de marques', sign:'Signer', drop:'Rompre le contrat',
                 mo:'par mois', tier:{1:'débutant',2:'moyen',3:'top'}, need:n=>'demande '+n+' followers', full:'Tous les emplacements sont pris'}), it:()=>({slots:'Sponsor del club', free:'Slot libero', lock:n=>'Si sblocca a '+n+' follower', offers:'Offerte dei brand', sign:'Firma', drop:'Termina accordo',
                 mo:'al mese', tier:{1:'base',2:'medio',3:'top'}, need:n=>'richiede '+n+' follower', full:'Tutti gli slot occupati'}), pt:()=>({slots:'Patrocinadores do clube', free:'Vaga livre', lock:n=>'Libera com '+n+' seguidores', offers:'Ofertas de marcas', sign:'Assinar', drop:'Encerrar contrato',
                 mo:'por mês', tier:{1:'iniciante',2:'médio',3:'top'}, need:n=>'exige '+n+' seguidores', full:'Todas as vagas ocupadas'}), de:()=>({slots:'Club-Sponsoren', free:'Freier Slot', lock:n=>'Ab '+n+' Followern freigeschaltet', offers:'Angebote von Marken', sign:'Unterschreiben', drop:'Vertrag beenden',
                 mo:'pro Monat', tier:{1:'Einsteiger',2:'Mittel',3:'Top'}, need:n=>'braucht '+n+' Follower', full:'Alle Slots belegt'}), es:()=>({slots:'Patrocinadores del club', free:'Espacio libre', lock:n=>'Se desbloquea con '+n+' seguidores', offers:'Ofertas de marcas', sign:'Firmar', drop:'Terminar contrato',
                 mo:'al mes', tier:{1:'básico',2:'medio',3:'top'}, need:n=>'requiere '+n+' seguidores', full:'Todos los espacios ocupados'})}[LANG]||(()=>({slots:'Club sponsors', free:'Free slot', lock:n=>'Unlocks at '+n+' followers', offers:'Brand offers', sign:'Sign', drop:'End deal',
                 mo:'a month', tier:{1:'entry',2:'mid',3:'top'}, need:n=>'needs '+n+' followers', full:'All slots taken'})))();
  const signed=mgrSpSigned(), slots=mgrSpSlots(), nextAt=mgrSpNextSlotAt();
  const logo=b=>'<span class="mg-sp-logo"><img src="'+mgrSpLogo(b)+'" alt="'+esc(b.name)+'" loading="lazy" onerror="this.replaceWith(document.createTextNode(\''+esc(b.name)+'\'))"></span>';
  let cells='';
  for(let i=0;i<5;i++){
    const x=signed[i], b=x && MGR_SP_BRANDS.find(y=>y.id===x.id);
    if(b) cells+='<div class="mg-sp-slot on">'+logo(b)+'<b>'+esc(b.name)+'</b><small>'+mgrMoney(x.monthly)+' '+esc(T.mo)+'</small><button class="cc-staff-end" onclick="mgrSpDrop(\''+b.id+'\')">'+esc(T.drop)+'</button></div>';
    else if(i<slots) cells+='<div class="mg-sp-slot mg-sp-free" onclick="mgrSpPickOpen()"><span class="cc-staff-plus">＋</span><small>'+esc(T.free)+'</small></div>';
    else cells+='<div class="mg-sp-slot lock"><span class="mg-sp-lock">🔒</span><small>'+esc(T.lock(ccFollowers([5e4,2e5,5e5,1e6][i-1]||0)))+'</small></div>';
  }
  const full=signed.length>=slots;
  const left=MGR_SP_BRANDS.filter(b=>!signed.some(x=>x.id===b.id));
  const offers=left.filter(mgrSpOpen).sort((a,b)=>b.need-a.need).concat(left.filter(b=>!mgrSpOpen(b)).sort((a,b)=>a.need-b.need)).map(b=>{
    const open=mgrSpOpen(b);
    return '<div class="mg-sp-offer'+(open ? '' : ' lock')+'">'+logo(b)+'<span class="mg-sp-oin"><b>'+esc(b.name)+'</b><em class="mg-sp-pay">'+mgrMoney(mgrSpOffer(b))+'</em><small>'+esc(T.tier[b.tier])+'</small></span>'+
      (open ? '<button class="ch-sign"'+(full ? ' disabled title="'+esc(T.full)+'"' : '')+' onclick="mgrSheetClose();mgrSpSign(\''+b.id+'\')">'+esc(T.sign)+'</button>'
            : '<small class="mg-sp-need">'+esc(T.need(ccFollowers(b.need||0)))+'</small>')+'</div>'; }).join('');
  MGR_SP_OFFERS_HTML='<div class="ch-tile mgs-in mgs-wide"><h4>'+esc(T.offers)+' · $ '+esc(T.mo)+'</h4><button class="mgs-x" onclick="mgrSheetClose()">✕</button><div class="mg-sp-offers">'+offers+'</div></div>';
  /* Бренды — только по клику на свободный слот (его слово 8.10: «и бренды тоже можно убрать и показывать, только когда
     кликаешь на квадратик»). */
  return '<div class="ch-tile"><h4>'+esc(T.slots)+' · '+signed.length+'/'+slots+'</h4><div class="mg-sp-slots">'+cells+'</div></div>';
}
let MGR_SP_OFFERS_HTML='';
function mgrSpPickOpen(){ mgrSponsorsBrandsHTML(); const el=document.getElementById('mgSheet'); if(!el) return; el.innerHTML=MGR_SP_OFFERS_HTML; el.hidden=false; }
function mgrSponsor(){
  const brands=mgrSpSigned().reduce((sum,x)=>sum+(x.monthly||0), 0);
  const legacy=(MGR.deal && MGR.deal.year===MGR.year) ? Math.round(mgrSponsorBase()*mgrDealMul()/100)*100 : 0;
  return brands || legacy ? brands+legacy : 0;
}
function mgrSponsorBase(){ const base=Math.max(3000, Math.max(0, (MGR.club.avg||70)-60)*600); const rep=(MGR.club.rep!=null ? MGR.club.rep : 50); return Math.round(base*mgrFansMul()*(0.8+rep/250)*(1+0.08*mgrStaff('smm'))*mgrDiff().sp/100)*100; }
function mgrPayMonths(toDay){
  const c=MGR.club, cards=mgrAllAcad().concat(MGR.loanOut||[]);
  let m=c.paidMonth||toDay.slice(0, 7), paid=0;
  while(m<toDay.slice(0, 7)){
    const wage=cards.reduce((s,h)=>s+mgrWage(h), 0);
    // Бюджет организации на дивизион Fortnite (8.10): зарплаты в оргах платит организация, а не призовые. Совет переводит
    // 1/12 годового оборота клуба (MGR.club.turnover — его же бюджетная модель, mgrClubBudget) каждый месяц.
    const budget=Math.round((c.turnover||0)/12);
    try{ mgrMobTick(); }catch(e){}
    c.cash+=budget+mgrSponsor()-wage-mgrStaffWage()-mgrFacUpkeep()+mgrContentMonth()-mgrMobWageNow(); paid+=wage+mgrStaffWage()+mgrFacUpkeep(); c.budgetGot=(c.budgetGot||0)+budget;
    if(MGR.deal && MGR.deal.year===MGR.year) MGR.deal.paid=(MGR.deal.paid||0)+mgrSponsor();
    try{ mgrDevelop(m); }catch(e){}
    try{ mgrYouthMonth(m); }catch(e){ console.error('mgrYouthMonth', e); }
    try{ mgrAwardsMonth(m); }catch(e){ console.error('mgrAwardsMonth', e); }
    try{ mgrAgeMonth(m); }catch(e){ console.error('mgrAgeMonth', e); }
    try{ mgrCreatorsMonth(m); }catch(e){ console.error('mgrCreatorsMonth', e); }
    try{ mgrAcadCupMonth(m); }catch(e){ console.error('mgrAcadCupMonth', e); }
    try{ mgrRivalMonth(m); mgrJobMonth(m); }catch(e){}
    try{ mgrMeMonth(m); }catch(e){ console.error('mgrMeMonth', e); }
    try{ mgrMonth24(m); }catch(e){ console.error('mgrMonth24', e); }
    try{ mgrStreamAskMonth(m); }catch(e){ console.error('mgrStreamAskMonth', e); }
    /* Долг (его слово 8.10: «если в карьере −500к, то завершается карьера — это слишком большой минус»): было −8 доверия
       за любой месяц в минусе — к −500 тыс. совет увольнял. Теперь −1…−4 по размеру долга против оборота клуба, первый
       месяц в минусе — только письмо, в плюсе доверие возвращается +2 до 60. Оценка режима. */
    if(c.cash<0){ const turn=Math.max(50000, c.turnover||100000), debt=-c.cash;
      MGR.debtMonths=(MGR.debtMonths||0)+1;
      if(MGR.debtMonths>1) mgrConfAdd(-Math.max(1, Math.min(4, Math.round(debt/turn*2))));
      if(MGR.debtMonths===1){ const ru=(typeof LANG!=='undefined' && LANG==='ru'); MGR.inbox=MGR.inbox||[];
        MGR.inbox.unshift({id:'debt'+m, day:CAREER.career.day, kind:'info', done:'info', text:ru ? 'Совет: касса в минусе ('+mgrMoney(c.cash)+'). Продай кого-нибудь или выиграй — долгий минус бьёт по доверию' : ({fr:()=>('Direction : le club est dans le rouge ('+mgrMoney(c.cash)+'). Vends ou gagne — une longue dette coûte la confiance'), it:()=>('Dirigenza: il club è in rosso ('+mgrMoney(c.cash)+'). Vendi o vinci — un debito lungo costa fiducia'), pt:()=>('Diretoria: o clube está no vermelho ('+mgrMoney(c.cash)+'). Venda ou vença — dívida longa custa confiança'), de:()=>('Vorstand: Der Club ist im Minus ('+mgrMoney(c.cash)+'). Verkaufe oder gewinne — lange Schulden kosten Vertrauen'), es:()=>('Directiva: el club está en números rojos ('+mgrMoney(c.cash)+'). Vende o gana — una deuda larga cuesta confianza')}[LANG]||(()=>('Board: the club is in the red ('+mgrMoney(c.cash)+'). Sell or win — a long debt costs confidence')))()}); } }
    // Касса в плюсе: +2 до 60; а если и зарплаты в потолке — до 80 (16.10, скрин 11: экономный клуб совет тоже ценит).
    else { MGR.debtMonths=0; if(mgrConf()<(mgrWageBill()<=(c.wageCap||Infinity) ? 80 : 60)) mgrConfAdd(2); }
    const [y, mo]=m.split('-').map(Number); m=(mo===12 ? (y+1)+'-01' : y+'-'+String(mo+1).padStart(2, '0'));
  }
  c.paidMonth=m;
  if(paid) MGR.log.unshift({day:toDay, kind:'wage', sum:paid});
}

/* ---- Хаб клуба — разметка и поведение хаба карьеры ------------------------------
   Его слово 7.10: «дизайн подкрутить как в карьере за игрока, чтоб привычный интерфейс был».
   Шапка (герб, строка клуба, рейтинг первой команды, полоски доверия совета и морали, касса),
   шесть вкладок .ch-tab, тело #mgBody. Ошибка одной вкладки — красная плашка с кнопкой на Центр,
   как в careerRenderHub, а не мёртвый экран; прокрутка той же вкладки сохраняется. */
/* Стили хаба карьеры — около 650 правил вида «#screen-career-hub .x» (тёмные плитки, полоса недели,
   цели, кнопки). Экран менеджера получает их копией с «#screen-manager» один раз за страницу —
   тогда интерфейс один и тот же, а правка стиля карьеры сама доезжает до менеджера. */
let MGR_CSS_DONE=false;
const MGR_TAB_ICON={squad:'me', transfers:'shop', inbox:'social', tables:'table'};
function mgrSplitSel(sel){
  const out=[]; let d=0, cur='';
  for(const ch of String(sel)){ if(ch==='(') d++; else if(ch===')') d=Math.max(0, d-1);
    if(ch===',' && d===0){ out.push(cur); cur=''; } else cur+=ch; }
  out.push(cur); return out;
}
function mgrCloneHubCss(){
  if(MGR_CSS_DONE) return; MGR_CSS_DONE=true;
  const out=[];
  const walk=(rules, wrap)=>{ for(const r of rules){
    if(r.cssRules && r.media){ walk(r.cssRules, '@media '+r.media.mediaText); continue; }
    if(r.cssRules && r.conditionText!=null && !r.selectorText){ walk(r.cssRules, '@supports '+r.conditionText); continue; }
    const sel=r.selectorText; if(!sel || sel.indexOf('#screen-career-hub')<0) continue;
    // Запятые внутри :is(…)/:not(…) — не граница селектора: простое split(',') рвало «:is(.cc-fn-shop, …)» пополам, и браузер
    // выбрасывал всё после этого правила, вместе с иконками вкладок (сторож mgr-hub, 20.10).
    let parts=mgrSplitSel(sel).map(s=>s.trim()).filter(s=>s.indexOf('#screen-career-hub')>=0).map(s=>s.split('#screen-career-hub').join('#screen-manager'));
    // Иконки вкладок: у менеджера свои ключи — берут значок близкой вкладки карьеры.
    parts=parts.concat(parts.flatMap(s=>Object.keys(MGR_TAB_ICON).filter(k=>s.indexOf('[data-tab="'+MGR_TAB_ICON[k]+'"]')>=0)
      .map(k=>s.split('[data-tab="'+MGR_TAB_ICON[k]+'"]').join('[data-tab="'+k+'"]'))));
    if(!parts.length) continue;
    const txt=parts.join(',')+'{'+r.style.cssText+'}';
    out.push(wrap ? wrap+'{'+txt+'}' : txt);
  } };
  for(const sh of document.styleSheets){ try{ walk(sh.cssRules, ''); }catch(e){} }
  const st=document.createElement('style'); st.id='mgrHubCss'; st.textContent=out.join('\n');
  document.head.appendChild(st);
}
/* 22.11 вкладки как в карьере: шесть основных; входящие и Discord клуба - справа, спонсоры - подвкладкой «Клуба». */
const MGR_TABS_MAIN=['centre','squad','transfers','club','calendar','tables'], MGR_TABS_SIDE=['inbox','discord'];
const MGR_TABS=MGR_TABS_MAIN.concat(MGR_TABS_SIDE);
let MGR_SUB={transfers:'market', club:'train', tables:'stats', inbox:'mail', discord:'general'};
let MGR_DREW=null;
function mgrGrade(c){ return c>=85 ? 'A' : c>=70 ? 'B' : c>=55 ? 'C' : c>=40 ? 'D' : c>=25 ? 'E' : 'F'; }
function mgrTeamAvg(){
  const t=(MGR.teams[0]||{cards:[]}).cards;
  return t.length ? Math.round(t.reduce((s,h)=>s+(ccCardOvr(mgrCard(h))||0), 0)/t.length) : 0;
}
function mgrBar(label, mark, v, low){
  const w=Math.max(0, Math.min(100, Math.round(v)));
  return '<div class="ch-en"><em>'+esc(label)+'</em><div class="ch-en-row"><span class="ch-en-mark">'+mark+'</span>'+
    '<span class="ch-en-bar'+(w<low ? ' low' : '')+'"><i style="width:'+w+'%"></i></span><b>'+w+'</b></div></div>';
}
function mgrBudgetMonth(){ return Math.round(((MGR && MGR.club && MGR.club.turnover)||0)/12); }
const MGR_BUDGET_T={ru:'Бюджет организации', en:'Organisation budget', fr:'Budget de l’organisation', it:'Budget dell’organizzazione', pt:'Orçamento da organização', de:'Budget der Organisation', es:'Presupuesto de la organización'};
function mgrNetMonth(){ return mgrBudgetMonth()+mgrSponsor()-mgrWageBill()-(mgrStaffWage()||0)-(mgrFacUpkeep()||0)+(typeof mgrCreatorNet==='function' ? mgrCreatorNet() : 0)+(typeof mgrContentMonth==='function' ? mgrContentMonth() : 0)-(typeof mgrMobWageNow==='function' ? mgrMobWageNow() : 0); }
function mgrHdrHTML(){
  const T=mgrT(), T9=mgrT9(), c=MGR.club, cr=CAREER.career;
  const all=mgrAll();
  const mor=all.length ? (all.reduce((s,h)=>s+mgrMorale(h), 0)/all.length+2)/4*100 : 50;
  const net=mgrNetMonth();
  document.getElementById('mgWho').innerHTML='<span class="ch-face mgh-crest">'+mgrLogo(c.name, true)+'</span>'+
    '<div><div class="ch-name">'+esc(c.name)+'</div><div class="ch-sub">'+
    [String(MGR.year), esc(MGR.region), esc(T.rep)+' '+(c.rep!=null ? c.rep : 50), '👥 '+(c.fansEst ? '≈' : '')+ccNum(mgrFans()), esc(T9.board)+' '+mgrGrade(mgrConf()), esc(ccDayLabel(cr.day))].concat(mgrDiff().id==='easy' ? [] : [esc(mgrDiffName(mgrDiff().id))]).join(' · ')+'</div></div>';
  document.getElementById('mgOvr').innerHTML=mgrTeamAvg()+'<span class="ch-ovr-side"><small>'+esc(T9.teamOvr)+'</small></span>';
  document.getElementById('mgPurseNow').innerHTML=mgrBar(T9.conf, '🏛', mgrConf(), 35)+mgrBar(T9.morale, '🤝', mor, 35);
  document.getElementById('mgPurse').innerHTML='<div class="mgh-money"><em>'+esc(T.cash)+'</em><b>'+mgrMoney(c.cash)+'</b>'+
    '<small class="'+(net<0 ? 'down' : 'up')+'">'+(net<0 ? '−'+mgrMoney(-net) : '+'+mgrMoney(net))+' '+esc(T.month)+'</small></div>';
}
// Тело вкладки. Задачи плана меняют ветки по одной; до них — прежние блоки менеджера.
function mgrTabBody(tab){
  if(tab==='sponsors') return mgrSponsorsTabHTML();
  if(tab==='discord') return mgrDiscordHTML();
  if(tab==='calendar') return mgrCalendarHTML();
  if(tab==='squad') return mgrSquadHTML();
  if(tab==='transfers') return mgrTransfersHTML();
  const T9=mgrT9();
  if(tab==='inbox') return mgrSubTabsHTML('inbox', [['mail', T9.mail], ['feed', T9.feed], ['world', T9.wMedia]])+(MGR_SUB.inbox==='world' ? mgrWorldFeedHTML() : MGR_SUB.inbox==='feed' ? mgrFeedHTML() : '<div class="ch-tile mgi"><h4>'+esc(T9.tabs.inbox)+'</h4>'+mgrInboxHTML()+'</div>');
  if(tab==='club'){ const s=MGR_SUB.club;
    return mgrSubTabsHTML('club', [['train', T9.train], ['sponsors', T9.tabs.sponsors], ['mobile', mgrT22M().tab], ['youth', T9.youth], ['creators', T9.creators], ['base', T9.base], ['press', T9.press]])+
      '<div class="mgk-body">'+(s==='sponsors' ? mgrSponsorsTabHTML() : s==='mobile' ? mgrMobileHTML() : s==='creators' ? mgrCreatorsHTML() : s==='youth' ? mgrYouthHTML() : s==='base' ? mgrFacHTML() : s==='sponsor' ? mgrDealHTML() : s==='press' ? mgrEvFreqHTML() : mgrTrainHTML()+mgrDrillsHTML()+mgrScrimPickHTML()+mgrContentHTML())+'</div>'; }
  if(tab==='tables'){ const s=MGR_SUB.tables;
    return mgrSubTabsHTML('tables', [['stats', T9.stats], ['events', T9.wEvents], ['clubs', T9.wClubs], ['trophies', T9.trophies], ['managers', T9.managers], ['me', mgrT23().me]])+
      '<div class="mgk-body">'+(s==='events' ? mgrWorldEventsHTML() : s==='clubs' ? mgrWorldClubsHTML() : s==='trophies' ? mgrTrophiesHTML()+mgrRecordsHTML() : s==='managers' ? mgrMgrRankHTML()+mgrRivalsHTML() : s==='me' ? mgrMeHTML() : mgrStatsHTML())+'</div>'; }
  return mgrCentreHTML();
}
function mgrRenderHub(tab){
  if(!MGR || !MGR.club){ mgrOpenNew(); return; }
  mgrEnter(); mgrCloneHubCss();
  if(!MGR.contracts){ MGR.contracts={}; mgrAll().forEach(h=>mgrContract(h)); }
  if(!MGR.board) mgrBoardInit();
  try{ mgrBudgetMigrate(); }catch(e){ console.error('mgrBudgetMigrate', e); }
  MGR.inbox=MGR.inbox||[]; MGR.morale=MGR.morale||{};
  try{ mgrTick23(); }catch(e){ console.error('mgrTick23', e); }
  try{ mgrBenchDissolve(); }catch(e){ console.error('mgrBenchDissolve', e); }
  if(tab==='sponsors'){ MGR_SUB.club='sponsors'; tab='club'; }
  MGR_TAB=MGR_TABS.indexOf(tab)>=0 ? tab : (MGR_TABS.indexOf(MGR_TAB)>=0 ? MGR_TAB : 'centre');
  const body=document.getElementById('mgBody');
  const keep=(MGR_DREW===MGR_TAB) ? [body.scrollTop, window.scrollY] : null;
  document.getElementById('mgTop').hidden=false;
  const tabs=document.getElementById('mgTabs'); tabs.hidden=false;
  const T9=mgrT9(), unread=MGR.inbox.filter(m=>!m.done).length;
  const tabBtn=k=>'<button class="ch-tab'+(MGR_TAB===k ? ' on' : '')+'" data-tab="'+k+'" onclick="mgrRenderHub(\''+k+'\')">'+
    esc(k==='discord' ? mgrT22().discord : T9.tabs[k])+(k==='inbox' && unread ? '<i class="ch-dot on"></i>' : '')+'</button>';
  tabs.innerHTML=MGR_TABS_MAIN.map(tabBtn).join('')+'<span class="mg22-gap"></span>'+MGR_TABS_SIDE.map(tabBtn).join('');
  // Панель на телефоне листается: активная вкладка должна быть в кадре.
  { const on=tabs.querySelector('.ch-tab.on'); if(on && tabs.scrollWidth>tabs.clientWidth) tabs.scrollLeft=Math.max(0, on.offsetLeft-(tabs.clientWidth-on.offsetWidth)/2); }
  try{ mgrHdrHTML(); body.innerHTML=mgrTabBody(MGR_TAB); }
  catch(e){
    console.error('mgrRenderHub сломался на вкладке '+MGR_TAB+':', e);
    body.innerHTML='<div class="cc-ffo-err"><b>'+esc(L().ccHubBroke)+'</b><span>'+esc(String((e && e.message) || e))+'</span>'+
      '<span class="cc-ffo-build">'+esc('FNCS Draft '+(typeof CC_BUILD!=='undefined' ? CC_BUILD : '?')+' · manager · '+MGR_TAB)+'</span></div>'+
      '<button class="ch-play" onclick="mgrRenderHub(\'centre\')">'+esc(L().ccHubBackCentre)+'</button>';
  }
  const T=mgrT();
  document.getElementById('mgFoot').innerHTML='<button class="cc-back" onclick="mgrHome()">'+esc(T.home)+'</button>'+
    '<button class="cc-back" onclick="mgrToSlots()">'+esc(mgrSlotT().slots)+'</button>'+
    '<button class="cc-back" onclick="mgrNewClubAsk()">'+esc(T.newClub)+'</button>';
  MGR_DREW=MGR_TAB;
  show('screen-manager');
  if(keep){ try{ body.scrollTop=keep[0]; window.scrollTo(0, keep[1]); }catch(e){} }
}
// Вход в хаб. Старые ключи вкладок (из сейва и прежних кнопок) ведут в новые.
function mgrOpenHub(){
  if(!MGR || !MGR.club){ mgrOpenNew(); return; }
  try{ const own=new Set(mgrOwned().map(hKey)); MGR.teams.forEach(t=>{ if(t.guests) t.guests=t.guests.filter(g=>!own.has(hKey(g))); }); }catch(e){}
  // Состав без своих игроков распускается: гостей звал наш игрок, без него они не наши (баг 30.11, br1tar).
  try{ MGR.teams=MGR.teams.filter(t=>t.cards && t.cards.length); }catch(e){}
  try{ mgrGuestAuto(); }catch(e){ console.error('mgrGuestAuto', e); }
  try{ mgrProAmTick(); }catch(e){ console.error('mgrProAmTick', e); }
  const legacy={club:'centre', market:'transfers', train:'club', stats:'tables'};
  mgrRenderHub(legacy[MGR_TAB]||MGR_TAB);
}
/* ЦЕНТР — как «Центр» карьеры: полоса недели, ближайший турнир с жёлтой кнопкой, цели совета
   (плитка «Цели» карьеры), развитие состава (плитка «Развитие»), новости клуба. */
/* ЦЕНТР КАК В FIFA (его слово 8.10 со скрином главной карьеры FIFA 21: «может что-то такое, только в нашем стиле»).
   Плитки одной сеткой: «Играть» (жёлтая, слева сверху) — дата, турнир, наш герб против иконки капа, составы;
   «Новости» (большая, справа) — портрет игрока из медиа мира на арте сезона, строка новости и точки-листалка;
   «Уведомления» — непрочитанные письма; «Таблица» — рейтинг клубов сезона (призовые), наша строка подсвечена;
   «Расписание на неделю» — ближайшие капы с «смотреть / симулировать», перемотка; «Развитие» — рейтинг и усталость. */
let MGR_NEWS_I=0, MGR_NEWS_TIMER=null, MGR_TBL_SEED=null;
function mgrNewsSlides(){
  const out=[];
  // Свежий вечер клуба — первой новостью.
  const last=(MGR.log||[]).find(r=>r.kind==='night');
  if(last && ccDaysBetween(last.day, CAREER.career.day)<=7){ const best=(last.teams||[]).slice().sort((a,b)=>a.place-b.place)[0]; let ph=null;
    try{ const h=best && Object.keys(best.kills||{}).sort((a,b)=>(best.kills[b]||0)-(best.kills[a]||0))[0]; const cd=h ? mgrCard(h) : null; ph=cd ? photoURL(cd) : null; }catch(e){}
    out.push({img:ph, who:MGR.club.name, text:last.name+' — '+(last.teams||[]).map(t=>'#'+t.place).join(', '), day:last.day}); }
  (MGR.wfeed||[]).filter(p=>p.kind==='p' && p.photo).slice(0, 3).forEach(p=>out.push({img:p.photo, who:p.by, org:p.org, text:p.text, day:p.day}));
  (MGR.wfeed||[]).filter(p=>p.kind!=='p').slice(0, 2).forEach(p=>out.push({img:null, who:'FNCS Insider', text:p.text, day:p.day}));
  (MGR.inbox||[]).slice(0, 2).forEach(m=>out.push({img:null, who:MGR.club.name, text:m.text, day:m.day}));
  return out.slice(0, 5);
}
function mgrNewsGo(i){
  const box=document.querySelector('#mgBody .mfc-news'); if(!box) return;
  const sl=box.querySelectorAll('.mfc-slide'), dt=box.querySelectorAll('.mfc-dots i'); if(!sl.length) return;
  MGR_NEWS_I=((i%sl.length)+sl.length)%sl.length;
  sl.forEach((x,k)=>x.classList.toggle('on', k===MGR_NEWS_I)); dt.forEach((x,k)=>x.classList.toggle('on', k===MGR_NEWS_I));
}
function mgrNewsTick(){
  if(MGR_NEWS_TIMER) return;
  MGR_NEWS_TIMER=setInterval(()=>{ const box=document.querySelector('#screen-manager.active #mgBody .mfc-news'); if(!box){ clearInterval(MGR_NEWS_TIMER); MGR_NEWS_TIMER=null; return; } mgrNewsGo(MGR_NEWS_I+1); }, 6000);
}
// Таблица клубов сезона; до первых турниров — клубы региона по уровню с нулями (как таблица FIFA до первого тура).
function mgrTableRows(){
  const tab=mgrClubTable();
  if(tab.length) return tab.map(b=>({org:b.org, ev:b.events, prize:b.prize}));
  const key=MGR.year+'|'+MGR.region;
  if(!MGR_TBL_SEED || MGR_TBL_SEED.key!==key){
    const by={}; try{ (ccSceneRoster(MGR.region)||[]).forEach(c=>{ const o=mgrOrgOf(c); if(o) (by[o]=by[o]||[]).push(ccCardOvr(c)||0); }); }catch(e){}
    const rows=Object.keys(by).map(o=>({org:o, lvl:by[o].sort((a,b)=>b-a).slice(0,3).reduce((x,y)=>x+y,0)/Math.min(3, by[o].length)})).sort((a,b)=>b.lvl-a.lvl);
    MGR_TBL_SEED={key, rows:rows.map(r=>({org:r.org, ev:0, prize:0}))};
  }
  const rows=MGR_TBL_SEED.rows.slice();
  if(!rows.some(r=>r.org===MGR.club.name)) rows.push({org:MGR.club.name, ev:0, prize:0});
  return rows;
}
function mgrCentreHTML(){
  const T=mgrT(), T2=mgrT2(), T9=mgrT9(), W=mgrTW(), ru=(typeof LANG!=='undefined' && LANG==='ru');
  const X=ru ? {watch:'Играть', sim:'Симулировать', play:'Играть', notes:'Уведомления', none:'Новых нет', table:'Таблица', ev:'Тур', sched:'Расписание на неделю', dev:'Развитие', devTxt:'Помогайте игрокам развиваться и раскрыть свой потенциал', news:'Новости', teams:n=>n+' команд', season:'Сезон окончен'}
             : ({fr:()=>({watch:'Jouer', sim:'Simuler', play:'Jouer', notes:'Notifications', none:'Rien de nouveau', table:'Classement', ev:'Ev', sched:'Programme de la semaine', dev:'Développement', devTxt:'Aide tes joueurs à progresser et à atteindre leur potentiel', news:'Actus', teams:n=>n+' équipes', season:'Saison terminée'}), it:()=>({watch:'Gioca', sim:'Simula', play:'Gioca', notes:'Notifiche', none:'Niente di nuovo', table:'Classifica', ev:'Ev', sched:'Programma settimanale', dev:'Sviluppo', devTxt:'Aiuta i tuoi giocatori a crescere e a raggiungere il loro potenziale', news:'Notizie', teams:n=>n+' squadre', season:'Stagione finita'}), pt:()=>({watch:'Jogar', sim:'Simular', play:'Jogar', notes:'Notificações', none:'Nada de novo', table:'Tabela', ev:'Ev', sched:'Agenda da semana', dev:'Desenvolvimento', devTxt:'Ajude seus jogadores a evoluir e alcançar o potencial', news:'Notícias', teams:n=>n+' times', season:'Temporada encerrada'}), de:()=>({watch:'Spielen', sim:'Simulieren', play:'Spielen', notes:'Benachrichtigungen', none:'Nichts Neues', table:'Tabelle', ev:'Ev', sched:'Wochenplan', dev:'Entwicklung', devTxt:'Hilf deinen Spielern, zu wachsen und ihr Potenzial zu erreichen', news:'News', teams:n=>n+' Teams', season:'Saison vorbei'}), es:()=>({watch:'Jugar', sim:'Simular', play:'Jugar', notes:'Notificaciones', none:'Nada nuevo', table:'Tabla', ev:'Ev', sched:'Horario semanal', dev:'Desarrollo', devTxt:'Ayuda a tus jugadores a crecer y alcanzar su potencial', news:'Noticias', teams:n=>n+' equipos', season:'Temporada terminada'})}[LANG]||(()=>({watch:'Play', sim:'Simulate', play:'Play', notes:'Notifications', none:'Nothing new', table:'Table', ev:'Ev', sched:'Weekly schedule', dev:'Development', devTxt:'Help your players grow and reach their potential', news:'News', teams:n=>n+' teams', season:'Season over'})))();
  const evs=mgrEvents(), nx=evs[0], c=MGR.club, size={solo:1, duo:2, trio:3, squad:4};
  const dayLong=iso=>{ const d=new Date(iso+'T00:00:00Z'); return (L().calDows||[])[(d.getUTCDay()+6)%7]+' '+d.getUTCDate()+' '+((L().calMonthsShort||[])[d.getUTCMonth()]||'')+' '+d.getUTCFullYear(); };
  // ИГРАТЬ
  // Соло-кап играет каждый игрок клуба (mgrEvents: «соло — каждый игрок клуба»), а не состав размера 1 — «нет команды» писалось зря.
  const going=!nx ? [] : nx.mode==='solo' ? MGR.teams.filter(t=>(t.cards||[]).length).map((t,i)=>({t, i})) : MGR.teams.map((t,i)=>({t, i})).filter(x=>mgrTeamSize(x.t)===size[nx.mode]);
  let field=0; try{ field=nx ? (nx.kind==='fncs' ? ccTeams(100) : careerVictoryField(false)) : 0; }catch(e){}
  const play=nx
    ? '<div class="mfc-tile mfc-play mfc-play-ev" style="background-image:linear-gradient(90deg,rgba(6,12,36,.94) 0%,rgba(6,12,36,.78) 45%,rgba(6,12,36,.25) 100%),url('+esc(mgrEvArt(nx))+')" onclick="if(!event.target.closest(\'button\')) mgrPlay()">'+
        '<div class="mfc-play-l"><b class="mfc-title">'+esc(X.play)+'</b><em>'+esc(dayLong(nx.day))+'</em>'+
          '<span class="mfc-cup"><i>'+ccKindIconSVG(nx.kind==='fncs' ? 'major' : 'victory')+'</i><span><small>'+esc(T.fmt[size[nx.mode]]||nx.mode)+'</small><b>'+esc(nx.name)+'</b></span></span>'+
          '<small class="mfc-going">'+(going.length ? going.map(x=>esc(T2.teamWord)+' '+(x.i+1)+': '+x.t.cards.map(esc).join(' · ')).join('<br>') : esc(T.noTeamFmt))+'</small></div>'+
        // Логотип турнира вместо «VS / N команд» (его слово 8.10: «нет логотипа турнира, и vs 100 teams лишнее»).
        '<div class="mfc-play-r">'+
          '<span class="mfc-play-main"><button class="go" onclick="mgrPlay()">▶ '+esc(X.watch)+'</button><button onclick="mgrSimNext()">⏩ '+esc(X.sim)+'</button></span>'+
          '<span class="mfc-play-btns"><button onclick="mgrSkip()">'+esc(T.skipEv)+'</button><button onclick="mgrFastForwardLive(ccAddDays(CAREER.career.day, 7))">'+esc(T9.ffWeek)+'</button><button onclick="mgrFastForwardLive(ccAddDays(CAREER.career.day, 30))">'+esc(T9.ffMonth)+'</button></span></div></div>'
    : '<div class="mfc-tile mfc-play" onclick="mgrSeasonReview()"><div class="mfc-play-l"><b class="mfc-title">'+esc(X.season)+'</b><em>'+esc(T2.endSeason)+'</em></div></div>';
  // НОВОСТИ
  const slides=mgrNewsSlides(); if(MGR_NEWS_I>=slides.length) MGR_NEWS_I=0;
  const bg='art/fncs-'+Math.min(2026, MGR.year)+'.jpg';
  const news='<div class="mfc-tile mfc-news" style="background-image:linear-gradient(90deg,rgba(6,14,44,.92) 0%,rgba(6,14,44,.55) 45%,rgba(6,14,44,.15) 100%),url('+bg+')" onclick="mgrRenderHub(\'inbox\')">'+
    (slides.length ? slides.map((x,i)=>'<div class="mfc-slide'+(i===MGR_NEWS_I ? ' on' : '')+'">'+
        (x.img ? '<img class="mfc-news-face" src="'+esc(x.img)+'" alt="" loading="lazy" onerror="this.remove()">' : '<span class="mfc-news-crest">'+mgrLogo(x.who===MGR.club.name ? MGR.club.name : '', true, 120)+'</span>')+
        '<div class="mfc-ticker"><i>'+esc(X.news)+'</i><span>'+esc((x.who ? x.who+': ' : '')+x.text)+'</span></div></div>').join('')
      : '<div class="mfc-slide on"><div class="mfc-ticker"><i>'+esc(X.news)+'</i><span>'+esc(T.none)+'</span></div></div>')+
    '<div class="mfc-dots">'+slides.map((x,i)=>'<i class="'+(i===MGR_NEWS_I ? 'on' : '')+'" onclick="event.stopPropagation();mgrNewsGo('+i+')"></i>').join('')+'</div></div>';
  // УВЕДОМЛЕНИЯ
  const fresh=(MGR.inbox||[]).filter(m=>!m.done).slice(0, 4);
  const notes='<div class="mfc-tile mfc-notes" onclick="mgrRenderHub(\'inbox\')"><b class="mfc-title">'+esc(X.notes)+'</b>'+
    (fresh.length ? '<div class="mfc-list">'+fresh.map(m=>'<div class="mfc-note">'+mgrInboxIcon(m)+'<span><small>'+esc(ccDayLabel(m.day))+'</small>'+esc(String(m.text||'').slice(0, 90))+'</span></div>').join('')+'</div>'
                  : '<div class="mfc-empty">'+esc(X.none)+'</div>')+'</div>';
  // ТАБЛИЦА
  const rows=mgrTableRows(), mine=rows.findIndex(r=>r.org===c.name);
  const show=rows.slice(0, 5); if(mine>=5) show.push(rows[mine]);
  const table='<div class="mfc-tile mfc-table" onclick="MGR_SUB.tables=\'clubs\';mgrRenderHub(\'tables\')"><b class="mfc-title">'+esc(X.table)+'</b>'+
    '<div class="mfc-trow mfc-th"><i></i><span></span><em>'+esc(X.ev)+'</em><em>$</em></div>'+
    show.map(r=>{ const i=rows.indexOf(r); return '<div class="mfc-trow'+(r.org===c.name ? ' mine' : '')+'"><i>'+(i+1)+'</i><span><span class="mfc-tcrest">'+mgrLogo(r.org, false, 18)+'</span>'+esc(r.org)+'</span><em>'+r.ev+'</em><em>'+(r.prize ? mgrMoney(r.prize) : '0')+'</em></div>'; }).join('')+'</div>';
  // РАСПИСАНИЕ НА НЕДЕЛЮ
  const clubK=new Set(evs.map(e=>e.id+'|'+e.day));
  /* Неделя — и турниры клуба (★), и мира (его Notion 8.10: «нет турниров почему-то тут» — плитка смотрела только мир на 7 дней).
     Пустая неделя — ближайшие по датам; «турниров нет» — только когда сезон правда кончился. */
  const wk=ccAddDays(careerToday(), 7);
  const clubWk=evs.filter(e=>e.day<=wk);
  const worldWk=mgrWorldEvents(careerToday(), wk).filter(e=>!mgrWorldDone(e) && !clubK.has(e.id+'|'+e.day));
  let wl=clubWk.concat(worldWk).sort((a,b)=>a.day<b.day ? -1 : a.day>b.day ? 1 : 0).slice(0, 3);
  if(!wl.length) wl=evs.slice(0, 2).concat(mgrWorldEvents(careerToday(), ccYearTo()).filter(e=>!mgrWorldDone(e) && !clubK.has(e.id+'|'+e.day)).slice(0, 1))
    .sort((a,b)=>a.day<b.day ? -1 : a.day>b.day ? 1 : 0).slice(0, 3);
  const sched='<div class="mfc-tile mfc-sched" onclick="if(!event.target.closest(\'button\')){ MGR_MONTH=null; mgrRenderHub(\'calendar\'); }"><b class="mfc-title">'+esc(X.sched)+'</b>'+
    '<span class="mfc-ico">'+mgrIcoCal()+'</span>'+
    '<div class="mfc-list">'+(wl.map(e=>{ const k=e.id+'|'+e.day, kq=esc(k.replace(/\'/g, '')), my=clubK.has(k);
        return '<div class="mfc-srow'+(my ? ' mine' : '')+'"><span><small>'+esc(ccDayLabel(e.day))+' · '+esc(W.fmt[e.mode]||e.mode)+(my ? ' · ★' : '')+'</small>'+esc(e.name)+'</span>'+
          (my ? '' : '<button title="'+esc(W.watch)+'" onclick="mgrWatchWorld(\''+kq+'\')">👁</button><button title="'+esc(W.sim)+'" onclick="mgrSimWorld(\''+kq+'\')">⏩</button>')+'</div>'; }).join('')
      || '<div class="mfc-empty sm">'+esc(W.none)+'</div>')+'</div></div>';
  // РАЗВИТИЕ
  const dev='<div class="mfc-tile mfc-dev" onclick="mgrRenderHub(\'club\')"><b class="mfc-title">'+esc(X.dev)+'</b>'+
    '<span class="mfc-ico">'+mgrIcoDev()+'</span>'+
    '<p>'+esc(X.devTxt)+'</p><div class="mfc-devrow"><span class="mfc-ovr">'+mgrTeamAvg()+'</span><small>'+esc(T9.fatigue)+' '+Math.round(mgrFatigue())+'%</small></div></div>';
  const dls=mgrDeadlineSoon();
  const dl=dls ? '<div class="ch-tile mgc-dl" onclick="MGR_SUB.transfers=\'market\';mgrRenderHub(\'transfers\')"><b>⏰ '+esc(T9.dlSoon(dls.left))+'</b></div>' : '';
  setTimeout(mgrNewsTick, 0);
  return dl+mgrStepsHTML()+'<div class="mfc-grid">'+play+news+notes+table+sched+dev+'</div>'+'<div class="mg22-row">'+mgrRivalTileHTML()+mgrBootTileHTML()+'</div>';
}
// Картинка турнира: арт этого дня из календаря сцены (как в карьере), иначе — арт сезона FNCS.
function mgrEvArt(ev){
  if(ev && ev.art) return ev.art;
  try{ const list=careerEvents().get(ev.day)||[]; const e=list.find(x=>x.art && (String(x.label||'').replace(/<[^>]+>/g,'')===ev.name)) || list.find(x=>x.art); if(e) return e.art; }catch(e){}
  return 'art/fncs-'+Math.min(2026, MGR.year)+'.jpg';
}
/* «Симулировать» — как правая кнопка в карьере (его слово 8.10: «симуляция не работает, где анимация»): вечер идёт
   на карте с анимацией, но без вопросов — смотришь. Мгновенный итог — «Скип» и перемотка неделя/месяц. */
let MGR_SIM_MODE=false;
async function mgrSimNext(){
  MGR_SIM_MODE=true;
  try{ await mgrPlay(); } finally { MGR_SIM_MODE=false; }
}
function mgrIcoCal(){ return '<svg viewBox="0 0 48 48" width="56" height="56" fill="none" stroke="currentColor" stroke-width="3"><rect x="7" y="10" width="34" height="31" rx="3"/><path d="M7 19h34M16 6v8M32 6v8M15 27h18M15 34h12"/><circle cx="24" cy="27" r="2.5" fill="currentColor"/><circle cx="30" cy="34" r="2.5" fill="currentColor"/></svg>'; }
function mgrIcoDev(){ return '<svg viewBox="0 0 48 48" width="56" height="56" fill="currentColor"><circle cx="19" cy="14" r="8"/><path d="M4 42c0-9 7-15 15-15 4 0 7 1 9 3-3 3-4 6-4 9 0 1 0 2 .3 3z"/><circle cx="36" cy="36" r="10"/><path d="M36 30l-5 6h3.2v5h3.6v-5H41z" fill="#0b1a3a"/></svg>'; }
/* СОСТАВ — команды карточками FUT (как в драфте), запас и академия; клик по карточке — лист игрока. */
function mgrCardTileHTML(h){
  const cd=mgrCard(h);
  if(!cd) return '<div class="mgs-card mgs-miss"><b>'+esc(h)+'</b></div>';
  const mor=mgrMorale(h), dv=(MGR.dev||{})[hKey(h)]||0;
  return '<div class="mgs-card" data-h="'+esc(String(h))+'" onclick="mgrSheetOpen(this.dataset.h)">'+futCardHTML(cd, {noEvent:true})+
    (mor ? '<i class="mgs-mor '+(mor>0 ? 'up' : 'dn')+'">'+(mor>0 ? '+' : '')+mor+'</i>' : '')+
    '<i class="mgs-trait" title="'+esc(mgrT9().traits[mgrTrait(h)])+'">'+MGR_TRAIT_ICON[mgrTrait(h)]+'</i>'+
    (dv ? '<i class="mgs-dev">'+(dv>0 ? '▲' : '▼')+Math.abs(dv)+'</i>' : '')+'</div>';
}
// Тренер состава — кнопкой и окном с карточками коучей (его слово 7.10 про системный список: «не в нашем стиле»).
function mgrTeamCoachHTML(t){ return '<div class="mgs-tstaff">'+MGR_TEAM_KINDS.map(k=>mgrTeamStaffSlotHTML(t, k)).join('')+'</div>'; }
function mgrTeamStaffLabel(k){ const T9=mgrT9(); return k==='coach' ? T9.teamCoach : k==='analyst' ? L().ccAnalyst : L().ccPsych; }
/* Штаб команды кружками (его слово 8.10: «squad дизайн не нравится — хочу открывать и сразу видеть всех своих игроков»):
   было три строки на команду с длинными кнопками; теперь три значка — фото человека или буква роли, «＋» если пусто;
   имя, уровень и ставка — в подсказке, клик — тот же выбор. */
function mgrTeamStaffSlotHTML(t, k){
  const T9=mgrT9(), p=mgrTeamStaffPerson(t.id, k), lab=mgrTeamStaffLabel(k);
  const tip=p ? [lab, p.name, mgrT4().tier(mgrPersonTier(k, p)), mgrMoney(mgrPersonCost(k, p))+' '+mgrT().month].join(' · ') : lab+' — '+(k==='coach' ? T9.coachPick : k==='analyst' ? L().ccAnalystHire : L().ccPsychHire);
  return '<button class="mgs-coach mgs-chip'+(p ? ' on' : '')+'" title="'+esc(tip)+'" onclick="mgrTeamStaffOpen(\''+esc(t.id)+'\', \''+k+'\')">'+
    (p && p.photo ? '<img src="photos/'+esc(p.photo)+'" alt="" onerror="this.remove()">' : '')+'<i>'+(p ? esc(String(p.name).slice(0,1).toUpperCase()) : '＋')+'</i><em>'+esc(lab.slice(0,1))+'</em></button>';
}
function mgrTeamStaffOpen(teamId, k){
  const T4=mgrT4(), T9=mgrT9(), cur=mgrTeamStaffOf(teamId, k);
  const list=(MGR_PERSON_LIST[k]()||[]).slice().sort((a,b)=>mgrPersonTier(k, b)-mgrPersonTier(k, a));
  const cards=list.map(p=>{ const id=mgrPid(p), on=id===cur;
    return '<div class="mgf-person'+(on ? ' on' : '')+'"><img src="photos/'+esc(p.photo||'')+'" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">'+
      '<span><b>'+esc(p.name)+'</b><small>'+esc([p.at ? '@'+p.at : '', p.reg||'', p.why||''].filter(Boolean).join(' · '))+'</small>'+
      '<small>'+esc(T4.tier(mgrPersonTier(k, p)))+' · '+mgrMoney(mgrPersonCost(k, p))+' '+esc(mgrT().month)+'</small></span>'+
      (on ? '<button class="hg-go mgs-bad" onclick="mgrTeamStaffPick(\''+esc(teamId)+'\', \''+k+'\', \'\')">'+esc(T4.fire)+'</button>'
          : '<button class="hg-go" onclick="mgrTeamStaffPick(\''+esc(teamId)+'\', \''+k+'\', \''+esc(String(id).replace(/'/g, ''))+'\')">'+esc(T9.hire)+'</button>')+'</div>'; }).join('');
  const el=document.getElementById('mgSheet');
  el.innerHTML='<div class="ch-tile mgs-in mgs-wide"><h4>'+esc(mgrTeamStaffLabel(k))+'</h4><button class="mgs-x" onclick="mgrSheetClose()">✕</button><div class="mgf-people">'+cards+'</div></div>';
  el.hidden=false;
}
function mgrTeamStaffPick(teamId, k, id){ mgrTeamStaffSet(teamId, k, id||null); mgrSheetClose(); mgrRenderHub(); }
function mgrTeamCoachOpen(teamId){ return mgrTeamStaffOpen(teamId, 'coach'); }
// Клуб гостя — по той же сцене, из которой его выбрали (у карточки года клуб может быть другим).
function mgrGuestOrg(h, t){ if(t && t.gorg && hKey(h) in t.gorg) return t.gorg[hKey(h)]; let c=null; try{ c=(ccSceneRoster(MGR.region)||[]).find(x=>hKey(x)===hKey(h)); }catch(e){} return mgrOrgOf(c||mgrCard(h)); }
function mgrGuestTileHTML(t, g){
  const cd=mgrCard(g), T9=mgrT9(); if(!cd) return '';
  return '<div class="mgs-card mgs-guest">'+futCardHTML(cd, {noEvent:true})+
    '<i class="mgs-gtag">'+esc(T9.guest)+' · '+esc(mgrGuestOrg(g, t)||mgrT2().free)+'</i></div>';
}
function mgrGuestPickHTML(t){
  const T9=mgrT9(), c=mgrGuestCands(t);
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  return '<div class="mgs-coach mgs-gpick"><b>'+esc(ru ? 'Напарника игрок выбирает сам' : ({fr:()=>('Le joueur choisit lui-même son coéquipier'), it:()=>('Il giocatore sceglie da solo il compagno'), pt:()=>('O jogador escolhe o próprio parceiro'), de:()=>('Der Spieler sucht sich seinen Mitspieler selbst aus'), es:()=>('El jugador elige a su propio compañero')}[LANG]||(()=>('The player picks his own teammate')))())+'</b></div>';
  return '<div class="mgs-coach mgs-gpick"><b>'+esc(T9.guestAdd)+'</b><select class="mgs-move" onchange="if(this.value){ mgrGuestAdd(\''+esc(t.id)+'\', this.value); mgrRenderHub(); }">'+
    '<option value="">'+esc(T9.guestPick)+'</option>'+c.map(x=>'<option value="'+esc(x.handle)+'">'+esc((x._real ? '★ ' : '')+x.handle+' · '+Math.round(ccCardOvr(x)||0)+' · '+(mgrOrgOf(x)||mgrT2().free))+'</option>').join('')+'</select></div>';
}
// Схема синергии состава клуба (4.12), как в драфте и карьере; синергия та же computeSynergy, что в силе.
function mgrSynDiagramHTML(t){
  try{
    // Гости играют за состав, значит и в схеме они есть.
    const cards=t.cards.concat(t.guests||[]).map(h=>mgrCard(h)).filter(Boolean);
    if(cards.length<2) return '';
    const syn=computeSynergy(cards);
    return '<div class="csq-syn mgs-syn"><div class="csq-syn-h"><em>'+esc(L().synergyTitle)+'</em><b>+'+syn.bonus+'</b></div>'+synergyDiagramHTML(cards, syn)+'</div>';
  }catch(e){ return ''; }
}
function mgrSquadHTML(){
  const T=mgrT(), T2=mgrT2(), T5=mgrT5(), size=Math.max(2, careerSquadSize());
  const teams=MGR.teams.map((t,i)=>'<div class="ch-tile mgs-team mgs-compact'+(mgrTeamSize(t)<size ? ' short' : '')+'"><div class="mgs-th"><b>'+esc(T2.teamWord)+' '+(i+1)+'</b>'+
      '<small>'+esc(T.fmt[mgrTeamSize(t)]||String(mgrTeamSize(t)))+' · '+esc(T5.chem)+' '+mgrTeamChem(t)+'/10</small>'+mgrTeamCoachHTML(t)+
      (i>0 ? '<button class="mgs-up" title="'+esc(T.moveUp)+'" onclick="mgrTeamUp('+i+')">↑</button>' : '')+'</div>'+
      '<div class="mgs-row">'+t.cards.map(mgrCardTileHTML).join('')+(t.guests||[]).map(g=>mgrGuestTileHTML(t, g)).join('')+'</div>'+
      mgrSynDiagramHTML(t)+
      (mgrTeamSize(t)<size ? mgrGuestPickHTML(t) : '')+'</div>').join('');
  const bench=(MGR.bench||[]).length ? '<div class="ch-tile mgs-team mgs-compact mgs-bench"><h4>'+esc(mgrT9().benchOut)+'</h4><div class="mgs-row">'+MGR.bench.map(mgrCardTileHTML).join('')+'</div></div>' : '';
  const lc=(MGR.acadCups||[])[0];
  const acad='<div class="ch-tile mgs-team mgs-compact mgs-acad"><h4>'+esc(T.acad)+' <small>'+esc(T.acadHint)+'</small></h4>'+
      (lc ? '<div class="mgn-row"><em>'+esc(mgrT9().lastCup)+'</em><b>#'+lc.place+' / 32</b></div>' : '')+'<div class="mgs-row">'+
      ((MGR.academy||[]).length ? MGR.academy.map(mgrCardTileHTML).join('') : '<div class="ch-empty">'+esc(T.none)+'</div>')+'</div></div>';
  const T9=mgrT9();
  const loan=(MGR.loanOut||[]).length ? '<div class="ch-tile mgs-team mgs-loan"><h4>'+esc(T9.loanH)+'</h4>'+
      MGR.loanOut.map(h=>{ const l=(MGR.loans||{})[hKey(h)]||{}; return '<div class="mgn-row"><em>'+esc(h)+'</em><b>'+esc(T9.loanTo(l.to||'-', ccDayLabel(l.until||'')))+'</b></div>'; }).join('')+'</div>' : '';
  return '<div class="mgs-wrap mgs-grid">'+teams+'</div><div class="mgs-wrap mgs-grid mgs-grid2">'+bench+acad+loan+'</div>'+mgrPromisesHTML();
}
function mgrSheetOpen(h){
  const T=mgrT(), T2=mgrT2(), T4=mgrT4(), T9=mgrT9(), cd=mgrCard(h); if(!cd) return;
  const a=attrsFor(cd)||{}, hq=esc(String(h).replace(/'/g, ''));
  const inAcad=(MGR.academy||[]).indexOf(h)>=0, team=MGR.teams.findIndex(t=>t.cards.indexOf(h)>=0);
  const row=(k,v)=>'<div class="mgn-row"><em>'+esc(k)+'</em><b>'+v+'</b></div>';
  const move=inAcad ? '<button class="hg-go" onclick="mgrSheetClose();mgrPromote(\''+hq+'\')">'+esc(T.promote)+'</button>'
    /* Кнопками, а не системным списком (отзыв игрока 20.10: «I wish the CEO could split his player» — перенос был, но
       белым выпадающим списком его не видели). Свой состав — отмечен и не жмётся; «новый состав» — отделить игрока. */
    : '<div class="mgs-moves"><em>'+esc(T9.moveTo)+'</em>'+
      MGR.teams.map((t,i)=>'<button class="hg-go'+(i===team ? ' on' : '')+'"'+(i===team ? ' disabled' : '')+' onclick="mgrSheetClose();mgrMove(\''+hq+'\', '+i+')">'+esc(T2.teamWord)+' '+(i+1)+'</button>').join('')+
      '<button class="hg-go" onclick="mgrSheetClose();mgrMove(\''+hq+'\', -1)">'+esc(mgrT9().newRoster)+'</button></div>';
  const el=document.getElementById('mgSheet');
  el.innerHTML='<div class="ch-tile mgs-in"><h4>'+esc(h)+'</h4><button class="mgs-x" onclick="mgrSheetClose()">✕</button>'+
    '<div class="mgs-top"><div class="mgs-big">'+futCardHTML(cd, {wide:true, noEvent:true})+'</div><div class="mgs-facts">'+
      row(T9.role, esc(L()[a.roleKey]||'-'))+(mgrAgeNow(h)!=null ? row(T9.ageH, esc(T9.age(mgrAgeNow(h)))) : '')+row(T4.pot, esc(mgrPotText(h)))+
      row(T2.wage, mgrMoney(mgrWage(h))+' '+esc(T.month))+row(T9.until, esc(T4.contractTo(mgrUntil(h)))+
        /* Продлить можно в любой день, а не только в письме перед концом контракта и в итогах сезона. */
        (mgrRenewCan(h) ? ' <button class="hg-go mgs-renew" onclick="mgrRenewSheet(\''+hq+'\')">'+esc(mgrT23().renewBtn(MGR.year+2, mgrMoney(mgrRenewAsk(h))))+'</button>' : ''))+
      row(T2.morale, (mgrMorale(h)>0 ? '+' : '')+mgrMorale(h))+
      row(T9.trait, MGR_TRAIT_ICON[mgrTrait(h)]+' '+esc(T9.traits[mgrTrait(h)])+' <small>'+esc(T9.traitN[mgrTrait(h)])+'</small>')+
      row(T9.where, esc(inAcad ? T.acad : team>=0 ? T2.teamWord+' '+(team+1) : T2.benchWord))+'</div></div>'+
    (()=>{ const p=(MGR.plan||{})[hKey(h)]||{}, left=mgrPlanLeft(h);
      return '<div class="mgs-plan"><em>'+esc(T9.plan)+'</em>'+
        '<select class="mgs-move" onchange="mgrPlanSet(\''+hq+'\', \'role\', this.value);mgrSheetOpen(\''+hq+'\')">'+
          [['', T9.planNone], ['roleIGL', L().roleIGL], ['roleFRG', L().roleFRG]].map(([v,l])=>'<option value="'+v+'"'+((p.role||'')===v ? ' selected' : '')+'>'+esc(T9.planRole+': '+l)+'</option>').join('')+'</select>'+
        (left!=null ? '<small>'+esc(T9.planLeft(left))+'</small>' : '')+
        '<button class="hg-go'+(p.focus ? ' on' : '')+'" onclick="mgrPlanSet(\''+hq+'\', \'focus\', '+(p.focus ? 'false' : 'true')+');mgrSheetOpen(\''+hq+'\')">'+esc(T9.planFocus)+': '+esc(p.focus ? T9.planOn : T9.planOff)+'</button></div>'; })()+
    mgrMoodWhyHTML(h)+'<div class="mgs-act"><button class="hg-go" onclick="mgrSheetClose();mgrTalk(\''+hq+'\')">'+esc(mgrT5().talk)+'</button>'+mgrSheetExtraHTML(h)+move+mgrSaleHTML(h)+
      ((inAcad || team<0) ? '<button class="hg-go" onclick="mgrSheetClose();mgrLoan(\''+hq+'\');mgrRenderHub()">'+esc(T9.toLoan)+'</button>' : '')+
      '<button class="hg-go mgs-bad" onclick="mgrSheetClose();mgrRelease(\''+hq+'\')">'+esc(T2.release)+'</button></div></div>';
  el.hidden=false;
}
function mgrSheetClose(){ const el=document.getElementById('mgSheet'); if(el){ el.hidden=true; el.innerHTML=''; } }
/* ТРАНСФЕРЫ — подвкладки «Рынок / Шортлист / Переговоры», сверху оба бюджета, как в FC. */
function mgrSubTabsHTML(group, list){
  return '<div class="ch-subtabs">'+list.map(([k,t])=>'<button class="ch-subtab'+(MGR_SUB[group]===k ? ' on' : '')+'" onclick="MGR_SUB.'+group+'=\''+k+'\';mgrRenderHub()">'+esc(t)+'</button>').join('')+'</div>';
}
function mgrShortToggle(h){
  MGR.short=MGR.short||[];
  const i=MGR.short.findIndex(x=>hKey(x)===hKey(h));
  if(i<0) MGR.short.push(h); else MGR.short.splice(i, 1);
  mgrSave();
}
function mgrShortHas(h){ return (MGR.short||[]).some(x=>hKey(x)===hKey(h)); }
function mgrShortHTML(){
  const T2=mgrT2(), T4=mgrT4(), T9=mgrT9();
  const list=(MGR.short||[]).map(h=>mgrCard(h)).filter(Boolean);
  if(!list.length) return '<div class="ch-tile"><div class="ch-empty">'+esc(T9.shortEmpty)+'</div></div>';
  return '<div class="mg-clubs">'+list.map(c=>{ const hq=esc(String(c.handle).replace(/'/g, ''));
    return '<div class="mg-club">'+mgrAvaHTML(c)+'<span class="mg-cname"><b>'+(c.nat ? flagImg(c.nat, 13)+' ' : '')+esc(c.handle)+' <small>'+Math.round(ccCardOvr(c)||0)+'</small></b>'+
      '<small>'+esc(mgrOrgOf(c)||T2.free)+' · '+esc(T4.pot)+' '+esc(mgrPotText(c.handle))+' · '+esc(T2.wage)+' '+mgrMoney(mgrSalary(c))+'</small></span>'+
      '<button class="mgt-star on" title="'+esc(T9.short)+'" onclick="mgrShortToggle(\''+hq+'\');mgrRenderHub()">★</button>'+
      '<button class="hero-btn hero-btn-go mg-take" onclick="mgrSign(\''+hq+'\')">'+esc(T2.sign)+'</button></div>'; }).join('')+'</div>';
}
function mgrDealsHTML(){
  const T9=mgrT9();
  const offers=(MGR.inbox||[]).filter(m=>!m.done && (m.kind==='offer' || m.kind==='leave' || m.kind==='raise'));
  const neg=MGR_NEG ? '<div class="ch-tile"><h4>'+esc(T9.negNow)+'</h4><div class="mgn-row"><em>'+esc(MGR_NEG.h||'')+'</em>'+
      '<button class="hg-go" onclick="mgrNegDraw()">'+esc(T9.open)+'</button></div></div>' : '';
  const off=offers.length ? '<div class="ch-tile"><h4>'+esc(T9.offersIn)+'</h4>'+offers.map(m=>'<div class="mgc-item open" onclick="mgrRenderHub(\'inbox\')"><small>'+esc(ccDayLabel(m.day))+'</small><span>'+esc(m.text||'')+'</span></div>').join('')+'</div>' : '';
  return (neg+off+mgrSaleListHTML()) || '<div class="ch-tile"><div class="ch-empty">'+esc(T9.dealsEmpty)+'</div></div>';
}
/* МОЛОДЁЖНЫЕ СКАУТЫ, как в FC: до двух, у каждого страна; раз в месяц приносят 1–2 подростков 15–17.
   Настоящих детей в данных нет, поэтому это выдуманные люди (ник из тех же слогов, что лестница
   карьеры, без совпадений с настоящими), с флагом страны, рейтингом 50–68 и потенциалом 70–94 —
   оценка режима. Карточка живёт в MGR.ext, в академию — бесплатно, под потолком зарплат. */
function mgrYScoutHire(nat){
  MGR.yscouts=MGR.yscouts||[];
  if(MGR.yscouts.length>=MGR_YSCOUT_MAX) return;
  MGR.yscouts.push({id:'y'+(MGR.sid=(MGR.sid||0)+1), nat:mgrNatName(nat)});
  mgrSave();
}
function mgrYScoutFire(id){ MGR.yscouts=(MGR.yscouts||[]).filter(s=>s.id!==id); mgrSave(); }
function mgrYScoutSet(id, nat){ const s=(MGR.yscouts||[]).find(x=>x.id===id); if(s){ s.nat=mgrNatName(nat); mgrSave(); } }
// Флаг в данных — название страны («Украина»); код («fr») переводится тем же ccNatOf, что у карточек.
function mgrNatName(v){ const s=String(v||''); return (/^[a-z]{2,3}$/i.test(s) && typeof ccNatOf==='function' && ccNatOf(s.toLowerCase())) || s || null; }
function mgrYouthName(rnd, taken){
  const real=ccRealNames();
  for(let g=0; g<60; g++){
    const a=CC_LAD_A[Math.floor(rnd()*CC_LAD_A.length)], b=CC_LAD_B[Math.floor(rnd()*CC_LAD_B.length)];
    let h=a.charAt(0).toUpperCase()+a.slice(1)+b; if(rnd()<0.5) h+=String(1+Math.floor(rnd()*99));
    const low=h.toLowerCase();
    if(!taken.has(low) && !real.has(low) && !real.has(hKey({handle:h}))){ taken.add(low); return h; }
  }
  return 'Youth'+Math.floor(rnd()*1e6);
}
function mgrYouthMonth(monthKey){
  if(!(MGR.yscouts||[]).length) return;
  MGR.ext=MGR.ext||{}; MGR.ylist=MGR.ylist||[]; MGR.inbox=MGR.inbox||[];
  const taken=new Set(Object.values(MGR.ext).map(c=>String(c.handle).toLowerCase()));
  MGR.yscouts.forEach(s=>{
    const rnd=careerRng(ccHashStr('mgryouth|'+s.id+'|'+monthKey));
    const n=1+(rnd()<0.4 ? 1 : 0), got=[];
    for(let i=0; i<n; i++){
      const h=mgrYouthName(rnd, taken), r=50+Math.floor(rnd()*19), role=rnd()<0.5 ? 'roleIGL' : 'roleFRG';
      MGR.ext[hKey(h)]={handle:h, nat:s.nat||null, region:MGR.region, org:null, tier:'ladder', event:'Youth', date:'-', placement:null,
        rating:r, _targetOvr:r, _attrs:ccRookieAttrs(r, role), _youth:true, ageYear:MGR.year, age:15+Math.floor(rnd()*3), _pot:70+Math.floor(rnd()*25)};
      MGR.ylist.push(h); got.push(h);
    }
    MGR.inbox.unshift({id:'yo'+s.id+monthKey, day:CAREER.career.day, kind:'info', done:'info', text:mgrT9().youthRep(got.join(', '))});
  });
  MGR.ylist=MGR.ylist.slice(-24);
}
function mgrYouthHTML(){
  const T9=mgrT9(), T4=mgrT4(), ys=MGR.yscouts||[];
  let nats=[]; try{ nats=[...new Set(careerNatPool().filter(n=>typeof n==='string' && n))].slice(0, 40); }catch(e){ nats=['de','fr','gb','pl','es','it']; }
  const natSel=(id, cur)=>'<select class="mgs-move" onchange="mgrYScoutSet(\''+id+'\', this.value);mgrRenderHub()">'+
    (cur && nats.indexOf(cur)<0 ? [cur].concat(nats) : nats).map(n=>'<option value="'+esc(n)+'"'+(n===cur ? ' selected' : '')+'>'+esc(n)+'</option>').join('')+'</select>';
  const list=ys.map(s=>'<div class="mgx-scout"><b>'+(s.nat ? flagImg(s.nat, 13)+' ' : '')+esc(T9.yscout)+'</b>'+natSel(s.id, s.nat)+
    '<button class="hg-go mgs-bad" onclick="mgrYScoutFire(\''+s.id+'\');mgrRenderHub()">'+esc(T9.fire)+'</button></div>').join('');
  // По умолчанию — страна лучшего игрока клуба, а не первая в списке.
  const natDef=((mgrCard(mgrAll()[0])||{}).nat)||nats[0]||'';
  const hire=ys.length<MGR_YSCOUT_MAX ? '<div class="mgx-hire"><button class="hg-go" onclick="mgrYScoutHire(\''+esc(natDef)+'\');mgrRenderHub()">'+
    esc(T9.yHire)+' · '+mgrMoney(MGR_YSCOUT_COST)+' '+esc(mgrT().month)+'</button></div>' : '';
  const own=new Set(mgrOwned().map(hKey));
  const rows=(MGR.ylist||[]).slice().reverse().map(h=>{ const c=mgrCard(h); if(!c) return ''; const hq=esc(String(h).replace(/'/g, ''));
    return '<div class="mg-club mgy-row"><span class="mg-cname"><b>'+(c.nat ? flagImg(c.nat, 13)+' ' : '')+esc(h)+' <small>'+Math.round(ccCardOvr(c)||0)+' · '+esc(T9.age(mgrAgeNow(h)))+'</small></b>'+
      '<small>'+esc(T9.potW)+' '+mgrStarsHTML(mgrStarsOf(mgrPot(h)))+' · '+esc(T4.pot)+' '+esc(mgrPotText(h))+' · '+esc(L()[(attrsFor(c)||{}).roleKey]||'')+'</small></span>'+
      (own.has(hKey(h)) ? '<small>'+esc(mgrT().acad)+'</small>' : '<button class="hero-btn hero-btn-go mg-take" onclick="mgrToAcad(\''+hq+'\', true)">'+esc(T9.toAcad)+'</button>')+'</div>'; }).join('');
  return '<div class="ch-tile mgx"><h4>'+esc(T9.youth)+' <small>'+ys.length+'/'+MGR_YSCOUT_MAX+'</small></h4>'+(list || '<div class="ch-empty">'+esc(T9.noYScouts)+'</div>')+hire+'</div>'+
    '<div class="ch-tile mgx"><h4>'+esc(T9.found)+'</h4>'+(rows ? '<div class="mg-clubs">'+rows+'</div>' : '<div class="ch-empty">'+esc(T9.noYouth)+'</div>')+'</div>';
}
/* ЛЕНТА КЛУБА (его выбор 7.10, пункт 3): посты аккаунта клуба и инсайдера сцены — трансферы, вечера,
   награды, криэйторы, слухи («клуб X интересуется твоим Y» — раз в неделю с шансом). Лайки — от
   репутации клуба и веса события. Хранится 60 последних. Инсайдер выдуманный — «FNCS Insider». */
const MGR_FEED_MAX=60, MGR_FEED_W={sign:1.4, sell:1.2, night:1, award:1.6, creator:1.3, rumor:0.9, retire:1.1, deadline:1.5};
function mgrFeedPost(kind, data){
  MGR.feed=MGR.feed||[];
  const T9=mgrT9(), d=data||{}, day=CAREER.career.day, rep=MGR.club.rep!=null ? MGR.club.rep : 50;
  const text=T9.post[kind] ? T9.post[kind](d) : String(d.text||'');
  const rnd=careerRng(ccHashStr('mgrfeed|'+kind+'|'+day+'|'+text));
  const likes=Math.max(1, Math.round((40+rep*25)*(MGR_FEED_W[kind]||1)*(0.6+rnd()*0.8)));
  MGR.feed.unshift({id:'p'+(MGR.sid=(MGR.sid||0)+1), day, kind, text, likes, by:kind==='rumor' ? 'insider' : 'club'});
  MGR.feed=MGR.feed.slice(0, MGR_FEED_MAX);
}
// Клуб постит результат КАЖДОЙ своей команды (его слово 7.10: «организация постит результаты своих
// игроков на турнирах»): ники, место из скольких, очки, киллы и лучший по киллам.
/* Клуб постит итог вечера картинкой-таблицей своих составов (его слово 8.10: «клуб — скриншоты с таблицы с их
   игроками или список никнеймов и их плейсы»). */
function mgrClubShot(row){
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  const tbl={cap:MGR.club.name+' · '+row.name, rows:(row.teams||[]).slice().sort((a,b)=>a.place-b.place).map(t=>({p:t.place,
    n:Object.keys(t.kills||{}).join(' & ')||t.name||'-', f:Object.keys(t.kills||{}).map(h=>{ const c=mgrCard(h); return c ? c.nat : null; }).filter(Boolean),
    s:Math.round(t.pts||0), e:t.elims||0, w:t.wins||0, m:null}))};
  tbl.me=(tbl.rows[0]||{}).n;
  const best=tbl.rows[0], text=best ? (ru ? '#'+best.p+(row.teams[0] && row.teams[0].of ? ' из '+row.teams[0].of : '')+' — '+row.name : ({fr:()=>('#'+best.p+' — '+row.name), it:()=>('#'+best.p+' — '+row.name), pt:()=>('#'+best.p+' — '+row.name), de:()=>('#'+best.p+' — '+row.name), es:()=>('#'+best.p+' — '+row.name)}[LANG]||(()=>('#'+best.p+' — '+row.name)))()) : row.name;
  MGR.feed=MGR.feed||[]; MGR.feed.unshift({id:'p'+(MGR.sid=(MGR.sid||0)+1), day:row.day||CAREER.career.day, kind:'shot', text, tbl, likes:Math.round(200+(MGR.club.rep||50)*30), by:'club'});
  MGR.wfeed=MGR.wfeed||[]; MGR.wfeed.unshift({id:'w'+(MGR.sid=(MGR.sid||0)+1), day:row.day||CAREER.career.day, kind:'club', club:MGR.club.name, text, tbl, likes:Math.round(200+(MGR.club.rep||50)*30)});
  MGR.wfeed=MGR.wfeed.slice(0, MGR_WFEED_MAX);
}
function mgrFeedNight(row){
  try{ mgrClubShot(row); }catch(e){}
  (row.teams||[]).slice().sort((a,b)=>a.place-b.place).forEach(t=>{
    const k=t.kills||{}, names=Object.keys(k), mvp=names.slice().sort((a,b)=>(k[b]||0)-(k[a]||0))[0];
    const kills=names.reduce((s,n)=>s+(k[n]||0), 0);
    mgrFeedPost('night', {ev:row.name, place:t.place, of:t.of||0, pts:t.pts||0, kills, names:names.length ? names.join(' & ') : (t.name||''), mvp:mvp && k[mvp] ? mvp+' ('+k[mvp]+')' : ''});
  });
}
/* МИР (его слово 7.10: «за миром тоже хочется наблюдать — таблицы турниров, медиа»): таблица каждого
   турнира сезона — сыгранного клубом целиком (ranked движка), пропущенного — досчитанного миром по силе
   поля с разбросом (careerCupField, как лобби карьеры); рейтинг клубов по призовым сезона; медиа мира —
   победители и трансферы других клубов. Хранится 40 последних таблиц, 60 постов. */
/* ВЕСЬ МИР — НАШЕЙ СИМУЛЯЦИЕЙ (его слово 8.10: «чтоб все капы можно было смотреть, симулировать… чтоб все таблицы,
   хиты и т. д. зависели от нашей симуляции»). Было: пропущенный кап досчитывался «сила + разброс», капы не в формате
   клуба (соло и др.) не игрались вовсе. Теперь каждый кап года (mgrWorldEvents) играется движком (simulateGames) по
   лобби: сильнейшие MGR_ENGINE_TOP команд поля — вперемешку по жребию в лобби размера капа, остальные — ниже по силе
   (верх таблицы, который виден, целиком из движка; замер 8.10: соло-кап на 2659 игроков — 54 лобби ≈ 1,2 с, 500 —
   ≈ 0,25 с). FNCS — квалификация (6 игр) и финал (10 игр) движком, обе таблицы. Таблица хранит первые
   MGR_RESULTS_ROWS мест и всех наших; призовые клубов за год копятся отдельно (MGR.ctab), чтобы потолок истории
   таблиц не срезал рейтинг клубов. */
const MGR_RESULTS_MAX=60, MGR_WFEED_MAX=150, MGR_RESULTS_ROWS=60, MGR_ENGINE_TOP=500;
function mgrEvSize(ev){ return {solo:1, duo:2, trio:3, squad:4}[ev && ev.mode]||careerSquadSize(); }
function mgrEvKey(ev){ return MGR.year+'|'+ev.id+'|'+ev.day; }
function mgrWorldDone(ev){ return (MGR.wdone||[]).indexOf(mgrEvKey(ev))>=0; }
function mgrWorldMark(ev){ const k=mgrEvKey(ev); MGR.wdone=MGR.wdone||[]; if(MGR.wdone.indexOf(k)<0) MGR.wdone.push(k); if(MGR.wdone.length>800) MGR.wdone=MGR.wdone.slice(-800); }
// Все капы мира в окне дат — и соло, и форматы, которых у клуба нет.
function mgrWorldEvents(from, to){
  let all=[]; try{ all=(ccVictoryList()||[]).concat(mgrFncsDays(), mgrSoloWorldDays()); }catch(e){ all=[]; }
  return all.filter(ev=>ev && ev.day>=from && ev.day<=to && !ev.invite && !ev.zb && !ev.ewc24 && !ev.reshuffle &&
    !/Console|Playstation|PlayStation|Mobile|Platform|PC|Xbox|Switch|Influencer/i.test(ev.id+' '+(ev.name||'')) && {solo:1, duo:1, trio:1, squad:1}[ev.mode])
    .map(ev=>Object.assign({}, ev, {name:mgrEvName(ev)}))
    .sort((a,b)=>a.day<b.day ? -1 : a.day>b.day ? 1 : 0);
}
// Капы мира, которые пора сыграть: раньше lim, ещё не сыграны и не ждут клуб (их играет матчевый день).
function mgrWorldPending(lim){
  if(!MGR.wfrom) MGR.wfrom=CAREER.career.day;   // старый сейв: прошлое не пересчитываем
  // Соло-стадия, куда клуб вышел своим игроком (car:<id>), миром второй раз не считается.
  const club=new Set(mgrEvents().flatMap(e=>[e.id+'|'+e.day].concat(e.cid ? [e.cid+'|'+e.day] : [])));
  return mgrWorldEvents(MGR.wfrom, ccAddDays(lim, -1)).filter(ev=>!mgrWorldDone(ev) && !club.has(ev.id+'|'+ev.day));
}
function mgrRankCmp(a, b){ return (b.stagePts||0)-(a.stagePts||0) || (b.wins||0)-(a.wins||0) || (b.stageElims||0)-(a.stageElims||0); }
// Поле капа движком: сильнейшие MGR_ENGINE_TOP (и все keep — команды клуба) — по лобби, ровными по размеру.
function mgrEngineRank(field, games, ptsFn, kill, lobbyN, seed, keep){
  keep=keep||[];
  const rnd=careerRng(ccHashStr('mgreng|'+seed));
  const byPow=field.slice().sort((a,b)=>(b.pow||0)-(a.pow||0));
  const top=byPow.slice(0, MGR_ENGINE_TOP); keep.forEach(t=>{ if(top.indexOf(t)<0) top.push(t); });
  const rest=byPow.filter(t=>top.indexOf(t)<0);
  rest.forEach(t=>{ t.stagePts=0; t.stageElims=0; t.wins=0; t.stageLog=[]; });
  const mixed=top.map(t=>({t, k:rnd()})).sort((a,b)=>a.k-b.k).map(x=>x.t);
  const want=Math.max(2, lobbyN||50), parts=Math.max(1, Math.ceil(mixed.length/want)), size=Math.ceil(mixed.length/parts);
  /* Перемотка менеджера (22.11): лобби дуо без команд клуба - быстрой моделью с теми же настройками и пересчётом киллов,
     что у перемотки карьеры (CC_FF_FAST_*, сверка в match-choices.js). Лобби с клубом - полным движком. */
  for(let i=0; i<mixed.length; i+=size){ const lob=mixed.slice(i, i+size); if(lob.length<2) continue;
    const fast=MGR_FF_BUSY && !CC_FF_FAST_OFF && ccFfFastSize(lob) && !lob.some(t=>keep.indexOf(t)>=0);
    if(!fast){ simulateGames(lob, games, ptsFn, kill); continue; }
    const wf0=CC_WORLD_FAST, wn0=CC_WORLD_FAST_NOISE, we0=CC_WORLD_FAST_EXP;
    CC_WORLD_FAST=true; CC_WORLD_FAST_NOISE=CC_FF_FAST_NOISE; CC_WORLD_FAST_EXP=CC_FF_FAST_EXP; CC_FF_FIX_ELIMS=true;
    try{ simulateGames(lob, games, ptsFn, kill); }
    finally{ CC_WORLD_FAST=wf0; CC_WORLD_FAST_NOISE=wn0; CC_WORLD_FAST_EXP=we0; CC_FF_FIX_ELIMS=false; } }
  return mixed.sort(mgrRankCmp).concat(rest);
}
function mgrCupFieldOf(ev, n, salt){
  const cr=CAREER.career;
  return (mgrEvSize(ev)===1 ? careerSoloField(cr, [], n, true) : careerCupField(cr, [], n, salt, true))||[];
}
/* ПРИЗ КАПА, КАК В КАРЬЕРЕ (его Notion 8.10: «не пишет призовые» — таблица «Клубы по призовым» стояла в $0). Victory Cup без
   сетки призов (ev.pay/payT/placement) платит не за место, а за каждую победу: ev.cash на игрока или CC_VICTORY_CASH_* —
   тем же правилом, что runCareerVictoryNight (cash=wins*rate). Сетка есть — по месту (mgrPrize). */
function mgrCupPrize(ev, place, size, wins){
  if(!ev) return 0;
  if(ccVicPerWin(ev)) return ccVicWinsCash(ev, wins, size);
  if(ev.pay || ev.payT || ev.placement) return mgrPrize(ev, place, size)||0;
  const solo=ev.mode==='solo';
  const rate=ev.cash ? ev.cash*(solo ? 1 : size) : (solo ? CC_VICTORY_CASH_SOLO : Math.round(CC_VICTORY_CASH_DUO*size/2));
  return Math.round((wins||0)*rate);
}
function mgrWorldPrize(ev, place, size, stage, wins){
  if(ev.kind==='fncsSolo'){ const sp=CC_SOLOS_STAGES[ev.stage]; try{ return Math.round((sp && sp.prize ? sp.prize(place) : 0)||0); }catch(e){ return 0; } }
  if(ev.kind==='fncs'){ if(stage) return 0; try{ return Math.round(majorPrize(place)/Math.max(1, careerSquadSize())*size); }catch(e){ return 0; } }
  return mgrCupPrize(ev, place, size, wins);
}
function mgrWorldRow(tm, place, ev, size, stage){
  const sq=tm.squad||[];
  const orgs=[...new Set(sq.map(c=>mgrOrgOf(c)).filter(Boolean))];
  return {place, n:sq.map(c=>c.handle).join(' & ')||tm.name||'-', orgs,
          pts:tm.stagePts!=null ? Math.round(tm.stagePts) : null, el:tm.stageElims!=null ? tm.stageElims : null,
          prize:mgrWorldPrize(ev, place, size, stage, tm.wins), mine:!!tm.isClub || orgs.indexOf(MGR.club.name)>=0};
}
function mgrWorldStore(ev, ranked, played, stage){
  const size=mgrEvSize(ev);
  MGR.results=MGR.results||[];
  const id=ev.id+(stage ? '#'+stage : '');
  if(MGR.results.some(r=>r.id===id && r.day===ev.day && r.year===MGR.year)) return;
  // Клуб уже сыграл это событие своим вечером (mgrCarWorldStore, id 'car:…') — вторая, мировая таблица не нужна.
  if(!played && MGR.results.some(r=>r.id==='car:'+ev.id && r.day===ev.day && r.year===MGR.year)){ if(!stage) mgrWorldMark(ev); return; }
  const rows=[];
  ranked.forEach((tm,i)=>{ if(i<MGR_RESULTS_ROWS || tm.isClub || (tm.squad||[]).some(c=>mgrOrgOf(c)===MGR.club.name)) rows.push(mgrWorldRow(tm, i+1, ev, size, stage)); });
  MGR.results.unshift({id, day:ev.day, year:MGR.year, name:ev.name+(stage ? ' · '+stage : ''), played:!!played, n:ranked.length, rows, mode:ev.mode});
  MGR.results=MGR.results.slice(0, MGR_RESULTS_MAX);
  if(stage) return;
  mgrWorldMark(ev);
  // Призовые клубов за год — копятся здесь (MGR.ctab), а не из обрезанной истории таблиц.
  if(!MGR.ctab || MGR.ctab.year!==MGR.year) MGR.ctab={year:MGR.year, by:{}};
  rows.forEach(row=>{ if(!row.orgs.length) return; row.orgs.forEach(o=>{ const b=MGR.ctab.by[o]=MGR.ctab.by[o]||{org:o, prize:0, wins:0, top3:0, events:0};
    b.prize+=Math.round((row.prize||0)/row.orgs.length); b.events++; if(row.place===1) b.wins++; if(row.place<=3) b.top3++; }); });
  const w=rows[0]; if(w) mgrWorldPost('win', {ev:ev.name, n:w.n, orgs:w.orgs.join(', ')});
  /* МЕДИА КАК В КАРЬЕРЕ (его слова 8.10: «Fortnite Competitive нет в медиа, хочу медиа с таблицами, как в карьере игрока»):
     @FNCompetitive постит итоги капа картинкой-таблицей (ccShotHTML карьеры): топ-10 — флаги, ники, элимы, очки. */
  try{
    const tbl={cap:ev.name, mode:(mgrTW().fmt||{})[ev.mode]||'', rows:ranked.slice(0, 10).map((tm,i)=>({p:i+1, n:(tm.squad||[]).map(c=>c.handle).join(' & ')||tm.name||'-',
      f:(tm.squad||[]).map(c=>c.nat).filter(Boolean), s:Math.round(tm.stagePts||0), e:tm.stageElims||0, m:(tm.stageLog||[]).length||null, w:tm.wins||0}))};
    const mine=ranked.findIndex(tm=>tm.isClub); if(mine>=10){ const tm=ranked[mine]; tbl.pin={p:mine+1, n:(tm.squad||[]).map(c=>c.handle).join(' & '), s:Math.round(tm.stagePts||0), e:tm.stageElims||0, m:(tm.stageLog||[]).length||null, w:tm.wins||0}; tbl.me=tbl.pin.n; }
    else if(mine>=0) tbl.me=tbl.rows[mine].n;
    const ru=(typeof LANG!=='undefined' && LANG==='ru');
    MGR.wfeed=MGR.wfeed||[];
    MGR.wfeed.unshift({id:'w'+(MGR.sid=(MGR.sid||0)+1), day:ev.day, kind:'fc', fc:true, text:(ru ? 'Итоги: ' : 'Results: ')+ev.name+' 🏆', tbl,
      likes:Math.round(4000+careerRng(ccHashStr('fc|'+ev.id+'|'+ev.day))()*9000)});
    MGR.wfeed=MGR.wfeed.slice(0, MGR_WFEED_MAX);
  }catch(e){}
  try{ mgrWorldPlayerPosts(ev, ranked); }catch(e){}
}
function mgrWorldSim(ev){
  if(!ev || ev.kind==='ewc' || mgrWorldDone(ev)) return;
  const size=mgrEvSize(ev), seed=ev.id+'|'+ev.day+'|'+MGR.year, cr=CAREER.career, d0=cr.day;
  /* Размер команды капа — и для сборки поля: careerCupField собирает составы по careerSquadSize(), то есть по году карьеры
     (аудит 21.10: трио- и сквад-капы мира 2024 шли парами — «Trios Cash Cup» с «TaySon & Veno»). */
  const pm=CARD_MODE, ps=squadSize, pd=drafted, pes=CC_EVENT_SIZE; CARD_MODE=true; squadSize=size; drafted=[]; CC_EVENT_SIZE=size;
  if(ev.day>d0) cr.day=ev.day;   // поле — тем днём, когда кап идёт
  try{
    if(ev.kind==='fncs'){
      const qField=careerCupField(cr, [], ccTeams(100), 'mgrwq|'+seed, true, (typeof CC_FIELD_SHARP!=='undefined' && CC_FIELD_SHARP.final) || undefined)||[];
      if(qField.length){
        const q=mgrEngineRank(qField, 6, victoryR1Points, CC_VICTORY_R1_KILL, qField.length, 'q|'+seed, []);
        mgrWorldStore(ev, q, false, mgrT2().fncsQ);
        const fin=q.slice(0, ccTeams(33)); simulateGames(fin, 10, majorPoints, CC_M24_KILL);
        const pDay=CC_PRIZE_DAY; CC_PRIZE_DAY=ev.day; mgrWorldStore(ev, fin.slice().sort(mgrRankCmp), false); CC_PRIZE_DAY=pDay;
      }
    } else if(ev.kind==='fncsSolo'){
      const sp=CC_SOLOS_STAGES[ev.stage]||{}, n=sp.field||100;
      /* Игроки клуба в мировом поле не сидят: в финал они попадают только своими вечерами (mgrCarEvents). Иначе мир сажал
         вылетевших в Гранд-финал — в таблице «мои прошли в гранды», а вечера у клуба нет и призовые не идут (ТГ 8.11). */
      const field=careerSoloField(cr, mgrOwned(), n+1, false, 'final')||[];   // отдаёт size-1 (место под «тебя»)
      if(field.length) mgrWorldStore(ev, mgrEngineRank(field.slice(0, n), sp.games||10, sp.pts||victoryR1Points, sp.kill||2, sp.reload ? ccReloadLobby(1) : 100, seed, []), false);
    } else {
      const field=mgrCupFieldOf(ev, Math.max(20, careerVictoryField(size===1)||50), 'mgrw|'+ev.id+'|'+MGR.year);
      if(field.length) mgrWorldStore(ev, mgrEngineRank(field, CC_VICTORY_R1_GAMES, victoryR1Points, CC_VICTORY_R1_KILL, ccVictoryLobby(ev, size===1)||50, seed, []), false);
    }
  }catch(e){ console.error('mgrWorldSim', e); }
  finally{ cr.day=d0; CARD_MODE=pm; squadSize=ps; drafted=pd; CC_EVENT_SIZE=pes; }
  mgrWorldMark(ev);
}
function mgrWorldCatchUp(lim){ mgrWorldPending(lim).slice(0, 200).forEach(ev=>{ try{ mgrWorldSim(ev); }catch(e){ mgrWorldMark(ev); } }); }
function mgrYield(){ return (typeof ccYield==='function') ? ccYield() : new Promise(res=>setTimeout(res, 0)); }
async function mgrWorldCatchUpLive(lim){
  const list=mgrWorldPending(lim); if(!list.length) return;
  for(let i=0; i<list.length; i++){ mgrFfBar(i+1, list.length, list[i].name); try{ mgrWorldSim(list[i]); }catch(e){ mgrWorldMark(list[i]); } await mgrYield(); }
  mgrFfBarOff();
}
function mgrTW(){
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  return ru ? {h:'Турниры мира', watch:'Смотреть', sim:'Симулировать', club:'★ клуб', play:'Матчевый день', none:'Турниров больше нет', sim2:'Симуляция', mine:'К нашим ↓', back:'К таблицам', fmt:{solo:'соло', duo:'дуо', trio:'трио', squad:'сквад'}, focus:'Камера на', all:'Все турниры'}
            : ({fr:()=>({h:'Tournois mondiaux', watch:'Regarder', sim:'Simuler', club:'★ club', play:'Jour de match', none:'Plus de tournois', sim2:'Simulation', mine:'Nos lignes ↓', back:'Aux classements', fmt:{solo:'solo', duo:'duos', trio:'trios', squad:'squads'}, focus:'Caméra sur', all:'Tous les tournois'}), it:()=>({h:'Tornei mondiali', watch:'Guarda', sim:'Simula', club:'★ club', play:'Giorno di gara', none:'Nessun altro torneo', sim2:'Simulazione', mine:'Le nostre righe ↓', back:'Alle classifiche', fmt:{solo:'solo', duo:'duo', trio:'trio', squad:'squad'}, focus:'Camera su', all:'Tutti i tornei'}), pt:()=>({h:'Torneios mundiais', watch:'Assistir', sim:'Simular', club:'★ clube', play:'Dia de jogo', none:'Sem mais torneios', sim2:'Simulando', mine:'Nossas linhas ↓', back:'Para as tabelas', fmt:{solo:'solo', duo:'duos', trio:'trios', squad:'squads'}, focus:'Câmera em', all:'Todos os torneios'}), de:()=>({h:'Weltweite Turniere', watch:'Zuschauen', sim:'Simulieren', club:'★ Club', play:'Spieltag', none:'Keine Turniere mehr', sim2:'Simulation läuft', mine:'Unsere Zeilen ↓', back:'Zu den Tabellen', fmt:{solo:'Solo', duo:'Duos', trio:'Trios', squad:'Squads'}, focus:'Kamera auf', all:'Alle Turniere'}), es:()=>({h:'Torneos mundiales', watch:'Ver', sim:'Simular', club:'★ club', play:'Día de partido', none:'No hay más torneos', sim2:'Simulando', mine:'Nuestras filas ↓', back:'A las tablas', fmt:{solo:'solo', duo:'dúos', trio:'tríos', squad:'squads'}, focus:'Cámara en', all:'Todos los torneos'})}[LANG]||(()=>({h:'World tournaments', watch:'Watch', sim:'Simulate', club:'★ club', play:'Match day', none:'No more tournaments', sim2:'Simulating', mine:'Our rows ↓', back:'To tables', fmt:{solo:'solo', duo:'duos', trio:'trios', squad:'squads'}, focus:'Camera on', all:'All tournaments'})))();
}
// Посты игроков мира (его слово 8.10: «медиа, чтоб можно было смотреть за миром — посты игроков и т. д.»): после капа
// пишут победитель, иногда призёры, кто чуть-чуть не дотянул, и наши игроки. Аватар — портрет карточки.
function mgrTP(){
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  return ru ? {win:[(e,p,m)=>e+' — 1-е место 🏆 '+m, (e,p,m)=>'Выиграли '+e+'! '+m+' 🐐', (e,p,m)=>'GG '+e+'. Победа 🏆 '+m],
               pod:[(e,p,m)=>'#'+p+' на '+e+'. Неплохо, но мы за первым '+m, (e,p,m)=>e+': #'+p+' 🥉 '+m],
               near:[(e,p)=>'#'+p+' на '+e+'… чуть-чуть не хватило', (e,p)=>'обидно, #'+p+' на '+e+'. завтра заново'],
               club:[(e,p,m)=>'#'+p+' на '+e+' '+m, (e,p)=>e+' — #'+p+'. работаем 💪']}
            : ({fr:()=>({win:[(e,p,m)=>e+' — 1re place 🏆 '+m, (e,p,m)=>e+' remporté ! '+m+' 🐐', (e,p,m)=>'GG '+e+'. W 🏆 '+m],
               pod:[(e,p,m)=>'#'+p+' à '+e+'. Pas mal, on vise la 1re place '+m, (e,p,m)=>e+' : #'+p+' 🥉 '+m],
               near:[(e,p)=>'#'+p+' à '+e+'… si près', (e,p)=>'dur, #'+p+' à '+e+'. on remet ça demain'],
               club:[(e,p,m)=>'#'+p+' à '+e+' '+m, (e,p)=>e+' — #'+p+'. retour au boulot 💪']}), it:()=>({win:[(e,p,m)=>e+' — 1º posto 🏆 '+m, (e,p,m)=>'Vinto '+e+'! '+m+' 🐐', (e,p,m)=>'GG '+e+'. W 🏆 '+m],
               pod:[(e,p,m)=>'#'+p+' a '+e+'. Non male, puntiamo al 1º '+m, (e,p,m)=>e+': #'+p+' 🥉 '+m],
               near:[(e,p)=>'#'+p+' a '+e+'… così vicini', (e,p)=>'dura, #'+p+' a '+e+'. di nuovo domani'],
               club:[(e,p,m)=>'#'+p+' a '+e+' '+m, (e,p)=>e+' — #'+p+'. si torna al lavoro 💪']}), pt:()=>({win:[(e,p,m)=>e+' — 1º lugar 🏆 '+m, (e,p,m)=>'Ganhamos '+e+'! '+m+' 🐐', (e,p,m)=>'GG '+e+'. W 🏆 '+m],
               pod:[(e,p,m)=>'#'+p+' em '+e+'. Nada mal, vamos atrás do 1º '+m, (e,p,m)=>e+': #'+p+' 🥉 '+m],
               near:[(e,p)=>'#'+p+' em '+e+'… foi por pouco', (e,p)=>'dureza, #'+p+' em '+e+'. amanhã tem mais'],
               club:[(e,p,m)=>'#'+p+' em '+e+' '+m, (e,p)=>e+' — #'+p+'. de volta ao trabalho 💪']}), de:()=>({win:[(e,p,m)=>e+' — Platz 1 🏆 '+m, (e,p,m)=>e+' gewonnen! '+m+' 🐐', (e,p,m)=>'GG '+e+'. W 🏆 '+m],
               pod:[(e,p,m)=>'#'+p+' bei '+e+'. Nicht schlecht, wir wollen Platz 1 '+m, (e,p,m)=>e+': #'+p+' 🥉 '+m],
               near:[(e,p)=>'#'+p+' bei '+e+'… so knapp', (e,p)=>'bitter, #'+p+' bei '+e+'. morgen wieder'],
               club:[(e,p,m)=>'#'+p+' bei '+e+' '+m, (e,p)=>e+' — #'+p+'. zurück an die Arbeit 💪']}), es:()=>({win:[(e,p,m)=>e+' — 1.er lugar 🏆 '+m, (e,p,m)=>'¡Ganamos '+e+'! '+m+' 🐐', (e,p,m)=>'GG '+e+'. W 🏆 '+m],
               pod:[(e,p,m)=>'#'+p+' en '+e+'. Nada mal, vamos por el 1.º '+m, (e,p,m)=>e+': #'+p+' 🥉 '+m],
               near:[(e,p)=>'#'+p+' en '+e+'… por poco', (e,p)=>'duro, #'+p+' en '+e+'. mañana otra vez'],
               club:[(e,p,m)=>'#'+p+' en '+e+' '+m, (e,p)=>e+' — #'+p+'. a seguir trabajando 💪']})}[LANG]||(()=>({win:[(e,p,m)=>e+' — 1st place 🏆 '+m, (e,p,m)=>'Won '+e+'! '+m+' 🐐', (e,p,m)=>'GG '+e+'. W 🏆 '+m],
               pod:[(e,p,m)=>'#'+p+' at '+e+'. Not bad, coming for 1st '+m, (e,p,m)=>e+': #'+p+' 🥉 '+m],
               near:[(e,p)=>'#'+p+' at '+e+'… so close', (e,p)=>'rough, #'+p+' at '+e+'. again tomorrow'],
               club:[(e,p,m)=>'#'+p+' at '+e+' '+m, (e,p)=>e+' — #'+p+'. back to work 💪']})))();
}
function mgrWorldPlayerPosts(ev, ranked){
  const P=mgrTP(), rnd=careerRng(ccHashStr('mgrpp|'+ev.id+'|'+ev.day+'|'+MGR.year));
  MGR.wfeed=MGR.wfeed||[];
  const say=(tm, place, kind)=>{
    const sq=(tm && tm.squad)||[]; if(!sq.length) return;
    const c=sq[Math.floor(rnd()*sq.length)], mates=sq.filter(x=>x!==c).map(x=>'@'+x.handle).join(' ');
    const list=P[kind], f=list[Math.floor(rnd()*list.length)];
    let photo=null; try{ photo=photoURL(c)||null; }catch(e){}
    MGR.wfeed.unshift({id:'w'+(MGR.sid=(MGR.sid||0)+1), day:ev.day, kind:'p', by:c.handle, org:mgrOrgOf(c)||'', photo, text:f(ev.name, place, mates),
      likes:Math.round((kind==='win' ? 3000 : kind==='pod' ? 1200 : 400)*(0.5+rnd()))});
  };
  if(ranked[0]) say(ranked[0], 1, 'win');
  if(ranked[1] && rnd()<0.6) say(ranked[1], 2, 'pod');
  if(ranked[2] && rnd()<0.4) say(ranked[2], 3, 'pod');
  const near=ranked.slice(3, 10); if(near.length && rnd()<0.5){ const t=near[Math.floor(rnd()*near.length)]; say(t, ranked.indexOf(t)+1, 'near'); }
  ranked.forEach((tm,i)=>{ if(tm.isClub && i>2 && rnd()<0.7) say(tm, i+1, 'club'); });
  MGR.wfeed=MGR.wfeed.slice(0, MGR_WFEED_MAX);
}
function mgrWorldPost(kind, d){
  MGR.wfeed=MGR.wfeed||[];
  MGR.wfeed.unshift({id:'w'+(MGR.sid=(MGR.sid||0)+1), day:CAREER.career.day, kind, text:mgrT9().wpost[kind](d),
    likes:Math.round(200+careerRng(ccHashStr('wl|'+kind+'|'+JSON.stringify(d)))()*3000)});
  MGR.wfeed=MGR.wfeed.slice(0, MGR_WFEED_MAX);
}
function mgrClubTable(){
  if(MGR.ctab && MGR.ctab.year===MGR.year && Object.keys(MGR.ctab.by).length) return Object.values(MGR.ctab.by).sort((a,b)=>b.prize-a.prize || b.wins-a.wins);
  const by={};
  (MGR.results||[]).filter(r=>r.year===MGR.year).forEach(r=>r.rows.forEach(row=>{
    const orgs=row.orgs.length ? row.orgs : [];
    orgs.forEach(o=>{ const b=by[o]=by[o]||{org:o, prize:0, wins:0, top3:0, events:0}; b.prize+=Math.round((row.prize||0)/orgs.length); b.events++; if(row.place===1) b.wins++; if(row.place<=3) b.top3++; });
  }));
  return Object.values(by).sort((a,b)=>b.prize-a.prize || b.wins-a.wins);
}
function mgrWorldEventsHTML(){
  const T9=mgrT9(), W=mgrTW(), list=(MGR.results||[]).filter(r=>r.year===MGR.year);
  if(!list.length) return '<div class="ch-tile"><div class="ch-empty">'+esc(T9.wNone)+'</div></div>';
  return list.map((r,i)=>{ const mine=r.rows.some(x=>x.mine || x.orgs.indexOf(MGR.club.name)>=0);
    return '<details class="ch-tile mgw-ev"'+(i===0 ? ' open' : '')+'><summary><b>'+esc(r.name)+'</b> <small>'+esc(ccDayLabel(r.day))+' · '+(r.mode ? esc(W.fmt[r.mode]||r.mode)+' · ' : '')+(r.played ? esc(T9.wPlayed) : esc(T9.wSim))+' · '+r.n+'</small>'+(mine ? ' <i class="mgw-minetag">★</i>' : '')+'</summary>'+
    (mine ? '<button class="cc-back mgw-jump" onclick="mgrJumpMine(this)">'+esc(W.mine)+'</button>' : '')+
    '<div class="mgw-scroll"><table class="mgw-t"><tr><th>#</th><th>'+esc(T9.wTeam)+'</th><th>'+esc(T9.wOrg)+'</th><th>'+esc(T9.wPts)+'</th><th>$</th></tr>'+
    r.rows.map((x,j)=>(j>0 && x.place>r.rows[j-1].place+1 ? '<tr class="mgw-gap"><td colspan="5">…</td></tr>' : '')+'<tr class="'+(x.mine || x.orgs.indexOf(MGR.club.name)>=0 ? 'mine' : '')+'"><td>'+x.place+'</td><td>'+esc(x.n)+'</td><td>'+esc(x.orgs.join(', ')||'-')+'</td><td>'+(x.pts!=null ? x.pts : '-')+'</td><td>'+(x.prize ? mgrMoney(x.prize) : '')+'</td></tr>').join('')+
    '</table></div></details>'; }).join('');
}
function mgrJumpMine(btn){
  const d=btn.closest('.mgw-ev'), row=d && d.querySelector('tr.mine'), box=d && d.querySelector('.mgw-scroll');
  if(row && box){ box.scrollTop=Math.max(0, row.offsetTop-box.clientHeight/2); row.classList.add('mgw-flash'); setTimeout(()=>row.classList.remove('mgw-flash'), 1200); }
}
function mgrWorldClubsHTML(){
  const T9=mgrT9(), list=mgrClubTable();
  if(!list.length) return '<div class="ch-tile"><div class="ch-empty">'+esc(T9.wNone)+'</div></div>';
  return '<div class="ch-tile"><h4>'+esc(T9.wClubsH)+'</h4><table class="mgw-t">'+
    '<tr><th>#</th><th>'+esc(T9.wOrg)+'</th><th>$</th><th>🏆</th><th>Top-3</th><th>'+esc(T9.wEvN)+'</th></tr>'+
    list.slice(0, 40).map((b,i)=>'<tr class="mgw-club'+(b.org===MGR.club.name ? ' mine' : '')+'"><td>'+(i+1)+'</td><td><span class="mgw-logo">'+mgrLogo(b.org, false)+'</span>'+esc(b.org)+'</td><td>'+mgrMoney(b.prize)+'</td><td>'+b.wins+'</td><td>'+b.top3+'</td><td>'+b.events+'</td></tr>').join('')+'</table></div>';
}
function mgrWorldFeedHTML(){
  const T9=mgrT9(), list=MGR.wfeed||[];
  if(!list.length) return '<div class="ch-tile"><div class="ch-empty">'+esc(T9.wNone)+'</div></div>';
  const ava=p=>p.fc ? '<span class="mgp-ava mgp-pl"><img src="'+PHOTO_DIR+CC_PRESS.av+'" alt="" onerror="this.remove()"><i>FC</i></span>'
    : p.club ? '<span class="mgp-ava mgp-clubav">'+mgrLogo(p.club, false, 30)+'</span>'
    : p.by ? '<span class="mgp-ava mgp-pl">'+(p.photo ? '<img src="'+esc(p.photo)+'" alt="" loading="lazy" onerror="this.remove()">' : '')+'<i>'+esc(String(p.by).slice(0,2).toUpperCase())+'</i></span>'
                    : '<span class="mgp-ava">'+mgrCrestSVG({color:'#7aa2ff', shape:'round', ini:'FI'}, 26)+'</span>';
  return '<div class="ch-tile mgp"><h4>'+esc(T9.wMedia)+'</h4>'+list.map(p=>'<div class="mgp-post'+(p.by ? ' mgp-player' : '')+'">'+ava(p)+
    '<div><b>'+esc(p.fc ? CC_PRESS.name : p.club ? p.club : (p.by||'FNCS Insider'))+'</b>'+(p.fc ? ' <span class="mgp-ver">✔</span>' : '')+(p.org ? ' <span class="mgp-org">'+mgrLogo(p.org, false)+'</span>' : '')+' <small>@'+esc(p.fc ? CC_PRESS.handle : p.club ? String(p.club).replace(/\s+/g,'') : p.by ? String(p.by).replace(/\s+/g,'') : 'FNCSInsider')+' · '+esc(ccDayLabel(p.day))+'</small><p>'+esc(p.text)+'</p>'+(p.tbl ? ccShotHTML(p.tbl) : '')+'<small class="mgp-likes">♥ '+ccNum(p.likes)+'</small></div></div>').join('')+'</div>';
}
function mgrFeedWeek(d){
  const rnd=careerRng(ccHashStr('mgrrumor|'+MGR.club.name+'|'+d));
  if(rnd()>0.25) return;
  const top=mgrAll().map(h=>({h, r:ccCardOvr(mgrCard(h))||0})).sort((a,b)=>b.r-a.r).slice(0, 3);
  let clubs=[]; try{ clubs=[...new Set((ccSceneRoster(MGR.region)||[]).map(c=>mgrOrgOf(c)).filter(o=>o && o!==MGR.club.name))]; }catch(e){}
  if(!top.length || !clubs.length) return;
  mgrFeedPost('rumor', {h:top[Math.floor(rnd()*top.length)].h, club:clubs[Math.floor(rnd()*clubs.length)]});
}
function mgrFeedHTML(){
  const T9=mgrT9(), list=MGR.feed||[];
  if(!list.length) return '<div class="ch-tile"><div class="ch-empty">'+esc(T9.feedEmpty)+'</div></div>';
  return '<div class="ch-tile mgp"><h4>'+esc(T9.feed)+'</h4>'+list.map(p=>{
    const club=p.by==='club';
    return '<div class="mgp-post"><span class="mgp-ava">'+(club ? mgrLogo(MGR.club.name, false) : mgrCrestSVG({color:'#7aa2ff', shape:'round', ini:'FI'}, 26))+'</span>'+
      '<div><b>'+esc(club ? MGR.club.name : 'FNCS Insider')+'</b> <small>'+esc(club ? '@'+MGR.club.name.replace(/\s+/g, '') : '@FNCSInsider')+' · '+esc(ccDayLabel(p.day))+'</small>'+
      '<p>'+esc(p.text)+'</p>'+(p.tbl ? ccShotHTML(p.tbl) : '')+'<small class="mgp-likes">♥ '+ccNum(p.likes)+'</small></div></div>'; }).join('')+'</div>';
}
/* КРИЭЙТОРЫ КЛУБА (его выбор 7.10, пункт 2): настоящие стримеры Про-Ама своего региона, подписчики
   Twitch — CC_PROAM_TWITCH, аватарки — ccProAmAvatar. До трёх. Охват по логарифму подписчиков:
   ставка 500 + охват³×20000 в месяц, доход (мерч, спонсоры) ×1.6 на репутацию клуба, +1 репутации
   за каждого в месяц; звезда не идёт в клуб, где репутация ниже охват×60. Числа — оценка режима. */
const MGR_CREATOR_MAX=3, MGR_CREATOR_REP_CAP=70;
/* БОЛЬШЕ КРЕАТОРОВ (его слово 8.10: «и можно больше креаторов добавить список»): к составу Про-Ама региона —
   известные Fortnite-креаторы и стримеры региона, проверенные на Twitch 8.10.2026 (логин, фолловеры, аватарка —
   tools/fetch-creators-more.js, photos/creators/). [имя, логин, фолловеры, файл]. EU берёт и СНГ, OCE/ME — Азию. */
const CC_CREATORS_MORE={"EXTRA":[["IShowSpeed","ishowspeed",6233255,"ishowspeed.png"]],"EU":[["Vikkstar123","vikkstar123",757779,"vikkstar123.png"],["Mongraal","mongraal",7192823,"mongraal.png"],["MrSavage","mrsavage",4661672,"mrsavage.png"],["benjyfishy","benjyfishy",4098835,"benjyfishy.png"],["Wolfiez","wolfiez",776969,"wolfiez.png"],["auronplay","auronplay",17110547,"auronplay.png"],["Willyrex","willyrex",1434952,"willyrex.png"],["VEGETTA777","vegetta777",3263193,"vegetta777.png"],["Gotaga","gotaga",4672472,"gotaga.png"],["Michou","michou",2362067,"michou.png"],["Inoxtag","inoxtag",2062855,"inoxtag.png"],["MontanaBlack88","montanablack88",5773562,"montanablack88.png"],["Trymacs","trymacs",3960579,"trymacs.png"],["Papaplatte","papaplatte",3166898,"papaplatte.png"],["rewinside","rewinside",1938822,"rewinside.png"],["POW3R","pow3r",1995708,"pow3r.png"],["Th0masHD","th0mashd",121313,"th0mashd.png"],["kinstaar","kinstaar",433429,"kinstaar.png"],["nayte","nayte",217957,"nayte.png"],["TaySon","tayson",664224,"tayson.png"],["queasy","queasy",367066,"queasy.png"],["Malibuca","malibuca",585167,"malibuca.png"],["Skite","skite",255425,"skite.png"],["Fastroki","fastroki",63316,"fastroki.png"]],"NAC":[["Ninja","ninja",19232683,"ninja.png"],["Kdog","chillykdog",131000,"chillykdog.jpg"],["Tfue","tfue",11525810,"tfue.png"],["SypherPK","sypherpk",7229506,"sypherpk.png"],["NickEh30","nickeh30",5800736,"nickeh30.png"],["Bugha","bugha",5479774,"bugha.png"],["Clix","clix",8684095,"clix.png"],["Myth","myth",7258444,"myth.png"],["DrLupo","drlupo",4381697,"drlupo.png"],["TimTheTatman","timthetatman",7614349,"timthetatman.png"],["CouRageJD","couragejd",2365795,"couragejd.png"],["Cizzorz","cizzorz",1950977,"cizzorz.png"],["LuluLuvely","lululuvely",1344534,"lululuvely.png"],["Valkyrae","valkyrae",1674466,"valkyrae.png"],["Agent00","agent00",3532238,"agent00.png"],["dakotaz","dakotaz",4629027,"dakotaz.png"],["Symfuhny","symfuhny",4125294,"symfuhny.png"],["hamlinz","hamlinz",2493137,"hamlinz.png"],["Zayt","zayt",282889,"zayt.png"],["mero","mero",476719,"mero.png"],["Peterbot","peterbot",1230900,"peterbot.png"],["cooper","cooper",386498,"cooper.png"],["Reet","reet",1112557,"reet.png"],["acorn","acorn",246426,"acorn.png"],["Bizzle","bizzle",345949,"bizzle.png"],["EpikWhale","epikwhale",672950,"epikwhale.png"],["Avery","avery",153790,"avery.png"],["Ajerss","ajerss",118126,"ajerss.png"]],"BR":[["CEROL","cerol",79456,"cerol.png"],["Coringa","coringa",7255867,"coringa.png"],["NOBRU","nobru",3790511,"nobru.png"]],"CIS":[["buster","buster",5267845,"buster.png"],["bratishkinoff","bratishkinoff",3794334,"bratishkinoff.png"],["7ssk7","7ssk7",222081,"7ssk7.png"]],"ASIA":[["muselk","muselk",396900,"muselk.png"],["Fresh","fresh",4364509,"fresh.png"],["Lachlan","lachlan",882860,"lachlan.png"],["Crayator","crayator",807720,"crayator.png"],["Jacque","jacque",109684,"jacque.png"]]};
/* Действующие про-игроки — не креаторы (его слово 8.10: «тут много действующих про игроков в креаторах»): из списка
   выпадает каждый, кто в этом году есть игроком на сцене любого региона (ccSceneRoster), по нику и по логину Twitch. */
/* Креаторы — про Fortnite (его слова 8.10: «креаторы должны быть связаны с Фортнайтом», «у нас же есть креаторы с Про-Ама»):
   основа — приглашённые Epic на Про-Ам (CC_PROAM_*), из добавленных каналов — только известные именно по Fortnite. */
const MGR_FN_CREATORS=new Set(['ninja','tfue','sypherpk','nickeh30','myth','cizzorz','agent00','dakotaz','symfuhny','hamlinz','zayt','bizzle',
  'lululuvely','benjyfishy','buster','ishowspeed','muselk','fresh','lachlan','crayator','jacque','coringa','cerol','inoxtag','gotaga','chillykdog']);   // Kdog: YouTube 131K подписчиков (30.11), код KDOG
let MGR_ACTIVE_PROS=null;
function mgrActivePros(){
  const key=MGR.year+'|'+mgrDataYear();
  if(MGR_ACTIVE_PROS && MGR_ACTIVE_PROS.key===key) return MGR_ACTIVE_PROS.set;
  const set=new Set();
  ['EU','NAC','NAW','BR','OCE','ASIA','ME'].forEach(rg=>{ try{ (ccSceneRoster(rg)||[]).forEach(c=>{ if(c && c.handle) set.add(hKey(c.handle)); }); }catch(e){} });
  // и все, кто играл FNCS в 2023–2026 (карточки сезонов e/f/t/m): Kinstaar, Skite, Peterbot не креаторы и в 2019-м.
  // Сезон в карточке записан текстом («FNCS 2025 Major 3 — Grand Finals»), поэтому год ищется в нём.
  try{ PLAYERS.forEach(c=>{ if(c && c.handle && /\b20(2[3-6])\b/.test(String(c.event||''))) set.add(hKey(c.handle)); }); }catch(e){}
  // Игроки, а не креаторы, хотя последние карточки в данных старые.
  ['kinstaar','skite','nayte','wolfiez','avery'].forEach(h=>set.add(h));
  MGR_ACTIVE_PROS={key, set};
  return set;
}
function mgrCreatorList(){
  const reg=MGR.region, key={NAW:'NAC', OCE:'ASIA', ME:'ASIA'}[reg]||reg;
  const out=[], seen=new Set();
  /* Все креаторы мира (его слово 8.10: «и нет At0m и MIRWANA и других креаторов»): клуб может подписать любого, свой
     регион — первым. Про-Ам — по регионам (с СНГ), затем каналы CC_CREATORS_MORE. */
  const order=[key].concat(['EU','CIS','NAC','BR','ASIA'].filter(x=>x!==key)).concat(key==='EU' ? [] : []);
  const proam=n=>{ if(!CC_PROAM_TWITCH[n]) return; const l=String(CC_PROAM_TWITCH[n][0]).toLowerCase(); if(seen.has(l)) return; seen.add(l);
    out.push({name:n, followers:CC_PROAM_TWITCH[n][1]||0, login:CC_PROAM_TWITCH[n][0], ava:ccProAmAvatar(n), reg:null}); };
  const more=([n, login, f, file])=>{ const l=String(login).toLowerCase(); if(seen.has(l) || !MGR_FN_CREATORS.has(l)) return; seen.add(l);
    out.push({name:n, followers:f||0, login, ava:'photos/creators/'+file}); };
  order.concat(['EXTRA']).forEach(rg=>{ (CC_PROAM_CREATORS_BY_REGION[rg]||[]).forEach(proam); (CC_CREATORS_MORE[rg]||[]).forEach(more); });   // EXTRA — по его просьбе (IShowSpeed)
  const pros=mgrActivePros();
  // Про-Ам — приглашены Epic как креаторы: фильтр «действующий про» только для добавленных каналов.
  return out.filter(c=>CC_PROAM_TWITCH[c.name] || MGR_FN_CREATORS.has(String(c.login).toLowerCase()) || (!pros.has(hKey(c.name)) && !pros.has(hKey(c.login))) || (MGR.creators||[]).indexOf(c.name)>=0);
}
/* РЕЙТИНГ КРЕАТОРА (его слово 8.10: «и рейтинги сделать контент-креаторам»): охват по логарифму фолловеров Twitch —
   5K → 50, 50K → 60, 500K → 70, 5M → 80; +4 тем, кого Epic звал на Про-Ам; потолок 95. Оценка режима. */
function mgrCreatorRating(c){
  const f=Math.max(1000, c.followers||0);
  let r=50+10*Math.log10(f/5000);
  if(typeof CC_PROAM_TWITCH!=='undefined' && CC_PROAM_TWITCH[c.name]) r+=4;
  return Math.max(45, Math.min(95, Math.round(r)));
}
function mgrCreatorPull(c){ return Math.max(0, Math.min(1, Math.log10(Math.max(1000, c.followers||0)/1000)/Math.log10(20000))); }
/* Ставка креатора — от рейтинга (его слово 8.10: «креаторам будто мало зп, даже у кого 100к фоловеров — нереалистично»):
   1 500 × 1,12^(рейтинг−50) в месяц: 50K → ~$4,6k, 500K → ~$14,5k, 5M → ~$45k, 20M → ~$95k. Оценка режима. */
function mgrCreatorFee(c){ return Math.round(1500*Math.pow(1.12, mgrCreatorRating(c)-50)/100)*100; }
function mgrCreatorIncome(c){ const rep=MGR.club.rep!=null ? MGR.club.rep : 50; return Math.round(mgrCreatorFee(c)*(0.55+0.6*rep/100)/100)*100; }   // мерч и спонсоры: окупается с репутации 75, ниже — вложение в охват
function mgrCreatorNet(){ return (MGR.creators||[]).reduce((s,n)=>{ const c=mgrCreatorList().find(x=>x.name===n); return c ? s+mgrCreatorIncome(c)-mgrCreatorFee(c) : s; }, 0); }
/* Рынок креаторов: крупные каналы стоят по контракту в клубах региона, их выкупают из трансферного бюджета;
   до 50K фолловеров все свободны. Клубы раз в месяц подписывают свободных, отпускают своих и шлют предложения
   за наших. Владелец лениво кладётся в MGR.crOwn ('' = свободен), дальше живёт там. */
const MGR_CR_BUYOUT_M=6, MGR_CR_FREE_BID_M=2, MGR_CR_BID_P=0.1, MGR_CR_SIGN_P=0.04, MGR_CR_FREE_P=0.03;
let MGR_CR_CLUBS=null;
function mgrCrClubs(){
  const key=mgrDataYear()+'|'+MGR.region+'|'+MGR.club.name;
  if(MGR_CR_CLUBS && MGR_CR_CLUBS.key===key) return MGR_CR_CLUBS.list;
  let list=[]; try{ list=mgrClubsFor(mgrDataYear(), MGR.region).filter(c=>!c.small && c.name!==MGR.club.name).sort((a,b)=>(b.avg||0)-(a.avg||0)).slice(0, 14).map(c=>c.name); }catch(e){}
  MGR_CR_CLUBS={key, list}; return list;
}
function mgrCrOwner(c){
  MGR.crOwn=MGR.crOwn||{};
  if((MGR.creators||[]).indexOf(c.name)>=0) return MGR.club.name;
  if(MGR.crOwn[c.name]!=null) return MGR.crOwn[c.name];
  const r=mgrCreatorRating(c), clubs=mgrCrClubs(), h=ccHashStr('crown|'+c.name+'|'+MGR.club.name);
  const own=r>=60 && clubs.length && (h%100)<Math.round((r-55)*2.5) ? clubs[(h>>>7)%clubs.length] : '';
  MGR.crOwn[c.name]=own; return own;
}
function mgrCreatorBuyout(c){ const o=mgrCrOwner(c); return o && o!==MGR.club.name ? Math.round(mgrCreatorFee(c)*MGR_CR_BUYOUT_M/1000)*1000 : 0; }
function mgrCreatorSign(name){
  MGR.creators=MGR.creators||[];
  const c=mgrCreatorList().find(x=>x.name===name);
  if(!c || MGR.creators.indexOf(name)>=0 || MGR.creators.length>=MGR_CREATOR_MAX) return false;
  if((MGR.club.rep!=null ? MGR.club.rep : 50)<mgrCreatorPull(c)*60){ mgrToast(mgrT9().crNo(name)); return false; }
  const bo=mgrCreatorBuyout(c), from=mgrCrOwner(c);
  if(bo && bo>(MGR.club.transfer!=null ? MGR.club.transfer : MGR.club.cash)){ mgrToast(mgrCrT().noMoney(mgrMoney(bo))); return false; }
  if(bo){ MGR.club.cash-=bo; if(MGR.club.transfer!=null) MGR.club.transfer=Math.max(0, MGR.club.transfer-bo);
    mgrToast(mgrCrT().bought(name, from, mgrMoney(bo))); }
  MGR.crOwn=MGR.crOwn||{}; MGR.crOwn[name]=MGR.club.name;
  MGR.crPaid=MGR.crPaid||{}; MGR.crPaid[name]=bo;   // цена предложений за него считается от уплаченного
  MGR.crBids=(MGR.crBids||[]).filter(b=>b.name!==name);
  MGR.creators.push(name); if(typeof mgrFeedPost==='function') mgrFeedPost('creator', {h:name}); mgrSave(); return true;
}
function mgrCreatorDrop(name){ MGR.creators=(MGR.creators||[]).filter(n=>n!==name); MGR.crOwn=MGR.crOwn||{}; MGR.crOwn[name]='';
  if(MGR.crPaid) delete MGR.crPaid[name];
  MGR.crBids=(MGR.crBids||[]).filter(b=>b.name!==name); mgrSave(); }
function mgrCreatorBidAnswer(i, yes){
  const b=(MGR.crBids||[])[i]; if(!b) return;
  MGR.crBids.splice(i, 1);
  if(yes && (MGR.creators||[]).indexOf(b.name)>=0){
    MGR.creators=MGR.creators.filter(n=>n!==b.name); MGR.crOwn[b.name]=b.club; if(MGR.crPaid) delete MGR.crPaid[b.name];
    MGR.club.cash+=b.fee; mgrTransferAdd(b.fee); mgrToast(mgrCrT().sold(b.name, b.club, mgrMoney(b.fee)));
  }
  mgrSave();
}
function mgrCreatorsMarketMonth(monthKey){
  const rnd=careerRng(ccHashStr('crmkt|'+MGR.club.name+'|'+monthKey)), clubs=mgrCrClubs(), mine=MGR.creators||[];
  if(!clubs.length) return;
  MGR.crBids=(MGR.crBids||[]).filter(b=>b.month===monthKey);   // предложение живёт месяц
  mgrCreatorList().forEach(c=>{
    if(mine.indexOf(c.name)>=0){
      if(mgrCreatorRating(c)>=60 && MGR.crBids.length<3 && rnd()<MGR_CR_BID_P){
        /* От уплаченного выкупа; подписанный свободным стоит две ставки: иначе бесплатная звезда продавалась
           за ×6 ставки, в разы больше трансферного бюджета клуба. */
        const paid=(MGR.crPaid||{})[c.name]||0, base=paid>0 ? paid : mgrCreatorFee(c)*MGR_CR_FREE_BID_M;
        const fee=Math.round(base*(0.8+rnd()*0.5)/1000)*1000;
        MGR.crBids.push({name:c.name, club:clubs[Math.floor(rnd()*clubs.length)], fee, month:monthKey});
      }
      return;
    }
    if(mgrCreatorRating(c)<60) return;
    const o=mgrCrOwner(c);
    if(!o && rnd()<MGR_CR_SIGN_P) MGR.crOwn[c.name]=clubs[Math.floor(rnd()*clubs.length)];
    else if(o && rnd()<MGR_CR_FREE_P) MGR.crOwn[c.name]='';
  });
}
function mgrCreatorsMonth(monthKey){
  try{ mgrCreatorsMarketMonth(monthKey); }catch(e){ console.error('mgrCreatorsMarketMonth', e); }
  if(!(MGR.creators||[]).length) return;
  MGR.club.cash+=mgrCreatorNet();
  const r0=MGR.club.rep!=null ? MGR.club.rep : 50;
  if(r0<MGR_CREATOR_REP_CAP) MGR.club.rep=Math.min(MGR_CREATOR_REP_CAP, r0+MGR.creators.length);   // охват поднимает репутацию только до 70
}
/* Креаторы — квадратиками, как штаб (его слово 8.10: «и квадратики, как стафф, чтобы не было списка этого»): три слота;
   занятый — аватар, имя, фолловеры, чистый доход в месяц и «Убрать»; пустой «＋» открывает окно со всеми креаторами. */
function mgrCreatorsHTML(){
  const T9=mgrT9(), mine=MGR.creators||[], list=mgrCreatorList();
  const cards=[];
  for(let i=0;i<MGR_CREATOR_MAX;i++){
    const n=mine[i], c=n ? list.find(x=>x.name===n) : null;
    if(c){ const nq=esc(c.name.replace(/'/g, '')), net=mgrCreatorIncome(c)-mgrCreatorFee(c);
      cards.push('<div class="cc-staff-card mgx-card">'+ccStaffBadge(mgrCreatorRating(c))+'<span class="cc-staff-av">'+(c.ava ? '<img src="'+esc(c.ava)+'" alt="" onerror="this.remove()">' : '')+'<i>'+esc(c.name.slice(0,2).toUpperCase())+'</i></span>'+
        '<em class="cc-staff-role">'+esc(T9.creators)+'</em><b class="cc-staff-name">'+esc(c.name)+'</b>'+
        '<span class="cc-staff-fx">👥 '+ccFollowers(c.followers)+'</span><small class="cc-staff-until">'+(net>=0 ? '+' : '')+mgrMoney(net)+' '+esc(mgrT().month)+'</small>'+
        '<button class="cc-staff-end" onclick="mgrCreatorDrop(\''+nq+'\');mgrRenderHub()">'+esc(T9.crDrop)+'</button></div>'); }
    else cards.push('<div class="cc-staff-card cc-staff-empty mgx-card" onclick="mgrCreatorPickOpen()"><span class="cc-staff-plus">＋</span><em class="cc-staff-role">'+esc(T9.creators)+'</em><span class="cc-staff-hire">'+esc(T9.crSign)+'</span><small class="cc-staff-until">'+list.length+'</small></div>');
  }
  return '<section class="cc-staff-wrap"><h3 class="cc-sect-h">'+esc(T9.creators)+' · '+mine.length+'/'+MGR_CREATOR_MAX+' · '+esc(T9.crNet)+' '+(mgrCreatorNet()>=0 ? '+' : '')+mgrMoney(mgrCreatorNet())+' '+esc(mgrT().month)+'</h3>'+
    '<div class="cc-staff mgx-cards">'+cards.join('')+'</div></section>'+mgrCreatorBidsHTML();
}
function mgrCreatorBidsHTML(){
  const TC=mgrCrT(), bids=MGR.crBids||[];
  if(!bids.length) return '';
  return '<div class="ch-tile mgx"><h4>'+esc(TC.bids)+'</h4><div class="mgf-people">'+bids.map((b,i)=>
    '<div class="mgf-person"><span><b>'+esc(b.name)+'</b><small>'+esc(TC.bidT(b.club, mgrMoney(b.fee)))+'</small></span>'+
    '<button class="hg-go" onclick="mgrCreatorBidAnswer('+i+', true);mgrRenderHub()">'+esc(TC.sell)+'</button>'+
    '<button class="hg-go mgs-bad" onclick="mgrCreatorBidAnswer('+i+', false);mgrRenderHub()">'+esc(TC.no)+'</button></div>').join('')+'</div></div>';
}
const MGR_CR_T={
  ru:{free:'свободный агент', buyout:'выкуп', buy:'Выкупить', noMoney:m=>'Выкуп '+m+': не хватает трансферного бюджета', bought:(n,c,m)=>n+' выкуплен у '+c+' за '+m,
    sold:(n,c,m)=>n+' ушёл в '+c+' за '+m, bids:'Предложения за креаторов', bidT:(c,m)=>c+' предлагает '+m, sell:'Продать', no:'Отказать'},
  en:{free:'free agent', buyout:'buyout', buy:'Buy out', noMoney:m=>'Buyout '+m+': not enough transfer budget', bought:(n,c,m)=>n+' bought from '+c+' for '+m,
    sold:(n,c,m)=>n+' left for '+c+' for '+m, bids:'Offers for your creators', bidT:(c,m)=>c+' offers '+m, sell:'Sell', no:'Decline'},
  fr:{free:'agent libre', buyout:'rachat', buy:'Racheter', noMoney:m=>'Rachat '+m+' : budget transferts insuffisant', bought:(n,c,m)=>n+' racheté à '+c+' pour '+m,
    sold:(n,c,m)=>n+' part chez '+c+' pour '+m, bids:'Offres pour vos créateurs', bidT:(c,m)=>c+' propose '+m, sell:'Vendre', no:'Refuser'},
  it:{free:'svincolato', buyout:'riscatto', buy:'Riscatta', noMoney:m=>'Riscatto '+m+': budget trasferimenti insufficiente', bought:(n,c,m)=>n+' riscattato da '+c+' per '+m,
    sold:(n,c,m)=>n+' passa a '+c+' per '+m, bids:'Offerte per i tuoi creator', bidT:(c,m)=>c+' offre '+m, sell:'Vendi', no:'Rifiuta'},
  pt:{free:'agente livre', buyout:'multa', buy:'Comprar', noMoney:m=>'Multa '+m+': orçamento de transferências insuficiente', bought:(n,c,m)=>n+' comprado do '+c+' por '+m,
    sold:(n,c,m)=>n+' foi para '+c+' por '+m, bids:'Ofertas pelos seus criadores', bidT:(c,m)=>c+' oferece '+m, sell:'Vender', no:'Recusar'},
  de:{free:'vereinslos', buyout:'Ablöse', buy:'Herauskaufen', noMoney:m=>'Ablöse '+m+': Transferbudget reicht nicht', bought:(n,c,m)=>n+' von '+c+' für '+m+' geholt',
    sold:(n,c,m)=>n+' wechselt für '+m+' zu '+c, bids:'Angebote für deine Creator', bidT:(c,m)=>c+' bietet '+m, sell:'Verkaufen', no:'Ablehnen'},
  es:{free:'agente libre', buyout:'cláusula', buy:'Fichar', noMoney:m=>'Cláusula '+m+': no alcanza el presupuesto de fichajes', bought:(n,c,m)=>n+' fichado de '+c+' por '+m,
    sold:(n,c,m)=>n+' se va a '+c+' por '+m, bids:'Ofertas por tus creadores', bidT:(c,m)=>c+' ofrece '+m, sell:'Vender', no:'Rechazar'}
};
function mgrCrT(){ return MGR_CR_T[(typeof LANG!=='undefined' && MGR_CR_T[LANG]) ? LANG : 'en']; }
function mgrCreatorPickOpen(){
  const T9=mgrT9(), TC=mgrCrT(), mine=MGR.creators||[];
  const rows=mgrCreatorList().filter(c=>mine.indexOf(c.name)<0).sort((a,b)=>mgrCreatorRating(b)-mgrCreatorRating(a) || b.followers-a.followers).map(c=>{ const nq=esc(c.name.replace(/'/g, ''));
    return '<div class="mgf-person">'+(c.ava ? '<img src="'+esc(c.ava)+'" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">' : '<img alt="">')+
      '<span><b>'+esc(c.name)+' '+ccStaffBadge(mgrCreatorRating(c)).replace('cc-staff-rt', 'cc-staff-rt mgf-rt')+'</b><small>twitch.tv/'+esc(c.login)+' · '+ccFollowers(c.followers)+'</small>'+
      '<small>'+esc(T9.crFee)+' '+mgrMoney(mgrCreatorFee(c))+' · '+esc(T9.crInc)+' '+mgrMoney(mgrCreatorIncome(c))+'</small>'+
      '<small>'+(mgrCrOwner(c) ? esc(mgrCrOwner(c))+' · '+esc(TC.buyout)+' '+mgrMoney(mgrCreatorBuyout(c)) : esc(TC.free))+'</small></span>'+
      '<button class="hg-go" onclick="if(mgrCreatorSign(\''+nq+'\')){ mgrSheetClose(); } mgrRenderHub()">'+esc(mgrCreatorBuyout(c) ? TC.buy : T9.crSign)+'</button></div>'; }).join('');
  const el=document.getElementById('mgSheet');
  el.innerHTML='<div class="ch-tile mgs-in mgs-wide"><h4>'+esc(T9.creators)+'</h4><button class="mgs-x" onclick="mgrSheetClose()">✕</button><div class="mgf-people">'+rows+'</div></div>';
  el.hidden=false;
}
function mgrScoutingHTML(){
  const T9=mgrT9(), T2=mgrT2(), T4=mgrT4(), sc=MGR.scouts||[];
  const sel=(id, field, cur, opts)=>'<select class="mgs-move" onchange="mgrScoutSet(\''+id+'\', \''+field+'\', this.value);mgrRenderHub()">'+
    opts.map(([v,l])=>'<option value="'+esc(String(v))+'"'+(String(v)===String(cur) ? ' selected' : '')+'>'+esc(l)+'</option>').join('')+'</select>';
  const hire=sc.length<MGR_SCOUT_MAX ? '<div class="mgx-hire">'+[1,2,3].map(lv=>'<button class="hg-go" onclick="mgrScoutHire('+lv+');mgrRenderHub()">'+
    esc(T9.scoutLv[lv])+' · '+mgrMoney(MGR_SCOUT_LV[lv].cost)+' '+esc(mgrT().month)+'</button>').join('')+'</div>' : '';
  const list=sc.map(s=>'<div class="mgx-scout"><b>'+esc(T9.scoutLv[s.lv])+' · ±'+MGR_SCOUT_LV[s.lv].width+'</b>'+
    sel(s.id, 'region', s.region, MGR_REGIONS.map(r=>[r, regionName(r)]))+
    sel(s.id, 'role', s.role, [['', T9.anyRole], ['roleIGL', L().roleIGL], ['roleFRG', L().roleFRG]])+
    sel(s.id, 'age', s.age, [[0, T9.anyAge], [17, T9.ageTo(17)], [19, T9.ageTo(19)], [22, T9.ageTo(22)]])+
    sel(s.id, 'min', s.min, [[0, T9.anyOvr], [70, '70+'], [80, '80+'], [88, '88+']])+
    '<button class="hg-go mgs-bad" onclick="mgrScoutFire(\''+s.id+'\');mgrRenderHub()">'+esc(T9.fire)+'</button></div>').join('');
  const reps=Object.values(MGR.srep||{}).sort((a,b)=>String(b.day).localeCompare(String(a.day))).slice(0, 40);
  const rows=reps.map(r=>{ const c=mgrCard(r.h); if(!c) return ''; const hq=esc(String(r.h).replace(/'/g, '')), pot=mgrPot(r.h)||0;
    return '<div class="mg-club mgx-rep">'+mgrAvaHTML(c)+'<span class="mg-cname"><b>'+(c.nat ? flagImg(c.nat, 13)+' ' : '')+esc(r.h)+' <small>'+Math.round(ccCardOvr(c)||0)+' · '+esc(r.region)+'</small></b>'+
      '<small>'+esc(T9.now)+' '+mgrStarsHTML(mgrStarsOf(ccCardOvr(c)))+' '+esc(T9.potW)+' '+mgrStarsHTML(mgrStarsOf(pot))+' · '+esc(T4.pot)+' '+esc(mgrPotText(r.h))+
      ' · '+esc(mgrOrgOf(c)||T2.free)+' · '+esc(T9.views(r.views))+'</small></span>'+
      '<button class="mgt-star'+(mgrShortHas(r.h) ? ' on' : '')+'" onclick="mgrShortToggle(\''+hq+'\');mgrRenderHub()">'+(mgrShortHas(r.h) ? '★' : '☆')+'</button>'+
      '<button class="hero-btn hero-btn-go mg-take" onclick="mgrSign(\''+hq+'\')">'+esc(T2.sign)+'</button></div>'; }).join('');
  return '<div class="ch-tile mgx"><h4>'+esc(T9.scouts)+' <small>'+sc.length+'/'+MGR_SCOUT_MAX+'</small></h4>'+(list || '<div class="ch-empty">'+esc(T9.noScouts)+'</div>')+hire+'</div>'+
    '<div class="ch-tile mgx"><h4>'+esc(T9.reports)+'</h4>'+(rows ? '<div class="mg-clubs">'+rows+'</div>' : '<div class="ch-empty">'+esc(T9.noReports)+'</div>')+'</div>';
}
function mgrTransfersHTML(){
  const T9=mgrT9(), n=(MGR.short||[]).length;
  const top=mgrSubTabsHTML('transfers', [['market', T9.market], ['scout', T9.scouting], ['short', T9.short+(n ? ' · '+n : '')], ['deals', T9.deals]]);
  const bud='<div class="ch-tile mgt-bud"><div class="mgn-row"><em>'+esc(T9.transfer)+'</em><b>'+mgrMoney(MGR.club.transfer||0)+'</b></div>'+
    '<div class="mgn-row"><em>'+esc(T9.wageCap)+'</em><b>'+mgrMoney(mgrWageBill())+' / '+mgrMoney(MGR.club.wageCap||0)+' '+esc(mgrT().month)+'</b></div>'+
    '<div class="mgn-row"><em>'+esc(T9.wageRoom)+'</em><b>'+mgrMoney(Math.max(0, mgrWageRoom()))+'</b></div></div>';
  const s=MGR_SUB.transfers;
  return top+bud+(s==='short' ? mgrShortHTML() : s==='deals' ? mgrDealsHTML() : s==='scout' ? mgrScoutingHTML() : mgrMarketHTML());
}
/* КАЛЕНДАРЬ — сетка месяца, как вкладка «Календарь» карьеры (те же cal-* классы): турниры клуба,
   сыгранные вечера с местами команд, листание месяцев внутри сезона. */
let MGR_MONTH=null;
function mgrMonthBounds(){
  const a=new Date((MGR.season0||CAREER.career.day)+'T00:00:00Z'), b=new Date(ccYearTo()+'T00:00:00Z');
  return {from:a.getUTCFullYear()*12+a.getUTCMonth(), to:b.getUTCFullYear()*12+b.getUTCMonth()};
}
function mgrMonthShift(d){
  const b=mgrMonthBounds(), cur=MGR_MONTH ? MGR_MONTH.y*12+MGR_MONTH.m : null;
  const n=Math.max(b.from, Math.min(b.to, (cur==null ? b.from : cur)+d));
  MGR_MONTH={y:Math.floor(n/12), m:n%12};
  mgrRenderHub('calendar');
}
function mgrCalendarHTML(){
  const T=mgrT(), today=careerToday();
  if(!MGR_MONTH){ const t=new Date(today+'T00:00:00Z'); MGR_MONTH={y:t.getUTCFullYear(), m:t.getUTCMonth()}; }
  const b=mgrMonthBounds(), idx=MGR_MONTH.y*12+MGR_MONTH.m;
  // Полный календарь сцены, как в карьере (его слово 7.10: «календарь не полный»): все события года —
  // кубки, финалы, Мейджоры, Reload, ЛАНы, Глобалы; турниры, которые играет клуб, — со звездой.
  let scene=new Map(); try{ scene=careerEvents(); }catch(e){}
  const mine=new Set(mgrEvents().map(e=>e.day+'|'+e.name));
  const myDays=new Set(mgrEvents().map(e=>e.day));
  const evs=new Map(); scene.forEach((list, d)=>evs.set(d, (list||[]).map(e=>({day:d, kind:e.kind, name:String(e.label||'').replace(/<[^>]+>/g, ''), art:e.art}))));
  mgrEvents().forEach(e=>{ const l=evs.get(e.day)||[]; if(!l.some(x=>x.name===e.name)) l.push(e); evs.set(e.day, l); });
  const nights=new Map(); (MGR.log||[]).filter(r=>r.kind==='night').forEach(r=>{ (nights.get(r.day)||nights.set(r.day, []).get(r.day)).push(r); });
  const y=MGR_MONTH.y, m=MGR_MONTH.m, daysIn=new Date(Date.UTC(y, m+1, 0)).getUTCDate(), lead=(new Date(Date.UTC(y, m, 1)).getUTCDay()+6)%7;
  const wkFrom=careerMonday(today), wkTo=ccAddDays(wkFrom, 6);
  let cells='';
  for(let i=0; i<lead; i++) cells+='<div class="cal-day cal-void"></div>';
  for(let d=1; d<=daysIn; d++){
    const k=dateKey(new Date(Date.UTC(y, m, d))), list=evs.get(k)||[], done=nights.get(k)||[];
    const kindOf=e=>e.kind==='fncs' ? 'major' : e.kind==='ewc' ? 'gc' : (e.kind||'victory');
    const art=list.find(e=>e.art);
    const ahead=k>today && k<=ccYearTo();   // будущий день — перемотка до него, как в карьере
    cells+='<div class="cal-day'+(list.length||done.length ? ' has' : '')+(art ? ' art art-'+kindOf(art) : '')+(k>=wkFrom && k<=wkTo ? ' now' : '')+(k===today ? ' mgc-today' : '')+(myDays.has(k) ? ' mgc-mine' : '')+(ahead ? ' cal-go' : '')+'"'+
      (art ? ' style="background-image:url('+art.art+');"' : '')+(ahead ? ' onclick="mgrFfAsk(\''+k+'\')" title="'+esc(mgrT9().ffHere)+'"' : '')+'>'+
      '<span class="cal-n">'+d+'</span>'+
      list.map(e=>'<span class="cal-ev cal-'+kindOf(e)+'">'+(mine.has(e.day+'|'+e.name) ? '★ ' : '')+esc(e.name)+'</span>').join('')+
      done.map(r=>'<span class="cal-ev cal-victory mgc-done">'+esc(r.name)+' · '+(r.teams||[]).map(t=>'#'+t.place).join(', ')+'</span>').join('')+'</div>';
  }
  return '<div class="cal-stage"><div class="cal-bar">'+
      '<button class="cal-nav" '+(idx<=b.from ? 'disabled' : '')+' onclick="mgrMonthShift(-1)" aria-label="prev">'+CC_BTN_ICON.prev+'</button>'+
      '<h4>'+esc(L().calMonths[m])+' '+y+'</h4>'+
      '<button class="cal-nav" '+(idx>=b.to ? 'disabled' : '')+' onclick="mgrMonthShift(1)" aria-label="next">'+CC_BTN_ICON.next+'</button>'+
      '<button class="cal-today" onclick="MGR_MONTH=null;mgrRenderHub(\'calendar\')">'+esc(L().calNow)+'</button></div>'+
    '<div class="cal-wrap"><div class="cal-month"><div class="cal-dow">'+L().calDows.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>'+
    '<div class="cal-grid">'+cells+'</div></div></div></div>';
}
function mgrClubHTML(evs){
  const T=mgrT(), T2=mgrT2(), nx=evs[0];
  // Перенос — кнопками «→ 2», «＋ новый», без системного списка (см. mgrSheetOpen).
  const opts=(h)=>{ const hq=esc(String(h).replace(/'/g, '')), own=MGR.teams.findIndex(t=>t.cards.indexOf(h)>=0);
    return MGR.teams.map((t,i)=>i===own ? '' : '<button class="mg-mini2" title="'+esc(T2.to+' '+T2.teamWord+' '+(i+1))+'" onclick="mgrMove(\''+hq+'\', '+i+')">→ '+(i+1)+'</button>').join('')+
      '<button class="mg-mini2" title="'+esc(mgrT9().newRoster)+'" onclick="mgrMove(\''+hq+'\', -1)">＋ '+esc(mgrT9().newRoster)+'</button>'; };
  const pl=h=>{ const cd=mgrCard(h); const a=cd ? (attrsFor(cd)||{}) : {}; const mor=mgrMorale(h);
    return '<span class="mg-pl"><span><b>'+(cd && cd.nat ? flagImg(cd.nat, 13)+' ' : '')+esc(h)+'</b>'+(mor ? ' <i class="mg-mor'+(mor>0?' up':' dn')+'">'+(mor>0?'+':'')+mor+'</i>' : '')+'</span>'+
      '<small>'+(cd ? Math.round(ccCardOvr(cd)||0) : '–')+(MGR.dev && MGR.dev[hKey(h)] ? ' <i class="mg-up">'+(MGR.dev[hKey(h)]>0 ? '+' : '')+MGR.dev[hKey(h)]+'</i>' : '')+' · '+esc(L()[a.roleKey]||'')+' · '+mgrMoney(mgrWage(h))+' · '+esc(mgrT4().contractTo(mgrUntil(h)))+' · '+mgrT4().pot+' '+mgrPotText(h)+'</small>'+
      '<span class="mg-pact">'+opts(h)+'<button class="mg-mini2" onclick="mgrTalk(\''+esc(String(h).replace(/'/g, ''))+'\')">'+mgrT5().talk+'</button><button class="mg-mini2" onclick="mgrRelease(\''+esc(String(h).replace(/'/g, ''))+'\')">'+T2.release+'</button></span></span>'; };
  const size=Math.max(2, careerSquadSize());
  const teams=MGR.teams.map((t,i)=>'<div class="mg-team'+(t.cards.length<size ? ' short' : '')+'"><em>'+(i+1)+' · '+esc(T.fmt[t.cards.length]||t.cards.length)+' · '+mgrT5().chem+' '+mgrChem(t.cards)+'/10</em>'+t.cards.map(pl).join('')+
    (i>0 ? '<button class="mg-mini" title="'+T.moveUp+'" onclick="mgrTeamUp('+i+')">'+T.moveUp+'</button>' : '')+'</div>').join('');
  const bench='<div class="mg-team mg-bench"><em>'+T.bench+'</em>'+((MGR.bench||[]).length ? MGR.bench.map(pl).join('') : '<small>'+T.none+'</small>')+
    (MGR.teams.length<MGR_MAX_TEAMS4 ? '<button class="mg-mini2" onclick="mgrNewTeam()">'+T2.newTeam+'</button>' : '')+'</div>';
  const next=nx ? '<div class="mg-next'+(nx.kind==='fncs'||nx.kind==='ewc' ? ' fncs' : '')+'"><em>'+T.next+'</em><b>'+esc(nx.name)+'</b><small>'+esc(ccDayLabel(nx.day))+' · '+esc(T.fmt[{solo:1,duo:2,trio:3,squad:4}[nx.mode]]||'')+'</small>'+
      '<div class="mg-cta"><button class="hero-btn hero-btn-go" onclick="mgrPlay()">'+T.play+'</button><button class="hero-btn hero-btn-alt" onclick="mgrSkip()">'+T.skipEv+'</button></div></div>'
    : '<div class="mg-next"><i>'+T2.seasonOver+'</i><div class="mg-cta"><button class="hero-btn hero-btn-go" onclick="mgrSeasonReview()">'+T2.endSeason+'</button></div></div>';
  const cal=evs.slice(1, 7).map(e=>'<li class="'+(e.kind==='fncs'||e.kind==='ewc'?'fncs':'')+'"><span>'+esc(ccDayLabel(e.day))+'</span>'+esc(e.name)+'</li>').join('');
  const res=(MGR.log||[]).filter(r=>r.kind==='night').slice(0, 6).map(r=>'<li class="'+(r.fncs?'fncs':'')+'"><span>'+esc(ccDayLabel(r.day))+'</span>'+esc(r.name)+' — '+
      r.teams.map(t=>'#'+t.place+(t.prize ? ' ('+mgrMoney(t.prize)+')' : '')).join(', ')+'</li>').join('');
  const acad='<h3 class="mg-sub">'+T.acad+' <small class="mg-hint">'+T.acadHint+'</small></h3><div class="mg-teams"><div class="mg-team mg-bench">'+((MGR.academy||[]).length ? MGR.academy.map(h=>{ const cd=mgrCard(h);
      return '<span class="mg-pl"><span><b>'+(cd && cd.nat ? flagImg(cd.nat, 13)+' ' : '')+esc(h)+'</b></span><small>'+(cd ? Math.round(ccCardOvr(cd)||0) : '–')+(MGR.dev && MGR.dev[hKey(h)] ? ' <i class="mg-up">'+(MGR.dev[hKey(h)]>0 ? '+' : '')+MGR.dev[hKey(h)]+'</i>' : '')+' · '+mgrMoney(mgrWage(h))+'</small>'+
        '<span class="mg-pact"><button class="mg-mini2" onclick="mgrPromote(\''+esc(String(h).replace(/\'/g, ''))+'\')">'+T.promote+'</button><button class="mg-mini2" onclick="mgrRelease(\''+esc(String(h).replace(/\'/g, ''))+'\')">'+T2.release+'</button></span></span>'; }).join('') : '<small>'+T.none+'</small>')+'</div></div>';
  return next+'<h3 class="mg-sub">'+T.teams+'</h3><div class="mg-teams">'+teams+bench+'</div>'+acad+mgrPromisesHTML()+
    (cal ? '<h3 class="mg-sub">'+T.calendar+'</h3><ul class="mg-list">'+cal+'</ul>' : '')+
    '<h3 class="mg-sub">'+T.results+'</h3><ul class="mg-list">'+(res || '<li><i>'+T.none+'</i></li>')+'</ul>';
}
function mgrMarketHTML(){
  const T2=mgrT2(), T4=mgrT4(), w=mgrWindowNow(), wn=mgrWindowNext();
  const win='';   // плашки «окно открыто/закрыто» нет — окон нет (8.10)
  const rows=mgrMarketList().map(c=>{ const a=attrsFor(c)||{}, bo=mgrBuyout(c);
    const sc=(MGR.scouted||{})[hKey(c)], hq=esc(String(c.handle).replace(/'/g, ''));
    return '<div class="mg-club">'+mgrAvaHTML(c)+'<span class="mg-cname"><b>'+(c.nat ? flagImg(c.nat, 13)+' ' : '')+esc(c.handle)+' <small>'+Math.round(ccCardOvr(c)||0)+'</small> <small class="mg-pot'+(sc?' sc':'')+'">'+T4.pot+' '+mgrPotText(c.handle)+'</small></b>'+
      '<small>'+esc(L()[a.roleKey]||'')+(mgrAgeNow(c.handle)!=null ? ' · '+esc(mgrT9().age(mgrAgeNow(c.handle))) : '')+' · '+esc(mgrOrgOf(c) || T2.free)+' · '+T2.wage+' '+mgrMoney(mgrSalary(c))+(bo ? ' · '+T2.buyout+' ~'+mgrMoney(bo) : '')+'</small></span>'+
      (!sc ? '<button class="hero-btn hero-btn-alt mg-take" onclick="mgrScout(\''+hq+'\')">'+esc(T4.scoutCost(mgrMoney(mgrScoutCost())))+'</button>' : '')+
      '<button class="mgt-star'+(mgrShortHas(c.handle) ? ' on' : '')+'" title="'+esc(mgrT9().short)+'" onclick="mgrShortToggle(\''+hq+'\');mgrRenderHub()">'+(mgrShortHas(c.handle) ? '★' : '☆')+'</button>'+mgrMktExtraHTML(c)+
      ((ccCardOvr(c)||0)<=75 ? '<button class="hero-btn hero-btn-alt mg-take" onclick="mgrMktEnsure(\''+hq+'\');mgrNegotiate(\''+hq+'\', true)">'+mgrT().toAcad+'</button>' : '')+
      '<button class="hero-btn hero-btn-go mg-take" onclick="mgrSign(\''+hq+'\')">'+T2.sign+'</button></div>'; }).join('');
  const n=mgrMarketList().length;
  return win+mgrMktFiltersHTML()+'<div class="mgm-count">'+esc(mgrT9().fFound(n))+'</div><div class="mg-clubs">'+(rows || '<div class="ch-empty">'+esc(mgrT9().fNone)+'</div>')+'</div>';
}
/* АВАТАРКИ И ЛОГОТИПЫ ВО ВХОДЯЩИХ (его слово 8.10: «во входящих сообщениях не хватает аватарок и логотипов»). Иконка
   по смыслу письма: игрок (m.h, или ник из текста, если он есть в базе) — его фото; клуб (m.club / m.from, или название
   клуба из текста) — логотип; иначе — значок типа письма (спонсор, совет, событие, сборная). */
let MGR_INBOX_ORGS=null;
function mgrInboxIcon(m){
  const ph=h=>{ let c=null; try{ c=mgrCard(h)||(typeof ccWhoCard==='function' ? ccWhoCard(h) : null); }catch(e){}
    const u=c ? photoURL(c) : null;
    return '<span class="mgi-av">'+(u ? '<img src="'+u+'" alt="" loading="lazy" onerror="this.remove()">' : '')+'<i>'+esc(String(h).slice(0,2).toUpperCase())+'</i></span>'; };
  const logo=o=>{ const l=mgrLogo(o, false); return /<img|<svg/.test(l) ? '<span class="mgi-av mgi-logo">'+l+'</span>' : '<span class="mgi-av"><i>'+esc(String(o).replace(/[^A-Za-zА-Яа-я0-9]/g,'').slice(0,2).toUpperCase())+'</i></span>'; };
  if(m.h) return ph(m.h);
  const org=m.club || m.from || m.org;
  if(org) return logo(org);
  const txt=String(m.text||'');
  // ник из текста: первое слово, которое есть в базе игроков
  const words=txt.match(/[A-Za-z0-9_.]{3,20}/g)||[];
  for(const w of words){ let c=null; try{ c=typeof ccWhoCard==='function' ? ccWhoCard(w) : null; }catch(e){} if(c && photoURL(c)) return ph(w); }
  // менеджер сцены по имени (у них есть фото)
  try{ const ag=(typeof CC_AGENTS!=='undefined' ? CC_AGENTS : []).find(a=>{ const n=String(a.name).split(' ').pop(); return n.length>=3 && txt.indexOf(n)>=0; });
    if(ag && ag.photo) return '<span class="mgi-av"><img src="photos/'+esc(ag.photo)+'" alt="" onerror="this.remove()"><i>'+esc(String(ag.name).slice(0,2).toUpperCase())+'</i></span>'; }catch(e){}
  // название клуба из текста
  if(!MGR_INBOX_ORGS){ const set=new Set(); try{ (PLAYERS||[]).forEach(p=>{ if(p && p.org) set.add(p.org); }); }catch(e){} MGR_INBOX_ORGS=[...set].sort((a,b)=>b.length-a.length); }
  const o2=MGR_INBOX_ORGS.find(o=>o.length>=3 && txt.indexOf(o)>=0);
  if(o2) return logo(o2);
  const ico=m.kind==='event' ? '⚡' : m.kind==='job' ? '🏢' : m.kind==='natjob' ? '🏳' : /спонсор|sponsor/i.test(txt) ? '💰' : /совет|board/i.test(txt) ? '🏛' : '✉';
  return '<span class="mgi-av mgi-ico">'+ico+'</span>';
}
function mgrInboxHTML(){
  const T2=mgrT2();
  const list=(MGR.inbox||[]);
  if(!list.length) return '<p class="mg-hint">'+T2.inboxEmpty+'</p>';
  // Письма, которые ждут твоего решения, обращаются к тебе по имени (профиль менеджера).
  const nm=(MGR.me && MGR.me.name) || '';
  const to=m=>(nm && m.kind!=='info' && m.kind!=='night' && m.kind!=='world') ? '<em class="mg-to">'+esc(nm)+',</em> ' : '';
  return '<div class="mg-clubs">'+list.map(m=>'<div class="mg-club'+(m.done?' done':'')+(m.kind==='event'?' ev':'')+'">'+mgrInboxIcon(m)+'<span class="mg-cname"><b>'+to(m)+esc(m.text)+'</b><small>'+esc(ccDayLabel(m.day))+(m.done && m.done!=='info' ? ' · '+esc(m.kind==='event' ? (m.done==='a' ? m.a : m.b) : (m.done==='yes' ? T2.accept : T2.decline)) : '')+'</small></span>'+
    (!m.done ? '<button class="hero-btn hero-btn-go mg-take" onclick="mgrInboxDo(\''+m.id+'\', true)">'+esc(m.kind==='event' ? m.a : m.kind==='job' ? mgrT7().jobBtn : m.kind==='natjob' ? mgrT10().natBtn : m.kind==='stream' ? mgrT22().reqYes : m.kind==='offer' ? T2.sell : m.kind==='wantplay' ? mgrT5().promiseBtn : m.kind==='leave' ? mgrT5().sellBtn : T2.accept)+'</button><button class="hero-btn hero-btn-alt mg-take" onclick="mgrInboxDo(\''+m.id+'\', false)">'+esc(m.kind==='event' ? m.b : m.kind==='job' ? mgrT7().stayBtn : m.kind==='wantplay' ? mgrT5().waitBtn : m.kind==='stream' ? mgrT22().reqNo : m.kind==='leave' ? mgrT5().keepBtn : T2.decline)+'</button>' : '')+mgrOfferBtnsHTML(m)+
    // Согласился собрать сборную — до кубка состав можно поправить отсюда же.
    (m.kind==='natjob' && m.done==='yes' && mgrNatJob() && !mgrNatJob().res ? '<button class="hero-btn hero-btn-go mg-take" onclick="mgrNatPickOpen()">'+esc(mgrT10().natSquadBtn)+' · '+mgrNatJob().squad.length+'/'+MGR_NAT_SIZE+'</button>' : '')+
    '</div>').join('')+'</div>';
}
function mgrTeamUp(i){ if(i<1) return; const t=MGR.teams; [t[i-1], t[i]]=[t[i], t[i-1]]; mgrSave(); mgrOpenHub(); }
function mgrNewClubAsk(){ ccAsk(mgrT().newClub+'?', ()=>{ MGR=null; try{ localStorage.removeItem(MGR_LS_SLOT(mgrSlot())); }catch(e){} mgrLeave(); mgrOpenNew(); }); }
function mgrAdvanceTo(day){
  const was=CAREER.career.day;
  if(day>CAREER.career.day){ try{ mgrWorldCatchUp(day); }catch(e){ console.error('mgrWorldCatchUp', e); } }
  if(day>CAREER.career.day){ mgrPayMonths(day); mgrWeekly(CAREER.career.day, day); CAREER.career.day=day; }
  try{ mgrDeadlineCheck(was, day); }catch(e){ console.error('mgrDeadlineCheck', e); }
  try{ const nd=mgrNationsDay(), od=ccAddDays(nd, -MGR_NAT_OFFER_DAYS); if(od>was && od<=day) mgrNatJobOffer(od); if(nd>was && nd<=day) mgrNatJobPlay(nd); }catch(e){ console.error('mgrNatJob', e); }
  try{ const nd=mgrNationsDay(); if(nd>was && nd<=day) mgrNationsCall(nd); }catch(e){ console.error('mgrNationsCall', e); }
  try{ mgrLoanWeek(day); }catch(e){}   // возврат из аренды — по дате, а не только на недельном тике
  try{ mgrProAmTick(); }catch(e){ console.error('mgrProAmTick', e); }   // письма о Про-Аме — и по дороге перемотки
  mgrPhaseSync();
}
/* ЭТАП ГОДА В МЕНЕДЖЕРЕ (Notion «0910», скрины 9.10: «не играются трио турниры» — 2 августа 2019-го ближайшим стоял
   Solo Cash Cup 31 октября). День менеджера идёт мимо careerAdvance, и размер сезона теневой карьеры так и оставался
   дуо: трио-капы и FNCS Season X выпадали из mgrEvents целиком. Теперь этап (ccPhaseRoster: 1.08.2019 трио, 13.10 сквад,
   27.08.2020 трио) ставится и здесь, а выросшие составы сразу добирают людей сами (mgrGuestAuto). */
function mgrPhaseSync(){
  if(!MGR || !CAREER || !CAREER._mgr || !CAREER.career) return;
  const was=careerSquadSize();
  try{ ccSyncPhaseRoster(); }catch(e){ console.error('mgrPhaseSync', e); return; }
  if(careerSquadSize()>was){ MGR_CAR_CACHE=null; try{ mgrGuestAuto(); }catch(e){} }
}
// День дедлайна по дороге к турниру — стоп в этот день (как Deadline Day в FC), иначе прыжок к турниру
// перескакивал окно и скидки начинались, когда окно уже закрыто.
function mgrDeadlineStop(toDay){
  return false;   // дедлайна нет (8.10)
  const today=CAREER.career.day, w=mgrWindows().find(x=>x.to>today && x.to<toDay && !(MGR.dlDone||{})[MGR.year+'|'+x.to]);
  if(!w) return false;
  mgrAdvanceTo(w.to); mgrSave(); mgrToast(mgrT9().dlSoon(0)); mgrOpenHub();
  return true;
}
/* ПЕРЕМОТКА (его слово 7.10: «перемотки нет»): как в карьере — неделя, месяц, клик по дню календаря.
   Турниры клуба по дороге играются сами, без просмотра: место по силе составов с разбросом против
   поля лобби (careerCupField), призовые, киллы — по месту, всё в журнал, таблицу мира и ленту.
   EWC без просмотра не играется — пропуск. На дедлайне трансферов перемотка останавливается. */
function mgrAutoNight(ev){
  const size=mgrEvSize(ev);
  MGR.skipped=(MGR.skipped||[]).concat([ev.id+'|'+ev.day]);   // турнир прошёл — из списка ближайших
  if(ev.kind==='ewc' || !mgrClubTeams(size).length){ try{ mgrWorldSim(ev); }catch(e){} return; }
  const cr=CAREER.career, pm=CARD_MODE, ps=squadSize, pd=drafted;
  CARD_MODE=true; squadSize=size;
  const club=mgrClubTeams(size).concat(mgrAcadTeams(size)), clubCards=club.flatMap(t=>t.squad); drafted=clubCards;
  const seed=ev.id+'|'+ev.day+'|'+MGR.year;
  /* ВЕЧЕР ДВИЖКОМ, КАК В КАРЬЕРЕ (его слова 8.10: «почему не симулируются турниры как в карьере игрока», «чтоб все
     таблицы зависели от нашей симуляции»): всё поле капа — движком по лобби (mgrEngineRank), клуб — внутри поля, его
     место — по очкам среди всех лобби. FNCS — квалификация и финал движком. */
  let ranked=[], qRanked=null, fin=[];
  const pDay=CC_PRIZE_DAY;
  try{
    if(ev.kind==='fncs'){
      if(mgrFac('boot')) club.forEach(t=>{ t.pow+=1; });
      const qField=club.concat(careerCupField(cr, clubCards, Math.max(1, ccTeams(100)-(club.length-1)), 'mgrq|'+ev.id, true, (typeof CC_FIELD_SHARP!=='undefined' && CC_FIELD_SHARP.final) || undefined)||[]);
      qRanked=mgrEngineRank(qField, 6, victoryR1Points, CC_VICTORY_R1_KILL, qField.length, 'q|'+seed, club);
      try{ mgrWorldStore(ev, qRanked, true, mgrT2().fncsQ); }catch(e){}
      fin=qRanked.slice(0, ccTeams(33));
      simulateGames(fin, 10, majorPoints, CC_M24_KILL);
      ranked=fin.slice().sort(mgrRankCmp);
      CC_PRIZE_DAY=ev.day;
    } else {
      const nF=Math.max(1, (careerVictoryField(size===1)||50)-(club.length-1));   // соло — поле одиночек, как у мира (mgrCupFieldOf)
      const field=club.concat((size===1 ? careerSoloField(cr, clubCards, nF, true) : careerCupField(cr, clubCards, nF, 'mgrff|'+ev.id+'|'+MGR.year, true))||[]);
      ranked=mgrEngineRank(field, CC_VICTORY_R1_GAMES, victoryR1Points, CC_VICTORY_R1_KILL, ccVictoryLobby(ev, false)||50, seed, club);
    }
  }catch(e){ console.error('mgrAutoNight engine', e); if(!ranked.length) ranked=club.slice(); }
  CARD_MODE=pm; squadSize=ps; drafted=pd;
  const row={day:ev.day, kind:'night', name:ev.name, auto:true, fncs:ev.kind==='fncs', teams:[]};
  let clubGot=0;
  club.forEach(tm=>{
    const out=ev.kind==='fncs' && fin.indexOf(tm)<0;
    const place=out ? qRanked.indexOf(tm)+1 : ranked.indexOf(tm)+1, of=out ? qRanked.length : ranked.length;
    const prize=out ? 0 : mgrWorldPrize(ev, place, size, null, tm.wins);
    clubGot+=Math.round(prize*MGR_CUT*mgrOwnShare(tm.mgrId));
    row.teams.push({id:tm.mgrId, name:mgrPlainName(tm), place, of, pts:tm.stagePts||0, elims:tm.stageElims||0, wins:tm.wins||0, prize, kills:mgrKillsOf(tm),
                    stage:ev.kind==='fncs' ? (out ? mgrT2().fncsQ : mgrT2().fncsF) : undefined, final:out ? false : undefined});
  });
  try{ mgrWorldStore(ev, ranked, true); }catch(e){}
  CC_PRIZE_DAY=pDay;
  mgrAfterResults(ev, row, clubGot);
}
/* ИТОГИ ПЕРЕМОТКИ (его слово 8.10: «когда нажимаю месяц, не идёт симуляция, не понятно, что произошло за этот месяц»).
   Перемотка работала — дни шли, турниры клуба игрались без просмотра, касса и почта менялись, — но экран просто
   перерисовывался. Теперь после неё окно, как сводка в FC: сколько дней, какие турниры и места, призовые, касса
   было/стало, новые письма (первые три) и кнопка в почту. */
function mgrFfSnap(){ return {day:CAREER.career.day, log:(MGR.log||[]).length, cash:MGR.club.cash||0, inbox:(MGR.inbox||[]).length}; }
/* Итоги перемотки по игрокам (его слово 8.10: «пусть после симуляции календаря показывает результаты каждого игрока на капах
   и сколько они заработали»): вечеров, лучшее место, призовые — доля игрока (приз команды поровну на состав). */
function mgrFfPlayersHTML(nights, ru){
  const by={};
  nights.forEach(r=>(r.teams||[]).forEach(t=>{
    const hs=Object.keys(t.kills||{}); if(!hs.length) return;
    hs.forEach(h=>{ const p=by[h]||(by[h]={h, n:0, best:null, of:0, prize:0, kills:0});
      p.n++; p.prize+=Math.round((t.prize||0)/hs.length); p.kills+=(t.kills||{})[h]||0;
      if(p.best==null || t.place<p.best){ p.best=t.place; p.of=t.of||0; } });
  }));
  const rows=Object.values(by).sort((a,b)=>b.prize-a.prize || a.best-b.best);
  if(!rows.length) return '';
  const own=new Set(mgrOwned().map(hKey));
  return '<div class="mgq-ff-sec"><b>'+esc(ru ? 'Игроки' : ({fr:()=>('Joueurs'), it:()=>('Giocatori'), pt:()=>('Jogadores'), de:()=>('Spieler'), es:()=>('Jugadores')}[LANG]||(()=>('Players')))())+'</b>'+
    '<div class="mgq-ff-row mgq-ff-head"><span>'+esc(ru ? 'Игрок' : ({fr:()=>('Joueur'), it:()=>('Giocatore'), pt:()=>('Jogador'), de:()=>('Spieler'), es:()=>('Jugador')}[LANG]||(()=>('Player')))())+'</span><em>'+esc(ru ? 'вечеров · лучшее · заработал' : ({fr:()=>('soirées · meilleur · gagné'), it:()=>('serate · migliore · guadagnato'), pt:()=>('noites · melhor · ganho'), de:()=>('Abende · Bestes · verdient'), es:()=>('noches · mejor · ganado')}[LANG]||(()=>('nights · best · earned')))())+'</em></div>'+
    rows.map(p=>'<div class="mgq-ff-row'+(own.has(hKey(p.h)) ? '' : ' mgq-ff-guest')+'"><span>'+esc(p.h)+(own.has(hKey(p.h)) ? '' : ' <i>'+esc(ru ? 'напарник' : ({fr:()=>('coéquipier'), it:()=>('compagno'), pt:()=>('parceiro'), de:()=>('Mitspieler'), es:()=>('compañero')}[LANG]||(()=>('teammate')))())+'</i>')+'</span><em>'+
      p.n+' · #'+p.best+(p.of ? '/'+p.of : '')+' · '+mgrMoney(p.prize)+'</em></div>').join('')+'</div>';
}
function mgrFfSummary(a){
  const b=mgrFfSnap(); if(b.day===a.day) return;
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  const T=ru ? {title:'Итоги перемотки', days:(n,f,t)=>n+' дн.: '+f+' → '+t, nights:'Турниры', none:'Турниров клуба не было', prize:'Призовые клуба', cash:'Касса',
                 mail:n=>'Новых писем: '+n, toMail:'В почту', ok:'Ок'}
             : ({fr:()=>({title:'Résumé de l\'avance rapide', days:(n,f,t)=>n+' jours : '+f+' → '+t, nights:'Tournois', none:'Aucun tournoi du club', prize:'Gains du club', cash:'Trésorerie',
                 mail:n=>'Nouveaux messages : '+n, toMail:'Boîte de réception', ok:'OK'}), it:()=>({title:'Riepilogo avanzamento rapido', days:(n,f,t)=>n+' giorni: '+f+' → '+t, nights:'Tornei', none:'Nessun torneo del club', prize:'Montepremi del club', cash:'Cassa',
                 mail:n=>'Nuovi messaggi: '+n, toMail:'Posta', ok:'OK'}), pt:()=>({title:'Resumo do avanço rápido', days:(n,f,t)=>n+' dias: '+f+' → '+t, nights:'Torneios', none:'Sem torneios do clube', prize:'Premiação do clube', cash:'Caixa',
                 mail:n=>'Novas mensagens: '+n, toMail:'Caixa de entrada', ok:'OK'}), de:()=>({title:'Zusammenfassung des Vorspulens', days:(n,f,t)=>n+' Tage: '+f+' → '+t, nights:'Turniere', none:'Keine Club-Turniere', prize:'Preisgeld des Clubs', cash:'Kasse',
                 mail:n=>'Neue Nachrichten: '+n, toMail:'Posteingang', ok:'OK'}), es:()=>({title:'Resumen del avance rápido', days:(n,f,t)=>n+' días: '+f+' → '+t, nights:'Torneos', none:'Sin torneos del club', prize:'Premios del club', cash:'Caja',
                 mail:n=>'Mensajes nuevos: '+n, toMail:'Bandeja de entrada', ok:'OK'})}[LANG]||(()=>({title:'Fast-forward summary', days:(n,f,t)=>n+' days: '+f+' → '+t, nights:'Tournaments', none:'No club tournaments', prize:'Club prize money', cash:'Cash',
                 mail:n=>'New messages: '+n, toMail:'Inbox', ok:'OK'})))();
  // MGR.log пишется unshift'ом — новые строки В НАЧАЛЕ (его Notion 8.10: в итогах недели стояли январские вечера).
  const rows=(MGR.log||[]).slice(0, Math.max(0, (MGR.log||[]).length-a.log)).filter(r=>r.day>=a.day);
  const nights=rows.filter(r=>r.kind==='night');
  const prize=nights.reduce((sum,r)=>sum+(r.teams||[]).reduce((x,t)=>x+(t.prize||0), 0), 0);
  const mail=(MGR.inbox||[]).slice(0, Math.max(0, b.inbox-a.inbox));
  const d=b.cash-a.cash, n=ccDaysBetween(a.day, b.day);
  const box=document.createElement('div'); box.className='mg-modal mgq-ff';
  box.innerHTML='<div class="mg-modal-box"><h3>'+esc(T.title)+'</h3>'+
    '<p class="mgq-ff-days">'+esc(T.days(n, ccDayLabel(a.day), ccDayLabel(b.day)))+'</p>'+
    mgrFfPlayersHTML(nights, ru)+
    '<div class="mgq-ff-sec"><b>'+esc(T.nights)+'</b>'+(nights.length ? nights.map(r=>'<div class="mgq-ff-ev"><div class="mgq-ff-row"><span><img class="mgq-ff-art" src="'+esc(r.art || (function(){ try{ return mgrEvArt({day:r.day, name:r.name}); }catch(e){ return ''; } })())+'" alt="" loading="lazy" onerror="this.remove()">'+esc(ccDayLabel(r.day))+' · '+esc(r.name||'')+'</span></div>'+
        (r.teams||[]).map(t=>'<div class="mgq-ff-row mgq-ff-sub"><span>'+esc(t.name||'')+'</span><em>#'+t.place+(t.of ? '/'+t.of : '')+(t.prize ? ' · '+mgrMoney(t.prize) : '')+'</em></div>').join('')+'</div>').join('') : '<div class="mgq-ff-row"><span>'+esc(T.none)+'</span></div>')+'</div>'+
    (prize ? '<div class="mgq-ff-row"><span>'+esc(T.prize)+'</span><em>'+mgrMoney(prize)+'</em></div>' : '')+
    '<div class="mgq-ff-row"><span>'+esc(T.cash)+'</span><em>'+mgrMoney(a.cash)+' → '+mgrMoney(b.cash)+' <i class="'+(d<0 ? 'dn' : 'up')+'">'+(d<0 ? '−'+mgrMoney(-d) : '+'+mgrMoney(d))+'</i></em></div>'+
    (mail.length ? '<div class="mgq-ff-sec"><b>'+esc(T.mail(mail.length))+'</b>'+mail.slice(0,3).map(m=>'<div class="mgq-ff-row"><span>'+esc(String(m.text||'').slice(0,90))+'</span></div>').join('')+'</div>' : '')+
    '<div class="mgq-ff-btns">'+(mail.length ? '<button class="hero-btn hero-btn-alt" onclick="this.closest(\'.mg-modal\').remove();mgrRenderHub(\'inbox\')">'+esc(T.toMail)+'</button>' : '')+
    '<button class="hero-btn hero-btn-go" onclick="this.closest(\'.mg-modal\').remove()">'+esc(T.ok)+'</button></div></div>';
  document.body.appendChild(box);
}
// Одна единица работы перемотки: чужой кап движком или вечер клуба. null — дошли; {stop} — встали (дедлайн).
function mgrFfStep(toDay){
  if(!CAREER || !CAREER.career) return {stop:true};   // вышел из менеджера посреди перемотки (errlog 29–30.10)
  // Неполный состав зовёт напарника и посреди перемотки (Notion 8.10: «другой состав перестал играть турниры» — гость
  // приходил только при открытии хаба, и подписанный без пары пропускал все вечера перемотки).
  try{ if(MGR._gaDay!==CAREER.career.day){ MGR._gaDay=CAREER.career.day; mgrGuestAuto(); } }catch(e){}   // раз в день: перебор сцены дорогой
  const nx=mgrEvents()[0];
  const lim=nx && nx.day<=toDay ? nx.day : ccAddDays(toDay, 1);
  const w=mgrWorldPending(lim)[0];
  if(w){ try{ mgrWorldSim(w); }catch(e){ mgrWorldMark(w); } return {kind:'world', ev:w}; }
  if(!nx || nx.day>toDay){
    if(mgrDeadlineStop(ccAddDays(toDay, 1))) return {stop:true};
    mgrAdvanceTo(toDay); return null;
  }
  if(mgrDeadlineStop(nx.day)) return {stop:true};
  mgrAdvanceTo(nx.day);
  if(nx.kind==='car') return {kind:'car', ev:nx, defer:true};
  try{ mgrAutoNight(nx); }catch(e){ console.error('mgrAutoNight', e); MGR.skipped=(MGR.skipped||[]).concat([nx.id+'|'+nx.day]); }
  return {kind:'club', ev:nx};
}
function mgrFastForward(toDay){
  if(!toDay || toDay<=CAREER.career.day) return;
  const last=ccYearTo(); if(toDay>last) toDay=last;
  const snap0=mgrFfSnap();
  let stopped=false;
  // Синхронная перемотка (только пробы) раннер карьеры ждать не может — турнир карьеры отмечается пропущенным.
  try{ for(let g=0; g<800; g++){ const st=mgrFfStep(toDay); if(!st){ break; } if(st.stop){ stopped=true; break; } if(st.defer) MGR.skipped=(MGR.skipped||[]).concat([st.ev.id+'|'+st.ev.day]); } }
  finally{ if(!stopped){ mgrSave(); mgrOpenHub(); try{ mgrSackCheck(); }catch(e){} } try{ mgrFfSummary(snap0); }catch(e){ console.error('mgrFfSummary', e); } }
}
// Живая перемотка (кнопки и календарь): прогресс «Симуляция 12/40 · кап», кадр после каждого капа — как в карьере.
let MGR_FF_BUSY=false;
async function mgrFastForwardLive(toDay, quiet){
  if(MGR_FF_BUSY || !toDay || toDay<=CAREER.career.day) return;
  const last=ccYearTo(); if(toDay>last) toDay=last;
  MGR_FF_BUSY=true;
  const snap0=mgrFfSnap();
  const total=Math.max(1, mgrWorldPending(ccAddDays(toDay, 1)).length+mgrEvents().filter(e=>e.day<=toDay).length);
  let done=0, stopped=false;
  mgrFfBar(0, total, '');
  try{
    for(let g=0; g<800; g++){
      const st=mgrFfStep(toDay); if(!st) break; if(st.stop){ stopped=true; break; }
      if(st.defer){ try{ await mgrCarAuto(st.ev); }catch(e){ console.error('mgrCarAuto', e); mgrTeamOut(); MGR.skipped=(MGR.skipped||[]).concat([st.ev.id+'|'+st.ev.day]); } }
      done++; mgrFfBar(done, Math.max(total, done), st.ev && st.ev.name);
      await mgrYield();
    }
  }finally{
    MGR_FF_BUSY=false; mgrFfBarOff();
    if(!stopped){ mgrSave(); if(!quiet) mgrOpenHub(); try{ mgrSackCheck(); }catch(e){} }
    if(!quiet) try{ mgrFfSummary(snap0); }catch(e){ console.error('mgrFfSummary', e); }
  }
}
function mgrFfBar(done, total, label){
  let el=document.getElementById('mgFfBar');
  if(!el){ el=document.createElement('div'); el.id='mgFfBar'; el.className='mg-ffbar'; document.body.appendChild(el); }
  const pct=Math.max(2, Math.min(100, Math.round(done/Math.max(1, total)*100)));
  el.innerHTML='<div class="mg-ffbar-in"><b>'+esc(mgrTW().sim2)+' · '+done+'/'+total+'</b><small>'+esc(label||'')+'</small><u><s style="width:'+pct+'%"></s></u></div>';
}
function mgrFfBarOff(){ const el=document.getElementById('mgFfBar'); if(el) el.remove(); }
function mgrFfAsk(day){ ccAsk(mgrT9().ffAsk(ccDayLabel(day)), ()=>mgrFastForwardLive(day)); }
/* НЕПОЛНЫЙ СОСТАВ ПЕРЕД ВЕЧЕРОМ (его слово 7.10: «пропускается турнир, но симуляция не идёт» — в окно
   игрока выкупали по отступным, и «Матчевый день» молча уходил в «Состав»). Как в FC: сначала в
   неполную команду встают сильнейшие из запаса; если запаса нет — окно: взять напарника из другой
   организации (лучший кандидат, ★ настоящий тиммейт первым), открыть состав или пропустить турнир. */
function mgrAutoFill(size){
  if(MGR.teams.some(t=>mgrTeamSize(t)===size)) return true;
  /* СОСТАВЫ БОЛЬШЕ ФОРМАТА СЕЗОНА (Notion 26.10.26, игрок: «all player they are in a trio, while the mode is for duos, so none
     of my players are actually playing… I had to go through an entire season»). Трио, собранные в трио-год, в дуо-году не
     подходили ни под один турнир, а добор умел только доставлять игроков. Как у настоящих клубов при смене формата: гости
     уходят первыми, затем слабейший свой — в запас; сильнейшие остаются вместе. Только под формат сезона: дуо-кап посреди
     трио-года трио не режет. */
  if(size===careerSquadSize() && MGR.teams.some(t=>mgrTeamSize(t)>size)){
    const ovr=h=>ccCardOvr(mgrCard(h))||0, moved=[];
    MGR.teams.forEach(t=>{
      while(mgrTeamSize(t)>size && (t.guests||[]).length) t.guests.pop();
      if(mgrTeamSize(t)<=size) return;
      const keep=t.cards.slice().sort((a,b)=>ovr(b)-ovr(a)).slice(0, Math.max(0, size-(t.guests||[]).length));
      const out=t.cards.filter(h=>keep.indexOf(h)<0);
      t.cards=t.cards.filter(h=>keep.indexOf(h)>=0);
      MGR.bench=(MGR.bench||[]).concat(out); moved.push(...out);
      out.forEach(h=>{ try{ mgrToast(({ru:h+' уходит в запас: формат сезона меньше состава', fr:h+' passe sur le banc : le format de la saison est plus petit', it:h+' va in panchina: il formato della stagione è più piccolo', pt:h+' vai para o banco: o formato da temporada é menor', de:h+' geht auf die Bank: das Saisonformat ist kleiner', es:h+' pasa al banquillo: el formato de la temporada es más pequeño'})[LANG]||(h+' moves to the bench: the season format is smaller than the team')); }catch(e){} });
    });
    // Выведенные — ещё составами нужного размера, сильнейшие вместе (свой запас менеджера не трогается).
    const bench=moved.slice().sort((a,b)=>ovr(b)-ovr(a));
    while(bench.length>=size){ const cards=bench.splice(0, size); MGR.bench=MGR.bench.filter(x=>cards.indexOf(x)<0);
      MGR.teams.push({id:'t'+(MGR.sid=(MGR.sid||0)+1), cards}); }
    mgrSave();
    if(MGR.teams.some(t=>mgrTeamSize(t)===size)) return true;
  }
  const t=MGR.teams.filter(x=>mgrTeamSize(x)<size).sort((a,b)=>mgrTeamSize(b)-mgrTeamSize(a))[0];
  // Без запаса (8.10): в неполную команду встают «вне состава» и игроки других неполных составов, сильнейшие первыми.
  const others=MGR.teams.filter(x=>x!==t && mgrTeamSize(x)<size).flatMap(x=>x.cards);
  const bench=(MGR.bench||[]).concat(others).slice().sort((a,b)=>(ccCardOvr(mgrCard(b))||0)-(ccCardOvr(mgrCard(a))||0));
  if(t){ while(mgrTeamSize(t)<size && bench.length){ const h=bench.shift(); MGR.bench=(MGR.bench||[]).filter(x=>hKey(x)!==hKey(h)); MGR.teams.forEach(x=>{ if(x!==t) x.cards=x.cards.filter(y=>hKey(y)!==hKey(h)); }); t.cards.push(h); mgrToast(mgrT9().autoIn(h)); }
    MGR.teams=MGR.teams.filter(x=>x.cards.length); }
  else if(bench.length>=size){ const id='t'+(MGR.sid=(MGR.sid||0)+1); const cards=bench.slice(0, size); MGR.bench=MGR.bench.filter(x=>cards.indexOf(x)<0); MGR.teams.push({id, cards}); }
  mgrSave();
  return MGR.teams.some(x=>mgrTeamSize(x)===size);
}
// Неполный состав перед вечером: сперва свой запас (mgrAutoFill), не хватило — игрок сам зовёт напарника (mgrGuestAuto).
function mgrFillShort(size){ if(mgrAutoFill(size)) return true; try{ mgrGuestAuto(); }catch(e){} return MGR.teams.some(t=>mgrTeamSize(t)===size); }
let MGR_SHORT=null;
function mgrShortAsk(ev, size){
  const T9=mgrT9(), t=MGR.teams.slice().sort((a,b)=>mgrTeamSize(b)-mgrTeamSize(a))[0];
  MGR_SHORT={ev, size, team:t ? t.id : null};
  const box=document.createElement('div'); box.className='mg-modal mgq-short';
  box.innerHTML='<div class="mg-modal-box"><h3>'+esc(T9.shortTitle(t ? mgrTeamSize(t) : 0, size))+'</h3><p>'+esc(T9.shortText(ev.name))+'</p>'+
    (t ? '<button class="hero-btn hero-btn-go" onclick="mgrShortGuest()">'+esc(T9.shortGuest)+'</button>' : '')+
    '<button class="hero-btn hero-btn-alt" onclick="this.closest(\'.mg-modal\').remove();MGR_TAB=\'squad\';mgrOpenHub()">'+esc(T9.shortSquad)+'</button>'+
    '<button class="hero-btn hero-btn-alt" onclick="this.closest(\'.mg-modal\').remove();mgrSkip()">'+esc(mgrT().skipEv)+'</button></div>';
  document.body.appendChild(box);
}
function mgrShortGuest(){
  const s=MGR_SHORT; document.querySelectorAll('.mgq-short').forEach(m=>m.remove()); if(!s) return;
  const t=MGR.teams.find(x=>x.id===s.team);
  while(t && mgrTeamSize(t)<s.size){ const c=mgrGuestCands(t)[0]; if(!c || !mgrGuestAdd(t.id, c.handle)) break; mgrToast(mgrT9().autoIn(c.handle)); }
  MGR_SHORT=null; mgrSave(); mgrOpenHub();
}
function mgrSkip(){
  const nx=mgrEvents()[0]; if(!nx) return;
  if(mgrDeadlineStop(nx.day)) return;
  MGR.skipped=(MGR.skipped||[]).concat([nx.id+'|'+nx.day]);
  mgrAdvanceTo(nx.day); try{ mgrWorldSim(nx); }catch(e){ console.error('mgrWorldSim', e); } mgrSave(); mgrOpenHub();
}

/* ---- Этапы 2–4: рынок, почта и события, совет директоров, FNCS ---------------
   Рынок: настоящие игроки года своего региона — свободные и чужие (отступные). Подписывает тот, кому
   клуб по уровню (рейтинг игрока не выше среднего клуба +4; свободные — +6) и кому хватает кассы.
   Контракт — зарплата на дату подписания (MGR.contracts). Отпустить — выходное пособие в месяц зарплаты.
   Почта: раз в неделю — предложения за твоих сильных игроков (продать или отказать → мораль −1),
   просьбы о прибавке; после хорошего вечера — бонус спонсора и мораль +1. Мораль −2…+2 добавляет силу
   команде на вечер. Совет: цели сезона по уровню клуба (заработать N и лучшее место ≤ P). Конец сезона —
   итоги: не выполнены обе — увольнение; иначе следующий год с теми же игроками (их карточки нового года).
   FNCS: дни финалов сезона (careerMajorOn, stage final) — квалификация (6 игр, проходит топ-33 дуо в
   пересчёте на формат) и финал (10 игр, призовые majorPrize). */
const MGR_MAX_TEAMS4=8;   // было 4 — его вопрос 8.10 «почему я не могу больше 4 команд создать»; у оргов бывает и больше составов
let MGR_TAB='club', MGR_MKT_Q='', MGR_MKT_FREE=false, MGR_MKT_YOUNG=false;
function mgrT2(){
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  return ru ? {
    tClub:'Клуб', tMarket:'Рынок', tInbox:'Почта', to:'→', release:'Отпустить', releaseAsk:(n,s)=>'Отпустить '+n+'? Выходное пособие '+s,
    newTeam:'Собрать команду из запаса', free:'свободен', onlyFree:'только свободные', search:'Поиск по нику', sign:'Подписать',
    buyout:'отступные', wage:'зарплата', signed:n=>n+' подписан', noMoney:'Не хватает денег', tooGood:n=>n+': «хочу в клуб посильнее»',
    already:'Уже в клубе', morale:'мораль', inboxEmpty:'Писем нет', accept:'Принять', decline:'Отказать', sell:'Продать',
    offer:(c,n,s)=>c+' предлагает '+s+' за '+n, raise:(n,s)=>n+' просит прибавку до '+s+' в месяц', sponsorBonus:(s,t)=>'Спонсор доволен вечером ('+t+'): бонус '+s,
    board:'Совет директоров', goalEarn:s=>'Заработать призовыми не меньше '+s, goalPlace:p=>'Лучшее место в сезоне — '+p+' или выше',
    endSeason:'Итоги сезона', seasonOver:'Сезон закончен', met:'выполнено', notMet:'не выполнено', fired:'Совет тебя уволил. Найди новый клуб',
    nextSeason:y=>'Сезон '+y, stay:'Совет доволен — следующий сезон', lastYear:'Это последний год в игре — можно начать с другим клубом',
    fncsQ:'Квалификация', fncsF:'Финал', qualified:n=>n+' в финале', out:n=>n+' не прошли', best:'лучшее место', bestNone:'-',
    teamWord:'Команда', benchWord:'Запас', newTeamDone:'Команда собрана', needMore:n=>'Для команды нужно ещё '+n
  } : ({fr:()=>({
    tClub:'Club', tMarket:'Marché', tInbox:'Messages', to:'→', release:'Libérer', releaseAsk:(n,s)=>'Libérer '+n+' ? Indemnité '+s,
    newTeam:'Monter une équipe depuis le banc', free:'agent libre', onlyFree:'agents libres uniquement', search:'Rechercher par nom', sign:'Signer',
    buyout:'rachat', wage:'salaire', signed:n=>n+' a signé', noMoney:'Pas assez de trésorerie', tooGood:n=>n+' : « Je veux un club plus fort »',
    already:'Déjà au club', morale:'moral', inboxEmpty:'Aucun message', accept:'Accepter', decline:'Refuser', sell:'Vendre',
    offer:(c,n,s)=>c+' propose '+s+' pour '+n, raise:(n,s)=>n+' demande une augmentation à '+s+' par mois', sponsorBonus:(s,t)=>'Le sponsor a aimé la soirée ('+t+') : bonus '+s,
    board:'Direction', goalEarn:s=>'Gagner au moins '+s+' de gains', goalPlace:p=>'Meilleur résultat de la saison — '+p+' ou mieux',
    endSeason:'Bilan de la saison', seasonOver:'Saison terminée', met:'atteint', notMet:'raté', fired:'La direction t\'a viré. Trouve un nouveau club',
    nextSeason:y=>'Saison '+y, stay:'La direction est contente — saison suivante', lastYear:'C\'est la dernière année du jeu — recommence avec un autre club',
    fncsQ:'Qualifier', fncsF:'Finale', qualified:n=>n+' sont en finale', out:n=>n+' sont éliminés', best:'meilleur résultat', bestNone:'-',
    teamWord:'Équipe', benchWord:'Banc', newTeamDone:'Équipe formée', needMore:n=>'Il en manque '+n+' pour une équipe'
  }), it:()=>({
    tClub:'Club', tMarket:'Mercato', tInbox:'Posta', to:'→', release:'Svincola', releaseAsk:(n,s)=>'Svincolare '+n+'? Buonuscita '+s,
    newTeam:'Crea una squadra dalla panchina', free:'free agent', onlyFree:'solo free agent', search:'Cerca per nome', sign:'Firma',
    buyout:'riscatto', wage:'stipendio', signed:n=>n+' ha firmato', noMoney:'Cassa insufficiente', tooGood:n=>n+': "Voglio un club più forte"',
    already:'Già nel club', morale:'morale', inboxEmpty:'Nessun messaggio', accept:'Accetta', decline:'Rifiuta', sell:'Vendi',
    offer:(c,n,s)=>c+' offre '+s+' per '+n, raise:(n,s)=>n+' chiede un aumento a '+s+' al mese', sponsorBonus:(s,t)=>'Lo sponsor ha apprezzato la serata ('+t+'): bonus '+s,
    board:'Dirigenza', goalEarn:s=>'Guadagna almeno '+s+' di montepremi', goalPlace:p=>'Miglior piazzamento della stagione — '+p+' o meglio',
    endSeason:'Resoconto stagione', seasonOver:'Stagione finita', met:'fatto', notMet:'mancato', fired:'La dirigenza ti ha licenziato. Trova un nuovo club',
    nextSeason:y=>'Stagione '+y, stay:'La dirigenza è soddisfatta — prossima stagione', lastYear:'Questo è l\'ultimo anno del gioco — ricomincia con un altro club',
    fncsQ:'Qualifica', fncsF:'Finale', qualified:n=>n+' in finale', out:n=>n+' eliminati', best:'miglior piazzamento', bestNone:'-',
    teamWord:'Squadra', benchWord:'Panchina', newTeamDone:'Squadra creata', needMore:n=>'Ne servono ancora '+n+' per una squadra'
  }), pt:()=>({
    tClub:'Clube', tMarket:'Mercado', tInbox:'Mensagens', to:'→', release:'Dispensar', releaseAsk:(n,s)=>'Dispensar '+n+'? Multa rescisória '+s,
    newTeam:'Montar um time com o banco', free:'agente livre', onlyFree:'só agentes livres', search:'Buscar por nome', sign:'Assinar',
    buyout:'compra', wage:'salário', signed:n=>n+' assinou', noMoney:'Caixa insuficiente', tooGood:n=>n+': "Quero um clube mais forte"',
    already:'Já está no clube', morale:'moral', inboxEmpty:'Sem mensagens', accept:'Aceitar', decline:'Recusar', sell:'Vender',
    offer:(c,n,s)=>c+' oferece '+s+' por '+n, raise:(n,s)=>n+' pede aumento para '+s+' por mês', sponsorBonus:(s,t)=>'O patrocinador gostou da noite ('+t+'): bônus '+s,
    board:'Diretoria', goalEarn:s=>'Ganhe pelo menos '+s+' em premiação', goalPlace:p=>'Melhor colocação da temporada — '+p+' ou melhor',
    endSeason:'Balanço da temporada', seasonOver:'Temporada encerrada', met:'cumprida', notMet:'não cumprida', fired:'A diretoria te demitiu. Procure um novo clube',
    nextSeason:y=>'Temporada '+y, stay:'A diretoria está satisfeita — próxima temporada', lastYear:'Este é o último ano do jogo — recomece com outro clube',
    fncsQ:'Qualificatória', fncsF:'Final', qualified:n=>n+' foram à final', out:n=>n+' estão fora', best:'melhor colocação', bestNone:'-',
    teamWord:'Time', benchWord:'Banco', newTeamDone:'Time montado', needMore:n=>'Faltam '+n+' para um time'
  }), de:()=>({
    tClub:'Club', tMarket:'Markt', tInbox:'Posteingang', to:'→', release:'Entlassen', releaseAsk:(n,s)=>n+' entlassen? Abfindung '+s,
    newTeam:'Team von der Bank zusammenstellen', free:'Free Agent', onlyFree:'nur Free Agents', search:'Nach Namen suchen', sign:'Verpflichten',
    buyout:'Ablöse', wage:'Gehalt', signed:n=>n+' verpflichtet', noMoney:'Nicht genug Geld in der Kasse', tooGood:n=>n+': „Ich will einen stärkeren Club“',
    already:'Schon im Club', morale:'Moral', inboxEmpty:'Keine Nachrichten', accept:'Annehmen', decline:'Ablehnen', sell:'Verkaufen',
    offer:(c,n,s)=>c+' bietet '+s+' für '+n, raise:(n,s)=>n+' verlangt eine Gehaltserhöhung auf '+s+' pro Monat', sponsorBonus:(s,t)=>'Dem Sponsor hat der Abend gefallen ('+t+'): Bonus '+s,
    board:'Vorstand', goalEarn:s=>'Verdiene mindestens '+s+' Preisgeld', goalPlace:p=>'Beste Platzierung der Saison — '+p+' oder besser',
    endSeason:'Saisonbilanz', seasonOver:'Saison vorbei', met:'erreicht', notMet:'verfehlt', fired:'Der Vorstand hat dich entlassen. Such dir einen neuen Club',
    nextSeason:y=>'Saison '+y, stay:'Der Vorstand ist zufrieden — nächste Saison', lastYear:'Das ist das letzte Jahr im Spiel — fang mit einem anderen Club neu an',
    fncsQ:'Qualifier', fncsF:'Finale', qualified:n=>n+' im Finale', out:n=>n+' ausgeschieden', best:'beste Platzierung', bestNone:'-',
    teamWord:'Team', benchWord:'Bank', newTeamDone:'Team zusammengestellt', needMore:n=>'Noch '+n+' für ein Team nötig'
  }), es:()=>({
    tClub:'Club', tMarket:'Mercado', tInbox:'Mensajes', to:'→', release:'Liberar', releaseAsk:(n,s)=>'¿Liberar a '+n+'? Indemnización '+s,
    newTeam:'Armar un equipo desde el banquillo', free:'agente libre', onlyFree:'solo agentes libres', search:'Buscar por nombre', sign:'Fichar',
    buyout:'traspaso', wage:'salario', signed:n=>n+' fichado', noMoney:'No hay suficiente caja', tooGood:n=>n+': "Quiero un club más fuerte"',
    already:'Ya está en el club', morale:'moral', inboxEmpty:'Sin mensajes', accept:'Aceptar', decline:'Rechazar', sell:'Vender',
    offer:(c,n,s)=>c+' ofrece '+s+' por '+n, raise:(n,s)=>n+' pide un aumento a '+s+' al mes', sponsorBonus:(s,t)=>'Al patrocinador le gustó la noche ('+t+'): bono '+s,
    board:'Directiva', goalEarn:s=>'Gana al menos '+s+' en premios', goalPlace:p=>'Mejor puesto de la temporada — '+p+' o mejor',
    endSeason:'Balance de la temporada', seasonOver:'Temporada terminada', met:'cumplido', notMet:'fallido', fired:'La directiva te despidió. Busca un club nuevo',
    nextSeason:y=>'Temporada '+y, stay:'La directiva está contenta — próxima temporada', lastYear:'Este es el último año del juego — empieza de nuevo con otro club',
    fncsQ:'Clasificatoria', fncsF:'Final', qualified:n=>n+' llegaron a la final', out:n=>n+' quedaron fuera', best:'mejor puesto', bestNone:'-',
    teamWord:'Equipo', benchWord:'Banquillo', newTeamDone:'Equipo armado', needMore:n=>'Faltan '+n+' para un equipo'
  })}[LANG]||(()=>({
    tClub:'Club', tMarket:'Market', tInbox:'Inbox', to:'→', release:'Release', releaseAsk:(n,s)=>'Release '+n+'? Severance '+s,
    newTeam:'Build a team from the bench', free:'free agent', onlyFree:'free agents only', search:'Search by name', sign:'Sign',
    buyout:'buyout', wage:'wage', signed:n=>n+' signed', noMoney:'Not enough cash', tooGood:n=>n+': "I want a stronger club"',
    already:'Already at the club', morale:'morale', inboxEmpty:'No messages', accept:'Accept', decline:'Decline', sell:'Sell',
    offer:(c,n,s)=>c+' offers '+s+' for '+n, raise:(n,s)=>n+' asks for a raise to '+s+' a month', sponsorBonus:(s,t)=>'The sponsor liked the night ('+t+'): bonus '+s,
    board:'Board', goalEarn:s=>'Earn at least '+s+' in prize money', goalPlace:p=>'Best finish of the season — '+p+' or better',
    endSeason:'Season review', seasonOver:'Season over', met:'done', notMet:'missed', fired:'The board fired you. Find a new club',
    nextSeason:y=>'Season '+y, stay:'The board is happy — next season', lastYear:'This is the last year in the game — start again with another club',
    fncsQ:'Qualifier', fncsF:'Final', qualified:n=>n+' made the final', out:n=>n+' are out', best:'best finish', bestNone:'-',
    teamWord:'Team', benchWord:'Bench', newTeamDone:'Team built', needMore:n=>n+' more needed for a team'
  })))();
}
function mgrMoney(v){ return (typeof fmtMoney==='function' ? fmtMoney(v) : '$'+v); }
function mgrAll(){ return MGR.teams.flatMap(t=>t.cards).concat(MGR.bench||[]); }
function mgrAllAcad(){ return mgrAll().concat(MGR.academy||[]); }
// Все свои, включая отданных в аренду: рынок, скауты и приём проверяют по ним — иначе арендованного берут второй раз.
function mgrOwned(){ return mgrAllAcad().concat(MGR.loanOut||[]); }
function mgrInAcad(h){ return (MGR.academy||[]).some(x=>hKey(x)===hKey(h)); }
/* АРЕНДЫ, как в FC: игрока из запаса или академии отдают на 4 недели в клуб послабее — за нас он не
   играет, но растёт быстрее (×1.3, игровая практика), клуб платит половину зарплаты; через 28 дней
   он возвращается туда, откуда ушёл, с письмом об итоге. */
const MGR_LOAN_DAYS=28, MGR_LOAN_PAY=0.5, MGR_LOAN_GROW=1.3;
function mgrOnLoan(h){ return (MGR.loanOut||[]).some(x=>hKey(x)===hKey(h)); }
function mgrLoan(h){
  // Запаса больше нет (8.10): в аренду — из академии, «вне состава» или из любого состава, кроме первого.
  const fromAcad=mgrInAcad(h), fromBench=(MGR.bench||[]).some(x=>hKey(x)===hKey(h));
  const ti=MGR.teams.findIndex(t=>t.cards.some(x=>hKey(x)===hKey(h)));
  if(!fromAcad && !fromBench && !(ti>0)) return false;
  if(ti>0){ MGR.teams[ti].cards=MGR.teams[ti].cards.filter(x=>hKey(x)!==hKey(h)); MGR.teams=MGR.teams.filter(t=>t.cards.length); }
  // Клуб слабее своего (средний рейтинг шестёрки ниже нашего) — там игрок и правда играет.
  const by={}; try{ (ccSceneRoster(MGR.region)||[]).forEach(c=>{ const o=mgrOrgOf(c); if(o && o!==MGR.club.name) (by[o]=by[o]||[]).push(ccCardOvr(c)||0); }); }catch(e){}
  const avgOf=o=>{ const v=by[o].sort((a,b)=>b-a).slice(0, 6); return v.reduce((s,x)=>s+x, 0)/v.length; };
  const all=Object.keys(by), weaker=all.filter(o=>avgOf(o)<(MGR.club.avg||0));
  const clubs=weaker.length ? weaker : all;
  const to=clubs.length ? clubs[Math.abs(ccHashStr(hKey(h)+CAREER.career.day))%clubs.length] : '-';
  MGR.bench=(MGR.bench||[]).filter(x=>hKey(x)!==hKey(h));
  MGR.academy=(MGR.academy||[]).filter(x=>hKey(x)!==hKey(h));
  MGR.loanOut=(MGR.loanOut||[]).concat([h]);
  MGR.loans=MGR.loans||{};
  MGR.loans[hKey(h)]={until:ccAddDays(CAREER.career.day, MGR_LOAN_DAYS), to:to, acad:fromAcad, dev0:(MGR.dev||{})[hKey(h)]||0};
  mgrSave();
  return true;
}
function mgrLoanWeek(d){
  const out=MGR.loanOut||[]; if(!out.length) return;
  MGR.loanOut=out.filter(h=>{
    const l=(MGR.loans||{})[hKey(h)]; if(!l || d<l.until) return true;
    if(l.acad) MGR.academy=(MGR.academy||[]).concat([h]); else mgrPlaceNew(h);
    const grew=((MGR.dev||{})[hKey(h)]||0)-(l.dev0||0);
    MGR.inbox=MGR.inbox||[]; MGR.inbox.unshift({id:'ln'+hKey(h)+d, day:l.until, kind:'info', done:'info', loan:true, text:mgrT9().loanBack(h, l.to, grew)});
    delete MGR.loans[hKey(h)];
    return false;
  });
}
const MGR_ACAD_MAX=4, MGR_ACAD_WAGE=0.25;
function mgrToAcad(h, free){
  const T=mgrT(), c=mgrCard(h); if(!c) return;
  MGR.academy=MGR.academy||[];
  if(MGR.academy.length>=MGR_ACAD_MAX){ mgrToast(T.acadFull); return; }
  if((ccCardOvr(c)||0)>75){ mgrToast(T.acadOnly); return; }
  if(mgrOwned().some(x=>hKey(x)===hKey(h))) return;
  const bo=free ? 0 : mgrBuyout(c);
  if(MGR.club.cash<bo){ mgrToast(mgrT2().noMoney); return; }
  if(MGR.club.wageCap!=null && Math.round(mgrSalary(c)*MGR_ACAD_WAGE)>mgrWageRoom() && !mgrBoardAsk(mgrT9().overCap(mgrMoney(MGR.club.wageCap)), Math.round(mgrSalary(c)*MGR_ACAD_WAGE)-mgrWageRoom(), ()=>mgrToAcad(h, free))) return;
  if(MGR.club.transfer!=null && bo>MGR.club.transfer && !mgrBoardAsk(mgrT9().overTransfer(mgrMoney(MGR.club.transfer)), bo-MGR.club.transfer, ()=>mgrToAcad(h, free))) return;
  MGR.club.cash-=bo; if(MGR.club.transfer!=null) MGR.club.transfer=Math.max(0, MGR.club.transfer-bo); MGR.academy.push(c.handle);
  MGR.contracts=MGR.contracts||{}; MGR.contracts[hKey(c.handle)]={salary:Math.round(mgrSalary(c)*MGR_ACAD_WAGE), since:CAREER.career.day, until:MGR.year+1, clause:0};
  mgrSave(); mgrOpenHub();
}
function mgrPromote(h){
  { const c0=mgrCard(h), full=c0 ? mgrSalary(c0) : 500;
    if(MGR.club.wageCap!=null && full-mgrWage(h)>mgrWageRoom() && !mgrBoardAsk(mgrT9().overCap(mgrMoney(MGR.club.wageCap)), full-mgrWage(h)-mgrWageRoom(), ()=>mgrPromote(h))) return; }
  MGR.promoted=(MGR.promoted||[]).concat([h]);
  MGR.academy=(MGR.academy||[]).filter(x=>hKey(x)!==hKey(h));
  mgrPlaceNew(h);
  const c=mgrCard(h); MGR.contracts=MGR.contracts||{}; MGR.contracts[hKey(h)]=Object.assign({}, MGR.contracts[hKey(h)]||{}, {salary:c ? mgrSalary(c) : 500, since:CAREER.career.day});
  mgrSave(); mgrOpenHub();
}
function mgrWage(h){ const c=(MGR.contracts||{})[hKey(h)]; const full=(c && c.salary) ? c.salary : (()=>{ const cd=mgrCard(h); return cd ? mgrSalary(cd) : 0; })(); return mgrOnLoan(h) ? Math.round(full*MGR_LOAN_PAY) : full; }
function mgrContract(h){ MGR.contracts=MGR.contracts||{}; const cd=mgrCard(h), sal=cd ? mgrSalary(cd) : 500;
  const yrs=careerRng(ccHashStr('mgrctr|'+hKey(h)+'|'+MGR.year))()<0.5 ? 1 : 2;
  MGR.contracts[hKey(h)]={salary:sal, since:CAREER.career.day, until:MGR.year+yrs-1, clause:Math.round(sal*12/1000)*1000}; }
function mgrUntil(h){ const c=(MGR.contracts||{})[hKey(h)]; return c && c.until!=null ? c.until : MGR.year; }
function mgrMorale(h){ return ((MGR.morale||{})[hKey(h)])||0; }
function mgrMoraleAdd(h, d){ MGR.morale=MGR.morale||{}; const k=hKey(h); MGR.morale[k]=Math.max((mgrPsychOf(h) || mgrTrait(h)==='calm') ? -1 : -2, Math.min(2, (MGR.morale[k]||0)+d)); }
function mgrBoardInit(){
  const sp=mgrSponsor(), avg=MGR.club.avg||70;
  MGR.board={earn:Math.round(sp/1000)*1000,   /* цель = месяц спонсоров: прогон сезона 1.10 — средний клуб (75) брал призовыми $7,6 тыс. при цели вдвое выше */
          place:avg>=90 ? 10 : avg>=82 ? 25 : 50, best:null, earned0:MGR.club.earned||0, conf:60};
}
function mgrToast(text){ try{ if(typeof ccMpTell==='function') ccMpTell(text); }catch(e){} }

// ---- Рынок
/* РАСШИРЕННЫЙ ПОИСК (его слово 7.10: «трансферы надо по стране поиск и ещё более расширенный», «по
   регионам ещё»): регион (свой или любой из семи — карточка чужого региона снимается в MGR.ext при
   переговорах), страна, роль, рейтинг от–до, возраст до, потенциал от, клуб, только свободные,
   таланты ≤75, ник; сортировка — по близости к уровню клуба, рейтингу, потенциалу, возрасту,
   зарплате, отступным. */
let MGR_MKT={}, MGR_MKT_FOLD=false;
function mgrMktReset(){ MGR_MKT={q:'', reg:'', nat:'', role:'', omin:0, omax:0, amax:0, pmin:0, club:'', free:false, young:false, sort:'ovr'}; MGR_MKT_Q=''; MGR_MKT_FREE=false; MGR_MKT_YOUNG=false; }
MGR_MKT={q:'', reg:'', nat:'', role:'', omin:0, omax:0, amax:0, pmin:0, club:'', free:false, young:false, sort:'ovr'};
function mgrMktRegion(){ return MGR_MKT.reg && MGR_REGIONS.indexOf(MGR_MKT.reg)>=0 ? MGR_MKT.reg : MGR.region; }
function mgrMktPool(){
  const own=new Set(mgrOwned().map(hKey));
  let scene=[]; try{ scene=ccSceneRoster(mgrMktRegion())||[]; }catch(e){}
  return scene.filter(c=>c && c.handle && !own.has(hKey(c)) && mgrOrgOf(c)!==MGR.club.name);
}
function mgrMarketList(){
  const m=MGR_MKT, q=String(m.q||MGR_MKT_Q||'').trim().toLowerCase(), free=m.free||MGR_MKT_FREE, young=m.young||MGR_MKT_YOUNG, day=CAREER.career.day;
  const ovr=c=>ccCardOvr(c)||0, age=c=>{ const a=ccAgeOf(c.handle, day); return a==null ? null : a+Math.max(0, MGR.year-mgrDataYear()); };
  const list=mgrMktPool().filter(c=>{
    const r=ovr(c);
    if(free && mgrOrgOf(c)) return false;
    if(young && r>75) return false;
    if(q && String(c.handle).toLowerCase().indexOf(q)<0) return false;
    if(m.nat && c.nat!==m.nat) return false;
    if(m.role && (attrsFor(c)||{}).roleKey!==m.role) return false;
    if(m.omin && r<m.omin) return false;
    if(m.omax && r>m.omax) return false;
    if(m.amax){ const a=age(c); if(a==null || a>m.amax) return false; }
    if(m.pmin && (mgrPot(c.handle)||0)<m.pmin) return false;
    if(m.club && mgrOrgOf(c)!==m.club) return false;
    return true;
  });
  const by={fit:(a,b)=>Math.abs(ovr(a)-(MGR.club.avg||80))-Math.abs(ovr(b)-(MGR.club.avg||80)) || ovr(b)-ovr(a),
    ovr:(a,b)=>ovr(b)-ovr(a), pot:(a,b)=>(mgrPot(b.handle)||0)-(mgrPot(a.handle)||0),
    age:(a,b)=>(age(a)||99)-(age(b)||99), wage:(a,b)=>mgrSalary(a)-mgrSalary(b), buyout:(a,b)=>mgrBuyout(a)-mgrBuyout(b)};
  return list.sort(by[m.sort]||by.fit).slice(0, 100);
}
// Человек чужого региона — снимок карточки в сейв до переговоров, иначе mgrCard его не найдёт.
// Аватарка игрока в строке трансферов (его слово 7.10): фото из photos/, у кого нет — стандартный портрет новичка.
function mgrAvaHTML(c){
  const u=(typeof photoURL==='function' ? photoURL(c) : null);
  return '<span class="mgm-ava">'+(u ? '<img src="'+esc(u)+'" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">' : '')+'</span>';
}
function mgrMktEnsure(h){
  if(mgrMktRegion()===MGR.region || mgrCardBase(h)) return;
  const c=mgrMktPool().find(x=>hKey(x)===hKey(h)); if(c){ MGR.ext=MGR.ext||{}; MGR.ext[hKey(c)]=mgrSnap(c); }
}
function mgrMktFiltersHTML(){
  const T9=mgrT9(), m=MGR_MKT, pool=mgrMktPool();
  const sel=(k, opts, cast)=>'<select class="mgs-move" onchange="MGR_MKT.'+k+'='+(cast ? 'Number(this.value)' : 'this.value')+';mgrRenderHub()">'+
    opts.map(([v,l])=>'<option value="'+esc(String(v))+'"'+(String(m[k])===String(v) ? ' selected' : '')+'>'+esc(l)+'</option>').join('')+'</select>';
  const nats=[...new Set(pool.map(c=>c.nat).filter(Boolean))].sort();
  if(m.nat && nats.indexOf(m.nat)<0) nats.unshift(m.nat);
  const clubs=[...new Set(pool.map(c=>mgrOrgOf(c)).filter(Boolean))].sort();
  const nums=(from, to, step)=>{ const o=[]; for(let v=from; v<=to; v+=step) o.push([v, String(v)]); return o; };
  return '<div class="mgm-filters">'+
    '<input class="mg-q" placeholder="'+esc(mgrT2().search)+'" value="'+esc(m.q||'')+'" onchange="MGR_MKT.q=this.value;mgrRenderHub()">'+
    // На телефоне фильтры свёрнуты под одну кнопку, на широком экране раскрыты всегда.
    '<details class="mgm-fold"'+((window.innerWidth>700 || MGR_MKT_FOLD) ? ' open' : '')+' ontoggle="MGR_MKT_FOLD=this.open"><summary>'+
      esc(({ru:'Фильтры', fr:'Filtres', it:'Filtri', pt:'Filtros', de:'Filter', es:'Filtros'})[typeof LANG!=='undefined' ? LANG : 'en'] || 'Filters')+'</summary><div>'+
    sel('reg', [['', T9.fReg+': '+regionName(MGR.region)]].concat(MGR_REGIONS.filter(r=>r!==MGR.region).map(r=>[r, regionName(r)])))+
    sel('nat', [['', T9.fNat]].concat(nats.map(n=>[n, n])))+
    sel('role', [['', T9.anyRole], ['roleIGL', L().roleIGL], ['roleFRG', L().roleFRG]])+
    sel('omin', [[0, T9.fOmin]].concat(nums(60, 95, 5)), true)+
    sel('omax', [[0, T9.fOmax]].concat(nums(65, 99, 5)), true)+
    sel('amax', [[0, T9.anyAge]].concat([[17, T9.ageTo(17)], [19, T9.ageTo(19)], [21, T9.ageTo(21)], [24, T9.ageTo(24)], [28, T9.ageTo(28)]]), true)+
    sel('pmin', [[0, T9.fPmin]].concat(nums(75, 95, 5)), true)+
    sel('club', [['', T9.fClub]].concat(clubs.map(c=>[c, c])))+
    sel('sort', [['fit', T9.sFit], ['ovr', T9.sOvr], ['pot', T9.sPot], ['age', T9.sAge], ['wage', T9.sWage], ['buyout', T9.sBuyout]])+
    '<label class="mg-chk"><input type="checkbox"'+(m.free ? ' checked' : '')+' onchange="MGR_MKT.free=this.checked;mgrRenderHub()"> '+esc(mgrT2().onlyFree)+'</label>'+
    '<label class="mg-chk"><input type="checkbox"'+(m.young ? ' checked' : '')+' onchange="MGR_MKT.young=this.checked;mgrRenderHub()"> '+esc(mgrT().talents)+'</label>'+
    '<button class="hg-go" onclick="mgrMktReset();mgrRenderHub()">'+esc(T9.fReset)+'</button></div></details></div>';
}
function mgrBuyout(c){ const o=mgrOrgOf(c); return o && o!==MGR.club.name ? Math.round(mgrSalary(c)*8*((MGR.dlDeal||{})[hKey(c)]||1)) : 0; }
function mgrSign(h){ mgrMktEnsure(h); mgrNegotiate(h, false); }
function mgrDrop(h){
  MGR.teams.forEach(t=>{ t.cards=t.cards.filter(x=>hKey(x)!==hKey(h)); });
  MGR.teams=MGR.teams.filter(t=>t.cards.length);
  MGR.bench=(MGR.bench||[]).filter(x=>hKey(x)!==hKey(h));
  MGR.academy=(MGR.academy||[]).filter(x=>hKey(x)!==hKey(h));
  MGR.loanOut=(MGR.loanOut||[]).filter(x=>hKey(x)!==hKey(h)); if(MGR.loans) delete MGR.loans[hKey(h)];
  if(MGR.contracts) delete MGR.contracts[hKey(h)];
  if(MGR.saleList) delete MGR.saleList[hKey(h)];
}
/* Продажа своих игроков: менеджер ставит цену, клубы присылают предложения раз в неделю.
   Доли цены и шансы ниже подобраны, не измерены. */
const MGR_SALE_PRICE={low:0.8, mid:1, high:1.3}, MGR_SALE_P={low:0.55, mid:0.35, high:0.15};
function mgrTSale(){
  const D={
    ru:{put:'Выставить на трансфер', on:'На трансфере', off:'Снять с трансфера', low:'Дешевле', mid:'По рынку', high:'Дороже', ask:'Цена', hint:'Чем ниже цена, тем чаще приходят предложения. Они будут во входящих.', was:(h,s)=>h+' выставлен на трансфер за '+s},
    en:{put:'List for transfer', on:'Transfer listed', off:'Remove from list', low:'Cheaper', mid:'Market price', high:'Higher', ask:'Price', hint:'The lower the price, the more often offers come. They land in your inbox.', was:(h,s)=>h+' is transfer listed for '+s},
    fr:{put:'Mettre sur le marché', on:'À vendre', off:'Retirer du marché', low:'Moins cher', mid:'Prix du marché', high:'Plus cher', ask:'Prix', hint:'Plus le prix est bas, plus les offres arrivent souvent. Elles sont dans la boîte de réception.', was:(h,s)=>h+' est à vendre pour '+s},
    it:{put:'Metti sul mercato', on:'In vendita', off:'Togli dal mercato', low:'Più basso', mid:'Prezzo di mercato', high:'Più alto', ask:'Prezzo', hint:'Più basso è il prezzo, più spesso arrivano offerte. Le trovi nella posta.', was:(h,s)=>h+' è in vendita per '+s},
    pt:{put:'Colocar à venda', on:'À venda', off:'Retirar da venda', low:'Mais barato', mid:'Preço de mercado', high:'Mais caro', ask:'Preço', hint:'Quanto menor o preço, mais propostas chegam. Elas ficam na caixa de entrada.', was:(h,s)=>h+' está à venda por '+s},
    de:{put:'Auf die Transferliste', on:'Auf der Transferliste', off:'Von der Liste nehmen', low:'Günstiger', mid:'Marktpreis', high:'Teurer', ask:'Preis', hint:'Je niedriger der Preis, desto öfter kommen Angebote. Sie landen im Posteingang.', was:(h,s)=>h+' steht für '+s+' auf der Transferliste'},
    es:{put:'Poner en venta', on:'En venta', off:'Quitar de la venta', low:'Más barato', mid:'Precio de mercado', high:'Más caro', ask:'Precio', hint:'Cuanto más bajo el precio, más ofertas llegan. Aparecen en la bandeja de entrada.', was:(h,s)=>h+' está en venta por '+s}};
  return D[typeof LANG!=='undefined' ? LANG : 'en']||D.en;
}
function mgrSaleValue(h){ const c=mgrCard(h); return c ? Math.round(mgrSalary(c)*10/100)*100 : 0; }
function mgrSaleOf(h){ return (MGR.saleList||{})[hKey(h)]||null; }
function mgrSaleSet(h, level){
  const price=Math.round(mgrSaleValue(h)*(MGR_SALE_PRICE[level]||1)/100)*100;
  if(!(price>0) || mgrOnLoan(h) || !mgrOwned().some(x=>hKey(x)===hKey(h))) return;
  MGR.saleList=MGR.saleList||{};
  MGR.saleList[hKey(h)]={h:h, level:level, ask:price, day:CAREER.career.day};
  mgrToast(mgrTSale().was(h, mgrMoney(price))); mgrSave();
}
function mgrSaleOff(h){ if(MGR.saleList) delete MGR.saleList[hKey(h)]; mgrSave(); }
function mgrSaleHTML(h){
  const T=mgrTSale(), s=mgrSaleOf(h), hq=esc(String(h).replace(/'/g, ''));
  if(mgrOnLoan(h) || mgrLoanInOf(h)) return '';
  return '<div class="mgs-moves"><em>'+esc(s ? T.on+': '+mgrMoney(s.ask) : T.put)+'</em>'+
    Object.keys(MGR_SALE_PRICE).map(k=>{ const on=s && s.level===k;
      return '<button class="hg-go'+(on ? ' on' : '')+'"'+(on ? ' disabled' : '')+' onclick="mgrSaleSet(\''+hq+'\', \''+k+'\');mgrRenderHub();mgrSheetOpen(\''+hq+'\')">'+esc(T[k])+' · '+mgrMoney(Math.round(mgrSaleValue(h)*MGR_SALE_PRICE[k]/100)*100)+'</button>'; }).join('')+
    (s ? '<button class="hg-go mgs-bad" onclick="mgrSaleOff(\''+hq+'\');mgrRenderHub();mgrSheetOpen(\''+hq+'\')">'+esc(T.off)+'</button>' : '')+
    '<small style="flex:1 1 100%;opacity:.7">'+esc(T.hint)+'</small></div>';
}
function mgrSaleListHTML(){
  const T=mgrTSale(), own=new Set(mgrOwned().map(hKey));
  const list=Object.values(MGR.saleList||{}).filter(s=>own.has(hKey(s.h)));
  return list.length ? '<div class="ch-tile"><h4>'+esc(T.on)+'</h4>'+list.map(s=>'<div class="mgn-row"><em>'+esc(s.h)+' · '+mgrMoney(s.ask)+'</em><button class="hg-go" onclick="mgrSheetOpen(\''+esc(String(s.h).replace(/'/g, ''))+'\')">'+esc(mgrT9().open)+'</button></div>').join('')+'</div>' : '';
}
function mgrSaleWeek(d){
  const own=new Set(mgrOwned().map(hKey));
  Object.keys(MGR.saleList||{}).forEach(k=>{
    const s=MGR.saleList[k]; if(!own.has(k)){ delete MGR.saleList[k]; return; }
    if(mgrOnLoan(s.h) || (MGR.inbox||[]).some(m=>!m.done && m.kind==='offer' && hKey(m.h)===k)) return;
    const rnd=careerRng(ccHashStr('mgrsale|'+MGR.club.name+'|'+k+'|'+d));
    if(rnd()>=(MGR_SALE_P[s.level]||0)) return;
    const c=mgrCard(s.h); if(!c) return;
    // Покупатель близок по уровню: сильный клуб не берёт слабого.
    const by={}; try{ (ccSceneRoster(MGR.region)||[]).forEach(x=>{ const o=mgrOrgOf(x); if(o && o!==MGR.club.name) (by[o]=by[o]||[]).push(ccCardOvr(x)||0); }); }catch(e){}
    const ovr=ccCardOvr(c)||0, gap=o=>Math.abs(by[o].slice().sort((a,b)=>b-a).slice(0, 4).reduce((z,v,_,a)=>z+v/a.length, 0)-ovr);
    const clubs=Object.keys(by).sort((a,b)=>gap(a)-gap(b)).slice(0, 6); if(!clubs.length) return;
    const from=clubs[Math.floor(rnd()*clubs.length)], sum=Math.round(s.ask*(0.9+rnd()*0.15)/100)*100;
    MGR.inbox=MGR.inbox||[];
    MGR.inbox.unshift({id:'sl'+k+d, day:d, kind:'offer', sale:true, h:s.h, from, sum, text:mgrT2().offer(from, s.h, mgrMoney(sum))});
  });
}
function mgrRelease(h){
  const T=mgrT2(), sev=mgrWage(h);
  ccAsk(T.releaseAsk(h, mgrMoney(sev)), ()=>{
    MGR.teams.forEach(t=>{ t.cards=t.cards.filter(x=>hKey(x)!==hKey(h)); });
    MGR.teams=MGR.teams.filter(t=>t.cards.length);
    MGR.bench=(MGR.bench||[]).filter(x=>hKey(x)!==hKey(h));
    MGR.academy=(MGR.academy||[]).filter(x=>hKey(x)!==hKey(h));
    MGR.moves=MGR.moves||{}; MGR.moves[hKey(h)]=null;
    MGR.club.cash-=sev;
    if(MGR.contracts) delete MGR.contracts[hKey(h)];
    if(MGR.saleList) delete MGR.saleList[hKey(h)];
    mgrSave(); mgrOpenHub();
  });
}
// Переставить игрока: в команду i (0..) или в запас (-1). Команда с недобором — играть не выходит, пока не полная.
/* БЕЗ ЗАПАСА (его слово 8.10: «запас не нужна вкладка»; и раньше — «у состава не важно, соло игрок подписан или целый
   состав»). Новый игрок сразу в составе: в неполную команду, иначе — своим составом (до MGR_MAX_TEAMS4). Только когда все
   составы заняты, он остаётся «вне состава». Старый запас при открытии хаба расходится по командам сам. */
function mgrPlaceNew(h){
  if(!h) return;
  (MGR.teams||[]).forEach(t=>{ if(t.guests) t.guests=t.guests.filter(g=>hKey(g)!==hKey(h)); });   // был гостем — теперь наш (Notion 8.10: t3eny в двух составах)
  const size=Math.max(2, careerSquadSize());
  MGR.bench=(MGR.bench||[]).filter(x=>hKey(x)!==hKey(h));
  // Гость место не держит: свой садится туда, где своих меньше формата, а гость уходит (иначе «гостей не убрать»).
  const t=MGR.teams.find(x=>x.cards.length<size);
  if(t){ t.cards.push(h); mgrGuestMakeRoom(t, size); return; }
  if(MGR.teams.length<MGR_MAX_TEAMS4){ MGR.teams.push({id:'t'+(MGR.sid=(MGR.sid||0)+1)+Date.now().toString(36), cards:[h]}); return; }
  MGR.bench.push(h);
}
function mgrGuestMakeRoom(t, size){ while(t && mgrTeamSize(t)>size && (t.guests||[]).length) t.guests.pop(); }
function mgrBenchDissolve(){
  const b=(MGR && MGR.bench)||[]; if(!b.length) return;
  const sorted=b.slice().sort((x,y)=>(ccCardOvr(mgrCard(y))||0)-(ccCardOvr(mgrCard(x))||0));
  MGR.bench=[];
  sorted.forEach(mgrPlaceNew);
}
function mgrMove(h, to){
  to=Number(to);
  MGR.teams.forEach(t=>{ t.cards=t.cards.filter(x=>hKey(x)!==hKey(h)); });
  MGR.bench=(MGR.bench||[]).filter(x=>hKey(x)!==hKey(h));
  MGR.teams=MGR.teams.filter(t=>t.cards.length);
  // Перевели своего к гостю: гость уступает место.
  if(to>=0 && MGR.teams[to]){ MGR.teams[to].cards.push(h); mgrGuestMakeRoom(MGR.teams[to], Math.max(2, careerSquadSize())); }
  else if(MGR.teams.length<MGR_MAX_TEAMS4) MGR.teams.push({id:'t'+(MGR.sid=(MGR.sid||0)+1)+Date.now().toString(36), cards:[h]});   // «новый состав»
  else MGR.bench.push(h);
  mgrSave(); mgrOpenHub();
}
function mgrNewTeam(){
  const T=mgrT2(), size=Math.max(2, careerSquadSize());
  if((MGR.bench||[]).length<size){ mgrToast(T.needMore(size-(MGR.bench||[]).length)); return; }
  const was=MGR.teams.slice();
  const pool=MGR.bench.slice();
  MGR.teams=[];
  // Тот же сборщик с одним ИГЛом, только из запаса; старые команды — как были.
  const keep=MGR_MAX_TEAMS; MGR_MAX_TEAMS_NOW=1;
  mgrBuildTeams(pool);
  const fresh=MGR.teams[0];
  MGR.teams=was.concat(fresh ? [Object.assign(fresh, {id:'t'+Date.now().toString(36)})] : []);
  MGR_MAX_TEAMS_NOW=keep;
  mgrToast(T.newTeamDone);
  mgrSave(); mgrOpenHub();
}
let MGR_MAX_TEAMS_NOW=3;

// ---- Почта и события (раз в неделю между турнирами)
function mgrWeekly(fromDay, toDay){
  const T=mgrT2();
  MGR.inbox=MGR.inbox||[];
  // Неделя считается от якоря, а не от прошлого шага: шаги короче 7 дней (кап через день) иначе не доходили до тика никогда.
  if(!(MGR.wkDay && MGR.wkDay<=fromDay && MGR.wkDay>ccAddDays(fromDay, -7))) MGR.wkDay=fromDay;
  for(let d=ccAddDays(MGR.wkDay, 7); d<=toDay; d=ccAddDays(d, 7)){
    MGR.wkDay=d;
    const rnd=careerRng(ccHashStr('mgrwk|'+MGR.club.name+'|'+d));
    mgrTrainWeek();
    try{ mgrScrimWeek(d); if(mgrContent()==='lots') MGR.fatigue=Math.min(100, (MGR.fatigue||0)+3); }catch(e){ console.error('mgrScrimWeek', e); }
    mgrPeopleWeek(d);
    mgrEventWeek(d);
    try{ mgrScoutWeek(d); }catch(e){ console.error('mgrScoutWeek', e); }
    try{ mgrPlanWeek(d); }catch(e){ console.error('mgrPlanWeek', e); }
    try{ mgrLoanWeek(d); }catch(e){ console.error('mgrLoanWeek', e); }
    try{ mgrSaleWeek(d); }catch(e){ console.error('mgrSaleWeek', e); }
    try{ mgrFeedWeek(d); }catch(e){ console.error('mgrFeedWeek', e); }
    (MGR.bench||[]).forEach(h=>{ if(mgrTrait(h)==='star' && careerRng(ccHashStr('star|'+hKey(h)+'|'+d))()<0.3) mgrMoraleAdd(h, -1); });   // звезда в запасе
    try{ mgrRealMovesWeek(d); }catch(e){}
    try{ mgrAiTransfersWeek(d); }catch(e){}
    try{ mgrWeek23(d); }catch(e){ console.error('mgrWeek23', e); }
    mgrAll().forEach(h=>{ const ps=mgrPsychOf(h); if(ps && mgrMorale(h)<0 && careerRng(ccHashStr('psy|'+h+'|'+d))()<0.3*ps) mgrMoraleAdd(h, 1); });
    const all=mgrAll().map(h=>mgrCard(h)).filter(Boolean).sort((a,b)=>(ccCardOvr(b)||0)-(ccCardOvr(a)||0));
    if(!all.length) continue;
    // Отступные: в окно чужой клуб может выкупить игрока по сумме из контракта — без спроса.
    const inWin=mgrWindows().some(w=>d>=w.from && d<=w.to);
    // Отступные срабатывают редко и не оголяют клуб (его слово 7.10: «пропускается турнир» — в первый месяц
    // уходили двое из трёх): шанс 2% в неделю, не больше одного выкупа за окно, не ниже одного состава.
    const winKey=MGR.year+'|'+(mgrWindows().find(w=>d>=w.from && d<=w.to)||{}).to;
    if(inWin && rnd()<0.02 && !(MGR.clauseWin||{})[winKey] && mgrAll().length>careerSquadSize()){
      MGR.clauseWin=Object.assign({}, MGR.clauseWin, {[winKey]:true});
      const cand=all.slice(0, 3).filter(c=>{ const k=(MGR.contracts||{})[hKey(c)]; return k && k.clause; });
      let clubs=[]; try{ clubs=[...new Set((ccSceneRoster(MGR.region)||[]).map(c=>c.org).filter(o=>o && o!==MGR.club.name))]; }catch(e){}
      if(cand.length && clubs.length){
        const p=cand[Math.floor(rnd()*cand.length)], by=clubs[Math.floor(rnd()*clubs.length)], sum=MGR.contracts[hKey(p)].clause;
        MGR.club.cash+=sum; mgrTransferAdd(sum); mgrConfSell(sum); mgrDrop(p.handle); MGR.moves=MGR.moves||{}; MGR.moves[hKey(p)]=by;
        MGR.log.unshift({day:d, kind:'sell', name:p.handle, sum});
        MGR.inbox.unshift({id:'c'+d, day:d, kind:'info', done:'info', text:mgrT4().clauseHit(by, p.handle, mgrMoney(sum))});
        continue;
      }
    }
    if(rnd()<0.18){
      const star=all[Math.floor(rnd()*Math.min(3, all.length))];
      let clubs=[]; try{ clubs=[...new Set((ccSceneRoster(MGR.region)||[]).map(c=>c.org).filter(o=>o && o!==MGR.club.name))]; }catch(e){}
      if(clubs.length){
        const from=clubs[Math.floor(rnd()*clubs.length)], sum=Math.round(mgrSalary(star)*10*(0.8+rnd()*0.6)/100)*100;
        MGR.inbox.unshift({id:'o'+d, day:d, kind:'offer', h:star.handle, from, sum, text:T.offer(from, star.handle, mgrMoney(sum))});
      }
    } else if(rnd()<0.12 && (MGR.academy||[]).length<MGR_ACAD_MAX){
      let pool=[]; try{ const own=new Set(mgrOwned().map(hKey)); pool=(ccSceneRoster(MGR.region)||[]).filter(c=>c && !mgrOrgOf(c) && !own.has(hKey(c)) && (ccCardOvr(c)||0)<=72 && (ccCardOvr(c)||0)>=60); }catch(e){}
      if(pool.length){ const p=pool[Math.floor(rnd()*pool.length)]; MGR.inbox.unshift({id:'s'+d, day:d, kind:'scout', h:p.handle, text:mgrT().scout(p.handle, Math.round(ccCardOvr(p)||0))}); }
    } else if(rnd()<0.12){
      const p=all[Math.floor(rnd()*all.length)], sum=Math.round(mgrWage(p.handle)*1.25/10)*10;
      MGR.inbox.unshift({id:'r'+d, day:d, kind:'raise', h:p.handle, sum, text:T.raise(p.handle, mgrMoney(sum))});
    }
  }
  // Обрезается только прочитанное: предложение или просьба без ответа не уходит под отчёты скаутов.
  { let keep=0; MGR.inbox=MGR.inbox.filter(m=>!m.done || (keep++)<30); }
}
function mgrInboxDo(id, ok){
  const m=(MGR.inbox||[]).find(x=>x.id===id); if(!m || m.done) return;
  if(m.kind==='event'){ if(!mgrEventDo(m, ok)) return; m.done=ok ? 'a' : 'b'; mgrSave(); mgrOpenHub(); return; }
  if(m.kind==='job'){ m.done=ok ? 'yes' : 'no'; if(ok) mgrSwitchClub(m.club); mgrSave(); mgrOpenHub(); return; }
  if(m.kind==='stream'){ m.done=ok ? 'yes' : 'no'; mgrStreamAnswer(m, ok); mgrSave(); mgrOpenHub(); return; }
  if(m.kind==='natjob'){ const j=mgrNatJob(); m.done=ok ? 'yes' : 'no'; if(j) j.state=ok ? 'yes' : 'no'; mgrSave(); mgrOpenHub(); if(ok) mgrNatPickOpen(); return; }
  if(m.kind==='renewnow'){ if(!mgrRenewNow(m, ok)) return; mgrSave(); mgrOpenHub(); return; }
  m.done=ok ? 'yes' : 'no';
  if(m.kind==='offer'){
    // Игрока уже нет в клубе (продан, отпущен, ушёл) — предложение пустое: денег нет, письмо закрывается.
    if(ok && (!mgrOwned().some(x=>hKey(x)===hKey(m.h)) || mgrLoanInOf(m.h))){ m.done='expired'; mgrSave(); mgrOpenHub(); return; }
    if(ok){ MGR.club.cash+=m.sum; mgrTransferAdd(m.sum); mgrConfSell(m.sum); mgrFeedPost('sell', {h:m.h, club:m.from||''}); mgrDrop(m.h);
            (MGR.inbox||[]).forEach(x=>{ if(x!==m && !x.done && x.kind==='offer' && hKey(x.h)===hKey(m.h)) x.done='expired'; });
            MGR.log.unshift({day:CAREER.career.day, kind:'sell', name:m.h, sum:m.sum}); MGR.moves=MGR.moves||{}; MGR.moves[hKey(m.h)]=m.from||null; }
    else if(!m.sale) mgrMoraleAdd(m.h, -1);
  }
  if(m.kind==='wantplay'){
    if(ok){ MGR.promises=(MGR.promises||[]).concat([{h:m.h, kind:'start', made:CAREER.career.day, due:ccAddDays(CAREER.career.day, MGR_PROMISE_DAYS), base:mgrWage(m.h), bar:MGR.club.avg||70}]); mgrMoraleAdd(m.h, 1); }
    else mgrMoraleAdd(m.h, -1);
  }
  if(m.kind==='leave'){
    if(ok){ MGR.club.cash+=m.sum; mgrTransferAdd(m.sum); mgrConfSell(m.sum); mgrFeedPost('sell', {h:m.h, club:m.from||''}); mgrDrop(m.h); MGR.log.unshift({day:CAREER.career.day, kind:'sell', name:m.h, sum:m.sum}); }
    else mgrMoraleAdd(m.h, -1);
  }
  if(m.kind==='scout'){ if(ok){ m.done='yes'; mgrSave(); mgrToAcad(m.h, true); return; } }
  if(m.kind==='raise'){
    if(ok && MGR.club.wageCap!=null && m.sum-mgrWage(m.h)>mgrWageRoom() && !mgrBoardAsk(mgrT9().overCap(mgrMoney(MGR.club.wageCap)), m.sum-mgrWage(m.h)-mgrWageRoom(), ()=>{ m.done=null; mgrInboxDo(id, ok); })) return;
    if(ok){ MGR.contracts=MGR.contracts||{}; MGR.contracts[hKey(m.h)]=Object.assign({}, MGR.contracts[hKey(m.h)]||{}, {salary:m.sum}); mgrMoraleAdd(m.h, 1); }
    else mgrMoraleAdd(m.h, -1);
  }
  mgrSave(); mgrOpenHub();
}

// ---- Совет и конец сезона
function mgrSeasonReview(){
  const T=mgrT2(), b=MGR.board||{}, earned=(MGR.club.earned||0)-(b.earned0||0);
  const okEarn=earned>=(b.earn||0), okPlace=b.best!=null && b.best<=(b.place||50);
  const fired=!okEarn && !okPlace;
  const last=false;   // после 2026-го сезоны идут дальше (mgrShadow со сдвигом)
  // Объявлены до разметки: раньше стояли ниже и итоги сезона падали на «dealNote before initialization».
  const dealNote=MGR.dealNoteYear===MGR.year ? MGR.dealNote : mgrDealSeasonEnd();
  MGR.dealNote=dealNote; MGR.dealNoteYear=MGR.year;
  const chS=mgrChallengeState();
  mgrAwardsMonth(CAREER.career.day.slice(0, 7));   // последний месяц сезона paidMonth уже не закроет
  try{ if(!(MGR.natDone||{})[MGR.year]){ const nd=mgrNationsDay(); if(nd<=ccYearTo()) mgrNationsCall(nd); } }catch(e){}   // Кубок наций после последнего турнира клуба
  mgrAwardsSeason(okEarn && okPlace);
  const aw=(MGR.awards||[]).filter(x=>x.year===MGR.year && x.kind!=='pom');
  const awHTML=aw.length ? '<div class="mg-mrow"><b>'+esc(mgrT9().awards)+'</b>'+aw.map(x=>'<small>🏆 '+esc(mgrT9()[x.kind](x.h||MGR.year))+'</small>').join('')+'</div>' : '';
  const rvNote=mgrRivalSeasonEnd();
  const html='<h3>'+T.endSeason+' · '+MGR.year+'</h3>'+mgrWrapBtnHTML()+(rvNote ? '<div class="mg-mrow"><small>'+esc(rvNote)+'</small></div>' : '')+awHTML+
    '<div class="mg-mrow"><b>'+esc(T.board)+'</b><small>'+esc(T.goalEarn(mgrMoney(b.earn||0)))+' — '+mgrMoney(earned)+' · '+(okEarn ? T.met : T.notMet)+'</small>'+
    '<small>'+esc(T.goalPlace(b.place||50))+' — '+(b.best!=null ? '#'+b.best : T.bestNone)+' · '+(okPlace ? T.met : T.notMet)+'</small></div>'+
    (!fired && !last ? mgrRenewHTML() : '')+
    (dealNote ? '<div class="mg-mrow"><small>'+esc(dealNote)+'</small></div>' : '')+
    (chS ? '<div class="mg-mrow"><b>'+esc(chS.name)+'</b><small>'+(chS.done ? '🏆 '+mgrT7().chDone : mgrT7().chFail)+' · '+esc(chS.prog)+'</small></div>' : '')+
    '<p>'+esc(fired ? T.fired : last ? T.lastYear : T.stay)+'</p><button class="hero-btn hero-btn-go" data-mg="go">'+(fired || last ? mgrT().newClub : T.nextSeason(MGR.year+1))+'</button>';
  try{ mgrMeSeason(okEarn, okPlace, fired); }catch(e){ console.error('mgrMeSeason', e); }
  if(!(MGR.history||[]).some(x=>x.year===MGR.year && x.club===MGR.club.name)) MGR.history=(MGR.history||[]).concat([{year:MGR.year, club:MGR.club.name, earned, best:b.best, fired}]);
  if(chS && !MGR.challenge.closed){
    MGR.challenge.closed=true;
    if(chS.done){ MGR.trophies=(MGR.trophies||[]).concat([{year:MGR.year, club:MGR.club.name, name:mgrT7().trophyCh(chS.name)}]); MGR.club.rep=Math.min(100, (MGR.club.rep||50)+10); }
  }
  mgrModal(html).then(()=>{
    if(fired || last){ const hist=MGR.history, troph=MGR.trophies||[], me23=MGR.me||null, ny=((hist[hist.length-1]||{}).year||2024)+1; MGR=null; try{ localStorage.removeItem(MGR_KEY); }catch(e){} mgrLeave();
      // Следующий год, а не назад к 2026-му (после 2026-го сезоны идут дальше), история и шкаф — с собой.
      MGR_CARRY={history:hist, trophies:troph, day:null, me:me23}; MGR_NEW_YEAR=ny; mgrOpenNew(); return; }
    mgrNextSeason();
  });
}
/* НАГРАДЫ, как в FC: «Игрок месяца» клуба — больше всех киллов за вечера месяца; в конце сезона
   «Игрок года» (киллы сезона), «Молодой игрок года» (19 лет и младше) и «Менеджер года» — ты, если
   цели совета выполнены и лучшее место сезона в топ-3. Киллы — из строки вечера (teams[].kills). */
function mgrKillsBy(rows){
  const by={};
  rows.forEach(r=>(r.teams||[]).forEach(t=>Object.keys(t.kills||{}).forEach(h=>{ by[h]=(by[h]||0)+(t.kills[h]||0); })));
  return by;
}
// Вечера этого сезона: по году строки (после 2026-го даты повторяются), у старых строк без года — по дате.
function mgrSeasonNights(){
  return (MGR.log||[]).filter(r=>r && r.kind==='night' && (r.year!=null ? r.year===MGR.year : (MGR.year<=MGR_LAST_DATA_YEAR && (!MGR.season0 || r.day>=MGR.season0))));
}
function mgrTopKiller(by, ok){ return Object.keys(by).filter(h=>!ok || ok(h)).sort((x,y)=>by[y]-by[x])[0]||null; }
function mgrAgeNow(h){
  const fix=MGR.ageFix && MGR.ageFix[hKey(h)]; if(fix) return fix;
  const c=mgrCard(h);
  if(c && c._youth && c.age) return c.age+Math.max(0, MGR.year-(c.ageYear||MGR.year));
  const a=ccAgeOf(h, CAREER.career.day);
  // После 2026-го календарь тот же, а годы идут: +1 за каждый сезон сверх данных.
  return a==null ? null : a+Math.max(0, MGR.year-mgrDataYear());
}
/* Старение и уход из профи (как в FC): с 30 лет раз в месяц шанс −1 к рейтингу (0.2, с 33 — 0.35);
   на стыке года с 33 лет шанс закончить карьеру 0.25, с 35 — 0.6. Числа — оценка режима. */
function mgrAgeMonth(monthKey){
  MGR.dev=MGR.dev||{};
  mgrOwned().forEach(h=>{
    const a=mgrAgeNow(h); if(a==null || a<30) return;
    const p=a>=33 ? 0.35 : 0.2;
    if(careerRng(ccHashStr('mgrage|'+hKey(h)+'|'+monthKey))()<p) MGR.dev[hKey(h)]=(MGR.dev[hKey(h)]||0)-1;
  });
}
function mgrRetireRoll(seed, age){
  if(age==null || age<33) return false;
  return careerRng(ccHashStr('mgrret|'+seed))()<(age>=35 ? 0.6 : 0.25);
}
function mgrAwardsMonth(monthKey){
  MGR.awards=MGR.awards||[];
  if(MGR.awards.some(x=>x.kind==='pom' && x.month===monthKey && (x.year||0)===MGR.year)) return;
  const by=mgrKillsBy(mgrSeasonNights().filter(r=>String(r.day).slice(0, 7)===monthKey));
  const mine=x=>mgrOwned().some(y=>hKey(y)===hKey(x));   // гостям из других клубов награды клуба не дают
  const h=mgrTopKiller(by, mine); if(!h || !by[h]) return;
  MGR.awards.push({kind:'pom', month:monthKey, year:MGR.year, h:h, kills:by[h]});
  mgrMoraleAdd(h, 1);
  mgrFeedPost('award', {text:mgrT9().pom(h, by[h])});
  MGR.inbox=MGR.inbox||[]; MGR.inbox.unshift({id:'pom'+monthKey, day:CAREER.career.day, kind:'info', done:'info', award:true, text:mgrT9().pom(h, by[h])});
}
function mgrAwardsSeason(okBoard){
  MGR.awards=MGR.awards||[];
  if(MGR.awardYear===MGR.year) return;
  MGR.awardYear=MGR.year;
  const T9=mgrT9(), b=MGR.board||{};
  const by=mgrKillsBy(mgrSeasonNights());
  const add=(kind, h, name)=>{ MGR.awards.push({kind, year:MGR.year, h}); MGR.trophies=(MGR.trophies||[]).concat([{year:MGR.year, club:MGR.club.name, name}]); mgrFeedPost('award', {text:name}); };
  const mine=x=>mgrOwned().some(y=>hKey(y)===hKey(x));
  const poy=mgrTopKiller(by, mine); if(poy && by[poy]) add('poy', poy, T9.poy(poy));
  const ypy=mgrTopKiller(by, h=>{ if(!mine(h)) return false; const a=mgrAgeNow(h); return a!=null && a<=19; }); if(ypy && by[ypy]) add('ypy', ypy, T9.ypy(ypy));
  if(okBoard && b.best!=null && b.best<=3) add('moy', null, T9.moy(MGR.year));
}
let MGR_RENEW={};
// Истекающие контракты (until ≤ год): просит +10%, с плохой моралью +25%; при морали −2 не продлевает.
function mgrRenewAsk(h){ const cd=mgrCard(h); const base=cd ? mgrSalary(cd) : mgrWage(h); return Math.round(Math.max(base, mgrWage(h))*(mgrMorale(h)<0 ? 1.25 : 1.1)*mgrTraitRenewMul(h)/50)*50; }
function mgrRenewHTML(){
  const T4=mgrT4(), list=mgrOwned().filter(h=>mgrUntil(h)<=MGR.year && !mgrNoRenew(h));
  MGR_RENEW={}; if(!list.length) return '';
  /* Бюджет зарплат — на этом же экране: прибавки раскладываются по порядку, кто не влезает,
     помечен и по умолчанию уходит — решает менеджер, а не порядок ключей в конце сезона. */
  let room=mgrWageRoom();
  return '<div class="mg-mrow"><b>'+T4.expiring+'</b>'+list.map(h=>{ const no=mgrMorale(h)<=-2;
    let capNo=false;
    if(!no && MGR.club.wageCap!=null){ const raise=mgrRenewAsk(h)-mgrWage(h); if(raise>room) capNo=true; else room-=raise; }
    MGR_RENEW[h]=!no && !capNo;
    return no ? '<small>'+esc(T4.leaves(h))+'</small>' : '<small>'+esc(T4.renew(h, mgrMoney(mgrRenewAsk(h))))+'</small>'+
      (capNo ? '<small class="mg-capno">'+esc(mgrT9().capNo)+'</small>' : '')+
      '<div class="mg-seg"><button data-mg="renew" data-id="'+esc(h)+'" data-v="1"'+(capNo ? '' : ' class="on"')+'>✓</button><button data-mg="renew" data-id="'+esc(h)+'" data-v="0"'+(capNo ? ' class="on"' : '')+'>'+esc(T4.walk)+'</button></div>'; }).join('')+'</div>';
}
function mgrNextSeason(){
  try{ mgrSeasonEnd23(); }catch(e){ console.error('mgrSeasonEnd23', e); }
  Object.keys(MGR_RENEW).forEach(h=>{ if(MGR_RENEW[h]){ const k=(MGR.contracts||{})[hKey(h)]||{}; const sal=mgrRenewAsk(h);
      // Прибавка сверх бюджета зарплат — совет не продлевает (как в FC).
      if(MGR.club.wageCap!=null && sal-(k.salary||mgrWage(h))>mgrWageRoom()){
        mgrDrop(h); MGR.log.unshift({day:CAREER.career.day, kind:'leave', name:h, sum:0});
        MGR.inbox=MGR.inbox||[]; MGR.inbox.unshift({id:'rc'+hKey(h)+CAREER.career.day, day:CAREER.career.day, kind:'info', done:'info', text:mgrT9().renewCap(h)});
        return; }
      MGR.contracts[hKey(h)]=Object.assign({}, k, {salary:sal, until:MGR.year+2, clause:Math.round(sal*12/1000)*1000}); }
    else { mgrDrop(h); MGR.log.unshift({day:CAREER.career.day, kind:'leave', name:h, sum:0}); } });
  MGR_RENEW={};
  /* Закрыть всё датированное старого сезона: после 2026-го календарь повторяется теми же датами,
     и аренда «до 4 октября» или обещание «до 1 ноября» иначе висели бы весь следующий год. */
  const oldDay=CAREER.career.day;
  (MGR.loanOut||[]).forEach(h=>{ const l=(MGR.loans||{})[hKey(h)]||{}; if(l.acad) MGR.academy=(MGR.academy||[]).concat([h]); else mgrPlaceNew(h); });
  MGR.loanOut=[]; MGR.loans={};
  // Сейв не растёт без конца: вечера — двух последних сезонов, журнал — 400 строк, награды — 100.
  MGR.log=(MGR.log||[]).filter(r=>r.kind!=='night' || (r.year||0)>=MGR.year-1).slice(0, 400); MGR.awards=(MGR.awards||[]).slice(-100);
  MGR.promises=[];
  (MGR.inbox||[]).forEach(m=>{ if(!m.done && (m.kind==='offer' || m.kind==='raise' || m.kind==='leave')) m.done='expired'; });
  const planLeft={}; Object.keys(MGR.plan||{}).forEach(k=>{ const p=MGR.plan[k]; if(p && p.role) planLeft[k]=Math.max(0, ccDaysBetween(p.since, oldDay)); });
  const y=MGR.year+1, keep=mgrAll().slice(), keepAcad=(MGR.academy||[]).slice();
  mgrLeave();
  MGR.year=y; MGR.shadow=mgrShadow(y, MGR.region); MGR.skipped=[]; MGR.club.paidMonth=MGR.shadow.career.day.slice(0, 7);
  MGR.season0=MGR.shadow.career.day; MGR.fncsCal=null; MGR.fatigue=0;
  mgrEnter();
  mgrExtRefresh();
  Object.keys(planLeft).forEach(k=>{ MGR.plan[k].since=ccAddDays(MGR.season0, -planLeft[k]); });   // план продолжается с того же места
  MGR.fncsCal=mgrFncsDays().map(x=>x.day);
  MGR.academy=keepAcad.filter(h=>!!mgrCard(h));
  // Игроки нового года: кто в сцене — остаётся (с новой карточкой), кого нет — ушёл из профи.
  // Уход из профи на стыке: возраст на новый год (mgrAgeNow уже видит MGR.year нового сезона).
  const retired=keep.filter(h=>mgrRetireRoll(hKey(h)+'|'+y, mgrAgeNow(h)));
  retired.forEach(h=>{ mgrFeedPost('retire', {h:h}); MGR.inbox=MGR.inbox||[]; MGR.inbox.unshift({id:'rt'+hKey(h)+y, day:CAREER.career.day, kind:'info', done:'info', text:mgrT9().retired(h, mgrAgeNow(h))});
    if(MGR.contracts) delete MGR.contracts[hKey(h)]; });
  const alive=keep.filter(h=>{ const c=mgrCard(h); return !!c && retired.indexOf(h)<0; });
  MGR.teams=[]; MGR.bench=[];
  mgrBuildTeams(alive);
  mgrBoardInit();
  if(MGR.challenge) MGR.challenge={id:MGR.challenge.id, cash0:MGR.club.cash, year:y};
  MGR.gradNights=0; MGR.sackShown=false;
  if(!MGR.rivals) mgrRivalsInit();
  mgrSave(); mgrOpenHub();
}

// ---- FNCS: дни финалов сезона
/* Денежные соло-стадии карьеры в мире менеджера (его вопрос 21.10 «почему соло не входят»): финал FNCS Solos, финал
   FNCS Solo Reload, второй раунд Solo Cash Cup 2025. Клуб их играет своими игроками (mgrCarEvents); таблицы мира их не
   видели — мир брал только капы ccVictoryList и финалы Мейджоров. Здесь — один раз за событие, правилами стадии карьеры. */
function mgrSoloWorldDays(){
  const out=[], from=CAREER.career.day, to=ccYearTo();
  let days=null; try{ days=careerYearDays(); }catch(e){ return out; }
  days.forEach((list, d)=>{ if(d<from || d>to) return; (list||[]).forEach(e=>{
    const st=e.kind==='solo' && CC_SOLOS_BY_ID[e.id], spec=st && CC_SOLOS_STAGES[st];
    if(!spec || !spec.prize || out.some(x=>x.id===e.id)) return;
    out.push({day:d, kind:'fncsSolo', id:e.id, stage:st, name:String(e.label||e.id).replace(/<[^>]+>/g, ''), mode:'solo'});
  }); });
  return out;
}
function mgrFncsDays(){
  const out=[], to=ccYearTo();
  for(let d=CAREER.career.day; d<=to; d=ccAddDays(d, 1)){
    let mj=null; try{ mj=careerMajorOn(d); }catch(e){ mj=null; }
    if(mj && mj.stage==='final' && !out.some(x=>x.n===mj.n)) out.push({day:d, kind:'fncs', id:'fncs'+(mj.n||'')+'|'+d, name:(mj.label||'FNCS').replace(/<[^>]+>/g, ''), mode:({2:'duo', 3:'trio', 4:'squad'})[careerSquadSize()]||'duo', n:mj.n});
  }
  return out;
}

/* ---- Этап 8: как в FIFA и Football Manager -----------------------------------
   1) Переговоры: клуб-владелец (отступные: просит, торгуется один раз) → игрок (зарплата и срок 1–3 сезона,
      отступные в контракте по желанию). Контракт истекает — в итогах сезона продлить или игрок уходит.
      Предложение не ниже прописанных отступных забирает игрока само.
   2) Трансферные окна: начало сезона (35 дней) и середина (21 день после второго финала FNCS). Вне окна —
      только свободные агенты.
   3) Скаутинг: у каждого скрытый потенциал (потолок роста). Без скаута виден широкой вилкой, после — ±2.
   4) Тренировки: фокус недели (скримы/Creative/VOD/отдых) и усталость клуба; вечер добавляет усталость.
   5) Штаб: тренер (рост), аналитик (разбор соперников и сила), психолог (мораль не ниже −1, восстановление),
      SMM (спонсоры). Три уровня, зарплата раз в месяц. Все числа — оценки режима, не замер. */
function mgrT4(){
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  return ru ? {
    neg:'Переговоры', negClub:c=>'Клуб '+c, negPlayer:'Игрок', yourOffer:'Твоё предложение', offer:'Предложить', ask:'Просит', accepted:'Согласны',
    counter:s=>'Встречное: '+s, refused:'Отказ', walk:'Уйти', years:'Срок', season1:'1 сезон', season2:'2 сезона', season3:'3 сезона',
    clause:'Отступные в контракте', clauseOn:s=>'прописать '+s, clauseOff:'без отступных', wage:'Зарплата', sign:'Подписать',
    windowOpen:d=>'Трансферное окно открыто до '+d, windowShut:d=>'Окно закрыто — следующее '+d+'. Сейчас только свободные агенты',
    windowShutNone:'Окно закрыто до конца сезона — только свободные агенты', outWindow:'Вне окна подписывать можно только свободных',
    pot:'потенциал', scout:'Скаут', scoutCost:s=>'Скаут '+s, scouted:'изучен', contractTo:y=>'контракт до '+y,
    expiring:'Истекают контракты', renew:(n,s)=>'Продлить '+n+' за '+s+' в месяц', leaves:n=>n+' уходит свободным', clauseHit:(c,n,s)=>c+' выкупил '+n+' по отступным '+s,
    tTrain:'Тренировки', trainH:'Фокус недели', trScrims:'Скримы', trCreative:'Creative', trVod:'Разбор VOD', trRest:'Отдых',
    trScrimsN:'+сила на ближайший вечер, усталость растёт', trCreativeN:'рост игроков быстрее', trVodN:'мораль +, почти без усталости', trRestN:'усталость падает',
    fatigue:'Усталость', tired:'Ассистент: команда устала (больше 70%) — сила на вечерах падает. Поставь неделю отдыха во вкладке «Тренировки»', staff:'Штаб', hire:'Нанять', fire:'Уволить', tier:t=>['-','базовый','хороший','элитный'][t]||'-',
    sCoach:'Тренер', sAnalyst:'Аналитик', sPsych:'Психолог', sSmm:'SMM',
    sCoachN:'рост игроков', sAnalystN:'разбор соперников перед вечером, +сила', sPsychN:'мораль не ниже −1, восстанавливается', sSmmN:'спонсоры +',
    report:'Разбор соперников', strong:'Сильнейшие в лобби', fresh:'Свободный агент'
  } : ({fr:()=>({
    neg:'Négociation', negClub:c=>'Club '+c, negPlayer:'Joueur', yourOffer:'Ton offre', offer:'Offre', ask:'Demande', accepted:'Accepté',
    counter:s=>'Contre-offre : '+s, refused:'Refusé', walk:'Partir', years:'Durée', season1:'1 saison', season2:'2 saisons', season3:'3 saisons',
    clause:'Clause de départ', clauseOn:s=>'fixée à '+s, clauseOff:'pas de clause', wage:'Salaire', sign:'Signer',
    windowOpen:d=>'Mercato ouvert jusqu\'au '+d, windowShut:d=>'Mercato fermé — le prochain : '+d+'. Agents libres uniquement pour l\'instant',
    windowShutNone:'Mercato fermé jusqu\'à la fin de la saison — agents libres uniquement', outWindow:'Hors mercato, tu ne peux signer que des agents libres',
    pot:'potentiel', scout:'Scouter', scoutCost:s=>'Scouter '+s, scouted:'scouté', contractTo:y=>'contrat jusqu\'en '+y,
    expiring:'Contrats expirants', renew:(n,s)=>'Prolonger '+n+' à '+s+' par mois', leaves:n=>n+' part libre', clauseHit:(c,n,s)=>c+' a activé la clause de départ de '+n+' : '+s,
    tTrain:'Entraînement', trainH:'Priorité de la semaine', trScrims:'Scrims', trCreative:'Creative', trVod:'Analyse VOD', trRest:'Repos',
    trScrimsN:'+power pour la prochaine soirée, la fatigue monte', trCreativeN:'les joueurs progressent plus vite', trVodN:'moral +, peu fatigant', trRestN:'la fatigue baisse',
    fatigue:'Fatigue', tired:'Assistant : l\'équipe est fatiguée (plus de 70 %) — la power baisse les soirs de match. Programme une semaine de repos dans l\'onglet Entraînement', staff:'Staff', hire:'Recruter', fire:'Renvoyer', tier:t=>['-','basique','bon','élite'][t]||'-',
    sCoach:'Coach', sAnalyst:'Analyste', sPsych:'Psychologue', sSmm:'SMM',
    sCoachN:'progression des joueurs', sAnalystN:'rapport sur les adversaires avant la soirée, +power', sPsychN:'plancher de moral −1, récupère', sSmmN:'sponsors +',
    report:'Rapport adverse', strong:'Le plus fort du lobby', fresh:'Agent libre'
  }), it:()=>({
    neg:'Trattativa', negClub:c=>'Club '+c, negPlayer:'Giocatore', yourOffer:'La tua offerta', offer:'Offerta', ask:'Richiesta', accepted:'Accettato',
    counter:s=>'Controfferta: '+s, refused:'Rifiutato', walk:'Lascia stare', years:'Durata', season1:'1 stagione', season2:'2 stagioni', season3:'3 stagioni',
    clause:'Clausola rescissoria', clauseOn:s=>'impostata a '+s, clauseOff:'nessuna clausola', wage:'Stipendio', sign:'Firma',
    windowOpen:d=>'Mercato aperto fino al '+d, windowShut:d=>'Mercato chiuso — il prossimo: '+d+'. Per ora solo free agent',
    windowShutNone:'Mercato chiuso fino a fine stagione — solo free agent', outWindow:'Fuori dal mercato puoi firmare solo free agent',
    pot:'potenziale', scout:'Osserva', scoutCost:s=>'Osserva '+s, scouted:'osservato', contractTo:y=>'contratto fino al '+y,
    expiring:'Contratti in scadenza', renew:(n,s)=>'Rinnova '+n+' a '+s+' al mese', leaves:n=>n+' se ne va a parametro zero', clauseHit:(c,n,s)=>c+' ha attivato la clausola rescissoria di '+n+': '+s,
    tTrain:'Allenamento', trainH:'Focus della settimana', trScrims:'Scrims', trCreative:'Creative', trVod:'Analisi VOD', trRest:'Riposo',
    trScrimsN:'+power per la prossima serata, sale la fatica', trCreativeN:'i giocatori crescono più in fretta', trVodN:'morale +, stanca poco', trRestN:'la fatica cala',
    fatigue:'Fatica', tired:'Assistente: la squadra è stanca (oltre il 70%) — la power cala nelle serate di gara. Imposta una settimana di riposo nella scheda Allenamento', staff:'Staff', hire:'Assumi', fire:'Licenzia', tier:t=>['-','base','buono','élite'][t]||'-',
    sCoach:'Coach', sAnalyst:'Analista', sPsych:'Psicologo', sSmm:'SMM',
    sCoachN:'crescita dei giocatori', sAnalystN:'report sugli avversari prima della serata, +power', sPsychN:'soglia minima del morale −1, si riprende', sSmmN:'sponsor +',
    report:'Report sugli avversari', strong:'Il più forte della lobby', fresh:'Free agent'
  }), pt:()=>({
    neg:'Negociação', negClub:c=>'Clube '+c, negPlayer:'Jogador', yourOffer:'Sua oferta', offer:'Oferta', ask:'Pedido', accepted:'Aceito',
    counter:s=>'Contraproposta: '+s, refused:'Recusado', walk:'Desistir', years:'Duração', season1:'1 temporada', season2:'2 temporadas', season3:'3 temporadas',
    clause:'Cláusula de rescisão', clauseOn:s=>'definida em '+s, clauseOff:'sem cláusula', wage:'Salário', sign:'Assinar',
    windowOpen:d=>'Janela de transferências aberta até '+d, windowShut:d=>'Janela fechada — a próxima: '+d+'. Por enquanto só agentes livres',
    windowShutNone:'Janela fechada até o fim da temporada — só agentes livres', outWindow:'Fora da janela você só pode assinar agentes livres',
    pot:'potencial', scout:'Observar', scoutCost:s=>'Observar '+s, scouted:'observado', contractTo:y=>'contrato até '+y,
    expiring:'Contratos vencendo', renew:(n,s)=>'Renovar '+n+' por '+s+' ao mês', leaves:n=>n+' sai de graça', clauseHit:(c,n,s)=>c+' ativou a cláusula de rescisão de '+n+': '+s,
    tTrain:'Treino', trainH:'Foco da semana', trScrims:'Scrims', trCreative:'Creative', trVod:'Análise de VOD', trRest:'Descanso',
    trScrimsN:'+power na próxima noite, o cansaço aumenta', trCreativeN:'os jogadores evoluem mais rápido', trVodN:'moral +, cansa pouco', trRestN:'o cansaço diminui',
    fatigue:'Cansaço', tired:'Assistente: o time está cansado (acima de 70%) — a power cai nas noites de jogo. Marque uma semana de descanso na aba Treino', staff:'Equipe técnica', hire:'Contratar', fire:'Demitir', tier:t=>['-','básico','bom','elite'][t]||'-',
    sCoach:'Coach', sAnalyst:'Analista', sPsych:'Psicólogo', sSmm:'SMM',
    sCoachN:'evolução dos jogadores', sAnalystN:'relatório dos rivais antes da noite, +power', sPsychN:'piso de moral −1, se recupera', sSmmN:'patrocinadores +',
    report:'Relatório dos rivais', strong:'O mais forte do lobby', fresh:'Agente livre'
  }), de:()=>({
    neg:'Verhandlung', negClub:c=>'Club '+c, negPlayer:'Spieler', yourOffer:'Dein Angebot', offer:'Angebot', ask:'Forderung', accepted:'Angenommen',
    counter:s=>'Gegenangebot: '+s, refused:'Abgelehnt', walk:'Abbrechen', years:'Laufzeit', season1:'1 Saison', season2:'2 Saisons', season3:'3 Saisons',
    clause:'Ausstiegsklausel', clauseOn:s=>'gesetzt auf '+s, clauseOff:'keine Klausel', wage:'Gehalt', sign:'Verpflichten',
    windowOpen:d=>'Transferfenster offen bis '+d, windowShut:d=>'Fenster geschlossen — das nächste: '+d+'. Vorerst nur Free Agents',
    windowShutNone:'Fenster für den Rest der Saison geschlossen — nur Free Agents', outWindow:'Außerhalb des Fensters kannst du nur Free Agents verpflichten',
    pot:'Potenzial', scout:'Scouten', scoutCost:s=>'Scouten '+s, scouted:'gescoutet', contractTo:y=>'Vertrag bis '+y,
    expiring:'Auslaufende Verträge', renew:(n,s)=>n+' für '+s+' im Monat verlängern', leaves:n=>n+' geht ablösefrei', clauseHit:(c,n,s)=>c+' hat die Ausstiegsklausel von '+n+' gezogen: '+s,
    tTrain:'Training', trainH:'Fokus der Woche', trScrims:'Scrims', trCreative:'Creative', trVod:'VOD-Analyse', trRest:'Pause',
    trScrimsN:'+Power für den nächsten Abend, Müdigkeit steigt', trCreativeN:'Spieler wachsen schneller', trVodN:'Moral +, kaum anstrengend', trRestN:'Müdigkeit sinkt',
    fatigue:'Müdigkeit', tired:'Assistent: Das Team ist müde (über 70 %) — die Power sinkt an Spielabenden. Plane im Tab Training eine Pausenwoche ein', staff:'Staff', hire:'Einstellen', fire:'Entlassen', tier:t=>['-','Basis','gut','Elite'][t]||'-',
    sCoach:'Coach', sAnalyst:'Analyst', sPsych:'Psychologe', sSmm:'SMM',
    sCoachN:'Spielerentwicklung', sAnalystN:'Gegnerbericht vor dem Abend, +Power', sPsychN:'Moral-Untergrenze −1, erholt sich', sSmmN:'Sponsoren +',
    report:'Gegnerbericht', strong:'Der Stärkste in der Lobby', fresh:'Free Agent'
  }), es:()=>({
    neg:'Negociación', negClub:c=>'Club '+c, negPlayer:'Jugador', yourOffer:'Tu oferta', offer:'Oferta', ask:'Pide', accepted:'Aceptado',
    counter:s=>'Contraoferta: '+s, refused:'Rechazado', walk:'Irte', years:'Duración', season1:'1 temporada', season2:'2 temporadas', season3:'3 temporadas',
    clause:'Cláusula de rescisión', clauseOn:s=>'fijada en '+s, clauseOff:'sin cláusula', wage:'Salario', sign:'Fichar',
    windowOpen:d=>'Mercado de fichajes abierto hasta el '+d, windowShut:d=>'Mercado cerrado — el próximo: '+d+'. Por ahora solo agentes libres',
    windowShutNone:'Mercado cerrado el resto de la temporada — solo agentes libres', outWindow:'Fuera del mercado solo puedes fichar agentes libres',
    pot:'potencial', scout:'Ojear', scoutCost:s=>'Ojear '+s, scouted:'ojeado', contractTo:y=>'contrato hasta '+y,
    expiring:'Contratos por vencer', renew:(n,s)=>'Renovar a '+n+' por '+s+' al mes', leaves:n=>n+' se va libre', clauseHit:(c,n,s)=>c+' activó la cláusula de rescisión de '+n+': '+s,
    tTrain:'Entrenamiento', trainH:'Enfoque de la semana', trScrims:'Scrims', trCreative:'Creative', trVod:'Revisión de VOD', trRest:'Descanso',
    trScrimsN:'+power para la próxima noche, sube la fatiga', trCreativeN:'los jugadores crecen más rápido', trVodN:'moral +, casi no cansa', trRestN:'baja la fatiga',
    fatigue:'Fatiga', tired:'Asistente: el equipo está cansado (más del 70 %) — la power baja en las noches de partido. Pon una semana de descanso en la pestaña Entrenamiento', staff:'Staff', hire:'Contratar', fire:'Despedir', tier:t=>['-','básico','bueno','élite'][t]||'-',
    sCoach:'Coach', sAnalyst:'Analista', sPsych:'Psicólogo', sSmm:'SMM',
    sCoachN:'crecimiento de los jugadores', sAnalystN:'informe de rivales antes de la noche, +power', sPsychN:'piso de moral −1, se recupera', sSmmN:'patrocinadores +',
    report:'Informe de rivales', strong:'El más fuerte del lobby', fresh:'Agente libre'
  })}[LANG]||(()=>({
    neg:'Negotiation', negClub:c=>'Club '+c, negPlayer:'Player', yourOffer:'Your offer', offer:'Offer', ask:'Asking', accepted:'Accepted',
    counter:s=>'Counter: '+s, refused:'Refused', walk:'Walk away', years:'Length', season1:'1 season', season2:'2 seasons', season3:'3 seasons',
    clause:'Release clause', clauseOn:s=>'set '+s, clauseOff:'no clause', wage:'Wage', sign:'Sign',
    windowOpen:d=>'Transfer window open until '+d, windowShut:d=>'Window shut — next one '+d+'. Free agents only for now',
    windowShutNone:'Window shut for the rest of the season — free agents only', outWindow:'Outside the window you can only sign free agents',
    pot:'potential', scout:'Scout', scoutCost:s=>'Scout '+s, scouted:'scouted', contractTo:y=>'contract to '+y,
    expiring:'Contracts expiring', renew:(n,s)=>'Renew '+n+' at '+s+' a month', leaves:n=>n+' leaves on a free', clauseHit:(c,n,s)=>c+' triggered '+n+'\'s release clause '+s,
    tTrain:'Training', trainH:'Focus of the week', trScrims:'Scrims', trCreative:'Creative', trVod:'VOD review', trRest:'Rest',
    trScrimsN:'+power for the next night, fatigue builds', trCreativeN:'players grow faster', trVodN:'morale +, barely tiring', trRestN:'fatigue drops',
    fatigue:'Fatigue', tired:'Assistant: the squad is tired (over 70%) — power drops on match nights. Set a rest week in the Training tab', staff:'Staff', hire:'Hire', fire:'Fire', tier:t=>['-','basic','good','elite'][t]||'-',
    sCoach:'Coach', sAnalyst:'Analyst', sPsych:'Psychologist', sSmm:'SMM',
    sCoachN:'player growth', sAnalystN:'opponent report before the night, +power', sPsychN:'morale floor −1, recovers', sSmmN:'sponsors +',
    report:'Opponent report', strong:'Strongest in the lobby', fresh:'Free agent'
  })))();
}
const MGR_STAFF_COST=[0, 1500, 3500, 7000];
function mgrStaff(k){ return ((MGR.staff||{})[k])||0; }
function mgrStaffWage(){ return ['coach','analyst','psych','smm','agent'].reduce((s,k)=>s+(mgrStaff(k) ? (((MGR.staffCost||{})[k])||MGR_STAFF_COST[mgrStaff(k)]) : 0), 0)+mgrScoutWage()+mgrTeamCoachWage(); }
function mgrHire(k, t){ MGR.staff=MGR.staff||{}; MGR.staff[k]=Math.max(0, Math.min(3, t)); if(MGR.staffWho) delete MGR.staffWho[k]; if(MGR.staffCost) delete MGR.staffCost[k]; mgrSave(); mgrOpenHub(); }

// ---- 3) Потенциал: скрытый потолок, у молодых/слабых шире. Вилка без скаута.
function mgrPot(h){
  const c=mgrCardBase(h); if(!c) return null;   // потолок — от карточки без роста в клубе, иначе он уезжал бы вместе с ростом
  if(c._pot) return c._pot;                      // молодёжь: потенциал выдан при находке
  const r=Math.round(ccCardOvr(c)||70), x=careerRng(ccHashStr('mgrpot|'+hKey(h)))();
  const room=r<70 ? 18 : r<78 ? 14 : r<85 ? 9 : r<90 ? 5 : 2;
  // Чем моложе, тем выше потолок (его слово 7.10); после 25 запас роста сжимается. Множители — оценка режима.
  const a=ccAgeOf(h, CAREER.career.day);
  const am=a==null ? 1 : a<=17 ? 1.7 : a<=19 ? 1.4 : a<=21 ? 1.15 : a<=24 ? 0.9 : a<=27 ? 0.55 : 0.25;
  return Math.min(98, r+Math.round(room*am*(0.4+0.6*x)));
}
function mgrPotText(h){
  const p=mgrPot(h); if(p==null) return '–';
  if((MGR.scouted||{})[hKey(h)] || mgrOwned().some(x=>hKey(x)===hKey(h))) return (p-2)+'–'+Math.min(99, p+2);
  const rep=(MGR.srep||{})[hKey(h)];
  if(rep){ const w=Math.max(1, MGR_SCOUT_LV[rep.lv||1].width-2*((rep.views||1)-1)); return (p-w)+'–'+Math.min(99, p+w); }
  return (p-8)+'–'+Math.min(99, p+8);
}
/* СКАУТСКАЯ СЕТЬ, как в FC: скаут уровня 1–3 едет в регион с заданием (роль, возраст до, рейтинг от)
   и раз в неделю приносит 1–3 человек. Отчёт — «звёзды» нынешнего уровня и потенциала и вилка
   потенциала: ±8/±5/±3 по уровню, каждый следующий отчёт о том же человеке сужает её на 2 (до ±1).
   Ставки и ширина вилки — оценка режима. */
const MGR_SCOUT_LV=[null, {cost:1000, width:8, n:1}, {cost:2500, width:5, n:2}, {cost:5000, width:3, n:3}];
const MGR_SCOUT_MAX=3, MGR_REGIONS=['EU','NAC','NAW','BR','OCE','ASIA','ME'], MGR_YSCOUT_COST=1500, MGR_YSCOUT_MAX=2;
function mgrScoutWage(){ return (MGR && MGR.scouts || []).reduce((s,x)=>s+((MGR_SCOUT_LV[x.lv]||{}).cost||0), 0)+(MGR && MGR.yscouts || []).length*MGR_YSCOUT_COST; }
function mgrStarsOf(v){ return Math.max(1, Math.min(5, Math.round((1+((v||60)-60)/35*4)*2)/2)); }
function mgrScoutHire(lv){
  MGR.scouts=MGR.scouts||[];
  if(MGR.scouts.length>=MGR_SCOUT_MAX || !MGR_SCOUT_LV[lv]) return;
  const a=MGR.club.avg||0;   // стартовый порог — по уровню клуба: без него скаут приносит людей на 40 ниже состава
  MGR.scouts.push({id:'s'+(MGR.sid=(MGR.sid||0)+1), lv:lv, region:MGR.region, role:'', age:0, min:a>=90 ? 88 : a>=82 ? 80 : a>=74 ? 70 : 0});
  mgrSave();
}
function mgrScoutFire(id){ MGR.scouts=(MGR.scouts||[]).filter(s=>s.id!==id); mgrSave(); }
function mgrScoutSet(id, field, v){
  const s=(MGR.scouts||[]).find(x=>x.id===id); if(!s) return;
  if(field==='region' && MGR_REGIONS.indexOf(v)>=0) s.region=v;
  else if(field==='role') s.role=(v==='roleIGL'||v==='roleFRG') ? v : '';
  else if(field==='age') s.age=Math.max(0, Math.min(40, Number(v)||0));
  else if(field==='min') s.min=Math.max(0, Math.min(99, Number(v)||0));
  mgrSave();
}
function mgrScoutWeek(d){
  if(!(MGR.scouts||[]).length) return;
  MGR.srep=MGR.srep||{}; MGR.ext=MGR.ext||{}; MGR.inbox=MGR.inbox||[];
  const own=new Set(mgrOwned().map(hKey));
  MGR.scouts.forEach(s=>{
    let pool=[]; try{ pool=(ccSceneRoster(s.region)||[]).filter(c=>c && c.handle && !own.has(hKey(c)) && mgrOrgOf(c)!==MGR.club.name); }catch(e){ pool=[]; }
    pool=pool.filter(c=>{
      if(s.min && (ccCardOvr(c)||0)<s.min) return false;
      if(s.role && (attrsFor(c)||{}).roleKey!==s.role) return false;
      if(s.age){ const a=ccAgeOf(c.handle, d); if(a==null || a>s.age) return false; }
      return true;
    });
    if(!pool.length) return;
    const rnd=careerRng(ccHashStr('mgrscout|'+s.id+'|'+d));
    const got=[];
    for(let i=0; i<MGR_SCOUT_LV[s.lv].n && pool.length; i++) got.push(pool.splice(Math.floor(rnd()*pool.length), 1)[0]);
    got.forEach(c=>{
      const k=hKey(c), r=MGR.srep[k];
      MGR.srep[k]={h:c.handle, region:s.region, views:(r ? r.views : 0)+1, lv:Math.max(s.lv, r ? r.lv : 0), day:d};
      if(s.region!==MGR.region) MGR.ext[k]=mgrSnap(c);
    });
    if(got.length) MGR.inbox.unshift({id:'sr'+s.id+d, day:d, kind:'info', done:'info', srep:true, text:mgrT9().scoutRep(s.region, got.map(c=>c.handle).join(', '))});
  });
  // Отчёты — последние MGR_SREP_MAX; старые уходят вместе со снимками, если человек не свой и не в шортлисте.
  const keys=Object.keys(MGR.srep).sort((a,b)=>String(MGR.srep[b].day).localeCompare(String(MGR.srep[a].day)));
  if(keys.length>MGR_SREP_MAX){
    const keepH=new Set(mgrOwned().concat(MGR.short||[]).map(hKey));
    keys.slice(MGR_SREP_MAX).forEach(k=>{ delete MGR.srep[k]; if(!keepH.has(k) && MGR.ext[k] && !MGR.ext[k]._youth) delete MGR.ext[k]; });
  }
}
const MGR_SREP_MAX=60;
// Новый год: свои из чужих регионов получают карточку нового года из сцены своего региона (снимок обновляется).
function mgrExtRefresh(){
  const ext=MGR.ext||{}, own=new Set(mgrOwned().map(hKey));
  Object.keys(ext).forEach(k=>{
    const c=ext[k]; if(!c || c._youth || !own.has(k) || !c.region || c.region===MGR.region) return;
    let fresh=null; try{ fresh=(ccSceneRoster(c.region)||[]).find(x=>hKey(x)===k); }catch(e){}
    if(fresh) ext[k]=mgrSnap(fresh);
  });
}
function mgrScoutCost(){ return mgrStaff('analyst') ? 300 : 600; }
function mgrScout(h){ if(MGR.club.cash<mgrScoutCost()){ mgrToast(mgrT2().noMoney); return; } MGR.club.cash-=mgrScoutCost(); MGR.scouted=MGR.scouted||{}; MGR.scouted[hKey(h)]=1; mgrSave(); mgrOpenHub(); }

// ---- 2) Окна
/* ТРАНСФЕРНЫХ ОКОН НЕТ (его слово 8.10: «такового трансферного окна нет в Фортнайте, поэтому можно убрать это»):
   «окно» — весь сезон, подписывать, продавать и отдавать в аренду можно всегда; дедлайна нет. */
function mgrWindows(){
  if(!MGR.season0) MGR.season0=CAREER.career.day;
  if(!MGR.fncsCal) MGR.fncsCal=mgrFncsDays().map(x=>x.day);
  return [{from:MGR.season0, to:ccYearTo()}];
}
function mgrWindowNow(){ const d=CAREER.career.day; return mgrWindows().find(w=>d>=w.from && d<=w.to)||null; }
/* ДЕДЛАЙН ТРАНСФЕРОВ (его выбор 7.10, пункт 5): в последний день окна — предложения за твоих
   сильных (2) и «срочно доступны» (2–3 игрока чужих клубов) со скидкой 30% к отступным до конца
   окна. Один раз за окно; после окна скидки сгорают. Баннер на Центре за 3 дня до конца. */
const MGR_DL_DISCOUNT=0.7;
function mgrDeadlineCheck(fromDay, toDay){
  MGR.dlDone=MGR.dlDone||{};
  return;   // дедлайна нет — окон нет (8.10)
  if(MGR.dlDeal && Object.keys(MGR.dlDeal).length && !mgrWindowNow()) MGR.dlDeal={};
  mgrWindows().forEach(w=>{
    const dk=MGR.year+'|'+w.to;   // после 2026-го даты окон повторяются — ключ с сезоном
    if(MGR.dlDone[dk] || !(w.to>fromDay && w.to<=toDay)) return;
    MGR.dlDone[dk]=true;
    const rnd=careerRng(ccHashStr('mgrdl|'+MGR.club.name+'|'+w.to)), T9=mgrT9();
    MGR.inbox=MGR.inbox||[]; MGR.dlDeal={};
    let clubs=[]; try{ clubs=[...new Set((ccSceneRoster(MGR.region)||[]).map(c=>mgrOrgOf(c)).filter(o=>o && o!==MGR.club.name))]; }catch(e){}
    const mine=mgrAll().map(h=>({h, r:ccCardOvr(mgrCard(h))||0})).sort((a,b)=>b.r-a.r).slice(0, 2);
    mine.forEach((x,i)=>{ if(!clubs.length) return; const by=clubs[Math.floor(rnd()*clubs.length)], sum=Math.round(mgrWage(x.h)*(9+rnd()*4)/500)*500;
      MGR.inbox.unshift({id:'dlo'+w.to+i, day:w.to, kind:'offer', dl:true, h:x.h, sum, from:by, text:T9.dlOffer(by, x.h, mgrMoney(sum))}); });
    const own=new Set(mgrOwned().map(hKey));
    let pool=[]; try{ pool=(ccSceneRoster(MGR.region)||[]).filter(c=>c && c.handle && mgrOrgOf(c) && mgrOrgOf(c)!==MGR.club.name && !own.has(hKey(c))).sort((a,b)=>Math.abs((ccCardOvr(a)||0)-(MGR.club.avg||80))-Math.abs((ccCardOvr(b)||0)-(MGR.club.avg||80))); }catch(e){}   // без фильтров рынка
    const n=Math.min(pool.length, 2+(rnd()<0.5 ? 1 : 0));
    for(let i=0; i<n; i++){ const c=pool.splice(Math.floor(rnd()*Math.min(pool.length, 12)), 1)[0]; if(!c) break;
      MGR.dlDeal[hKey(c)]=MGR_DL_DISCOUNT;
      MGR.inbox.unshift({id:'dlv'+w.to+i, day:w.to, kind:'info', done:'info', dl:true, text:T9.dlAvail(c.handle, mgrOrgOf(c), mgrMoney(mgrBuyout(c)))}); }
    if(typeof mgrFeedPost==='function') mgrFeedPost('deadline', {});
  });
}
/* КАП АКАДЕМИЙ (его выбор 7.10, пункт 7): раз в месяц, если в академии двое и больше, она играет
   кап академий на 32 команды. Место — по силе академии (средний рейтинг) против поля 55–75 и броску;
   топ-3 — +1 к росту у одного из игроков, письмо и пост. Поле и шансы — оценка режима. */
function mgrAcadCupMonth(monthKey){
  const acad=MGR.academy||[]; if(acad.length<2) return;
  MGR.acadCups=MGR.acadCups||[];
  if(MGR.acadCups.some(c=>c.month===monthKey && (c.year||0)===MGR.year)) return;
  const rnd=careerRng(ccHashStr('mgracad|'+MGR.club.name+'|'+monthKey));
  const avg=acad.reduce((s,h)=>s+(ccCardOvr(mgrCard(h))||55), 0)/acad.length;
  const field=[]; for(let i=0;i<31;i++) field.push(55+rnd()*20);
  const me=avg+(rnd()-0.5)*10;
  const place=1+field.filter(v=>v+(rnd()-0.5)*10>me).length;
  const row={year:MGR.year, month:monthKey, place, n:acad.length};
  MGR.acadCups.unshift(row); MGR.acadCups=MGR.acadCups.slice(0, 24);
  if(place<=3){ MGR.dev=MGR.dev||{}; const h=acad[Math.floor(rnd()*acad.length)]; MGR.dev[hKey(h)]=(MGR.dev[hKey(h)]||0)+1; row.h=h; }
  MGR.inbox=MGR.inbox||[]; MGR.inbox.unshift({id:'ac'+monthKey, day:CAREER.career.day, kind:'info', done:'info', acadCup:true, text:mgrT9().acadCup(place, row.h)});
  if(place<=3 && typeof mgrFeedPost==='function') mgrFeedPost('award', {text:mgrT9().acadCup(place, row.h)});
}
/* СБОРНЫЕ (его выбор 7.10, пункт 8): в день Кубка наций сезона (календарь года), а если его нет —
   в середине сезона, сильнейших игроков клуба вызывают в сборные: топ-4 своей страны по всей сцене
   семи регионов. Вызов — усталость команды +8, мораль +1, шанс роста +1 (0.4). Раз в сезон. */
function mgrNationsDay(){
  let day=null;
  try{ careerEvents().forEach((list, d)=>{ if(!day && d>=MGR.season0 && (list||[]).some(e=>e.kind==='nations')) day=d; }); }catch(e){}
  return day || ccAddDays(MGR.season0||CAREER.career.day, 150);
}
function mgrNationsCall(day){
  MGR.natDone=MGR.natDone||{};
  if(MGR.natDone[MGR.year]) return [];
  MGR.natDone[MGR.year]=true;
  const byNat={};
  CC_REGIONS.forEach(r=>{ let ro=[]; try{ ro=ccSceneRoster(r)||[]; }catch(e){}
    ro.forEach(c=>{ if(c && c.nat) (byNat[c.nat]=byNat[c.nat]||new Map()).set(hKey(c), ccCardOvr(c)||0); }); });
  const out=[];
  mgrAll().forEach(h=>{
    const c=mgrCard(h); if(!c || !c.nat || !byNat[c.nat]) return;
    const m=byNat[c.nat]; m.set(hKey(h), ccCardOvr(c)||0);
    const rank=1+[...m.entries()].filter(([k,v])=>k!==hKey(h) && v>(ccCardOvr(c)||0)).length;
    if(rank<=4) out.push({h, nat:c.nat, rank});
  });
  if(!out.length) return out;
  MGR.fatigue=Math.min(100, mgrFatigue()+8); MGR.dev=MGR.dev||{};
  out.forEach(x=>{ mgrMoraleAdd(x.h, 1); if(careerRng(ccHashStr('mgrnat|'+hKey(x.h)+'|'+MGR.year))()<0.4) MGR.dev[hKey(x.h)]=(MGR.dev[hKey(x.h)]||0)+1; });
  const txt=mgrT9().natCall(out.map(x=>x.h+' ('+x.nat+')').join(', '));
  MGR.inbox=MGR.inbox||[]; MGR.inbox.unshift({id:'nat'+MGR.year, day:day, kind:'info', done:'info', nat:true, text:txt});
  if(typeof mgrFeedPost==='function') mgrFeedPost('award', {text:txt});
  return out;
}
/* СБОРНАЯ ПОД ТВОИМ РУКОВОДСТВОМ (его слово 7.10: «в карьере менеджера сделать, что сборные могут предлагать
   менеджером, чтоб собрать сборную перед nation капом»). За MGR_NAT_OFFER_DAYS до Кубка наций федерация страны, чьих
   игроков в клубе больше всех, зовёт тебя собрать сборную. Согласился — окно с игроками этой страны со всей сцены
   (семь регионов), берёшь MGR_NAT_SIZE. В день кубка сборная играет против остальных стран (их сила — средний
   рейтинг их топ-4), место — по силе состава с разбросом; гонорар федерации клубу и мораль вызванным. Не собрал —
   федерация добирает сама. Поле, разброс и гонорары — оценка режима. */
const MGR_NAT_OFFER_DAYS=10, MGR_NAT_SIZE=4, MGR_NAT_FIELD=32;
const MGR_NAT_FEE=[[1,50000],[4,20000],[8,10000],[32,3000]];
function mgrT10(){
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  return ru ? {
    natOffer:(n,d)=>'Федерация ('+n+'): соберите сборную на Кубок наций '+d+'. Состав — четверо, выбираете вы',
    natBtn:'Собрать сборную', natSquadBtn:'Состав сборной', natTitle:n=>'Сборная: '+n, natPicked:(k,n)=>'В составе '+k+' из '+n,
    natAdd:'Вызвать', natDrop:'Убрать', natFull:'Состав полный — сначала уберите кого-то',
    natResult:(n,p,of,fee)=>'Кубок наций: '+n+' под вашим руководством — '+p+' место из '+of+'. Гонорар федерации '+fee,
    natFilled:'Федерация добрала состав сама'
  } : ({fr:()=>({
    natOffer:(n,d)=>'Fédération ('+n+') : monte l’équipe nationale pour la Nations Cup le '+d+'. Quatre joueurs, ton choix',
    natBtn:'Monter l’équipe', natSquadBtn:'Effectif de l’équipe nationale', natTitle:n=>'Équipe nationale : '+n, natPicked:(k,n)=>k+' sur '+n+' choisis',
    natAdd:'Convoquer', natDrop:'Retirer', natFull:'L’effectif est complet — retire quelqu’un d’abord',
    natResult:(n,p,of,fee)=>'Nations Cup : '+n+' sous ta direction — '+p+' sur '+of+'. Prime de la fédération '+fee,
    natFilled:'La fédération a complété l’effectif elle-même'
  }), it:()=>({
    natOffer:(n,d)=>'Federazione ('+n+'): costruisci la nazionale per la Nations Cup il '+d+'. Quattro giocatori, scegli tu',
    natBtn:'Costruisci la squadra', natSquadBtn:'Rosa della nazionale', natTitle:n=>'Nazionale: '+n, natPicked:(k,n)=>k+' scelti su '+n,
    natAdd:'Convoca', natDrop:'Rimuovi', natFull:'La rosa è piena — rimuovi prima qualcuno',
    natResult:(n,p,of,fee)=>'Nations Cup: '+n+' sotto la tua guida — '+p+' su '+of+'. Compenso della federazione '+fee,
    natFilled:'La federazione ha completato la rosa da sola'
  }), pt:()=>({
    natOffer:(n,d)=>'Federação ('+n+'): monte a seleção para a Nations Cup em '+d+'. Quatro jogadores, você escolhe',
    natBtn:'Montar a seleção', natSquadBtn:'Elenco da seleção', natTitle:n=>'Seleção: '+n, natPicked:(k,n)=>k+' de '+n+' escolhidos',
    natAdd:'Convocar', natDrop:'Cortar', natFull:'O elenco está cheio — corte alguém primeiro',
    natResult:(n,p,of,fee)=>'Nations Cup: '+n+' sob o seu comando — '+p+' de '+of+'. Taxa da federação '+fee,
    natFilled:'A federação completou o elenco sozinha'
  }), de:()=>({
    natOffer:(n,d)=>'Verband ('+n+'): Stell das Nationalteam für den Nations Cup am '+d+' zusammen. Vier Spieler, du wählst',
    natBtn:'Team zusammenstellen', natSquadBtn:'Nationalteam-Kader', natTitle:n=>'Nationalteam: '+n, natPicked:(k,n)=>k+' von '+n+' gewählt',
    natAdd:'Berufen', natDrop:'Streichen', natFull:'Der Kader ist voll — streich zuerst jemanden',
    natResult:(n,p,of,fee)=>'Nations Cup: '+n+' unter deiner Leitung — '+p+' von '+of+'. Verbandsgebühr '+fee,
    natFilled:'Der Verband hat den Kader selbst aufgefüllt'
  }), es:()=>({
    natOffer:(n,d)=>'Federación ('+n+'): arma la selección para la Nations Cup el '+d+'. Cuatro jugadores, tú eliges',
    natBtn:'Armar el equipo', natSquadBtn:'Plantilla de la selección', natTitle:n=>'Selección: '+n, natPicked:(k,n)=>k+' de '+n+' elegidos',
    natAdd:'Convocar', natDrop:'Quitar', natFull:'La plantilla está llena — quita a alguien primero',
    natResult:(n,p,of,fee)=>'Nations Cup: '+n+' bajo tu mando — '+p+' de '+of+'. Tarifa de la federación '+fee,
    natFilled:'La federación completó la plantilla por su cuenta'
  })}[LANG]||(()=>({
    natOffer:(n,d)=>'Federation ('+n+'): build the national team for the Nations Cup on '+d+'. Four players, your pick',
    natBtn:'Build the team', natSquadBtn:'National team squad', natTitle:n=>'National team: '+n, natPicked:(k,n)=>k+' of '+n+' picked',
    natAdd:'Call up', natDrop:'Drop', natFull:'Squad is full — drop someone first',
    natResult:(n,p,of,fee)=>'Nations Cup: '+n+' under your lead — '+p+' of '+of+'. Federation fee '+fee,
    natFilled:'The federation filled the squad itself'
  })))();
}
function mgrNatOfClub(){
  const cnt={}; mgrAll().forEach(h=>{ const c=mgrCard(h); if(c && c.nat) cnt[c.nat]=(cnt[c.nat]||0)+1; });
  return Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a] || (a<b ? -1 : 1))[0] || null;
}
// Игроки страны со всей сцены, сильные сверху.
function mgrNatPool(nat){
  const seen=new Set(), out=[];
  CC_REGIONS.forEach(r=>{ let ro=[]; try{ ro=ccSceneRoster(r)||[]; }catch(e){}
    ro.forEach(c=>{ if(c && c.nat===nat && !seen.has(hKey(c))){ seen.add(hKey(c)); out.push(c); } }); });
  return out.sort((a,b)=>(ccCardOvr(b)||0)-(ccCardOvr(a)||0));
}
function mgrNatJob(){ return (MGR.natJob||{})[MGR.year]||null; }
function mgrNatJobOffer(day){
  MGR.natJob=MGR.natJob||{};
  if(MGR.natJob[MGR.year]) return;
  const nat=mgrNatOfClub(); if(!nat || mgrNatPool(nat).length<MGR_NAT_SIZE) return;
  MGR.natJob[MGR.year]={nat, state:'offer', squad:[]};
  MGR.inbox=MGR.inbox||[];
  MGR.inbox.unshift({id:'nj'+MGR.year, day, kind:'natjob', country:nat, text:mgrT10().natOffer(nat, ccDayLabel(mgrNationsDay()))});
}
function mgrNatPickOpen(){
  const j=mgrNatJob(); if(!j || j.state!=='yes' || j.res) return;
  const T=mgrT10(), on=new Set(j.squad.map(x=>hKey(x.h)));
  const cards=mgrNatPool(j.nat).slice(0, 24).map(c=>{ const sel=on.has(hKey(c));
    return '<div class="mgf-person'+(sel ? ' on' : '')+'">'+mgrAvaHTML(c)+
      '<span><b>'+esc(c.handle)+'</b><small>'+Math.round(ccCardOvr(c)||0)+' · '+esc(c.region||'')+' · '+esc(mgrOrgOf(c)||mgrT2().free)+'</small></span>'+
      '<button class="hg-go'+(sel ? ' mgs-bad' : '')+'" onclick="mgrNatPick(\''+esc(String(c.handle).replace(/'/g, ''))+'\')">'+esc(sel ? T.natDrop : T.natAdd)+'</button></div>'; }).join('');
  const el=document.getElementById('mgSheet'); if(!el) return;
  el.innerHTML='<div class="ch-tile mgs-in mgs-wide"><h4>'+esc(T.natTitle(j.nat))+'</h4><button class="mgs-x" onclick="mgrSheetClose()">✕</button>'+
    '<p class="mg-hint">'+esc(T.natPicked(j.squad.length, MGR_NAT_SIZE))+'</p><div class="mgf-people">'+cards+'</div></div>';
  el.hidden=false;
}
function mgrNatPick(handle){
  const j=mgrNatJob(); if(!j || j.state!=='yes' || j.res) return;
  const k=hKey(handle), at=j.squad.findIndex(x=>hKey(x.h)===k);
  if(at>=0) j.squad.splice(at, 1);
  else {
    if(j.squad.length>=MGR_NAT_SIZE){ mgrToast(mgrT10().natFull); return; }
    const c=mgrNatPool(j.nat).find(x=>hKey(x)===k); if(!c) return;
    j.squad.push({h:c.handle, ovr:Math.round(ccCardOvr(c)||0), org:mgrOrgOf(c)||null});
  }
  mgrSave(); mgrNatPickOpen();
}
// День кубка: состав (недобор — федерация), сила против остальных стран, место, гонорар, мораль.
function mgrNatJobPlay(day){
  const j=mgrNatJob(); if(!j || j.state!=='yes' || j.res) return;
  const pool=mgrNatPool(j.nat);
  if(j.squad.length<MGR_NAT_SIZE){
    const have=new Set(j.squad.map(x=>hKey(x.h)));
    pool.forEach(c=>{ if(j.squad.length<MGR_NAT_SIZE && !have.has(hKey(c))) j.squad.push({h:c.handle, ovr:Math.round(ccCardOvr(c)||0), org:mgrOrgOf(c)||null, fed:true}); });
  }
  const avg=j.squad.reduce((s,x)=>s+(x.ovr||0), 0)/Math.max(1, j.squad.length);
  // Сыгранность: пары из одного клуба (+1 за пару, до +3).
  let chem=0; for(let a=0; a<j.squad.length; a++) for(let b=a+1; b<j.squad.length; b++) if(j.squad[a].org && j.squad[a].org===j.squad[b].org) chem++;
  const me=avg+Math.min(3, chem);
  // Остальные страны: средний рейтинг их топ-4.
  const by={};
  CC_REGIONS.forEach(r=>{ let ro=[]; try{ ro=ccSceneRoster(r)||[]; }catch(e){}
    ro.forEach(c=>{ if(c && c.nat && c.nat!==j.nat) (by[c.nat]=by[c.nat]||new Map()).set(hKey(c), ccCardOvr(c)||0); }); });
  const others=Object.keys(by).map(n=>{ const v=[...by[n].values()].sort((a,b)=>b-a).slice(0, 4); return v.length>=4 ? v.reduce((s,x)=>s+x, 0)/4 : null; })
    .filter(v=>v!=null).sort((a,b)=>b-a).slice(0, MGR_NAT_FIELD-1);
  const rnd=careerRng(ccHashStr('mgrnatjob|'+MGR.club.name+'|'+MGR.year+'|'+j.nat));
  const mine=me+(rnd()-0.5)*8;
  const place=1+others.filter(v=>v+(rnd()-0.5)*8>mine).length, of=others.length+1;
  const fee=(MGR_NAT_FEE.find(x=>place<=x[0])||[0,0])[1];
  MGR.club.cash+=fee;
  const own=new Set(mgrAll().map(hKey));
  j.squad.forEach(x=>{ if(own.has(hKey(x.h))) mgrMoraleAdd(x.h, place<=8 ? 2 : 0); });
  j.res={place, of, fee, day};
  const T=mgrT10(), txt=T.natResult(j.nat, place, of, mgrMoney(fee))+(j.squad.some(x=>x.fed) ? '. '+T.natFilled : '');
  MGR.inbox=MGR.inbox||[]; MGR.inbox.unshift({id:'njr'+MGR.year, day, kind:'info', done:'info', natjob:true, text:txt});
  if(typeof mgrFeedPost==='function') mgrFeedPost('award', {text:txt});
}
function mgrDeadlineSoon(){ return null; const w=mgrWindowNow(); if(!w) return null; const left=ccDaysBetween(CAREER.career.day, w.to); return left<=3 ? {left, to:w.to} : null; }
function mgrWindowNext(){ const d=CAREER.career.day; return mgrWindows().find(w=>w.from>d)||null; }

// ---- 1) Переговоры
let MGR_NEG=null;
function mgrNegotiate(h, acad){
  const T4=mgrT4(), T2=mgrT2(), c=mgrCard(h); if(!c) return;
  if(mgrOwned().some(x=>hKey(x)===hKey(h))){ mgrToast(T2.already); return; }
  const corg=mgrOrgOf(c), owned=corg && corg!==MGR.club.name;
  if(owned && !mgrWindowNow()){ mgrToast(T4.outWindow); return; }
  const r=ccCardOvr(c)||0, cap=mgrSignCap(!!corg);
  if(!acad && r>cap){ mgrToast(T2.tooGood(c.handle)); return; }
  if(acad && (MGR.academy||[]).length>=MGR_ACAD_MAX){ mgrToast(mgrT().acadFull); return; }
  if(acad && r>75){ mgrToast(mgrT().acadOnly); return; }
  const rnd=careerRng(ccHashStr('mgrneg|'+hKey(h)+'|'+CAREER.career.day));
  const base=mgrSalary(c)*(acad ? MGR_ACAD_WAGE : 1)*mgrDiff().wage;
  MGR_NEG={h:c.handle, acad:!!acad, owned, club:corg, step:owned ? 'club' : 'player',
    buyAsk:owned ? Math.round(mgrSalary(c)*8*(0.85+rnd()*0.5)*((MGR.dlDeal||{})[hKey(c)]||1)*(1-0.05*mgrStaff('agent'))/500)*500 : 0, buyCounter:false, buyDeal:0,
    wageAsk:Math.max(100, Math.round(base*(0.95+rnd()*0.3)*(1-0.03*mgrStaff('agent'))/50)*50), wageCounter:false, years:2, clause:true, msg:''};
  { const k=1-0.03*mgrSkill('neg'); MGR_NEG.buyAsk=Math.round(MGR_NEG.buyAsk*k/500)*500; MGR_NEG.wageAsk=Math.max(100, Math.round(MGR_NEG.wageAsk*k/50)*50); }
  mgrNegDraw();
}
function mgrNegDraw(){
  const T4=mgrT4(), n=MGR_NEG; if(!n) return;
  let old=document.getElementById('mgNeg'); if(old) old.remove();
  const box=document.createElement('div'); box.className='mg-modal'; box.id='mgNeg';
  const money=mgrMoney;
  let body='';
  if(n.step==='club'){
    body='<small>'+esc(T4.negClub(n.club))+' · '+T4.ask+' <b>'+money(n.buyAsk)+'</b></small>'+
      '<label class="mg-f">'+T4.yourOffer+' <input id="mgNegBuy" type="number" step="500" value="'+mgrNegBuyDefault(n)+'"></label>'+mgrNegExtraHTML(n);
  } else {
    body=(n.buyDeal ? '<small>'+esc(T4.negClub(n.club))+' · '+T4.accepted+' '+money(n.buyDeal)+'</small>' : '<small>'+T4.fresh+'</small>')+
      '<small>'+T4.negPlayer+' · '+T4.ask+' <b>'+money(n.wageAsk)+'</b> '+mgrT().month+'</small>'+
      '<label class="mg-f">'+T4.wage+' <input id="mgNegWage" type="number" step="50" value="'+(n.wageCounter ? n.wageAsk : Math.round(n.wageAsk*0.9/50)*50)+'"></label>'+
      '<div class="mg-seg">'+[1,2,3].map(y=>'<button data-y="'+y+'" class="'+(n.years===y?'on':'')+'">'+T4['season'+y]+'</button>').join('')+'</div>'+
      '<div class="mg-seg">'+'<button data-c="1" class="'+(n.clause?'on':'')+'">'+esc(T4.clauseOn(money(mgrClauseOf(n))))+'</button><button data-c="0" class="'+(!n.clause?'on':'')+'">'+T4.clauseOff+'</button></div>';
  }
  box.innerHTML='<div class="mg-modal-box"><h3>'+T4.neg+' · '+esc(n.h)+'</h3>'+body+(n.msg ? '<p class="mg-negmsg">'+esc(n.msg)+'</p>' : '')+
    '<div class="mg-cta"><button class="hero-btn hero-btn-go" data-act="offer">'+(n.step==='club' ? T4.offer : T4.sign)+'</button><button class="hero-btn hero-btn-alt" data-act="walk">'+T4.walk+'</button></div></div>';
  document.body.appendChild(box);
  box.addEventListener('click', e=>{
    const b=e.target.closest('button'); if(!b) return;
    if(b.dataset.y){ n.years=Number(b.dataset.y); mgrNegDraw(); return; }
    if(b.dataset.c){ n.clause=b.dataset.c==='1'; mgrNegDraw(); return; }
    if(b.dataset.sw){ mgrNegSwapPick(b.dataset.sw); return; }
    if(b.dataset.act==='loan'){ mgrLoanIn(); return; }
    if(b.dataset.act==='walk'){ MGR_NEG=null; box.remove(); return; }
    if(b.dataset.act==='offer') mgrNegOffer();
  });
}
// Отступные в контракте: 12 зарплат; со сроком 3 сезона игрок просит меньше зарплату (×0.95), с 1 — больше (×1.08).
function mgrClauseOf(n){ return Math.round(n.wageAsk*12/1000)*1000; }
function mgrNegOffer(){
  const T4=mgrT4(), n=MGR_NEG; if(!n) return;
  if(n.step==='club'){
    // Игрок в обмен идёт в счёт суммы: клуб считает деньги плюс его цену.
    const cashV=Number((document.getElementById('mgNegBuy')||{}).value)||0, v=cashV+(n.swapVal||0);
    if(v>=n.buyAsk){ if(MGR.club.cash<cashV){ n.msg=mgrT2().noMoney; mgrNegDraw(); return; } n.buyDeal=cashV; n.step='player'; n.msg=T4.accepted; mgrNegDraw(); return; }
    if(!n.buyCounter && v>=n.buyAsk*(0.75-0.05*mgrStaff('agent'))){ n.buyAsk=Math.round((n.buyAsk+v)/2/500)*500; n.buyCounter=true; n.msg=T4.counter(mgrMoney(n.buyAsk)); mgrNegDraw(); return; }
    n.msg=T4.refused; MGR_NEG.step='closed'; mgrNegDraw(); setTimeout(()=>{ const b=document.getElementById('mgNeg'); if(b) b.remove(); MGR_NEG=null; }, 1400); return;
  }
  if(n.step!=='player') return;
  const w=Number((document.getElementById('mgNegWage')||{}).value)||0;
  const need=Math.round(n.wageAsk*(n.years===3 ? 0.95 : n.years===1 ? 1.08 : 1)*(n.clause ? 1 : 1.1));   // без отступных просит больше
  if(w>=need){ mgrSignFinal(n, w); return; }
  if(!n.wageCounter && w>=need*(0.85-0.03*mgrStaff('agent'))){ n.wageAsk=Math.round((need+w)/2/50)*50; n.wageCounter=true; n.msg=T4.counter(mgrMoney(n.wageAsk)); mgrNegDraw(); return; }
  n.msg=T4.refused; n.step='closed'; mgrNegDraw(); setTimeout(()=>{ const b=document.getElementById('mgNeg'); if(b) b.remove(); MGR_NEG=null; }, 1400);
}
function mgrSignFinal(n, wage){
  const box=document.getElementById('mgNeg'); if(box) box.remove();
  if(n.pre){ mgrPreDone(n, wage); return; }
  if(MGR.club.cash<n.buyDeal){ mgrToast(mgrT2().noMoney); MGR_NEG=null; return; }
  if(MGR.club.wageCap!=null && wage>mgrWageRoom() && !mgrBoardAsk(mgrT9().overCap(mgrMoney(MGR.club.wageCap)), wage-mgrWageRoom(), ()=>mgrSignFinal(n, wage))){ MGR_NEG=null; return; }
  if(MGR.club.transfer!=null && n.buyDeal>MGR.club.transfer && !mgrBoardAsk(mgrT9().overTransfer(mgrMoney(MGR.club.transfer)), n.buyDeal-MGR.club.transfer, ()=>mgrSignFinal(n, wage))){ MGR_NEG=null; return; }
  MGR.club.cash-=n.buyDeal;
  if(MGR.club.transfer!=null) MGR.club.transfer=Math.max(0, MGR.club.transfer-n.buyDeal);
  if(n.acad){ MGR.academy=(MGR.academy||[]).concat([n.h]); } else mgrPlaceNew(n.h);
  MGR.contracts=MGR.contracts||{};
  MGR.contracts[hKey(n.h)]={salary:wage, since:CAREER.career.day, until:MGR.year+n.years-1, clause:n.clause ? mgrClauseOf(n) : 0};
  MGR.log.unshift({day:CAREER.career.day, kind:'sign', name:n.h, sum:n.buyDeal});
  mgrToast(mgrT2().signed(n.h)); mgrFeedPost('sign', {h:n.h});
  if(n.swap && !n.acad) mgrSwapDone(n);
  MGR_NEG=null; mgrSave(); mgrOpenHub();
}

// ---- 4) Тренировки и усталость
function mgrTrain(){ return MGR.train||'vod'; }   // по умолчанию — спокойная неделя: кто не открывал тренировки, не выгорает молча
function mgrFatigue(){ return Math.max(0, Math.min(100, MGR.fatigue||0)); }
function mgrTrainWeek(){   // раз в неделю (из mgrWeekly)
  const t=mgrTrain();
  MGR.fatigue=mgrFatigue()+(t==='scrims' ? 6 : t==='creative' ? 3 : t==='vod' ? 1 : -26)-4-(mgrStaff('psych') ? 3 : 0)-2*mgrFac('house');   // −4: неделя сама по себе восстанавливает
  MGR.fatigue-=Math.min(2, ((MGR.teams[0]||{cards:[]}).cards).filter(h=>mgrTrait(h)==='pro').length);   // профи первой команды берегут себя (не больше −2)
  MGR.fatigue=Math.max(0, Math.min(100, MGR.fatigue));
  if(MGR.fatigue>70 && !MGR.fatWarned){ MGR.fatWarned=true; MGR.inbox=MGR.inbox||[]; MGR.inbox.unshift({id:'f'+CAREER.career.day, day:CAREER.career.day, kind:'info', done:'info', text:mgrT4().tired}); }
  if(MGR.fatigue<40) MGR.fatWarned=false;
  if(t==='vod') mgrAll().forEach(h=>{ if(careerRng(ccHashStr('vod|'+h+'|'+CAREER.career.day))()<0.3) mgrMoraleAdd(h, 1); });
}
function mgrNightPow(){   // прибавка/штраф силы на вечер: скримы, усталость, аналитик
  const f=mgrFatigue();
  return (mgrTrain()==='scrims' ? 1 : 0)-(f>80 ? 2 : f>60 ? 1 : 0)+mgrStaff('analyst')*0.4+0.3*mgrFac('lab')+mgrBootPow()+mgrContentPow()+0.2*mgrSkill('tactic');
}
/* НАСТОЯЩИЕ КОУЧИ И SMM в штаб (его слово 7.10: «смм коучи же есть у нас, можно их на выбор добавить»).
   Те же люди, что в карьере (CC_COACHES, CC_SMM): фото, ник, условия. Уровень для эффектов штаба
   (mgrStaff: 1–3) — по их месту в своём списке: у коучей — треть списка, у SMM — охват в X (ccSmmPull).
   Ставка — его собственная (коуч — cost строки, SMM — ccSmmTermsOf). */
/* МЕНЕДЖЕР ПО ТРАНСФЕРАМ (его слово 7.10: «у организации ещё же менеджеры должны быть, чтоб они
   договаривались с игроками»): настоящие менеджеры/агенты сцены из карьеры (CC_AGENTS — ник, X, фото,
   подписчики). Уровень — по охвату в X (8000+ — 3, 2500+ — 2), ставка $1500/$3000/$5000. В переговорах:
   отступные ×(1−0.05·ур.), зарплата ×(1−0.03·ур.), клуб и игрок соглашаются на встречное с меньшей
   суммы, и игроки на ур. сильнее идут в клуб. Нанятый уходит из менеджеров клубов-соперников. */
const MGR_PERSON_LIST={coach:()=>CC_COACHES, smm:()=>CC_SMM, agent:()=>(typeof CC_AGENTS!=='undefined' ? CC_AGENTS : []),
  analyst:()=>(typeof CC_ANALYSTS!=='undefined' ? CC_ANALYSTS : []), psych:()=>(typeof CC_PSYCHS!=='undefined' ? CC_PSYCHS : [])};
const MGR_AGENT_COST=[0, 1500, 3000, 5000];
function mgrPid(p){ return p ? (p.id||p.name) : null; }
function mgrPersonCost(k, p){ return k==='smm' ? ccSmmTermsOf(p).cost : k==='agent' ? MGR_AGENT_COST[mgrPersonTier(k, p)] : (k==='analyst' || k==='psych') ? ccStaff2Cost(k, p) : (p.cost||MGR_STAFF_COST[2]); }
function mgrPersonTier(k, p){
  if(k==='smm'){ const x=ccSmmPull(p.x); return x==null ? 1 : x>=0.66 ? 3 : x>=0.33 ? 2 : 1; }
  if(k==='agent'){ const x=p.x||0; return x>=8000 ? 3 : x>=2500 ? 2 : 1; }
  if(k==='analyst' || k==='psych'){ const r=ccStaff2Rating(k, p); return r>=85 ? 3 : r>=75 ? 2 : 1; }
  const list=CC_COACHES, i=Math.max(0, list.indexOf(p)), n=list.length;
  return i<n/3 ? 3 : i<2*n/3 ? 2 : 1;
}
function mgrHirePerson(k, id){
  MGR.staff=MGR.staff||{}; MGR.staffWho=MGR.staffWho||{}; MGR.staffCost=MGR.staffCost||{};
  const p=id ? (MGR_PERSON_LIST[k]()||[]).find(x=>mgrPid(x)===id) : null;
  if(!p){ MGR.staff[k]=0; delete MGR.staffWho[k]; delete MGR.staffCost[k]; mgrSave(); return; }
  if(k==='coach' && MGR.teamCoach) Object.keys(MGR.teamCoach).forEach(t=>{ if(MGR.teamCoach[t]===mgrPid(p)) delete MGR.teamCoach[t]; });   // из состава — в главные
  if(k==='agent' && MGR.rivals){   // нанятый уходит из клуба-соперника — там его заменяет другой из сцены
    const used=new Set(Object.values(MGR.rivals).concat([p.name]));
    const free=mgrAgentPool().filter(n=>!used.has(n));
    Object.keys(MGR.rivals).forEach(o=>{ if(MGR.rivals[o]===p.name) MGR.rivals[o]=free.shift()||null; });
  }
  MGR.staff[k]=mgrPersonTier(k, p); MGR.staffWho[k]=mgrPid(p); MGR.staffCost[k]=mgrPersonCost(k, p);
  mgrSave();
}
function mgrPersonsHTML(k){
  const T4=mgrT4(), T9=mgrT9(), who=(MGR.staffWho||{})[k];
  return '<div class="mgf-people">'+(MGR_PERSON_LIST[k]()||[]).map(p=>{
    const id=mgrPid(p), on=who===id, tier=mgrPersonTier(k, p);
    return '<div class="mgf-person'+(on ? ' on' : '')+'"><img src="photos/'+esc(p.photo||'')+'" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">'+
      '<span><b>'+esc(p.name)+'</b><small>'+esc(['@'+(p.at||''), p.reg, p.x ? ccNum(p.x)+' X' : ''].filter(Boolean).join(' · '))+'</small>'+
      '<small>'+esc(T4.tier(tier))+' · '+mgrMoney(mgrPersonCost(k, p))+' '+esc(mgrT().month)+'</small></span>'+
      (on ? '<button class="hg-go mgs-bad" onclick="mgrHirePerson(\''+k+'\', null);mgrRenderHub()">'+esc(T4.fire)+'</button>'
          : '<button class="hg-go" onclick="mgrHirePerson(\''+k+'\', \''+esc(String(id).replace(/'/g, ''))+'\');mgrRenderHub()">'+esc(T9.hire)+'</button>')+'</div>'; }).join('')+'</div>';
}
/* ШТАБ КЛУБА КАРТОЧКАМИ, КАК В КАРЬЕРЕ (его слово 8.10: «пусть в менеджере будет как штаб в карьере игрока — выбираешь,
   а не списки эти»). Было: пять длинных списков людей с кнопкой у каждого. Теперь — пять карточек (коуч, менеджер,
   аналитик, психолог, SMM): аватар, роль, рейтинг в цвете (золото 85+, серебро 75+, бронза), что даёт и ставка;
   пустая — «＋ Нанять». Нажатие — окно выбора с людьми по рейтингу. Рейтинг — тот же, что в карьере. */
function mgrPersonRating(k, p){
  if(!p) return 60;
  if(k==='coach') return p.rating || (typeof ccCoachRatingOf==='function' ? ccCoachRatingOf(p) : 70);
  if(k==='analyst' || k==='psych') return ccStaff2Rating(k, p);
  return typeof ccStaffRating==='function' ? ccStaffRating(p) : 70;
}
function mgrHeadStaffHTML(staff){
  const T4=mgrT4(), who=MGR.staffWho||{};
  const card=([k,l,nn])=>{
    const id=who[k], p=id ? (MGR_PERSON_LIST[k]()||[]).find(x=>mgrPid(x)===id) : null;
    if(p){ const r=mgrPersonRating(k, p);
      return '<div class="cc-staff-card" onclick="mgrHeadStaffOpen(\''+k+'\')">'+ccStaffBadge(r)+
        '<span class="cc-staff-av">'+(p.photo ? '<img src="photos/'+esc(p.photo)+'" alt="" onerror="this.remove()">' : '')+'<i>'+esc(String(p.name).slice(0,2).toUpperCase())+'</i></span>'+
        '<em class="cc-staff-role">'+esc(l)+'</em><b class="cc-staff-name">'+esc(p.name)+'</b>'+
        '<span class="cc-staff-fx">'+esc(nn)+'</span><small class="cc-staff-until">'+mgrMoney(mgrPersonCost(k, p))+' '+esc(mgrT().month)+'</small>'+
        '<button class="cc-staff-end" onclick="event.stopPropagation();mgrHirePerson(\''+k+'\', null);mgrRenderHub()">'+esc(T4.fire)+'</button></div>'; }
    return '<div class="cc-staff-card cc-staff-empty" onclick="mgrHeadStaffOpen(\''+k+'\')"><span class="cc-staff-plus">＋</span>'+
      '<em class="cc-staff-role">'+esc(l)+'</em><span class="cc-staff-hire">'+esc(L().ccStaffHire)+'</span><small class="cc-staff-until">'+esc(nn)+'</small></div>';
  };
  return '<section class="cc-staff-wrap"><h3 class="cc-sect-h">'+esc(T4.staff)+'</h3><div class="cc-staff mg-headstaff">'+staff.map(card).join('')+'</div></section>';
}
function mgrHeadStaffOpen(k){
  const T4=mgrT4(), T9=mgrT9(), cur=(MGR.staffWho||{})[k];
  const list=(MGR_PERSON_LIST[k]()||[]).slice().sort((a,b)=>mgrPersonRating(k, b)-mgrPersonRating(k, a));
  const cards=list.map(p=>{ const id=mgrPid(p), on=id===cur, r=mgrPersonRating(k, p);
    return '<div class="mgf-person'+(on ? ' on' : '')+'"><img src="photos/'+esc(p.photo||'')+'" alt="" loading="lazy" onerror="this.style.visibility=\'hidden\'">'+
      '<span><b>'+esc(p.name)+' '+ccStaffBadge(r).replace('cc-staff-rt', 'cc-staff-rt mgf-rt')+'</b><small>'+esc([p.at ? '@'+p.at : '', p.reg||'', p.why||'', p.x ? ccFollowers(p.x)+' X' : ''].filter(Boolean).join(' · '))+'</small>'+
      '<small>'+esc(T4.tier(mgrPersonTier(k, p)))+' · '+mgrMoney(mgrPersonCost(k, p))+' '+esc(mgrT().month)+'</small></span>'+
      (on ? '<button class="hg-go mgs-bad" onclick="mgrHirePerson(\''+k+'\', null);mgrSheetClose();mgrRenderHub()">'+esc(T4.fire)+'</button>'
          : '<button class="hg-go" onclick="mgrHirePerson(\''+k+'\', \''+esc(String(id).replace(/'/g, ''))+'\');mgrSheetClose();mgrRenderHub()">'+esc(T9.hire)+'</button>')+'</div>'; }).join('');
  const el=document.getElementById('mgSheet');
  el.innerHTML='<div class="ch-tile mgs-in mgs-wide"><h4>'+esc(T4.staff)+'</h4><button class="mgs-x" onclick="mgrSheetClose()">✕</button><div class="mgf-people">'+cards+'</div></div>';
  el.hidden=false;
}
// Потолок рейтинга, кого клуб может позвать: уровень клуба +4 (у чужого клуба) / +6 (свободный), репутация, менеджер.
function mgrSignCapBase(owned){ return (MGR.club.avg||70)+(owned ? 4 : 6)+((MGR.club.rep||0)>70 ? 2 : 0); }
function mgrSignCap(owned){ return mgrSignCapBase(owned)+mgrStaff('agent'); }
function mgrTrainHTML(){
  const T4=mgrT4(), t=mgrTrain(), f=mgrFatigue();
  const opts=[['scrims',T4.trScrims,T4.trScrimsN],['creative',T4.trCreative,T4.trCreativeN],['vod',T4.trVod,T4.trVodN],['rest',T4.trRest,T4.trRestN]];
  const staff=[['coach',T4.sCoach,T4.sCoachN],['agent',mgrT9().sAgent,mgrT9().sAgentN],['analyst',T4.sAnalyst,T4.sAnalystN],['psych',T4.sPsych,T4.sPsychN],['smm',T4.sSmm,T4.sSmmN]];
  return '<h3 class="mg-sub">'+T4.trainH+'</h3><div class="mg-train">'+opts.map(([k,l,nn])=>'<button class="mg-trb'+(t===k?' on':'')+'" onclick="MGR.train=\''+k+'\';mgrSave();mgrOpenHub()"><b>'+l+'</b><small>'+nn+'</small></button>').join('')+'</div>'+
    '<div class="mg-fat"><em>'+T4.fatigue+' '+f+'%</em><i style="width:'+f+'%"></i></div>'+
    mgrHeadStaffHTML(staff)+'<div hidden>'+staff.map(([k,l,nn])=>{ const lv=mgrStaff(k);
      if(MGR_PERSON_LIST[k]) return '<div class="mg-staff mgf-staff"><b>'+l+'</b><small>'+nn+'</small>'+mgrPersonsHTML(k)+'</div>';
      return '<div class="mg-staff"><b>'+l+(lv ? ' · '+T4.tier(lv) : '')+'</b><small>'+nn+(lv ? ' · '+mgrMoney(MGR_STAFF_COST[lv])+' '+mgrT().month : '')+'</small><div class="mg-seg">'+
        [1,2,3].map(t=>'<button class="'+(lv===t?'on':'')+'" onclick="mgrHire(\''+k+'\','+t+')">'+T4.tier(t)+' · '+mgrMoney(MGR_STAFF_COST[t])+'</button>').join('')+
        (lv ? '<button onclick="mgrHire(\''+k+'\',0)">'+T4.fire+'</button>' : '')+'</div></div>'; }).join('')+'</div>';
}
// Разбор соперников (аналитик) — в окне перед вечером.
function mgrReportHTML(field, club){
  if(!mgrStaff('analyst')) return '';
  const T4=mgrT4();
  const top=field.filter(t=>club.indexOf(t)<0).slice().sort((a,b)=>(b.pow||0)-(a.pow||0)).slice(0, 3+mgrStaff('analyst'));
  return '<div class="mg-tips"><em>'+T4.report+' · '+T4.strong+'</em>'+top.map(t=>'<p>'+esc((t.squad||[]).map(c=>c.handle).join(' & '))+' — '+Math.round(t.pow||0)+'</p>').join('')+'</div>'+mgrReportMore(field, club, top);
}

/* ---- Этап 9: разговоры, обещания, химия (пункт 6 его списка FIFA/FM) -----------
   Разговор с игроком — раз в неделю: похвалить, покритиковать, пообещать (место в основе / прибавку /
   усиление состава к сроку). Сдержал — мораль +1; не сдержал к сроку — мораль −2 и просьба о продаже.
   Запас: четыре недели без игры — игрок сам просит место. Химия: каждый вечер вместе +1 паре (до 10),
   команда получает силу от средней химии пар (до +2); разлучённые пары химию теряют медленно (−1 в неделю). */
function mgrT5(){
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  return ru ? {
    talk:'Говорить', talkH:n=>'Разговор · '+n, praise:'Похвалить', crit:'Покритиковать', pStart:'Обещать место в основе', pRaise:'Обещать прибавку', pSign:'Обещать усиление',
    once:'С ним уже говорили на этой неделе', mood:m=>'Настроение: '+(m>=2 ? 'отличное' : m>=1 ? 'хорошее' : m<=-2 ? 'хочет уйти' : m<0 ? 'недоволен' : 'ровное'),
    rPraiseOk:'Доволен: мораль +1', rPraiseMeh:'Принял сдержанно — похвала без повода', rCritOk:'Собрался: команда сильнее на ближайший вечер', rCritBad:'Обиделся: мораль −1',
    rPromise:d=>'Поверил. Срок — '+d, dup:'Такое обещание уже дано',
    kept:n=>'Обещание '+n+' выполнено — мораль +1', broken:n=>n+': «обещали — не сделали». Мораль −2, просит продать',
    wantPlay:n=>n+' месяц в запасе и просит место в команде', promiseBtn:'Пообещать место', waitBtn:'Пусть ждёт',
    wantLeave:(n,s)=>n+' просит продать его. Есть покупатель за '+s, sellBtn:'Продать', keepBtn:'Оставить',
    chem:'химия', promises:'Обещания', due:d=>'до '+d,
    kStart:'место в основе', kRaise:'прибавка', kSign:'усиление состава'
  } : ({fr:()=>({
    talk:'Parler', talkH:n=>'Discussion · '+n, praise:'Féliciter', crit:'Critiquer', pStart:'Promettre une place de titulaire', pRaise:'Promettre une augmentation', pSign:'Promettre une recrue',
    once:'Tu lui as déjà parlé cette semaine', mood:m=>'Moral : '+(m>=2 ? 'excellent' : m>=1 ? 'bon' : m<=-2 ? 'veut partir' : m<0 ? 'mécontent' : 'stable'),
    rPraiseOk:'Content : moral +1', rPraiseMeh:'Il l’a pris froidement — félicitations sans raison', rCritOk:'Motivé : l’équipe sera plus forte la prochaine nuit', rCritBad:'Vexé : moral −1',
    rPromise:d=>'Il te croit. Échéance — '+d, dup:'Cette promesse est déjà faite',
    kept:n=>'Promesse tenue envers '+n+' — moral +1', broken:n=>n+' : « tu avais promis et tu n’as rien fait ». Moral −2, veut un transfert',
    wantPlay:n=>n+' est sur le banc depuis un mois et veut une place', promiseBtn:'Promettre une place', waitBtn:'Lui dire d’attendre',
    wantLeave:(n,s)=>n+' veut un transfert. Un acheteur propose '+s, sellBtn:'Vendre', keepBtn:'Garder',
    chem:'alchimie', promises:'Promesses', due:d=>'avant '+d,
    kStart:'place de titulaire', kRaise:'augmentation', kSign:'recrue'
  }), it:()=>({
    talk:'Parla', talkH:n=>'Colloquio · '+n, praise:'Elogia', crit:'Critica', pStart:'Prometti un posto da titolare', pRaise:'Prometti un aumento', pSign:'Prometti un acquisto',
    once:'Gli hai già parlato questa settimana', mood:m=>'Umore: '+(m>=2 ? 'ottimo' : m>=1 ? 'buono' : m<=-2 ? 'vuole andarsene' : m<0 ? 'scontento' : 'stabile'),
    rPraiseOk:'Contento: morale +1', rPraiseMeh:'L’ha presa con freddezza — elogio senza motivo', rCritOk:'Carico: la squadra sarà più forte nella prossima notte', rCritBad:'Offeso: morale −1',
    rPromise:d=>'Ti crede. Scadenza — '+d, dup:'Questa promessa è già stata fatta',
    kept:n=>'Promessa a '+n+' mantenuta — morale +1', broken:n=>n+': "avevi promesso e non hai mantenuto". Morale −2, vuole un trasferimento',
    wantPlay:n=>n+' è in panchina da un mese e vuole un posto', promiseBtn:'Prometti un posto', waitBtn:'Digli di aspettare',
    wantLeave:(n,s)=>n+' vuole un trasferimento. Un acquirente offre '+s, sellBtn:'Vendi', keepBtn:'Tieni',
    chem:'intesa', promises:'Promesse', due:d=>'entro '+d,
    kStart:'posto da titolare', kRaise:'aumento', kSign:'acquisto'
  }), pt:()=>({
    talk:'Conversar', talkH:n=>'Conversa · '+n, praise:'Elogiar', crit:'Criticar', pStart:'Prometer vaga de titular', pRaise:'Prometer aumento', pSign:'Prometer contratação',
    once:'Você já conversou com ele esta semana', mood:m=>'Humor: '+(m>=2 ? 'ótimo' : m>=1 ? 'bom' : m<=-2 ? 'quer sair' : m<0 ? 'insatisfeito' : 'estável'),
    rPraiseOk:'Satisfeito: moral +1', rPraiseMeh:'Levou na frieza — elogio sem motivo', rCritOk:'Motivado: o time fica mais forte na próxima noite', rCritBad:'Ofendido: moral −1',
    rPromise:d=>'Ele acredita em você. Prazo — '+d, dup:'Essa promessa já foi feita',
    kept:n=>'Promessa a '+n+' cumprida — moral +1', broken:n=>n+': "você prometeu e não cumpriu". Moral −2, quer transferência',
    wantPlay:n=>n+' está no banco há um mês e quer uma vaga', promiseBtn:'Prometer vaga', waitBtn:'Pedir para esperar',
    wantLeave:(n,s)=>n+' quer uma transferência. Um comprador oferece '+s, sellBtn:'Vender', keepBtn:'Manter',
    chem:'entrosamento', promises:'Promessas', due:d=>'até '+d,
    kStart:'vaga de titular', kRaise:'aumento', kSign:'contratação'
  }), de:()=>({
    talk:'Gespräch', talkH:n=>'Gespräch · '+n, praise:'Loben', crit:'Kritisieren', pStart:'Stammplatz versprechen', pRaise:'Gehaltserhöhung versprechen', pSign:'Verpflichtung versprechen',
    once:'Du hast diese Woche schon mit ihm gesprochen', mood:m=>'Stimmung: '+(m>=2 ? 'super' : m>=1 ? 'gut' : m<=-2 ? 'will weg' : m<0 ? 'unzufrieden' : 'stabil'),
    rPraiseOk:'Zufrieden: Moral +1', rPraiseMeh:'Hat es kühl aufgenommen — Lob ohne Grund', rCritOk:'Angestachelt: Das Team ist in der nächsten Nacht stärker', rCritBad:'Beleidigt: Moral −1',
    rPromise:d=>'Er glaubt dir. Frist — '+d, dup:'Dieses Versprechen wurde schon gegeben',
    kept:n=>'Versprechen an '+n+' gehalten — Moral +1', broken:n=>n+': „Du hast es versprochen und nicht geliefert“. Moral −2, will einen Transfer',
    wantPlay:n=>n+' sitzt seit einem Monat auf der Bank und will einen Platz', promiseBtn:'Platz versprechen', waitBtn:'Warten lassen',
    wantLeave:(n,s)=>n+' will einen Transfer. Ein Käufer bietet '+s, sellBtn:'Verkaufen', keepBtn:'Behalten',
    chem:'Chemie', promises:'Versprechen', due:d=>'bis '+d,
    kStart:'Stammplatz', kRaise:'Gehaltserhöhung', kSign:'Verpflichtung'
  }), es:()=>({
    talk:'Hablar', talkH:n=>'Charla · '+n, praise:'Elogiar', crit:'Criticar', pStart:'Prometer un puesto de titular', pRaise:'Prometer un aumento', pSign:'Prometer un fichaje',
    once:'Ya hablaste con él esta semana', mood:m=>'Ánimo: '+(m>=2 ? 'excelente' : m>=1 ? 'bueno' : m<=-2 ? 'quiere irse' : m<0 ? 'molesto' : 'estable'),
    rPraiseOk:'Contento: moral +1', rPraiseMeh:'Lo tomó con frialdad — elogio sin motivo', rCritOk:'Motivado: el equipo estará más fuerte la próxima noche', rCritBad:'Ofendido: moral −1',
    rPromise:d=>'Te cree. Plazo — '+d, dup:'Esa promesa ya está hecha',
    kept:n=>'Promesa a '+n+' cumplida — moral +1', broken:n=>n+': "prometiste y no cumpliste". Moral −2, quiere un traspaso',
    wantPlay:n=>n+' lleva un mes en el banquillo y quiere un puesto', promiseBtn:'Prometer un puesto', waitBtn:'Decirle que espere',
    wantLeave:(n,s)=>n+' quiere un traspaso. Un comprador ofrece '+s, sellBtn:'Vender', keepBtn:'Quedarse',
    chem:'química', promises:'Promesas', due:d=>'antes de '+d,
    kStart:'puesto de titular', kRaise:'aumento', kSign:'fichaje'
  })}[LANG]||(()=>({
    talk:'Talk', talkH:n=>'Talk · '+n, praise:'Praise', crit:'Criticise', pStart:'Promise a starting spot', pRaise:'Promise a raise', pSign:'Promise a signing',
    once:'Already talked to them this week', mood:m=>'Mood: '+(m>=2 ? 'great' : m>=1 ? 'good' : m<=-2 ? 'wants out' : m<0 ? 'unhappy' : 'steady'),
    rPraiseOk:'Pleased: morale +1', rPraiseMeh:'Took it coolly — praise without a reason', rCritOk:'Fired up: the team is stronger next night', rCritBad:'Offended: morale −1',
    rPromise:d=>'Believes you. Deadline — '+d, dup:'That promise is already made',
    kept:n=>'Promise to '+n+' kept — morale +1', broken:n=>n+': "you promised and didn\'t deliver". Morale −2, wants a transfer',
    wantPlay:n=>n+' has spent a month on the bench and wants a spot', promiseBtn:'Promise a spot', waitBtn:'Tell them to wait',
    wantLeave:(n,s)=>n+' wants a transfer. A buyer offers '+s, sellBtn:'Sell', keepBtn:'Keep',
    chem:'chemistry', promises:'Promises', due:d=>'by '+d,
    kStart:'starting spot', kRaise:'raise', kSign:'signing'
  })))();
}
const MGR_PROMISE_DAYS=28;
function mgrInTeam(h){ return MGR.teams.some(t=>t.cards.some(x=>hKey(x)===hKey(h))); }
function mgrPairKey(a, b){ return [hKey(a), hKey(b)].sort().join('|'); }
/* ХАРАКТЕР (его выбор 7.10, пункт 4): у каждого постоянный, по нику. Амбициозный — просит больше,
   после подиума мораль +1; лояльный — продлевается дешевле; звезда — в запасе мораль падает;
   профи — команда меньше устаёт; вспыльчивый — химия с ним −2; спокойный — мораль не ниже −1. */
const MGR_TRAITS=['ambitious','loyal','star','pro','hothead','calm'];
const MGR_TRAIT_ICON={ambitious:'🔥', loyal:'🛡', star:'⭐', pro:'🎯', hothead:'💢', calm:'🧊'};
function mgrTrait(h){ return MGR_TRAITS[Math.abs(ccHashStr('mgrtrait|'+hKey(h)))%MGR_TRAITS.length]; }
function mgrTraitRenewMul(h){ const t=mgrTrait(h); return t==='ambitious' ? 1.15 : t==='loyal' ? 0.95 : 1; }
function mgrChem(cards){
  const ch=MGR.chem||{}; let s=0, n=0;
  for(let i=0;i<cards.length;i++) for(let j=i+1;j<cards.length;j++){ s+=ch[mgrPairKey(cards[i], cards[j])]||0; n++; }
  const hot=cards.filter(h=>mgrTrait(h)==='hothead').length;
  return n ? Math.max(0, Math.round(s/n)-2*hot) : 0;
}
/* ЛИЧНЫЙ ТРЕНЕР СОСТАВА (его слово 7.10: «для каждого состава личный тренер»): у каждой команды клуба
   может быть свой коуч из настоящих (CC_COACHES); один человек ведёт один состав и не совмещает
   с главным тренером. Его уровень (mgrPersonTier) — рост игроков состава вместо главного; его химия
   (поле chem коуча, 0–0.4) — +chem×5 к химии состава. Ставка — его собственная. Запас и академия —
   у главного тренера (штаб). */
/* ШТАБ СОСТАВА (его слова 8.10: «каждому составу должен быть свой штаб, можно и повторных людей подписывать»,
   «у состава не важно, соло игрок подписан или целый состав»). У каждой команды клуба — свои коуч, аналитик и
   психолог (MGR.teamStaff[id] = {coach, analyst, psych}); один и тот же человек может вести несколько составов, ставка
   платится за каждый контракт. Пустой слот — работает общий штаб клуба. Коуч — рост и химия состава (как личный тренер
   7.10), аналитик — сила этой команды на вечер, психолог — пол морали и восстановление её игроков. Аналитики и
   психологи — настоящие люди из карьеры (CC_ANALYSTS, CC_PSYCHS), уровень по их рейтингу: 85+ — 3, 75+ — 2. */
const MGR_TEAM_KINDS=['coach','analyst','psych'];
function mgrTeamStaffAll(){
  if(!MGR.teamStaff){ MGR.teamStaff={}; Object.keys(MGR.teamCoach||{}).forEach(t=>{ MGR.teamStaff[t]={coach:MGR.teamCoach[t]}; }); }
  return MGR.teamStaff;
}
function mgrTeamStaffOf(teamId, k){ const r=mgrTeamStaffAll()[teamId]; return (r && r[k]) || null; }
function mgrTeamStaffPerson(teamId, k){ const id=mgrTeamStaffOf(teamId, k); return id ? ((MGR_PERSON_LIST[k]()||[]).find(x=>mgrPid(x)===id)||null) : null; }
function mgrTeamStaffSet(teamId, k, id){
  const all=mgrTeamStaffAll(); all[teamId]=all[teamId]||{};
  if(!id){ delete all[teamId][k]; mgrSave(); return true; }
  if(!(MGR_PERSON_LIST[k]()||[]).some(x=>mgrPid(x)===id)) return false;
  all[teamId][k]=id; mgrSave(); return true;
}
function mgrTeamCoach(teamId){ return mgrTeamStaffOf(teamId, 'coach'); }
function mgrTeamCoachSet(teamId, coachId){ return mgrTeamStaffSet(teamId, 'coach', coachId); }
function mgrTeamCoachWage(){
  const live=new Set(MGR.teams.map(t=>t.id)), all=mgrTeamStaffAll();
  return Object.keys(all).filter(t=>live.has(t)).reduce((sum,t)=>sum+MGR_TEAM_KINDS.reduce((x,k)=>{ const p=mgrTeamStaffPerson(t, k); return x+(p ? mgrPersonCost(k, p) : 0); }, 0), 0);
}
// Уровень роли для команды игрока: свой штаб состава, иначе общий клуба.
function mgrTeamOfPlayer(h){ return MGR.teams.find(x=>x.cards.some(y=>hKey(y)===hKey(h)))||null; }
function mgrTeamTier(t, k){ const p=t ? mgrTeamStaffPerson(t.id, k) : null; return p ? mgrPersonTier(k, p) : mgrStaff(k); }
function mgrPsychOf(h){ return mgrTeamTier(mgrTeamOfPlayer(h), 'psych'); }
function mgrCoachTierOf(h){
  const t=MGR.teams.find(x=>x.cards.some(y=>hKey(y)===hKey(h)));
  const c=t && mgrTeamCoach(t.id) ? CC_COACHES.find(x=>x.id===mgrTeamCoach(t.id)) : null;
  return c ? mgrPersonTier('coach', c) : mgrStaff('coach');
}
function mgrTeamChem(t){
  const c=mgrTeamCoach(t.id) ? CC_COACHES.find(x=>x.id===mgrTeamCoach(t.id)) : null;
  return Math.min(10, mgrChem(t.cards)+(c ? Math.round((c.chem||0.2)*5) : 0));
}
function mgrChemNight(cards){
  MGR.chem=MGR.chem||{};
  for(let i=0;i<cards.length;i++) for(let j=i+1;j<cards.length;j++){ const k=mgrPairKey(cards[i], cards[j]); MGR.chem[k]=Math.min(10, (MGR.chem[k]||0)+1); }
}
function mgrChemWeek(){   // пары, которые больше не вместе, остывают
  const ch=MGR.chem||{}, together=new Set();
  MGR.teams.forEach(t=>{ for(let i=0;i<t.cards.length;i++) for(let j=i+1;j<t.cards.length;j++) together.add(mgrPairKey(t.cards[i], t.cards[j])); });
  Object.keys(ch).forEach(k=>{ if(!together.has(k)){ ch[k]-=1; if(ch[k]<=0) delete ch[k]; } });
}
function mgrTalk(h){
  const T5=mgrT5(), d=CAREER.career.day;
  MGR.talked=MGR.talked||{};
  const last=MGR.talked[hKey(h)];
  if(last && last>ccAddDays(d, -7)){ mgrToast(T5.once); return; }
  const bench=!mgrInTeam(h);
  const opts=[['praise',T5.praise],['crit',T5.crit]].concat(bench ? [['start',T5.pStart]] : []).concat([['raise',T5.pRaise],['sign',T5.pSign]]);
  const box=document.createElement('div'); box.className='mg-modal'; box.id='mgTalk';
  box.innerHTML='<div class="mg-modal-box"><h3>'+esc(T5.talkH(h))+'</h3><small>'+esc(T5.mood(mgrMorale(h)))+'</small><div class="mg-seg mg-talk">'+
    opts.map(([k,l])=>'<button data-k="'+k+'">'+esc(l)+'</button>').join('')+'</div><p class="mg-negmsg" id="mgTalkRes"></p><button class="hero-btn hero-btn-alt" data-k="close">'+mgrT().back+'</button></div>';
  document.body.appendChild(box);
  box.addEventListener('click', e=>{
    const b=e.target.closest('button'); if(!b) return;
    const k=b.dataset.k;
    if(k==='close'){ box.remove(); mgrOpenHub(); return; }
    if(box.dataset.done) return;
    const res=mgrTalkDo(h, k);
    if(res==null) return;
    box.dataset.done='1';
    box.querySelectorAll('.mg-talk button').forEach(x=>x.disabled=true);
    document.getElementById('mgTalkRes').textContent=res;
  });
}
function mgrTalkDo(h, k){
  const T5=mgrT5(), d=CAREER.career.day, mor=mgrMorale(h);
  // Был ли у игрока хороший вечер недавно — по последней строке его команды в журнале.
  const lastNight=(MGR.log||[]).find(r=>r.kind==='night' && r.teams.some(t=>t.kills && Object.keys(t.kills).some(x=>hKey(x)===hKey(h))));
  const good=lastNight && lastNight.teams.some(t=>t.kills && Object.keys(t.kills).some(x=>hKey(x)===hKey(h)) && t.place<=Math.max(5, (t.of||100)*0.2));
  let out='';
  if(k==='praise'){ if(good || mor<0){ mgrMoraleAdd(h, 1); out=T5.rPraiseOk; } else out=T5.rPraiseMeh; }
  else if(k==='crit'){ if(mor>=1){ MGR.focus=MGR.focus||{}; MGR.focus[hKey(h)]=1; out=T5.rCritOk; } else { mgrMoraleAdd(h, -1); out=T5.rCritBad; } }
  else {
    MGR.promises=MGR.promises||[];
    if(MGR.promises.some(p=>p.kind===k && hKey(p.h)===hKey(h))){ mgrToast(T5.dup); return null; }
    const p={h, kind:k, made:d, due:ccAddDays(d, MGR_PROMISE_DAYS), base:mgrWage(h), bar:MGR.club.avg||70};
    MGR.promises.push(p); mgrMoraleAdd(h, 1);
    out=T5.rPromise(ccDayLabel(p.due));
  }
  MGR.talked=MGR.talked||{}; MGR.talked[hKey(h)]=d;
  mgrSave();
  return out;
}
function mgrPromiseKept(p){
  if(!MGR.promises) return false;
  if(p.kind==='start') return mgrInTeam(p.h);
  if(p.kind==='raise') return mgrWage(p.h)>p.base;
  if(p.kind==='sign') return (MGR.log||[]).some(r=>r.kind==='sign' && r.day>=p.made && (()=>{ const c=mgrCard(r.name); return c && (ccCardOvr(c)||0)>=p.bar; })());
  return false;
}
// Раз в неделю (из mgrWeekly): обещания, запас, химия.
function mgrPeopleWeek(d){
  const T5=mgrT5();
  MGR.inbox=MGR.inbox||[];
  const own=new Set(mgrOwned().map(hKey));
  MGR.promises=(MGR.promises||[]).filter(p=>{
    if(!own.has(hKey(p.h))) return false;
    if(mgrPromiseKept(p)){ mgrMoraleAdd(p.h, 1); MGR.inbox.unshift({id:'pk'+d+hKey(p.h), day:d, kind:'info', done:'info', text:T5.kept(p.h)}); return false; }
    if(d>p.due){
      mgrMoraleAdd(p.h, -2);
      MGR.inbox.unshift({id:'pb'+d+hKey(p.h), day:d, kind:'info', done:'info', text:T5.broken(p.h)});
      mgrLeaveAsk(p.h, d);
      return false;
    }
    return true;
  });
  MGR.benchW=MGR.benchW||{};
  (MGR.bench||[]).forEach(h=>{
    const k=hKey(h); MGR.benchW[k]=(MGR.benchW[k]||0)+1;
    if(MGR.benchW[k]===4 && !(MGR.promises||[]).some(p=>hKey(p.h)===k && p.kind==='start'))
      MGR.inbox.unshift({id:'w'+d+k, day:d, kind:'wantplay', h, text:T5.wantPlay(h)});
  });
  MGR.teams.forEach(t=>t.cards.forEach(h=>{ delete MGR.benchW[hKey(h)]; }));
  mgrChemWeek();
}
function mgrLeaveAsk(h, d){
  const c=mgrCard(h); if(!c) return;
  const sum=Math.round(mgrSalary(c)*7/100)*100;
  MGR.inbox.unshift({id:'l'+d+hKey(h), day:d, kind:'leave', h, sum, text:mgrT5().wantLeave(h, mgrMoney(sum))});
}
function mgrPromisesHTML(){
  const T5=mgrT5(), list=MGR.promises||[];
  if(!list.length) return '';
  const nm={start:T5.kStart, raise:T5.kRaise, sign:T5.kSign};
  return '<h3 class="mg-sub">'+T5.promises+'</h3><ul class="mg-list">'+list.map(p=>'<li><span>'+esc(T5.due(ccDayLabel(p.due)))+'</span>'+esc(p.h)+' — '+esc(nm[p.kind]||p.kind)+'</li>').join('')+'</ul>';
}

/* ---- Этап 10: как в EA FC 26, карьера тренера (его слово 2.10: «делай это в карьере менеджера») ------
   1) Live Start Points — старт с точки сезона: начало / после Мейджора 1 / после Мейджора 2.
   2) Live Challenges — испытание на сезон (требл, два состава в гранд-финале, EWC, воспитанник, прибыль,
      андердог); выполнил — репутация +10 и кубок в шкафу (MGR.trophies).
   3) Рынок менеджеров — у клубов региона настоящие менеджеры (CC_AGENTS) со стилем (тихо/баланс/агрессия),
      он ставит _seekMul их командам в твоих вечерах; раз в месяц кого-то увольняют или переманивают.
      Тебя самого зовут клубы посильнее, если репутация и доверие высокие.
   4) Совет смотрит не только на трофеи: доверие 0–100 (MGR.board.conf) по цели, репутации и характеру клуба
      (результат / молодёжь / бизнес). Упало до 10 — увольнение посреди сезона.
   5) Неожиданные события раз в неделю с двумя ответами; частота — выкл/редко/обычно/часто.
   Все числа — оценки режима, не замер. */
function mgrT7(){
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  return ru ? {
    start:'Точка старта', s0:'Начало сезона', s1:'После Мейджора 1', s2:'После Мейджора 2',
    ch:'Испытание', chNone:'Без испытания', chDone:'Испытание выполнено', chFail:'Испытание провалено', chProg:'Испытание',
    trophies:'Шкаф', conf:'Доверие совета', id:'Характер клуба', idResults:'результат', idYouth:'молодёжь', idBusiness:'бизнес',
    idResultsN:'совет ждёт мест', idYouthN:'совет ждёт игроков из академии', idBusinessN:'совет ждёт прибыли',
    sacked:c=>'Совет '+c+' уволил тебя посреди сезона: доверие упало до нуля', sackedBtn:'Искать клуб',
    jobOffer:(c,a)=>c+' зовёт тебя менеджером (средний '+a+')', jobBtn:'Перейти', stayBtn:'Остаться', moved:c=>'Ты теперь менеджер '+c,
    mgrSacked:(m,c,n)=>c+' уволил менеджера '+m+(n ? '. Новый — '+n : ''), mgrPoached:(m,c,f)=>m+' уходит из '+f+' в '+c,
    rivals:'Менеджеры клубов', stPlace:'тихо', stBal:'баланс', stAggr:'агрессия',
    ev:'События', evOff:'выкл', evRare:'редко', evNorm:'обычно', evOften:'часто',
    eSick:h=>h+' заболел перед вечером', eSickA:'Играет через силу', eSickB:'Отдых — мораль +1',
    eSponsor:s=>'Энергетик предлагает '+s+' за рекламу в стримах', eSponsorA:'Взять (репутация −3)', eSponsorB:'Отказать (репутация +2)',
    eTweet:h=>h+' сорвался в твиттере после вечера', eTweetA:'Оштрафовать (мораль −1, репутация +2)', eTweetB:'Защитить (мораль +1, репутация −3)',
    eCustom:'Стример зовёт команду на кастомку с призом', eCustomA:'Сыграть (+$, репутация +2, усталость +8)', eCustomB:'Отказаться',
    eFeud:(a,b)=>a+' и '+b+' поругались в войсе', eFeudA:'Поговорить (химия −2)', eFeudB:'Пусть сами (химия −5, мораль −1)',
    eLeak:(h,c)=>'Пресса пишет: '+c+' хочет '+h, eLeakA:'«Не продаётся» (мораль +1, репутация +1)', eLeakB:'Промолчать (мораль −1)',
    ePc:h=>'У '+h+' сгорел ПК', ePcA:'Купить новый ($1 500, мораль +1)', ePcB:'Пусть играет на старом (сила −2 на вечер)',
    trophyCh:n=>'Испытание: '+n, chNames:{treble:'Требл — три победы за сезон', grands2:'Два состава в одном гранд-финале FNCS', ewc:'Топ-3 на Esports World Cup',
      academy:'Воспитанник академии — 5 вечеров в основе', profit:'Касса ×1,5 к концу сезона', underdog:'Андердог — топ-5 на любом турнире'}
  } : ({fr:()=>({
    start:'Point de départ', s0:'Début de saison', s1:'Après le Major 1', s2:'Après le Major 2',
    ch:'Défi', chNone:'Aucun défi', chDone:'Défi réussi', chFail:'Défi raté', chProg:'Défi',
    trophies:'Vitrine', conf:'Confiance du board', id:'Identité du club', idResults:'résultats', idYouth:'jeunes', idBusiness:'business',
    idResultsN:'le board veut des places', idYouthN:'le board veut des joueurs de l’académie', idBusinessN:'le board veut du profit',
    sacked:c=>c+' t’a viré en cours de saison : la confiance du board est tombée à zéro', sackedBtn:'Trouver un club',
    jobOffer:(c,a)=>c+' te veut comme manager (moy. '+a+')', jobBtn:'Partir', stayBtn:'Rester', moved:c=>'Tu diriges maintenant '+c,
    mgrSacked:(m,c,n)=>c+' a viré '+m+(n ? '. Nouveau manager — '+n : ''), mgrPoached:(m,c,f)=>m+' quitte '+f+' pour '+c,
    rivals:'Managers des clubs', stPlace:'discret', stBal:'équilibré', stAggr:'agressif',
    ev:'Événements', evOff:'désactivés', evRare:'rares', evNorm:'normaux', evOften:'fréquents',
    eSick:h=>h+' est malade avant la nuit', eSickA:'Joue malgré tout', eSickB:'Repos — moral +1',
    eSponsor:s=>'Une boisson énergisante propose '+s+' pour des pubs en stream', eSponsorA:'Accepter (réputation −3)', eSponsorB:'Refuser (réputation +2)',
    eTweet:h=>h+' a pété un câble sur Twitter après la nuit', eTweetA:'L’amender (moral −1, réputation +2)', eTweetB:'Le soutenir (moral +1, réputation −3)',
    eCustom:'Un streamer invite l’équipe à une custom avec prix', eCustomA:'Jouer (+$, réputation +2, fatigue +8)', eCustomB:'Refuser',
    eFeud:(a,b)=>a+' et '+b+' se sont embrouillés en vocal', eFeudA:'En discuter (alchimie −2)', eFeudB:'Les laisser régler ça (alchimie −5, moral −1)',
    eLeak:(h,c)=>'Presse : '+c+' veut '+h, eLeakA:'« Pas à vendre » (moral +1, réputation +1)', eLeakB:'Ne rien dire (moral −1)',
    ePc:h=>'Le PC de '+h+' a lâché', ePcA:'Acheter un nouveau ($1,500, moral +1)', ePcB:'Jouer sur l’ancien (power −2 la nuit suivante)',
    trophyCh:n=>'Défi : '+n, chNames:{treble:'Triplé — trois victoires en une saison', grands2:'Deux équipes dans une même grande finale FNCS', ewc:'Top 3 à l’Esports World Cup',
      academy:'Diplômé de l’académie — 5 nuits dans le onze', profit:'Cash ×1,5 en fin de saison', underdog:'Outsider — top 5 à un événement'}
  }), it:()=>({
    start:'Punto di partenza', s0:'Inizio stagione', s1:'Dopo il Major 1', s2:'Dopo il Major 2',
    ch:'Sfida', chNone:'Nessuna sfida', chDone:'Sfida completata', chFail:'Sfida fallita', chProg:'Sfida',
    trophies:'Bacheca', conf:'Fiducia della dirigenza', id:'Identità del club', idResults:'risultati', idYouth:'giovani', idBusiness:'business',
    idResultsN:'la dirigenza vuole piazzamenti', idYouthN:'la dirigenza vuole giocatori dell’academy', idBusinessN:'la dirigenza vuole profitto',
    sacked:c=>c+' ti ha esonerato a stagione in corso: la fiducia della dirigenza è a zero', sackedBtn:'Trova un club',
    jobOffer:(c,a)=>c+' ti vuole come manager (media '+a+')', jobBtn:'Trasferisciti', stayBtn:'Resta', moved:c=>'Ora alleni '+c,
    mgrSacked:(m,c,n)=>c+' ha esonerato '+m+(n ? '. Nuovo manager — '+n : ''), mgrPoached:(m,c,f)=>m+' lascia '+f+' per '+c,
    rivals:'Manager dei club', stPlace:'tranquillo', stBal:'equilibrato', stAggr:'aggressivo',
    ev:'Eventi', evOff:'spenti', evRare:'rari', evNorm:'normali', evOften:'frequenti',
    eSick:h=>h+' sta male prima della notte', eSickA:'Gioca comunque', eSickB:'Riposo — morale +1',
    eSponsor:s=>'Una bevanda energetica offre '+s+' per pubblicità in stream', eSponsorA:'Accetta (reputazione −3)', eSponsorB:'Rifiuta (reputazione +2)',
    eTweet:h=>h+' ha perso la testa su Twitter dopo la notte', eTweetA:'Multalo (morale −1, reputazione +2)', eTweetB:'Difendilo (morale +1, reputazione −3)',
    eCustom:'Uno streamer invita la squadra a una custom con premio', eCustomA:'Gioca (+$, reputazione +2, fatica +8)', eCustomB:'Rifiuta',
    eFeud:(a,b)=>a+' e '+b+' hanno litigato in vocale', eFeudA:'Chiarite (intesa −2)', eFeudB:'Lascia che se la vedano da soli (intesa −5, morale −1)',
    eLeak:(h,c)=>'Stampa: '+c+' vuole '+h, eLeakA:'"Non è in vendita" (morale +1, reputazione +1)', eLeakB:'Non dire nulla (morale −1)',
    ePc:h=>'Il PC di '+h+' è morto', ePcA:'Compra un PC nuovo ($1,500, morale +1)', ePcB:'Gioca con quello vecchio (power −2 la notte dopo)',
    trophyCh:n=>'Sfida: '+n, chNames:{treble:'Tripletta — tre vittorie in una stagione', grands2:'Due squadre nella stessa finale FNCS', ewc:'Top 3 all’Esports World Cup',
      academy:'Prodotto dell’academy — 5 notti in formazione', profit:'Cash ×1,5 a fine stagione', underdog:'Outsider — top 5 in un evento qualsiasi'}
  }), pt:()=>({
    start:'Ponto de partida', s0:'Início da temporada', s1:'Depois do Major 1', s2:'Depois do Major 2',
    ch:'Desafio', chNone:'Sem desafio', chDone:'Desafio concluído', chFail:'Desafio falhou', chProg:'Desafio',
    trophies:'Galeria de troféus', conf:'Confiança da diretoria', id:'Identidade do clube', idResults:'resultados', idYouth:'base', idBusiness:'negócios',
    idResultsN:'a diretoria quer colocações', idYouthN:'a diretoria quer jogadores da academia', idBusinessN:'a diretoria quer lucro',
    sacked:c=>c+' demitiu você no meio da temporada: a confiança da diretoria chegou a zero', sackedBtn:'Procurar um clube',
    jobOffer:(c,a)=>c+' quer você como técnico (média '+a+')', jobBtn:'Mudar', stayBtn:'Ficar', moved:c=>'Agora você comanda o '+c,
    mgrSacked:(m,c,n)=>c+' demitiu '+m+(n ? '. Novo técnico — '+n : ''), mgrPoached:(m,c,f)=>m+' deixa o '+f+' pelo '+c,
    rivals:'Técnicos dos clubes', stPlace:'discreto', stBal:'equilibrado', stAggr:'agressivo',
    ev:'Eventos', evOff:'desligados', evRare:'raros', evNorm:'normais', evOften:'frequentes',
    eSick:h=>h+' está doente antes da noite', eSickA:'Joga assim mesmo', eSickB:'Descansar — moral +1',
    eSponsor:s=>'Uma marca de energético oferece '+s+' por anúncios na live', eSponsorA:'Aceitar (reputação −3)', eSponsorB:'Recusar (reputação +2)',
    eTweet:h=>h+' perdeu a cabeça no Twitter depois da noite', eTweetA:'Multar (moral −1, reputação +2)', eTweetB:'Apoiar (moral +1, reputação −3)',
    eCustom:'Um streamer convida o time para uma custom com prêmio', eCustomA:'Jogar (+$, reputação +2, cansaço +8)', eCustomB:'Recusar',
    eFeud:(a,b)=>a+' e '+b+' brigaram no voice', eFeudA:'Conversar (entrosamento −2)', eFeudB:'Deixar que se resolvam (entrosamento −5, moral −1)',
    eLeak:(h,c)=>'Imprensa: '+c+' quer '+h, eLeakA:'"Não está à venda" (moral +1, reputação +1)', eLeakB:'Não dizer nada (moral −1)',
    ePc:h=>'O PC de '+h+' morreu', ePcA:'Comprar um novo ($1,500, moral +1)', ePcB:'Jogar no antigo (power −2 na próxima noite)',
    trophyCh:n=>'Desafio: '+n, chNames:{treble:'Tríplice — três vitórias em uma temporada', grands2:'Dois times na mesma grande final da FNCS', ewc:'Top 3 na Esports World Cup',
      academy:'Formado na academia — 5 noites no time titular', profit:'Cash ×1,5 até o fim da temporada', underdog:'Zebra — top 5 em qualquer evento'}
  }), de:()=>({
    start:'Startpunkt', s0:'Saisonstart', s1:'Nach Major 1', s2:'Nach Major 2',
    ch:'Herausforderung', chNone:'Keine Herausforderung', chDone:'Herausforderung geschafft', chFail:'Herausforderung verfehlt', chProg:'Herausforderung',
    trophies:'Trophäenschrank', conf:'Vertrauen des Vorstands', id:'Klubidentität', idResults:'Ergebnisse', idYouth:'Jugend', idBusiness:'Geschäft',
    idResultsN:'der Vorstand will Platzierungen', idYouthN:'der Vorstand will Akademie-Spieler', idBusinessN:'der Vorstand will Gewinn',
    sacked:c=>c+' hat dich mitten in der Saison entlassen: Das Vertrauen des Vorstands fiel auf null', sackedBtn:'Klub suchen',
    jobOffer:(c,a)=>c+' will dich als Manager (Ø '+a+')', jobBtn:'Wechseln', stayBtn:'Bleiben', moved:c=>'Du leitest jetzt '+c,
    mgrSacked:(m,c,n)=>c+' hat '+m+' entlassen'+(n ? '. Neuer Manager — '+n : ''), mgrPoached:(m,c,f)=>m+' verlässt '+f+' für '+c,
    rivals:'Klub-Manager', stPlace:'ruhig', stBal:'ausgewogen', stAggr:'aggressiv',
    ev:'Ereignisse', evOff:'aus', evRare:'selten', evNorm:'normal', evOften:'oft',
    eSick:h=>h+' ist vor der Nacht krank', eSickA:'Spielt trotzdem', eSickB:'Ausruhen — Moral +1',
    eSponsor:s=>'Ein Energydrink bietet '+s+' für Stream-Werbung', eSponsorA:'Annehmen (Ruf −3)', eSponsorB:'Ablehnen (Ruf +2)',
    eTweet:h=>h+' ist nach der Nacht auf Twitter ausgerastet', eTweetA:'Strafe verhängen (Moral −1, Ruf +2)', eTweetB:'Rückendeckung geben (Moral +1, Ruf −3)',
    eCustom:'Ein Streamer lädt das Team zu einer Custom mit Preisgeld ein', eCustomA:'Mitspielen (+$, Ruf +2, Müdigkeit +8)', eCustomB:'Ablehnen',
    eFeud:(a,b)=>a+' und '+b+' haben sich im Voice gestritten', eFeudA:'Aussprechen (Chemie −2)', eFeudB:'Sie das selbst klären lassen (Chemie −5, Moral −1)',
    eLeak:(h,c)=>'Presse: '+c+' will '+h, eLeakA:'„Nicht verkäuflich“ (Moral +1, Ruf +1)', eLeakB:'Nichts sagen (Moral −1)',
    ePc:h=>'Der PC von '+h+' ist kaputt', ePcA:'Neuen kaufen ($1,500, Moral +1)', ePcB:'Am alten weiterspielen (Power −2 in der nächsten Nacht)',
    trophyCh:n=>'Herausforderung: '+n, chNames:{treble:'Triple — drei Siege in einer Saison', grands2:'Zwei Teams im selben FNCS-Grand-Final', ewc:'Top 3 beim Esports World Cup',
      academy:'Akademie-Absolvent — 5 Nächte in der Startaufstellung', profit:'Cash ×1,5 bis Saisonende', underdog:'Außenseiter — Top 5 bei einem beliebigen Event'}
  }), es:()=>({
    start:'Punto de partida', s0:'Inicio de temporada', s1:'Tras el Major 1', s2:'Tras el Major 2',
    ch:'Reto', chNone:'Sin reto', chDone:'Reto completado', chFail:'Reto fallido', chProg:'Reto',
    trophies:'Vitrina', conf:'Confianza de la directiva', id:'Identidad del club', idResults:'resultados', idYouth:'cantera', idBusiness:'negocio',
    idResultsN:'la directiva quiere clasificaciones', idYouthN:'la directiva quiere jugadores de la academia', idBusinessN:'la directiva quiere beneficios',
    sacked:c=>c+' te despidió a mitad de temporada: la confianza de la directiva llegó a cero', sackedBtn:'Buscar un club',
    jobOffer:(c,a)=>c+' te quiere como manager (media '+a+')', jobBtn:'Mudarse', stayBtn:'Quedarse', moved:c=>'Ahora diriges a '+c,
    mgrSacked:(m,c,n)=>c+' despidió a '+m+(n ? '. Nuevo manager — '+n : ''), mgrPoached:(m,c,f)=>m+' deja '+f+' por '+c,
    rivals:'Managers de los clubes', stPlace:'tranquilo', stBal:'equilibrado', stAggr:'agresivo',
    ev:'Eventos', evOff:'apagados', evRare:'raros', evNorm:'normales', evOften:'frecuentes',
    eSick:h=>h+' está enfermo antes de la noche', eSickA:'Juega igual', eSickB:'Descansar — moral +1',
    eSponsor:s=>'Una bebida energética ofrece '+s+' por anuncios en el stream', eSponsorA:'Aceptar (reputación −3)', eSponsorB:'Rechazar (reputación +2)',
    eTweet:h=>h+' perdió los papeles en Twitter después de la noche', eTweetA:'Multarlo (moral −1, reputación +2)', eTweetB:'Respaldarlo (moral +1, reputación −3)',
    eCustom:'Un streamer invita al equipo a una custom con premio', eCustomA:'Jugar (+$, reputación +2, cansancio +8)', eCustomB:'Rechazar',
    eFeud:(a,b)=>a+' y '+b+' se pelearon en el voice', eFeudA:'Hablarlo (química −2)', eFeudB:'Dejar que lo resuelvan solos (química −5, moral −1)',
    eLeak:(h,c)=>'Prensa: '+c+' quiere a '+h, eLeakA:'"No está en venta" (moral +1, reputación +1)', eLeakB:'No decir nada (moral −1)',
    ePc:h=>'Se murió el PC de '+h, ePcA:'Comprar uno nuevo ($1,500, moral +1)', ePcB:'Seguir con el viejo (power −2 la próxima noche)',
    trophyCh:n=>'Reto: '+n, chNames:{treble:'Triplete — tres victorias en una temporada', grands2:'Dos equipos en una misma gran final de FNCS', ewc:'Top 3 en la Esports World Cup',
      academy:'Graduado de la academia — 5 noches en el once titular', profit:'Cash ×1,5 al final de la temporada', underdog:'Sorpresa — top 5 en cualquier evento'}
  })}[LANG]||(()=>({
    start:'Start point', s0:'Season start', s1:'After Major 1', s2:'After Major 2',
    ch:'Challenge', chNone:'No challenge', chDone:'Challenge complete', chFail:'Challenge failed', chProg:'Challenge',
    trophies:'Cabinet', conf:'Board confidence', id:'Club identity', idResults:'results', idYouth:'youth', idBusiness:'business',
    idResultsN:'the board wants finishes', idYouthN:'the board wants academy players', idBusinessN:'the board wants profit',
    sacked:c=>c+' sacked you mid-season: board confidence hit zero', sackedBtn:'Find a club',
    jobOffer:(c,a)=>c+' wants you as manager (avg '+a+')', jobBtn:'Move', stayBtn:'Stay', moved:c=>'You now manage '+c,
    mgrSacked:(m,c,n)=>c+' sacked '+m+(n ? '. New manager — '+n : ''), mgrPoached:(m,c,f)=>m+' leaves '+f+' for '+c,
    rivals:'Club managers', stPlace:'quiet', stBal:'balanced', stAggr:'aggressive',
    ev:'Events', evOff:'off', evRare:'rare', evNorm:'normal', evOften:'often',
    eSick:h=>h+' is sick before the night', eSickA:'Plays through it', eSickB:'Rest — morale +1',
    eSponsor:s=>'An energy drink offers '+s+' for stream ads', eSponsorA:'Take it (reputation −3)', eSponsorB:'Decline (reputation +2)',
    eTweet:h=>h+' lost it on Twitter after the night', eTweetA:'Fine them (morale −1, reputation +2)', eTweetB:'Back them (morale +1, reputation −3)',
    eCustom:'A streamer invites the team to a prize custom', eCustomA:'Play (+$, reputation +2, fatigue +8)', eCustomB:'Decline',
    eFeud:(a,b)=>a+' and '+b+' fell out in voice', eFeudA:'Talk it out (chemistry −2)', eFeudB:'Let them sort it (chemistry −5, morale −1)',
    eLeak:(h,c)=>'Press: '+c+' wants '+h, eLeakA:'"Not for sale" (morale +1, reputation +1)', eLeakB:'Say nothing (morale −1)',
    ePc:h=>h+'\'s PC died', ePcA:'Buy a new one ($1,500, morale +1)', ePcB:'Play on the old one (power −2 next night)',
    trophyCh:n=>'Challenge: '+n, chNames:{treble:'Treble — three wins in a season', grands2:'Two squads in one FNCS grand final', ewc:'Top 3 at the Esports World Cup',
      academy:'Academy graduate — 5 nights in the line-up', profit:'Cash ×1.5 by season end', underdog:'Underdog — top 5 at any event'}
  })))();
}

// ---- 1) Точки старта: дни после финалов FNCS в теневой карьере года.
function mgrStartPoints(year, region){
  const sh=mgrShadow(year, region), was=CAREER; CAREER=sh;
  let days=[]; try{ ccWorldReset(); days=mgrFncsDays().map(x=>x.day); }catch(e){ days=[]; }
  CAREER=was; try{ ccWorldReset(); }catch(e){}
  const T7=mgrT7(), out=[{k:0, label:T7.s0, day:null}];
  if(days[0]) out.push({k:1, label:T7.s1, day:ccAddDays(days[0], 1)});
  if(days[1]) out.push({k:2, label:T7.s2, day:ccAddDays(days[1], 1)});
  return out;
}
let MGR_NEW_START=0, MGR_NEW_CH='';
/* Выбор года и сезона — как на экране создания карьеры игрока: плитки годов с артом, на плитке кнопки сезонов
   (ccStartSeasonsOf: сезоны Мейджоров и особые, OG, Remix, Star Wars…). Сезон решает день старта и составы клубов. */
let MGR_NEW_SEASON=null;
function mgrNewSeasons(y){ try{ return (y<=MGR_LAST_DATA_YEAR && typeof ccStartSeasonsOf==='function') ? ccStartSeasonsOf(y) : []; }catch(e){ return []; } }
// День старта выбранного сезона; первый сезон года — с начала года (null).
function mgrNewSeasonDay(){
  const ss=mgrNewSeasons(MGR_NEW_YEAR), i=ss.findIndex(s=>s.tag===MGR_NEW_SEASON);
  return i>0 ? ss[i].from : null;
}
function mgrPickYearSeason(y, tag){ MGR_NEW_SEASON=tag||null; mgrOpenNew(y); }
function mgrYearTilesHTML(){
  const ys=[2026, 2025, 2024, 2023, 2022, 2021, 2020, 2019].concat(MGR_NEW_YEAR>2026 ? [MGR_NEW_YEAR] : []);
  return ys.map(y=>{
    const on=MGR_NEW_YEAR===y, look=(typeof CC_YEAR_LOOK!=='undefined' && CC_YEAR_LOOK[y]) || {lan:'', art:'art/fncs-2026.jpg'};
    const ss=mgrNewSeasons(y);
    const cur=on ? ((ss.find(s=>s.tag===MGR_NEW_SEASON)||ss[0]||{}).tag) : null;
    const sHTML=ss.length>1 ? '<div class="cc-yt-seasons'+(on?' on':'')+'">'+ss.map(s=>'<button type="button" class="cc-yt-s'+(s.tag===cur?' on':'')+'" title="'+
      esc((CC_SEASON_LABEL[s.tag]||s.tag)+' · '+ccHdrDate(s.from))+'" onclick="mgrPickYearSeason('+y+',\''+s.tag+'\')">'+esc(ccSeasonShort(s.tag))+'</button>').join('')+'</div>' : '';
    return '<div class="cc-yt-wrap" style="--sn:'+(ss.length>1 ? ss.length : 0)+'"><button class="cc-chip cc-year-tile'+(on?' on':'')+'" style="--yr-art:url('+look.art+')" onclick="mgrPickYearSeason('+y+', null)"><b>'+y+'</b><small>'+(L()['ccYear'+y]||'')+'</small><i>'+esc(look.lan||'')+'</i></button>'+sHTML+'</div>';
  }).join('');
}
function mgrApplyStart(k){
  const p=mgrStartPoints(mgrDataYear(), MGR.region).find(x=>x.k===k);
  if(!p || !p.day) return;
  mgrApplyStartDay(p.day, k);
}
function mgrApplyStartDay(day, k){
  const p={day:day};
  const from=CAREER.career.day;
  if(!(day>from)) return;
  const left=Math.max(0.2, 1-(Date.parse(p.day)-Date.parse(from))/(330*864e5));
  CAREER.career.day=p.day; MGR.season0=p.day; MGR.club.paidMonth=p.day.slice(0, 7);
  MGR.live=k||1;
  if(MGR.board){ MGR.board.earn=Math.round(MGR.board.earn*left/500)*500; }
  // Середина сезона — окно открыто три недели, как зимнее.
  MGR.fncsCal=(MGR.fncsCal||[]).filter(d=>d>p.day);
}
// ---- 2) Испытания.
const MGR_CHALLENGES=['treble', 'grands2', 'ewc', 'academy', 'profit', 'underdog'];
function mgrChallengesFor(avg){ return MGR_CHALLENGES.filter(id=>id!=='underdog' || avg<=78).filter(id=>id!=='ewc' || (typeof EWC24!=='undefined')); }
function mgrNights(){ return (MGR.log||[]).filter(r=>r.kind==='night'); }
function mgrChallengeState(){
  const c=MGR.challenge; if(!c) return null;
  const T7=mgrT7(), n=mgrNights();
  let done=false, prog='';
  if(c.id==='treble'){ const w=n.filter(r=>r.teams.some(t=>t.place===1)).length; done=w>=3; prog=w+'/3'; }
  else if(c.id==='grands2'){ done=n.some(r=>r.fncs && r.teams.filter(t=>t.stage===mgrT2().fncsF).length>=2); prog=done ? '✓' : '0/1'; }
  else if(c.id==='ewc'){ const r=n.find(r=>r.ewc); done=!!(r && r.teams.some(t=>t.place<=3)); prog=r ? '#'+Math.min(...r.teams.map(t=>t.place)) : '-'; }
  else if(c.id==='academy'){ const k=MGR.gradNights||0; done=k>=5; prog=k+'/5'; }
  else if(c.id==='profit'){ const need=Math.round((c.cash0||0)*1.5); done=MGR.club.cash>=need; prog=mgrMoney(MGR.club.cash)+' / '+mgrMoney(need); }
  else if(c.id==='underdog'){ const b=Math.min(99, ...n.map(r=>Math.min(...r.teams.map(t=>t.place)))); done=b<=5; prog=b<99 ? '#'+b : '-'; }
  return {id:c.id, name:T7.chNames[c.id]||c.id, done, prog};
}
function mgrChallengeHTML(){
  const s=mgrChallengeState(); if(!s) return '';
  const T7=mgrT7();
  return '<div class="mg-board mg-ch'+(s.done?' open':'')+'"><em>'+T7.chProg+'</em><small><b>'+esc(s.name)+'</b> — '+esc(s.prog)+(s.done ? ' · '+T7.chDone : '')+'</small></div>';
}
// ---- 4) Характер клуба и доверие.
function mgrIdentity(){ const a=MGR.club.avg||75; return a>=86 ? 'results' : a<=76 ? 'youth' : 'business'; }
function mgrConf(){ const b=MGR.board||{}; return b.conf==null ? 60 : b.conf; }
function mgrConfAdd(d){ MGR.board=MGR.board||{};
  // Сложность: рост слабее, падение сильнее; ненулевая правка не округляется в ноль.
  { const f=mgrDiff(), k=d>0 ? f.up : f.down; if(d && k!==1) d=Math.round(d*k) || Math.sign(d); }
  MGR.board.conf=Math.max(0, Math.min(100, mgrConf()+d)); }
/* Бюджет совета не запрещает сделку: «подписать всё равно?» проводит её, а доверие падает на 5…25 по размеру перерасхода
   против оборота клуба. Денег в кассе это не добавляет. Оборот в формуле не ниже 100 тыс.: у клуба новичка он 40 тыс.,
   и перерасход на $13 тыс. стоил максимальные 25, так что двух подписей хватало до увольнения с 60 до 10. */
let MGR_BOARD_PASS=false;
function mgrBoardAsk(msg, overBy, retry){
  if(MGR_BOARD_PASS) return true;
  const turn=Math.max(100000, (MGR.club && MGR.club.turnover) || 0);
  const pen=Math.max(5, Math.min(25, Math.round(5+overBy/turn*60)));
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  const q=(ru ? msg+'. Ты главный — подписать всё равно? Доверие совета −'+pen :({fr:()=>(msg+'. C’est toi le patron — signer quand même ? Confiance du board −'+pen), it:()=>(msg+'. Il capo sei tu — firmare comunque? Fiducia della dirigenza −'+pen), pt:()=>(msg+'. Você é o chefe — contratar mesmo assim? Confiança da diretoria −'+pen), de:()=>(msg+'. Du bist der Boss — trotzdem verpflichten? Vertrauen des Vorstands −'+pen), es:()=>(msg+'. Tú eres el jefe — ¿fichar de todos modos? Confianza de la directiva −'+pen)}[LANG]||(()=>(msg+'. You are the boss — sign anyway? Board confidence −'+pen)))())
    /* Сколько доверия останется и что будет на нуле (Notion «fncsdraft 15.10», скрин 10: «решил всех подписать,
       и меня уволили — это баг?»). Увольнение по доверию — правило, но вопрос показывал только «−N»: не видно,
       что следующая подпись — последняя. Теперь «34 → 19», а при ≤ 10 после 30 дней — прямо «совет уволит». */
    +(()=>{ const now=mgrConf(), after=Math.max(0, now-pen);
      const fire=after<=10 && MGR.season0 && CAREER.career.day>=ccAddDays(MGR.season0, 30);
      const W={ru:[' ('+now+' → '+after+')', '. При 10 и ниже совет увольняет — после этой подписи тебя уволят'],
        fr:[' ('+now+' → '+after+')', '. À 10 ou moins le board te renvoie — après cette signature tu seras viré'],
        it:[' ('+now+' → '+after+')', '. A 10 o meno la dirigenza ti esonera — dopo questa firma sarai licenziato'],
        pt:[' ('+now+' → '+after+')', '. Com 10 ou menos a diretoria te demite — depois desta contratação você será demitido'],
        de:[' ('+now+' → '+after+')', '. Bei 10 oder weniger entlässt dich der Vorstand — nach dieser Verpflichtung bist du raus'],
        es:[' ('+now+' → '+after+')', '. Con 10 o menos la directiva te despide — tras este fichaje te despedirán']}[LANG]
        || [' ('+now+' → '+after+')', '. At 10 or less the board fires you — after this signing you will be fired'];
      return W[0]+(fire ? W[1] : ''); })();
  ccAsk(q, ()=>{
    MGR_BOARD_PASS=true;
    try{ retry(); } finally { MGR_BOARD_PASS=false; }
    mgrConfAdd(-pen);
    MGR.inbox=MGR.inbox||[];
    MGR.inbox.unshift({id:'bo'+CAREER.career.day+'_'+Date.now(), day:CAREER.career.day, kind:'info', done:'info',
      text:ru ? 'Совет недоволен: решение через голову бюджета. Доверие −'+pen : ({fr:()=>('Le board est mécontent : tu as dépassé le budget. Confiance −'+pen), it:()=>('La dirigenza è scontenta: hai superato il budget. Fiducia −'+pen), pt:()=>('A diretoria está insatisfeita: você estourou o orçamento. Confiança −'+pen), de:()=>('Der Vorstand ist unzufrieden: Du hast das Budget überschritten. Vertrauen −'+pen), es:()=>('La directiva está molesta: te pasaste del presupuesto. Confianza −'+pen)}[LANG]||(()=>('The board is unhappy: you went over the budget. Confidence −'+pen)))()});
    mgrSave(); try{ mgrSackCheck(); }catch(e){} mgrOpenHub();
  }, {yes:ru ? 'Подписать всё равно' : ({fr:()=>('Signer quand même'), it:()=>('Firma comunque'), pt:()=>('Contratar mesmo assim'), de:()=>('Trotzdem verpflichten'), es:()=>('Fichar de todos modos')}[LANG]||(()=>('Sign anyway')))(), no:ru ? 'Отмена' : ({fr:()=>('Annuler'), it:()=>('Annulla'), pt:()=>('Cancelar'), de:()=>('Abbrechen'), es:()=>('Cancelar')}[LANG]||(()=>('Cancel')))()});
  return false;
}
function mgrConfNight(row, clubGot){
  const id=mgrIdentity(), b=MGR.board||{};
  const best=Math.min(...row.teams.map(t=>t.place)), bad=row.teams.every(t=>t.place>(t.of||100)*0.5);
  let d=0;
  if(id==='results') d=best<=(b.place||25) ? 6 : bad ? -6 : 0;
  else if(id==='business') d=clubGot>0 ? 4 : bad ? -4 : -1;
  else { const grads=row.teams.reduce((s,t)=>s+Object.keys(t.kills||{}).filter(h=>(MGR.promoted||[]).some(x=>hKey(x)===hKey(h))).length, 0);
         d=grads ? 4 : bad ? -4 : 0; }
  d+=((MGR.club.rep||50)>=70 ? 1 : (MGR.club.rep||50)<=30 ? -1 : 0);
  /* ДОВЕРИЕ НЕ ТОЛЬКО МЕСТАМИ (Notion «fncsdraft 15.10», скрин 11: «как поднять доверие?» — «сейчас никак, ток
     плейсы, добавлю» — «ну тогда херня»). Поверх характера клуба, для всех: призовые в вечер +2 (у «бизнеса» они
     уже в его +4), победа +5, топ-3 +2; испытание сезона выполнено — +10 один раз. Оценка режима. */
  if(clubGot>0 && id!=='business') d+=2;
  d+=best===1 ? 5 : best<=3 ? 2 : 0;
  try{ const ch=mgrChallengeState(); if(ch && ch.done && MGR.challenge && !MGR.challenge.trust){ MGR.challenge.trust=true; d+=10; } }catch(e){}
  mgrConfAdd(d);
}
// Продажа за отступные — деньги клубу, совет это ценит: до +6 по сумме против оборота (16.10, тот же скрин 11).
function mgrConfSell(sum){ if(!(sum>0)) return; const turn=Math.max(20000, (MGR.club && MGR.club.turnover) || 100000); mgrConfAdd(Math.max(1, Math.min(6, Math.round(sum/turn*20)))); }
/* ОБОРОТ РАСТЁТ ОТ ПРИЗОВЫХ (скрин 11: «60к обороты — надо с этим что-то продумать»). Оборот считался один раз на
   старте (mgrClubBudget) и не знал, что клуб выигрывает: потолок зарплат стоял на месте весь сезон и дальше. Теперь
   половина призовых клуба идёт в годовой оборот, а потолок зарплат — не ниже половины оборота на 12 месяцев. */
const MGR_TURNOVER_PRIZE=0.5;
function mgrTurnoverGrow(clubGot){
  const c=MGR && MGR.club; if(!c || !(clubGot>0)) return;
  c.turnover=Math.round(((c.turnover||0)+clubGot*MGR_TURNOVER_PRIZE)/100)*100;
  c.wageCap=Math.max(c.wageCap||0, Math.round(c.turnover*0.5/12/100)*100);
}
function mgrConfHTML(){
  const T7=mgrT7(), c=mgrConf(), id=mgrIdentity();
  return '<div class="mg-conf"><span>'+T7.conf+' <b>'+c+'</b> · '+T7.id+': '+esc(T7['id'+id[0].toUpperCase()+id.slice(1)])+' — '+esc(T7['id'+id[0].toUpperCase()+id.slice(1)+'N'])+'</span><i style="width:'+c+'%" class="'+(c<30?'lo':c<60?'mid':'hi')+'"></i></div>'+
    '<small class="mg-conf-how">'+esc(({ru:'Поднимают: победа +5, топ-3 +2, призовые +2, продажа за отступные до +6, месяц в плюсе +2 (с зарплатами в потолке — до 80), испытание сезона +10. Роняют: подпись сверх бюджета, долг со второго месяца, провальные вечера. 10 и ниже — увольнение.',
      fr:'Montent : victoire +5, top 3 +2, gains +2, vente avec indemnité jusqu’à +6, mois positif +2 (salaires sous le plafond — jusqu’à 80), défi de saison +10. Baissent : signature hors budget, dette dès le 2e mois, soirées ratées. 10 ou moins — renvoi.',
      it:'Salgono: vittoria +5, top 3 +2, premi +2, cessione a titolo oneroso fino a +6, mese in attivo +2 (stipendi sotto il tetto — fino a 80), sfida di stagione +10. Scendono: firme fuori budget, debito dal 2º mese, serate negative. 10 o meno — esonero.',
      pt:'Sobem: vitória +5, top 3 +2, prêmios +2, venda com multa até +6, mês no azul +2 (salários no teto — até 80), desafio da temporada +10. Caem: contratação acima do orçamento, dívida a partir do 2º mês, noites ruins. 10 ou menos — demissão.',
      de:'Steigt: Sieg +5, Top 3 +2, Preisgeld +2, Verkauf mit Ablöse bis +6, Monat im Plus +2 (Gehälter im Rahmen — bis 80), Saisonaufgabe +10. Sinkt: Verpflichtung über Budget, Schulden ab dem 2. Monat, schwache Abende. 10 oder weniger — Entlassung.',
      es:'Suben: victoria +5, top 3 +2, premios +2, venta con traspaso hasta +6, mes en positivo +2 (sueldos bajo el tope — hasta 80), reto de temporada +10. Bajan: fichaje fuera de presupuesto, deuda desde el 2.º mes, noches malas. 10 o menos — despido.'}[LANG])
      || 'Goes up: win +5, top 3 +2, prize money +2, sale with a fee up to +6, month in profit +2 (wages under the cap — up to 80), season challenge +10. Goes down: signing over budget, debt from the 2nd month, bad nights. 10 or less — fired.')+'</small>';
}
// Проверка увольнения — после вечера и раз в месяц. Первые 30 дней совет терпит.
function mgrSackCheck(){
  if(mgrConf()>mgrDiff().sack || !MGR.season0 || CAREER.career.day<ccAddDays(MGR.season0, 30) || MGR.sackShown) return false;
  MGR.sackShown=true;
  const T7=mgrT7(), old=MGR.club.name;
  MGR.history=(MGR.history||[]).concat([{year:MGR.year, club:old, earned:(MGR.club.earned||0)-((MGR.board||{}).earned0||0), best:(MGR.board||{}).best, fired:true, mid:true}]);
  mgrSave();
  mgrModal('<h3>'+esc(T7.sacked(old))+'</h3><button class="hero-btn hero-btn-go" data-mg="go">'+T7.sackedBtn+'</button>').then(()=>{
    const hist=MGR.history, troph=MGR.trophies||[], y=MGR.year, day=CAREER.career.day, reg=MGR.region, diff=MGR.diff;
    const slotKey=MGR_LS_SLOT(mgrSlot());
    MGR=null; try{ localStorage.removeItem(slotKey); }catch(e){} mgrLeave();
    MGR_CARRY={history:hist, trophies:troph, day, diff};
    MGR_NEW_YEAR=y; MGR_NEW_REGION=reg; mgrOpenNew(y);
  });
  return true;
}
let MGR_CARRY=null;   // история, шкаф и день после увольнения — в новый клуб того же года

// ---- 3) Рынок менеджеров.
function mgrAgentPool(){ return (typeof CC_AGENTS!=='undefined' ? CC_AGENTS : []).map(a=>a.name).filter(Boolean); }
function mgrStyleOf(name){ const x=careerRng(ccHashStr('mgrst|'+name))(); return x<0.3 ? 'place' : x<0.7 ? 'bal' : 'aggr'; }
function mgrRivalsInit(){
  const pool=mgrAgentPool(); MGR.rivals={};
  let orgs=[]; try{ orgs=[...new Set((ccSceneRoster(MGR.region)||[]).map(c=>c.org).filter(o=>o && o!==MGR.club.name))]; }catch(e){}
  orgs.forEach((o,i)=>{ if(pool.length) MGR.rivals[o]=pool[(ccHashStr(o)+i)%pool.length]; });
}
function mgrRivalMonth(monthKey){
  const T7=mgrT7(), pool=mgrAgentPool(), rnd=careerRng(ccHashStr('mgrmk|'+MGR.club.name+'|'+monthKey));
  const clubs=Object.keys(MGR.rivals||{}); if(clubs.length<2 || rnd()>0.45) return;
  const c=clubs[Math.floor(rnd()*clubs.length)], m=MGR.rivals[c];
  MGR.inbox=MGR.inbox||[];
  if(rnd()<0.5){
    const used=new Set(Object.values(MGR.rivals)), free=pool.filter(n=>!used.has(n)), n=free.length ? free[Math.floor(rnd()*free.length)] : null;
    MGR.rivals[c]=n||m;
    MGR.inbox.unshift({id:'ms'+monthKey, day:CAREER.career.day, kind:'info', done:'info', text:T7.mgrSacked(m, c, n)});
  } else {
    const to=clubs[Math.floor(rnd()*clubs.length)]; if(to===c) return;
    const old=MGR.rivals[to]; MGR.rivals[to]=m; MGR.rivals[c]=old;
    MGR.inbox.unshift({id:'mp'+monthKey, day:CAREER.career.day, kind:'info', done:'info', text:T7.mgrPoached(m, to, c)});
  }
}
// Стиль менеджера — командам его клуба в твоём вечере.
function mgrRivalStyles(field){
  const mul={place:0.8, bal:1, aggr:1.25};
  field.forEach(t=>{ if(t.isClub) return; const org=(t.squad||[]).map(c=>mgrOrgOf(c)).find(Boolean); const m=org && (MGR.rivals||{})[org]; if(m) t._seekMul=mul[mgrStyleOf(m)]||1; });
}
// Тебя зовут: репутация от 65, доверие от 60, клуб сильнее твоего.
function mgrJobMonth(monthKey){
  if(((MGR.club.rep||50)<65 && mgrMeRep()<60) || mgrConf()<60) return;
  const rnd=careerRng(ccHashStr('mgrjob|'+MGR.club.name+'|'+monthKey)); if(rnd()>0.3) return;
  let list=[]; try{ list=mgrClubsFor(mgrDataYear(), MGR.region).filter(c=>!c.small && c.name!==MGR.club.name && c.avg>(MGR.club.avg||70) && c.n>=4); }catch(e){}
  if(!list.length) return;
  const c=list[Math.floor(rnd()*Math.min(4, list.length))];
  MGR.inbox.unshift({id:'j'+monthKey, day:CAREER.career.day, kind:'job', club:c.name, avg:c.avg, text:mgrT7().jobOffer(c.name, c.avg)});
}
function mgrSwitchClub(name){
  let c=null; try{ c=mgrClubsFor(mgrDataYear(), MGR.region).find(x=>x.name===name); }catch(e){}
  if(!c) return;
  const old=MGR.club;
  MGR.history=(MGR.history||[]).concat([{year:MGR.year, club:old.name, earned:(old.earned||0)-((MGR.board||{}).earned0||0), best:(MGR.board||{}).best, fired:false, left:true}]);
  MGR.club={name:c.name, avg:c.avg, cash:Math.round(20000+Math.max(0, c.avg-70)*4000), earned:0, paidMonth:CAREER.career.day.slice(0, 7), rep:old.rep};
  MGR.teams=[]; MGR.bench=[]; MGR.academy=[]; MGR.morale={}; MGR.dev={}; MGR.chem={}; MGR.promises=[]; MGR.challenge=null; MGR.sackShown=false; MGR.deal=null; MGR.fac={}; MGR.saleList={};
  mgrBuildTeams(c.players);
  MGR.contracts={}; mgrAll().forEach(h=>mgrContract(h));
  { const b=mgrClubBudget(c.name, mgrWageBill(), c.avg);
    Object.assign(MGR.club, {turnover:b.turnover, transfer:b.transfer, wageCap:b.wageCap, cash:Math.max(MGR.club.cash, b.transfer)}); }
  mgrDiffCash();
  mgrBoardInit(); mgrRivalsInit();
  mgrToast(mgrT7().moved(c.name));
}
// ---- 5) События.
const MGR_EV_P={off:0, rare:0.08, norm:0.15, often:0.3};
function mgrEvFreq(){ return MGR.evFreq||'norm'; }
function mgrEventWeek(d){
  const p=MGR_EV_P[mgrEvFreq()]||0; if(!p) return;
  const rnd=careerRng(ccHashStr('mgrev|'+MGR.club.name+'|'+d));
  if(rnd()>p) return;
  const T7=mgrT7(), all=mgrAll(); if(!all.length) return;
  const pick=()=>all[Math.floor(rnd()*all.length)];
  const kinds=['sick', 'sponsor', 'tweet', 'custom', 'feud', 'leak', 'pc'];
  const k=kinds[Math.floor(rnd()*kinds.length)];
  if((MGR.inbox||[]).some(x=>x.kind==='event' && x.ev===k && !x.done)) return;   // такое же письмо ещё без ответа — второе не шлём
  // Без своих спонсоров ставка была $0 («Энергетик предлагает $0», 8.10): база — не меньше 4% оборота клуба (оценка режима).
  const spBase=Math.max(mgrSponsor(), Math.round(((MGR.club && MGR.club.turnover) || 100000)*0.04));
  const m={id:'e'+d, day:d, kind:'event', ev:k};
  if(k==='sick'){ m.h=pick(); m.text=T7.eSick(m.h); m.a=T7.eSickA; m.b=T7.eSickB; }
  else if(k==='sponsor'){ m.sum=Math.max(500, Math.round(spBase*0.6/100)*100); m.text=T7.eSponsor(mgrMoney(m.sum)); m.a=T7.eSponsorA; m.b=T7.eSponsorB; }
  else if(k==='tweet'){ m.h=pick(); m.text=T7.eTweet(m.h); m.a=T7.eTweetA; m.b=T7.eTweetB; }
  else if(k==='custom'){ m.sum=Math.max(300, Math.round(spBase*0.3/100)*100); m.text=T7.eCustom; m.a=T7.eCustomA; m.b=T7.eCustomB; }
  else if(k==='feud'){ const t=MGR.teams.find(t=>t.cards.length>=2); if(!t) return; m.h=t.cards[0]; m.h2=t.cards[1]; m.text=T7.eFeud(m.h, m.h2); m.a=T7.eFeudA; m.b=T7.eFeudB; }
  else if(k==='leak'){ m.h=pick(); const cl=Object.keys(MGR.rivals||{}); m.club=cl.length ? cl[Math.floor(rnd()*cl.length)] : '-'; m.text=T7.eLeak(m.h, m.club); m.a=T7.eLeakA; m.b=T7.eLeakB; }
  else { m.h=pick(); m.text=T7.ePc(m.h); m.a=T7.ePcA; m.b=T7.ePcB; }
  MGR.inbox.unshift(m);
}
function mgrEventDo(m, ok){
  if(m.saga) return mgrSagaDo(m, ok);
  const c=MGR.club; c.rep=(c.rep!=null ? c.rep : 50);
  const rep=d=>{ c.rep=Math.max(0, Math.min(100, c.rep+d)); };
  const mod=(h, d)=>{ MGR.nightMod=MGR.nightMod||{}; MGR.nightMod[hKey(h)]=(MGR.nightMod[hKey(h)]||0)+d; };
  if(m.ev==='sick'){ if(ok) mod(m.h, -2); else { mgrMoraleAdd(m.h, 1); mod(m.h, -1); } }
  else if(m.ev==='sponsor'){ if(ok){ c.cash+=m.sum; rep(-3); } else rep(2); }
  else if(m.ev==='tweet'){ if(ok){ mgrMoraleAdd(m.h, -1); rep(2); } else { mgrMoraleAdd(m.h, 1); rep(-3); } }
  else if(m.ev==='custom'){ if(ok){ c.cash+=m.sum; rep(2); MGR.fatigue=Math.min(100, mgrFatigue()+8); } }
  else if(m.ev==='feud'){ const k=mgrPairKey(m.h, m.h2); MGR.chem=MGR.chem||{}; MGR.chem[k]=Math.max(0, (MGR.chem[k]||0)-(ok ? 2 : 5)); if(!ok){ mgrMoraleAdd(m.h, -1); mgrMoraleAdd(m.h2, -1); } }
  else if(m.ev==='leak'){ if(ok){ mgrMoraleAdd(m.h, 1); rep(1); } else mgrMoraleAdd(m.h, -1); }
  else if(m.ev==='proam'){ mgrProAmAnswer(m, ok); }
  else if(m.ev==='pc'){ if(ok){ if(c.cash<1500){ mgrToast(mgrT2().noMoney); return false; } c.cash-=1500; mgrMoraleAdd(m.h, 1); } else mod(m.h, -2); }
  return true;
}
function mgrEvFreqHTML(){
  const T7=mgrT7(), f=mgrEvFreq();
  return '<div class="mg-mrow mg-evf"><small>'+T7.ev+'</small><div class="mg-seg">'+[['off',T7.evOff],['rare',T7.evRare],['norm',T7.evNorm],['often',T7.evOften]].map(([k,l])=>'<button class="'+(f===k?'on':'')+'" onclick="MGR.evFreq=\''+k+'\';mgrSave();mgrOpenHub()">'+l+'</button>').join('')+'</div></div>';
}
function mgrRivalsHTML(){
  const T7=mgrT7(), r=MGR.rivals||{}, ks=Object.keys(r).slice(0, 16); if(!ks.length) return '';
  const st={place:T7.stPlace, bal:T7.stBal, aggr:T7.stAggr};
  return '<h3 class="mg-sub">'+T7.rivals+'</h3><ul class="mg-list">'+ks.map(c=>'<li><span>'+esc(c)+'</span>'+esc(r[c])+' · '+esc(st[mgrStyleOf(r[c])])+'</li>').join('')+'</ul>';
}
function mgrTrophiesHTML(){
  const t=MGR.trophies||[]; if(!t.length) return '';
  return '<h3 class="mg-sub">'+mgrT7().trophies+'</h3><ul class="mg-list">'+t.map(x=>'<li><span>'+x.year+'</span>🏆 '+esc(x.name)+' · '+esc(x.club)+'</li>').join('')+'</ul>';
}

/* ---- Этап 11: мир живёт сам, спонсор на выбор, инфраструктура (2.10, «чего ещё не хватает» → 1-2-3) ----
   1) Чужие клубы покупают в окна: свободных агентов и сильных игроков у клубов послабее. Переход живёт в
      MGR.moves (ник → клуб или null = свободен) поверх карточки года — его видят рынок, отступные, переговоры,
      стиль соперников и выбор клуба. Своих игроков клубы забирают по-прежнему только через почту и отступные.
   2) Спонсор на сезон из трёх: надёжный (×1.0), бонусный (×0.7 + за победу и топ-3), рискованный (×1.4, цель —
      топ-10 в гранд-финале FNCS; не вышло — возврат 30% полученного и репутация −10).
   3) Инфраструктура: геймхаус (рост +10%/ур., усталость −2/нед./ур.), дата-отдел (+0.3 силы/ур.),
      буткемп-программа (+1 сила в финалах FNCS). Разовая покупка + содержание в месяц.
   Числа — оценки режима, не замер. */
function mgrT8(){
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  return ru ? {
    tr:(h,to,from)=>'Трансфер: '+h+' → '+to+(from ? ' (из '+from+')' : ' (свободный агент)'),
    sp:'Спонсор сезона', spPick:'Выбери спонсора на сезон', spSafe:'Надёжный', spBonus:'Бонусный', spRisk:'Рискованный',
    spSafeN:s=>s+' в месяц, без условий', spBonusN:(s,w,t)=>s+' в месяц + '+w+' за победу, '+t+' за топ-3', spRiskN:s=>s+' в месяц, цель — топ-10 в гранд-финале FNCS; не вышло — вернуть 30%',
    spNow:(n,t)=>'Спонсор: '+n+' — '+t, spBonusPaid:(s,e)=>'Бонус спонсора '+s+' за '+e, spRiskOk:'Цель спонсора выполнена', spRiskFail:s=>'Цель спонсора провалена: возврат '+s+', репутация −10',
    fac:'Инфраструктура', fHouse:'Геймхаус', fLab:'Дата-отдел', fBoot:'Буткемп-программа',
    fHouseN:'рост +10% и усталость −2 в неделю за уровень', fLabN:'+0.3 силы на каждом вечере за уровень', fBootN:'+1 сила в финалах FNCS',
    lvl:l=>'ур. '+l, buy:(s,u)=>'Построить '+s+' (+'+u+'/мес)', maxed:'максимум', upkeep:'содержание'
  } : ({fr:()=>({
    tr:(h,to,from)=>'Transfert : '+h+' → '+to+(from ? ' (depuis '+from+')' : ' (agent libre)'),
    sp:'Sponsor de la saison', spPick:'Choisis un sponsor pour la saison', spSafe:'Sûr', spBonus:'Bonus', spRisk:'Risqué',
    spSafeN:s=>s+' par mois, sans conditions', spBonusN:(s,w,t)=>s+' par mois + '+w+' par victoire, '+t+' par top 3', spRiskN:s=>s+' par mois, objectif — top 10 dans une grande finale FNCS ; si raté — rembourser 30 %',
    spNow:(n,t)=>'Sponsor : '+n+' — '+t, spBonusPaid:(s,e)=>'Bonus du sponsor '+s+' pour '+e, spRiskOk:'Objectif du sponsor atteint', spRiskFail:s=>'Objectif du sponsor raté : rembourser '+s+', réputation −10',
    fac:'Installations', fHouse:'Gaming house', fLab:'Département data', fBoot:'Programme de bootcamp',
    fHouseN:'croissance +10 % et fatigue −2 par semaine par niveau', fLabN:'+0,3 power chaque nuit par niveau', fBootN:'+1 power en finales FNCS',
    lvl:l=>'niv. '+l, buy:(s,u)=>'Construire '+s+' (+'+u+'/mois)', maxed:'max', upkeep:'entretien'
  }), it:()=>({
    tr:(h,to,from)=>'Trasferimento: '+h+' → '+to+(from ? ' (da '+from+')' : ' (svincolato)'),
    sp:'Sponsor stagionale', spPick:'Scegli uno sponsor per la stagione', spSafe:'Sicuro', spBonus:'Bonus', spRisk:'Rischioso',
    spSafeN:s=>s+' al mese, senza condizioni', spBonusN:(s,w,t)=>s+' al mese + '+w+' a vittoria, '+t+' a top 3', spRiskN:s=>s+' al mese, obiettivo — top 10 in una finale FNCS; se lo manchi — restituisci il 30%',
    spNow:(n,t)=>'Sponsor: '+n+' — '+t, spBonusPaid:(s,e)=>'Bonus sponsor '+s+' per '+e, spRiskOk:'Obiettivo dello sponsor raggiunto', spRiskFail:s=>'Obiettivo dello sponsor mancato: restituisci '+s+', reputazione −10',
    fac:'Strutture', fHouse:'Gaming house', fLab:'Reparto dati', fBoot:'Programma di bootcamp',
    fHouseN:'crescita +10% e fatica −2 a settimana per livello', fLabN:'+0,3 power ogni notte per livello', fBootN:'+1 power nelle finali FNCS',
    lvl:l=>'liv. '+l, buy:(s,u)=>'Costruisci '+s+' (+'+u+'/mese)', maxed:'al massimo', upkeep:'manutenzione'
  }), pt:()=>({
    tr:(h,to,from)=>'Transferência: '+h+' → '+to+(from ? ' (de '+from+')' : ' (agente livre)'),
    sp:'Patrocinador da temporada', spPick:'Escolha um patrocinador para a temporada', spSafe:'Seguro', spBonus:'Bônus', spRisk:'Arriscado',
    spSafeN:s=>s+' por mês, sem condições', spBonusN:(s,w,t)=>s+' por mês + '+w+' por vitória, '+t+' por top 3', spRiskN:s=>s+' por mês, meta — top 10 em uma grande final da FNCS; se falhar — devolver 30%',
    spNow:(n,t)=>'Patrocinador: '+n+' — '+t, spBonusPaid:(s,e)=>'Bônus do patrocinador '+s+' por '+e, spRiskOk:'Meta do patrocinador cumprida', spRiskFail:s=>'Meta do patrocinador falhou: devolver '+s+', reputação −10',
    fac:'Instalações', fHouse:'Gaming house', fLab:'Departamento de dados', fBoot:'Programa de bootcamp',
    fHouseN:'crescimento +10% e cansaço −2 por semana por nível', fLabN:'+0,3 de power toda noite por nível', fBootN:'+1 de power nas finais da FNCS',
    lvl:l=>'nív. '+l, buy:(s,u)=>'Construir '+s+' (+'+u+'/mês)', maxed:'no máximo', upkeep:'manutenção'
  }), de:()=>({
    tr:(h,to,from)=>'Transfer: '+h+' → '+to+(from ? ' (von '+from+')' : ' (vereinslos)'),
    sp:'Saison-Sponsor', spPick:'Wähle einen Sponsor für die Saison', spSafe:'Sicher', spBonus:'Bonus', spRisk:'Riskant',
    spSafeN:s=>s+' im Monat, ohne Bedingungen', spBonusN:(s,w,t)=>s+' im Monat + '+w+' pro Sieg, '+t+' pro Top 3', spRiskN:s=>s+' im Monat, Ziel — Top 10 in einem FNCS-Grand-Final; verfehlt — 30 % zurückzahlen',
    spNow:(n,t)=>'Sponsor: '+n+' — '+t, spBonusPaid:(s,e)=>'Sponsor-Bonus '+s+' für '+e, spRiskOk:'Sponsor-Ziel erreicht', spRiskFail:s=>'Sponsor-Ziel verfehlt: '+s+' zurückzahlen, Ruf −10',
    fac:'Einrichtungen', fHouse:'Gaming House', fLab:'Datenabteilung', fBoot:'Bootcamp-Programm',
    fHouseN:'Wachstum +10 % und Müdigkeit −2 pro Woche je Stufe', fLabN:'+0,3 Power jede Nacht je Stufe', fBootN:'+1 Power in FNCS-Finals',
    lvl:l=>'Stufe '+l, buy:(s,u)=>s+' bauen (+'+u+'/Monat)', maxed:'maximal', upkeep:'Unterhalt'
  }), es:()=>({
    tr:(h,to,from)=>'Traspaso: '+h+' → '+to+(from ? ' (desde '+from+')' : ' (agente libre)'),
    sp:'Patrocinador de la temporada', spPick:'Elige un patrocinador para la temporada', spSafe:'Seguro', spBonus:'Bonus', spRisk:'Arriesgado',
    spSafeN:s=>s+' al mes, sin condiciones', spBonusN:(s,w,t)=>s+' al mes + '+w+' por victoria, '+t+' por top 3', spRiskN:s=>s+' al mes, objetivo — top 10 en una gran final de FNCS; si fallas — devuelves el 30%',
    spNow:(n,t)=>'Patrocinador: '+n+' — '+t, spBonusPaid:(s,e)=>'Bonus del patrocinador '+s+' por '+e, spRiskOk:'Objetivo del patrocinador cumplido', spRiskFail:s=>'Objetivo del patrocinador fallado: devuelves '+s+', reputación −10',
    fac:'Instalaciones', fHouse:'Gaming house', fLab:'Departamento de datos', fBoot:'Programa de bootcamp',
    fHouseN:'crecimiento +10% y cansancio −2 por semana por nivel', fLabN:'+0,3 de power cada noche por nivel', fBootN:'+1 de power en las finales de FNCS',
    lvl:l=>'nv. '+l, buy:(s,u)=>'Construir '+s+' (+'+u+'/mes)', maxed:'al máximo', upkeep:'mantenimiento'
  })}[LANG]||(()=>({
    tr:(h,to,from)=>'Transfer: '+h+' → '+to+(from ? ' (from '+from+')' : ' (free agent)'),
    sp:'Season sponsor', spPick:'Pick a sponsor for the season', spSafe:'Safe', spBonus:'Bonus', spRisk:'Risky',
    spSafeN:s=>s+' a month, no strings', spBonusN:(s,w,t)=>s+' a month + '+w+' per win, '+t+' per top 3', spRiskN:s=>s+' a month, target — top 10 in an FNCS grand final; miss it — pay back 30%',
    spNow:(n,t)=>'Sponsor: '+n+' — '+t, spBonusPaid:(s,e)=>'Sponsor bonus '+s+' for '+e, spRiskOk:'Sponsor target met', spRiskFail:s=>'Sponsor target missed: pay back '+s+', reputation −10',
    fac:'Facilities', fHouse:'Gaming house', fLab:'Data department', fBoot:'Bootcamp programme',
    fHouseN:'growth +10% and fatigue −2 a week per level', fLabN:'+0.3 power every night per level', fBootN:'+1 power in FNCS finals',
    lvl:l=>'lvl '+l, buy:(s,u)=>'Build '+s+' (+'+u+'/mo)', maxed:'maxed', upkeep:'upkeep'
  })))();
}
// ---- 1) Переходы.
function mgrOrgOf(c){
  if(!c) return null;
  const m=(typeof MGR!=='undefined' && MGR && MGR.moves) || null, k=hKey(c);
  if(m && Object.prototype.hasOwnProperty.call(m, k)) return m[k];
  return c.org||null;
}
/* НАСТОЯЩИЕ КЛУБЫ ПО ДАТЕ. Клуб игрока на дату = клуб с его последней карточки года не позже этой даты
   (карточки идут с турниров, клуб на них тот, за который он тогда играл). Карточек до даты нет: клуб с первой
   карточки года. Так выбор сезона на старте даёт составы того сезона, а по ходу года игроки уходят туда, куда
   ушли в жизни (mgrRealMovesWeek). */
const MGR_REAL_IDX={};
function mgrRealIdx(year, region){
  const key=year+'|'+region;
  if(MGR_REAL_IDX[key]) return MGR_REAL_IDX[key];
  const idx=new Map();
  PLAYERS.forEach(p=>{
    if(!p || (p.region||'')!==region || ccCardYear(p)!==year) return;
    const day=ccCardDay(p); if(!day) return;
    const k=hKey(p); if(!idx.has(k)) idx.set(k, []);
    idx.get(k).push({day:day, org:p.org||null});
  });
  idx.forEach(a=>a.sort((x,y)=>x.day-y.day));
  return (MGR_REAL_IDX[key]=idx);
}
function mgrIsoNum(iso){ return +String(iso||'').replace(/-/g, '')||0; }
// undefined: про этого игрока в этом году данных нет (клуб не трогаем).
function mgrRealOrgAt(idx, k, iso){
  const a=idx.get(k); if(!a || !a.length) return undefined;
  const n=mgrIsoNum(iso); let o=a[0].org;
  for(const x of a){ if(x.day<=n) o=x.org; else break; }
  return o;
}
/* Трансферы как в жизни, но не обязательно: на неделе, когда в данных у игрока сменился клуб, он переходит
   с вероятностью MGR_REAL_MOVE_P (сид по нику и году, у всех одинаково). Твоих игроков это не касается: их
   держит контракт. Уже перешедший по ходу игры (ИИ-трансфер, твоя продажа) живёт своей историей. */
const MGR_REAL_MOVE_P=0.8;
function mgrRealMovesWeek(d){
  if(!MGR || MGR.year>MGR_LAST_DATA_YEAR) return;
  const idx=mgrRealIdx(mgrDataYear(), MGR.region), prev=ccAddDays(d, -7);
  const own=new Set(mgrOwned().map(hKey));
  MGR.moves=MGR.moves||{}; MGR.realSkip=MGR.realSkip||{}; MGR.inbox=MGR.inbox||[];
  let scene=[]; try{ scene=ccSceneRoster(MGR.region)||[]; }catch(e){}
  let told=0;
  scene.forEach(c=>{
    const k=hKey(c); if(!c || own.has(k)) return;
    const was=mgrRealOrgAt(idx, k, prev), now=mgrRealOrgAt(idx, k, d);
    if(was===undefined || now===undefined || was===now) return;
    if(mgrOrgOf(c)!==was) return;   // по ходу игры уже ушёл в другое место
    if(MGR.realSkip[k+'|'+now]) return;
    const rnd=careerRng(ccHashStr('mgrreal|'+k+'|'+now+'|'+MGR.year));
    if(rnd()>MGR_REAL_MOVE_P){ MGR.realSkip[k+'|'+now]=1; return; }
    MGR.moves[k]=now;
    if(told++<6) MGR.inbox.unshift({id:'rt'+d+k, day:d, kind:'info', done:'info', text:mgrT8().tr(c.handle, now||'F/A', was)});
    try{ mgrWorldPost('transfer', {h:c.handle, to:now||'', from:was||''}); }catch(e){}
  });
}
// Клубы на дату старта: в MGR.moves записывается, где каждый был в тот день (кроме своих).
function mgrRealSeed(iso){
  if(!MGR || MGR.year>MGR_LAST_DATA_YEAR) return;
  const idx=mgrRealIdx(mgrDataYear(), MGR.region), own=new Set(mgrOwned().map(hKey));
  MGR.moves=MGR.moves||{};
  let scene=[]; try{ scene=ccSceneRoster(MGR.region)||[]; }catch(e){}
  scene.forEach(c=>{ const k=hKey(c); if(!c || own.has(k)) return;
    const o=mgrRealOrgAt(idx, k, iso); if(o!==undefined && o!==(c.org||null)) MGR.moves[k]=o; });
}
function mgrAiTransfersWeek(d){
  const rnd=careerRng(ccHashStr('mgrai|'+MGR.region+'|'+d));
  if(rnd()>0.12) return;   // круглый год, но реже: за сезон столько же, сколько было в два окна
  let scene=[]; try{ scene=ccSceneRoster(MGR.region)||[]; }catch(e){}
  const own=new Set(mgrOwned().map(hKey));
  const ovr=c=>ccCardOvr(c)||0;
  // Сила клуба — средний топ-4 его нынешних игроков.
  const by={}; scene.forEach(c=>{ const o=mgrOrgOf(c); if(o && o!==MGR.club.name && !own.has(hKey(c))) (by[o]=by[o]||[]).push(c); });
  const orgs=Object.keys(by).map(o=>({o, avg:by[o].map(ovr).sort((a,b)=>b-a).slice(0, 4).reduce((s,v,_,a)=>s+v/a.length, 0)})).sort((a,b)=>b.avg-a.avg);
  if(orgs.length<2) return;
  const buyer=orgs[Math.floor(rnd()*Math.min(10, orgs.length))];
  // Кого: свободный агент или игрок клуба послабее, близкий к уровню покупателя.
  const cand=scene.filter(c=>c && !own.has(hKey(c)) && mgrOrgOf(c)!==buyer.o && Math.abs(ovr(c)-buyer.avg)<=6 &&
    (!mgrOrgOf(c) || ((orgs.find(x=>x.o===mgrOrgOf(c))||{avg:99}).avg<buyer.avg)));
  if(!cand.length) return;
  const p=cand[Math.floor(rnd()*cand.length)], from=mgrOrgOf(p);
  MGR.moves=MGR.moves||{}; MGR.moves[hKey(p)]=buyer.o;
  MGR.inbox=MGR.inbox||[];
  MGR.inbox.unshift({id:'t'+d+hKey(p), day:d, kind:'info', done:'info', text:mgrT8().tr(p.handle, buyer.o, from)});
  try{ mgrWorldPost('transfer', {h:p.handle, to:buyer.o, from:from||''}); }catch(e){}
}
// ---- 2) Спонсор.
const MGR_SP_NAMES={safe:'Pixel Gear', bonus:'VoltRush', risk:'NovaBet'};   // выдуманные бренды
function mgrDealMul(){ const d=MGR.deal; return !d ? 1 : d.id==='bonus' ? 0.7 : d.id==='risk' ? 1.4 : 1; }
function mgrBonusSums(){ const b=mgrSponsorBase(); return {win:Math.round(b*0.5/100)*100, top3:Math.round(b*0.2/100)*100}; }
function mgrDealPick(id){
  MGR.deal={id, name:MGR_SP_NAMES[id], paid:0, year:MGR.year};
  mgrSave(); mgrOpenHub();
}
/* ВКЛАДКА «СПОНСОРЫ» (его слово 8.10: «спонсоры вкладка тоже должна быть, это самое основное — заработок организации»).
   Было подвкладкой «Клуба». Теперь отдельно и на первом плане: сколько клуб получает и тратит в месяц (спонсор, зарплаты,
   штаб, база, криэйторы, итог), из чего складывается сумма спонсора (уровень клуба, репутация, аудитория, SMM, сделка)
   и сам контракт — выбор сделки или текущая с бонусами. */
function mgrSponsorsTabHTML(){
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  const T=ru ? {money:'Деньги клуба в месяц', sp:'Спонсоры', wages:'Зарплаты игроков', staff:'Штаб', base:'База', cr:'Криэйторы', net:'Итог в месяц',
                 why:'Из чего сумма спонсора', lvl:'Уровень клуба', rep:'Репутация', fans:'Аудитория (подписчики X)', smm:'SMM в штабе', deal:'Условия сделки', deal0:'Контракт'}
             : ({fr:()=>({money:'Argent du club par mois', sp:'Sponsors', wages:'Salaires des joueurs', staff:'Staff', base:'Installations', cr:'Créateurs', net:'Net par mois',
                 why:'D’où vient l’argent des sponsors', lvl:'Niveau du club', rep:'Réputation', fans:'Audience (abonnés X)', smm:'SMM dans le staff', deal:'Conditions du contrat', deal0:'Contrat'}), it:()=>({money:'Soldi del club al mese', sp:'Sponsor', wages:'Stipendi dei giocatori', staff:'Staff', base:'Strutture', cr:'Creator', net:'Netto al mese',
                 why:'Da cosa derivano i soldi dello sponsor', lvl:'Livello del club', rep:'Reputazione', fans:'Pubblico (follower su X)', smm:'SMM nello staff', deal:'Termini dell’accordo', deal0:'Contratto'}), pt:()=>({money:'Dinheiro do clube por mês', sp:'Patrocinadores', wages:'Salários dos jogadores', staff:'Staff', base:'Instalações', cr:'Criadores', net:'Líquido por mês',
                 why:'De onde vem o dinheiro do patrocinador', lvl:'Nível do clube', rep:'Reputação', fans:'Audiência (seguidores no X)', smm:'SMM no staff', deal:'Termos do acordo', deal0:'Contrato'}), de:()=>({money:'Klubgeld pro Monat', sp:'Sponsoren', wages:'Spielergehälter', staff:'Staff', base:'Einrichtungen', cr:'Creator', net:'Netto pro Monat',
                 why:'Woraus sich das Sponsorengeld zusammensetzt', lvl:'Klubstufe', rep:'Ruf', fans:'Reichweite (X-Follower)', smm:'SMM im Staff', deal:'Vertragsbedingungen', deal0:'Vertrag'}), es:()=>({money:'Dinero del club por mes', sp:'Patrocinadores', wages:'Salarios de los jugadores', staff:'Staff', base:'Instalaciones', cr:'Creadores', net:'Neto por mes',
                 why:'De qué se compone el dinero del patrocinador', lvl:'Nivel del club', rep:'Reputación', fans:'Audiencia (seguidores en X)', smm:'SMM en el staff', deal:'Términos del acuerdo', deal0:'Contrato'})}[LANG]||(()=>({money:'Club money per month', sp:'Sponsors', wages:'Player wages', staff:'Staff', base:'Facilities', cr:'Creators', net:'Net per month',
                 why:'What the sponsor money is made of', lvl:'Club level', rep:'Reputation', fans:'Audience (X followers)', smm:'SMM on staff', deal:'Deal terms', deal0:'Contract'})))();
  const row=(k,v,cls)=>'<div class="mgn-row"><em>'+esc(k)+'</em><b'+(cls ? ' class="'+cls+'"' : '')+'>'+v+'</b></div>';
  const sp=mgrSponsor(), w=mgrWageBill(), st=mgrStaffWage()||0, fac=(mgrFacUpkeep()||0), crn=(typeof mgrCreatorNet==='function' ? mgrCreatorNet() : 0), net=mgrNetMonth();
  const money='<div class="ch-tile"><h4>'+esc(T.money)+'</h4>'+
    row(MGR_BUDGET_T[LANG]||MGR_BUDGET_T.en, '+'+mgrMoney(mgrBudgetMonth()), 'up')+row(T.sp, '+'+mgrMoney(sp), 'up')+row(T.wages, '−'+mgrMoney(w), 'dn')+row(T.staff, st ? '−'+mgrMoney(st) : mgrMoney(0), st ? 'dn' : '')+
    (fac ? row(T.base, '−'+mgrMoney(fac), 'dn') : '')+(crn ? row(T.cr, (crn<0 ? '−' : '+')+mgrMoney(Math.abs(crn)), crn<0 ? 'dn' : 'up') : '')+
    row(T.net, (net<0 ? '−' : '+')+mgrMoney(Math.abs(net)), net<0 ? 'dn' : 'up')+'</div>';
  const fans=typeof mgrFans==='function' ? mgrFans() : 0;
  const why='<div class="ch-tile"><h4>'+esc(T.why)+'</h4>'+
    row(T.lvl, String(MGR.club.avg||'-'))+row(T.rep, String(MGR.club.rep!=null ? MGR.club.rep : 50))+
    row(T.fans, (MGR.club.fansEst ? '≈' : '')+ccFollowers(fans)+(typeof mgrFansMul==='function' ? ' · ×'+mgrFansMul().toFixed(2) : ''))+
    row(T.smm, mgrStaff('smm') ? '+'+(8*mgrStaff('smm'))+'%' : '-')+
    row(T.deal, '×'+(typeof mgrDealMul==='function' ? mgrDealMul().toFixed(2) : '1.00'))+'</div>';
  const legacy=(MGR.deal && MGR.deal.year===MGR.year) ? '<div class="ch-tile"><h4>'+esc(T.deal0)+'</h4>'+mgrDealHTML()+'</div>' : '';
  return '<div class="mgk-body mg-sp-tab">'+mgrSponsorsBrandsHTML()+'<div class="mg-sp-top">'+money+why+'</div>'+legacy+'</div>';
}
function mgrDealHTML(){
  const T8=mgrT8(), base=mgrSponsorBase(), bs=mgrBonusSums();
  if(MGR.deal && MGR.deal.year===MGR.year){
    const n={safe:T8.spSafe, bonus:T8.spBonus, risk:T8.spRisk}[MGR.deal.id];
    return '<div class="mg-board"><small>'+esc(T8.spNow(MGR.deal.name, n))+' · '+mgrMoney(mgrSponsor())+' '+mgrT().month+'</small></div>';
  }
  const opt=[['safe', T8.spSafe, T8.spSafeN(mgrMoney(Math.round(base/100)*100))],
             ['bonus', T8.spBonus, T8.spBonusN(mgrMoney(Math.round(base*0.7/100)*100), mgrMoney(bs.win), mgrMoney(bs.top3))],
             ['risk', T8.spRisk, T8.spRiskN(mgrMoney(Math.round(base*1.4/100)*100))]];
  return '<h3 class="mg-sub">'+T8.spPick+'</h3><div class="mg-train">'+opt.map(([k,l,nn])=>'<button class="mg-trb" onclick="mgrDealPick(\''+k+'\')"><b>'+esc(MGR_SP_NAMES[k])+' · '+esc(l)+'</b><small>'+esc(nn)+'</small></button>').join('')+'</div>';
}
function mgrDealNight(ev, row){
  const d=MGR.deal; if(!d || d.id!=='bonus' || d.year!==MGR.year) return;
  const bs=mgrBonusSums(), best=Math.min(...row.teams.map(t=>t.place));
  const sum=best===1 ? bs.win : best<=3 ? bs.top3 : 0;
  if(!sum) return;
  MGR.club.cash+=sum; d.paid+=sum;
  MGR.inbox.unshift({id:'sb'+ev.day+ev.id, day:ev.day, kind:'info', done:'info', text:mgrT8().spBonusPaid(mgrMoney(sum), ev.name)});
}
// Конец сезона: цель рискованного спонсора.
function mgrDealSeasonEnd(){
  const d=MGR.deal; if(!d || d.id!=='risk' || d.year!==MGR.year || d.closed) return '';
  d.closed=true;
  const ok=mgrNights().some(r=>r.fncs && r.teams.some(t=>t.stage===mgrT2().fncsF && t.place<=10));
  if(ok) return mgrT8().spRiskOk;
  const back=Math.round((d.paid||0)*0.3/100)*100;
  MGR.club.cash-=back; MGR.club.rep=Math.max(0, (MGR.club.rep||50)-10);
  return mgrT8().spRiskFail(mgrMoney(back));
}
// ---- 3) Инфраструктура.
const MGR_FAC={
  house:{max:3, cost:[0, 15000, 40000, 90000], up:[0, 1000, 2500, 5000]},
  lab:{max:2, cost:[0, 10000, 30000], up:[0, 800, 2000]},
  boot:{max:1, cost:[0, 20000], up:[0, 1500]},
};
function mgrFac(k){ return ((MGR.fac||{})[k])||0; }
function mgrFacUpkeep(){ return Object.keys(MGR_FAC).reduce((s,k)=>s+MGR_FAC[k].up[mgrFac(k)], 0); }
function mgrFacBuy(k){
  const f=MGR_FAC[k], l=mgrFac(k); if(!f || l>=f.max) return;
  const cost=f.cost[l+1]; if(MGR.club.cash<cost){ mgrToast(mgrT2().noMoney); return; }
  MGR.club.cash-=cost; MGR.fac=MGR.fac||{}; MGR.fac[k]=l+1;
  mgrSave(); mgrOpenHub();
}
function mgrFacHTML(){
  const T8=mgrT8();
  const rows=[['house', T8.fHouse, T8.fHouseN], ['lab', T8.fLab, T8.fLabN], ['boot', T8.fBoot, T8.fBootN]];
  return '<h3 class="mg-sub">'+T8.fac+(mgrFacUpkeep() ? ' <small class="mg-hint">'+T8.upkeep+' '+mgrMoney(mgrFacUpkeep())+' '+mgrT().month+'</small>' : '')+'</h3><div class="mg-clubs">'+rows.map(([k,l,nn])=>{
    const f=MGR_FAC[k], lv=mgrFac(k);
    return '<div class="mg-staff"><b>'+l+' · '+T8.lvl(lv)+'/'+f.max+'</b><small>'+nn+'</small><div class="mg-seg">'+
      (lv<f.max ? '<button onclick="mgrFacBuy(\''+k+'\')">'+esc(T8.buy(mgrMoney(f.cost[lv+1]), mgrMoney(f.up[lv+1])))+'</button>' : '<button disabled>'+T8.maxed+'</button>')+'</div></div>'; }).join('')+'</div>';
}

/* ---- Матчевый день как в Football Manager -------------------------------------
   До вечера — установка каждой команде (плейсмент/баланс/агрессия → _seekMul движка: как часто ищет драку)
   и уровень показа. Во время — панель: уровень и скорость. Между играми (= перерыв в FM) — таблица своих,
   подсказки ассистента, смена установки и разговор с командой (на следующую игру ±сила). Во время игры
   тренеру говорить нельзя — как в настоящем FNCS. */
const MGR_STYLE={place:0.6, bal:1, aggr:1.5};
const MGR_VIEW_MS={key:45, ext:70, full:90};
let MGR_SPEED=1;
function mgrViewNow(){ return (MGR && MGR.view) || 'key'; }
function mgrModal(html){
  return new Promise(res=>{
    const wrap=document.createElement('div'); wrap.className='mg-modal';
    wrap.innerHTML='<div class="mg-modal-box">'+html+'</div>';
    document.body.appendChild(wrap);
    wrap.addEventListener('click', e=>{
      const b=e.target.closest('[data-mg]'); if(!b) return;
      const k=b.dataset.mg, v=b.dataset.v, id=b.dataset.id;
      if(k==='go'){ wrap.remove(); res(); return; }
      if(k==='style'){ const t=(MGR_NIGHT||[]).find(x=>x.mgrId===id); if(t) t._mgrStyle=v; }
      if(k==='talk'){ const t=(MGR_NIGHT||[]).find(x=>x.mgrId===id); if(t) t._mgrTalk=v; }
      if(k==='drop'){ const t=(MGR_NIGHT||[]).find(x=>x.mgrId===id); if(t) t._mgrDrop=v; }
      if(k==='view'){ MGR.view=v; }
      if(k==='renew'){ MGR_RENEW[id]=v==='1'; }
      b.parentNode.querySelectorAll('button').forEach(x=>x.classList.toggle('on', x===b));
    });
  });
}
let MGR_NIGHT=null;
function mgrStyleRow(t){
  const T=mgrT(), st=t._mgrStyle||'bal';
  return '<div class="mg-seg">'+[['place',T.stPlace],['bal',T.stBal],['aggr',T.stAggr]].map(([k,l])=>'<button data-mg="style" data-id="'+t.mgrId+'" data-v="'+k+'" class="'+(st===k?'on':'')+'">'+l+'</button>').join('')+'</div>';
}
function mgrDropRow(t){
  const T=mgrT(), d=t._mgrDrop||'norm';
  return '<div class="mg-seg">'+[['quiet',T.dQuiet],['norm',T.dNorm],['hot',T.dHot]].map(([k,l])=>'<button data-mg="drop" data-id="'+t.mgrId+'" data-v="'+k+'" class="'+(d===k?'on':'')+'">'+l+'</button>').join('')+'</div>';
}
function mgrViewRow(){
  const T=mgrT(), v=mgrViewNow();
  return '<div class="mg-seg">'+[['key',T.vKey],['ext',T.vExt],['full',T.vFull],['result',T.vRes]].map(([k,l])=>'<button data-mg="view" data-v="'+k+'" class="'+(v===k?'on':'')+'">'+l+'</button>').join('')+'</div>';
}
function mgrPlainName(t){ return (t.squad||[]).map(c=>c.handle).join(' & '); }
async function mgrPreNight(club, evName, field){
  const T=mgrT();
  const rep4=field ? mgrReportHTML(field, club) : '';
  const rows=club.map(t=>'<div class="mg-mrow"><b>'+esc(mgrPlainName(t))+'</b><small>'+T.style+'</small>'+mgrStyleRow(t)+'<small>'+T.drop+'</small>'+mgrDropRow(t)+'</div>').join('');
  await mgrModal('<h3>'+T.preH+' · '+esc(evName)+'</h3>'+rows+rep4+'<div class="mg-mrow"><small>'+T.view+'</small>'+mgrViewRow()+'</div><button class="hero-btn hero-btn-go" data-mg="go">'+T.start+'</button>');
}
// Подсказки ассистента по прошлым играм команды.
function mgrTips(t, lobbyN){
  const T=mgrT(), log=t.stageLog||[], n=mgrPlainName(t), out=[];
  const last=log[log.length-1], prev=log[log.length-2];
  if(!last) return out;
  const bad=p=>p>lobbyN*0.5, good=p=>p<=Math.max(3, lobbyN*0.15);
  if(bad(last.place) && last.elims<=1) out.push(T.tDeadEarly(n));
  else if(bad(last.place) && last.elims>=4) out.push(T.tFightLow(n));
  else if(good(last.place) && last.elims<=2) out.push(T.tPlaceNoKill(n));
  if(prev && good(last.place) && good(prev.place)) out.push(T.tHot(n));
  if(prev && bad(last.place) && bad(prev.place)) out.push(T.tCold(n));
  return out;
}
async function mgrBreak(g, club, field){
  if(mgrViewNow()==='result') return;
  const T=mgrT();
  const ranked=field.slice().sort((a,b)=>(b.stagePts||0)-(a.stagePts||0) || (b.stageElims||0)-(a.stageElims||0));
  const lobbyN=Math.min(field.length, 50);
  const tips=[];
  const rows=club.map(t=>{
    const last=(t.stageLog||[])[(t.stageLog||[]).length-1]||{};
    tips.push(...mgrTips(t, lobbyN));
    t._mgrTalk=null;
    return '<div class="mg-mrow"><b>'+esc(mgrPlainName(t))+'</b><small>#'+(ranked.indexOf(t)+1)+' '+T.rankNow+' · '+(t.stagePts||0)+' pts · '+T.lastG+': #'+(last.place||'–')+', '+(last.elims||0)+' elims</small>'+
      '<small>'+T.style+'</small>'+mgrStyleRow(t)+'<small>'+T.drop+'</small>'+mgrDropRow(t)+
      '<small>'+T.talk+'</small><div class="mg-seg">'+[['calm',T.tkCalm],['demand',T.tkDemand],['praise',T.tkPraise]].map(([k,l])=>'<button data-mg="talk" data-id="'+t.mgrId+'" data-v="'+k+'">'+l+'</button>').join('')+'</div></div>';
  }).join('');
  await mgrModal('<h3>'+T.breakH(g)+'</h3>'+rows+(tips.length ? '<div class="mg-tips"><em>'+T.asst+'</em>'+tips.map(x=>'<p>'+esc(x)+'</p>').join('')+'</div>' : '')+
    '<div class="mg-mrow"><small>'+T.view+'</small>'+mgrViewRow()+'</div><button class="hero-btn hero-btn-go" data-mg="go">'+T.cont+'</button>');
}
// Перед игрой: установка → _seekMul; разговор → сила на эту игру (по тому, как прошла прошлая).
function mgrApplyOrders(club, lobbyN){
  club.forEach(t=>{
    // Сила без бонуса точки высадки: его движок кладёт и снимает сам (applyLandingPow / _landingPow).
    if(t._basePow==null) t._basePow=t.pow-(t._landingPow||0);
    t._seekMul=MGR_STYLE[t._mgrStyle||'bal']||1;
    const last=(t.stageLog||[])[(t.stageLog||[]).length-1];
    const bad=last && last.place>lobbyN*0.5, good=last && last.place<=Math.max(3, lobbyN*0.15);
    const talk=t._mgrTalk;
    const bonus=!talk ? 0 : talk==='calm' ? (bad ? 1 : 0) : talk==='demand' ? (bad ? 2 : -1) : (good ? 1 : -1);
    t.pow=t._basePow+bonus+(t._landingPow||0);
  });
}
// Панель на экране вечера: уровень показа и скорость (×1/×2/×4).
function mgrBarOn(){
  mgrBarOff();
  const T=mgrT(), bar=document.createElement('div'); bar.id='mgBar'; bar.className='mg-bar';
  const draw=()=>{ const v=mgrViewNow();
    bar.innerHTML='<span>'+T.view+'</span>'+[['key',T.vKey],['ext',T.vExt],['full',T.vFull],['result',T.vRes]].map(([k,l])=>'<button data-v="'+k+'" class="'+(v===k?'on':'')+'">'+l+'</button>').join('')+
      '<span>'+T.speed+'</span>'+[1,2,4].map(x=>'<button data-sp="'+x+'" class="'+(MGR_SPEED===x?'on':'')+'">×'+x+'</button>').join(''); };
  draw();
  bar.addEventListener('click', e=>{ const b=e.target.closest('button'); if(!b) return;
    if(b.dataset.v){ MGR.view=b.dataset.v; if(b.dataset.v==='result'){ skipAnimation=true; } }
    if(b.dataset.sp) MGR_SPEED=Number(b.dataset.sp)||1;
    draw(); });
  document.body.appendChild(bar);
}
function mgrBarOff(){ const b=document.getElementById('mgBar'); if(b) b.remove(); }
/* ---- Матчевый день ----------------------------------------------------------- */
// Один этап вечера: панель показа, сторож, установки и перерывы. Возвращает таблицу этапа.
let MGR_WATCH=false;   // смотрим чужой кап: без установок, перерывов и панели менеджера
/* ВЕЧЕР КАК В КАРЬЕРЕ ИГРОКА (его Notion 8.10: «убрать это [полосу Смотреть/скорость] и сделай симуляцию, когда
   нажимаешь, такую же, как в карьере игрока»): играешь за выбранную команду (isYou) — карта, выбор точки и вопросы по
   ходу игры (choices), остальные команды клуба — в том же поле. Чужой кап «Смотреть» — тот же показ без вопросов. */
async function mgrRunLive(field, club, games, ptsFn, kill, stageName, lobbySize){
  /* Каждый этап — с анимацией, как в карьере (его слово 8.10: «во втором этапе и вообще — просто таблица, а не симуляция»):
     «Скип» действует на вечер, но перед следующим этапом вечер спрашивает «симулировать / всё / играть» (ccRoundChoiceMaybe);
     «играть» — анимация возвращается. */
  if(!MGR_WATCH){ try{ await ccRoundChoiceMaybe(); }catch(e){} }
  if(!CC_SKIP_RUN) skipAnimation=false;
  ensureSkipButton();
  try{ mgrRivalStyles(field); }catch(e){}
  try{ await simulateGamesLive(field, games, ptsFn, kill, 'stage', 0, null, null, {lobbySize:lobbySize, stageName:stageName, mapReplay:true, choices:!MGR_WATCH && !MGR_SIM_MODE, together:club}); }
  catch(e){ if(typeof console!=='undefined') console.error('mgr live', e); }
  return field.slice().sort((a,b)=>(b.stagePts||0)-(a.stagePts||0) || (b.wins||0)-(a.wins||0) || (b.stageElims||0)-(a.stageElims||0));
}
// «За кого играешь?» — если у клуба несколько команд этого формата.
function mgrPickTeam(club){
  return new Promise(res=>{
    if(club.length<2){ res(club[0]); return; }   // и при «Симулировать» — тоже спрашивает (его слово 8.10)
    const ru=(typeof LANG!=='undefined' && LANG==='ru');
    const box=document.createElement('div'); box.className='mg-modal mgq-pick';
    box.innerHTML='<div class="mg-modal-box"><h3>'+esc(ru ? 'За каким составом смотреть?' : ({fr:()=>('Quelle équipe suivre ?'), it:()=>('Quale squadra seguire?'), pt:()=>('Qual time acompanhar?'), de:()=>('Welchem Squad zusehen?'), es:()=>('¿Qué equipo quieres ver?')}[LANG]||(()=>('Which squad do you watch?')))())+'</h3><div class="mgq-teams">'+
      club.map((t,i)=>'<button class="mgq-team" data-i="'+i+'"'+(i===0 ? ' data-mg="go"' : '')+'><b>'+esc(mgrT2().teamWord)+' '+(i+1)+'</b>'+
        '<span>'+(t.squad||[]).map(c=>{ let u=null; try{ u=photoURL(c); }catch(e){} return '<i class="mgq-face">'+(u ? '<img src="'+esc(u)+'" alt="" onerror="this.remove()">' : '')+'<small>'+esc(c.handle)+'</small></i>'; }).join('')+'</span>'+
        '<em>'+esc(mgrT().avg)+' '+Math.round((t.squad||[]).reduce((x,c)=>x+(ccCardOvr(c)||0),0)/Math.max(1,(t.squad||[]).length))+'</em></button>').join('')+'</div></div>';
    box.querySelectorAll('.mgq-team').forEach(b=>b.onclick=()=>{ box.remove(); res(club[+b.dataset.i]); });
    document.body.appendChild(box);
  });
}
function mgrSetYou(club, you){ club.forEach(t=>{ t.isYou=(t===you); }); }
function mgrRunStage(field, club, games, ptsFn, kill, stageName, lobbySize){ return mgrRunLive(field, club, games, ptsFn, kill, stageName, lobbySize); }
// Прежний показ менеджера (полоса «Смотреть/скорость», перерывы) — больше не вызывается.
async function mgrRunStageOld(field, club, games, ptsFn, kill, stageName, lobbySize){
  const lobbyN=Math.min(field.length, lobbySize||50);
  if(mgrViewNow()==='result') skipAnimation=true;
  if(!MGR_WATCH) mgrBarOn();
  const guardWas=REPLAY_GUARD_MS; REPLAY_GUARD_MS=10*60000;   // весь вечер смотрится целиком — сторож показа 45 с его обрезал бы
  if(!MGR_WATCH) mgrApplyOrders(club, lobbyN);
  try{ mgrRivalStyles(field); }catch(e){}
  try{
    await simulateGamesLive(field, games, ptsFn, kill, 'stage', 0, null, null,
      {lobbySize:lobbySize, stageName:stageName, mapReplay:true, choices:false, stopOnYourDeath:false, together:club,
       frameMs:()=>Math.max(10, Math.round((MGR_VIEW_MS[mgrViewNow()]||90)/MGR_SPEED)),
       replayStop:lobby=>{ if(mgrViewNow()==='full') return null; const idx=lobby.map((t,i)=>t.isClub ? i : -1).filter(i=>i>=0); if(!idx.length) return null;
         return f=>idx.every(i=>{ const d=f.dots[i]; return !d || !d.alive; }); },
       dropEachGame:async (g)=>{ if(MGR_WATCH) return null; if(g>1 && !CC_SKIP_RUN){ await mgrBreak(g-1, club, field); if(mgrViewNow()==='result') skipAnimation=true; else skipAnimation=false; } mgrApplyOrders(club, lobbyN); return null; }});
  }catch(e){ if(typeof console!=='undefined') console.error('mgr stage', e); }
  REPLAY_GUARD_MS=guardWas;
  mgrBarOff();
  club.forEach(t=>{ if(t._basePow!=null) t.pow=t._basePow+(t._landingPow||0); });
  return field.slice().sort((a,b)=>(b.stagePts||0)-(a.stagePts||0) || (b.wins||0)-(a.wins||0) || (b.stageElims||0)-(a.stageElims||0));
}
function mgrWorldFind(key){ return mgrWorldEvents(CAREER.career.day, ccYearTo()).find(e=>e.id+'|'+e.day===key)||null; }
// До дня капа: перемотка до вчера (клуб играет свои по дороге), потом шаг в сам день — капы этого дня ждут.
async function mgrGoToDay(day){
  const pre=ccAddDays(day, -1);
  if(pre>CAREER.career.day) await mgrFastForwardLive(pre, true);
  if(CAREER.career.day<pre) return false;   // встали на дедлайне
  if(day>CAREER.career.day) mgrAdvanceTo(day);
  return true;
}
async function mgrSimWorld(key){
  const ev=mgrWorldFind(key); if(!ev) return;
  if(!(await mgrGoToDay(ev.day))) return;
  mgrFfBar(1, 1, ev.name); await mgrYield();
  try{ mgrWorldSim(ev); }catch(e){ console.error('mgrSimWorld', e); }
  mgrFfBarOff(); mgrSave();
  MGR_SUB.tables='events'; mgrOpenHub(); mgrRenderHub('tables');
}
async function mgrWatchWorld(key){
  const ev=mgrWorldFind(key); if(!ev) return;
  if(ev.kind==='fncsSolo') return mgrSimWorld(key);
  if(!(await mgrGoToDay(ev.day))) return;
  if(mgrWorldDone(ev)){ MGR_SUB.tables='events'; mgrOpenHub(); mgrRenderHub('tables'); return; }
  const W=mgrTW(), T2=mgrT2(), size=mgrEvSize(ev), seed=ev.id+'|'+ev.day+'|'+MGR.year, cr=CAREER.career;
  const pm=CARD_MODE, ps=squadSize, pd=drafted, pSet=ACTIVE_LANDING_SET, pDay=CC_PRIZE_DAY, pes=CC_EVENT_SIZE;
  CARD_MODE=true; squadSize=size; drafted=[]; CC_EVENT_SIZE=size;
  try{ useLandingSet(ccEvLandingSet(ev)); }catch(e){}
  mgrScreenReset(); MGR_WATCH=true;
  let focus=null, ranked=[];
  const pick=list=>{ if(focus) focus.isYou=false; focus=list.slice().sort((a,b)=>(b.pow||0)-(a.pow||0))[0]||null; if(focus) focus.isYou=true; return focus; };
  try{
    if(ev.kind==='fncs'){
      const qField=careerCupField(cr, [], ccTeams(100), 'mgrwq|'+seed, true, (typeof CC_FIELD_SHARP!=='undefined' && CC_FIELD_SHARP.final) || undefined)||[];
      pick(qField);
      const q=await mgrRunStage(qField, [focus], 6, victoryR1Points, CC_VICTORY_R1_KILL, ev.name+' · '+T2.fncsQ, qField.length);
      mgrWorldStore(ev, q, false, T2.fncsQ);
      const fin=q.slice(0, ccTeams(33)); fin.forEach(t=>{ t.stagePts=0; t.stageElims=0; t.stageLog=[]; t.wins=0; });
      pick(fin); CC_PRIZE_DAY=ev.day;
      ranked=await mgrRunStage(fin, [focus], 10, majorPoints, CC_M24_KILL, ev.name+' · '+T2.fncsF, fin.length);
    } else {
      const field=mgrCupFieldOf(ev, Math.max(20, careerVictoryField(size===1)||50), 'mgrw|'+ev.id+'|'+MGR.year);
      const byPow=field.slice().sort((a,b)=>(b.pow||0)-(a.pow||0)), top=byPow.slice(0, MGR_ENGINE_TOP), rest=byPow.slice(MGR_ENGINE_TOP);
      rest.forEach(t=>{ t.stagePts=0; t.stageElims=0; t.wins=0; t.stageLog=[]; });
      pick(top);
      ranked=(await mgrRunStage(top, [focus], CC_VICTORY_R1_GAMES, victoryR1Points, CC_VICTORY_R1_KILL, ev.name, ccVictoryLobby(ev, size===1)||50)).concat(rest);
    }
    mgrWorldStore(ev, ranked, false);
    if(focus){
      const shell=createStageCardShell(ev.name+' — '+ranked.length+' · '+W.focus+' '+mgrPlainName(focus));
      try{ await revealStageLog(focus, shell, true); finalizeStageCard(shell, ranked.indexOf(focus)+1, ranked.length, focus.stagePts||0, null, focus.gotVR, ''); }catch(e){}
      try{ await revealStandings(shell, ranked.slice(0, 100), focus, 0, null, null, p=>mgrWorldPrize(ev, p, size, null, (ranked[p-1]||{}).wins)); }catch(e){}
    }
  }catch(e){ console.error('mgrWatchWorld', e); }
  if(focus) focus.isYou=false;
  MGR_WATCH=false; CC_PRIZE_DAY=pDay;
  CARD_MODE=pm; squadSize=ps; drafted=pd; CC_EVENT_SIZE=pes; try{ useLandingSet(pSet); }catch(e){}
  mgrWorldMark(ev);
  removeSkipButton();
  const box=document.createElement('div'); box.className='mg-report';
  box.innerHTML='<h3>'+esc(ev.name)+'</h3><button class="hero-btn hero-btn-go" onclick="mgrAfterWatch()">'+esc(W.back)+'</button>';
  document.getElementById('majorStages').appendChild(box);
  CAREER_RUN=false;
  mgrSave();
}
function mgrAfterWatch(){ MGR_SUB.tables='events'; mgrOpenHub(); mgrRenderHub('tables'); try{ window.scrollTo(0, 0); }catch(e){} }
function mgrScreenReset(){
  skipAnimation=false; CC_SKIP_RUN=false; try{ CC_SKIP_ALL=false; }catch(e){}
  resetRunRecord();
  document.getElementById('majorStages').innerHTML='';
  const rsPrev=document.getElementById('runSummary'); if(rsPrev) rsPrev.innerHTML='';
  document.getElementById('lobbyTitle').textContent='';
  document.getElementById('lobbyBody').innerHTML='';
  clearEventPanel();
  document.getElementById('finalBanner').style.display='none';
  clearLandingResultsMap();
  CAREER_RUN=true;
  show('screen-results');
  ensureSkipButton();
}
// Команды клуба этого формата — объектами движка; мораль игроков — к силе на вечер.
function mgrClubTeams(size){
  /* СОЛО (его вопрос 8.10 «а соло работает в карьере?» — нет: клуб брал только дуо/трио/сквады). На сольный кап выходит
     каждый игрок клуба сам за себя (без гостей и академии), все в одном поле, как составы. */
  if(size===1) return MGR.teams.flatMap(t=>t.cards).map((h,i)=>{ const c=mgrCard(h); if(!c) return null;
    const tm=careerTeam([c]); tm.name=c.handle; tm.isClub=true; tm.mgrId='s:'+hKey(h); tm.mgrReg=mgrRegOfCard(c); if(i===0) tm.isYou=true;
    tm.pow+=mgrMorale(h)+mgrNightPow(); tm.closeEdge=(tm.closeEdge||0)+mgrDrillEdge(); tm._drE=1; return tm; }).filter(Boolean);
  return MGR.teams.filter(t=>mgrTeamSize(t)===size).map((t,i)=>{
    const cards=mgrTeamPeople(t).map(mgrCard).filter(Boolean); const tm=careerTeam(cards);
    tm.name=teamLabel(cards); tm.isClub=true; tm.mgrId=t.id; tm.mgrReg=mgrTeamRegion(t); if(i===0) tm.isYou=true;
    const mor=cards.length ? Math.round(cards.reduce((s,c)=>s+mgrMorale(c.handle), 0)/cards.length) : 0;
    const foc=cards.filter(c=>(MGR.focus||{})[hKey(c.handle)]).length*0.5;
    const evMod=cards.reduce((s,c)=>s+((MGR.nightMod||{})[hKey(c.handle)]||0), 0)/Math.max(1, cards.length);
    tm.pow+=mor+mgrNightPow()+(mgrTeamTier(t, 'analyst')-mgrStaff('analyst'))*0.4+mgrTeamChem(t)/5+foc+evMod;   // аналитик состава вместо общего
    tm.closeEdge=(tm.closeEdge||0)+mgrDrillEdge(); tm._drE=1;   // упражнение «Файты»: только ближний бой
    return tm; });
}
/* АКАДЕМИЯ НА КАПАХ (Notion «19.10», скрин 44, отзыв игрока: «add that the academy players participate in competitions»).
   На вечер капа клуба (mgrPlay) академия выходит тем же лобби: на соло-кап — каждый сам за себя, на командный —
   полными составами нужного размера (сильнейшие вместе). И на этапы FNCS (его «да» 20.10 на «почему академия не выходит
   на fncs»): у состава академии свой прогресс отборов в MGR.tcar под id из ников (acad:ник+ник) — сменился состав, прогресс
   новый. Деньги академии — клубу целиком (mgrOwnShare без состава = 1). Про-Ам — без неё (зовут по известности). */
function mgrAcadTeams(size){
  const cards=(MGR.academy||[]).map(mgrCard).filter(Boolean).sort((a,b)=>(ccCardOvr(b)||0)-(ccCardOvr(a)||0));
  const out=[], T=mgrT();
  const mk=(sq, i)=>{ const tm=careerTeam(sq); tm.name=(T.acad||'Academy')+' · '+teamLabel(sq); tm.isClub=true; tm.acad=true; tm.mgrId='acad:'+sq.map(c=>hKey(c.handle)).sort().join('+');
    tm.mgrReg=mgrRegOfCard(sq[0]); tm.pow+=mgrNightPow(); return tm; };
  if(size===1) cards.forEach((c, i)=>out.push(mk([c], i)));
  else for(let i=0; i+size<=cards.length; i+=size) out.push(mk(cards.slice(i, i+size), i/size));
  return out;
}
function mgrKillsOf(tm){ const out={}; (tm.squad||[]).forEach(c=>{ try{ out[c.handle]=ccMemberKills(tm, c.handle); }catch(e){ out[c.handle]=0; } }); return out; }
function mgrStatsHTML(){
  const T=mgrT(), by={};
  (MGR.log||[]).filter(r=>r.kind==='night').forEach(r=>r.teams.forEach(t=>{
    const per=Math.max(1, Object.keys(t.kills||{}).length||String(t.name).split(' & ').length);
    Object.keys(t.kills||{}).forEach(h=>{ const s=by[h]=by[h]||{n:0, k:0, best:null, prize:0}; s.n++; s.k+=t.kills[h]||0; if(s.best==null || t.place<s.best) s.best=t.place; s.prize+=Math.round((t.prize||0)/per); });
  }));
  const rows=Object.keys(by).sort((a,b)=>by[b].k-by[a].k).map(h=>{ const s=by[h], c=mgrCard(h);
    return '<tr><td>'+(c && c.nat ? flagImg(c.nat, 13)+' ' : '')+esc(h)+'</td><td>'+(c ? Math.round(ccCardOvr(c)||0) : '–')+(MGR.dev && MGR.dev[hKey(h)] ? ' <small class="mg-up">'+(MGR.dev[hKey(h)]>0 ? '+' : '')+MGR.dev[hKey(h)]+'</small>' : '')+'</td><td>'+s.n+'</td><td>'+s.k+'</td><td>#'+s.best+'</td><td>'+mgrMoney(s.prize)+'</td></tr>'; }).join('');
  return rows ? '<table class="mg-stats"><tr><th></th><th>OVR</th><th>'+T.stNights+'</th><th>'+T.stKills+'</th><th>'+T.stBest+'</th><th>'+T.stPrize+'</th></tr>'+rows+'</table>' : '<p class="mg-hint">'+T.none+'</p>';
}
/* Пресс-конференция после вечера (как в FM): тон ответа двигает мораль и репутацию клуба (→ спонсоры). */
function mgrPress(kind, btn){
  const row=(MGR.log||[])[0]; if(!row || row.press) return;
  const good=row.teams.some(t=>t.place<=Math.max(3, (t.of||100)*0.1)), bad=row.teams.every(t=>t.place>(t.of||100)*0.5);
  const c=MGR.club; c.rep=(c.rep!=null ? c.rep : 50);
  const ids=row.teams.map(t=>t.id);
  const each=d=>MGR.teams.filter(x=>ids.indexOf(x.id)>=0).forEach(x=>x.cards.forEach(h=>mgrMoraleAdd(h, d)));
  if(kind==='praise'){ each(1); c.rep+=good ? 3 : bad ? -2 : 1; }
  else if(kind==='crit'){ if(bad){ each(-1); c.rep+=1; } else { each(-1); c.rep-=1; } }
  else c.rep-=1;
  c.rep=Math.max(0, Math.min(100, c.rep));
  row.press=kind; mgrSave();
  const box=btn && btn.closest('.mg-press'); if(box) box.innerHTML='<small>'+esc(mgrT().prDone)+' · '+esc(mgrT().rep)+' '+c.rep+'</small>';
}
function mgrReportBox(title, rows, clubGot, note){
  const T=mgrT();
  const box=document.createElement('div');
  box.className='mg-report';
  box.innerHTML='<h3>'+T.nightDone+' · '+esc(title)+'</h3>'+rows.map(t=>'<div class="mg-rrow"><b>#'+t.place+'</b><span>'+esc(t.name)+'</span><small>'+[t.pts||t.elims ? t.pts+' pts · '+t.elims+' elims' : '', t.wins ? t.wins+' VR' : '', t.prize ? mgrMoney(t.prize) : '', t.stage ? esc(t.stage) : ''].filter(Boolean).join(' · ')+'</small></div>').join('')+
    (note ? '<p>'+note+'</p>' : '')+'<p>'+T.clubGets+': <b>'+mgrMoney(clubGot)+'</b></p>'+
    '<div class="mg-press"><em>'+T.press+'</em><div class="mg-seg"><button onclick="mgrPress(\'praise\', this)">'+T.prPraise+'</button><button onclick="mgrPress(\'crit\', this)">'+T.prCrit+'</button><button onclick="mgrPress(\'none\', this)">'+T.prNone+'</button></div></div>'+
    '<button class="hero-btn hero-btn-go" onclick="mgrAfterNight()">'+T.back+'</button>';
  document.getElementById('majorStages').appendChild(box);
}
function mgrAfterResults(ev, row, clubGot){
  const T2=mgrT2();
  MGR.club.cash+=clubGot; mgrTransferAdd(Math.round(clubGot*0.5)); MGR.club.earned=(MGR.club.earned||0)+clubGot; mgrTurnoverGrow(clubGot);
  row.year=MGR.year; try{ if(!row.art) row.art=mgrEvArt(ev); }catch(e){}   // логотип турнира — в итоги и журнал (Notion 8.10)
  /* Сыгранный вечер — закрыт сразу (Notion «19.10», скрин 44: «FNCS are being replayed multiple times»). День клуба сдвигался
     только кнопкой «Назад» на итогах (mgrAfterNight): ушёл с экрана иначе или обновил страницу — сейв стоял на дне капа,
     и тот же кап/этап предлагался снова, с призом ещё раз. Теперь вечер помечается тем же списком, что пропуск. */
  if(ev && ev.id){ const k=ev.id+'|'+ev.day; if((MGR.skipped||[]).indexOf(k)<0) MGR.skipped=(MGR.skipped||[]).concat([k]); MGR_CAR_CACHE=null; }
  MGR.log.unshift(row); try{ mgrFeedNight(row); }catch(e){}
  try{ mgrGuestNight(row); }catch(e){ console.error('mgrGuestNight', e); }
  (row.teams||[]).forEach(t=>{ if(t.place>3) return; const x=MGR.teams.find(y=>y.id===t.id); if(x) x.cards.forEach(h=>{ if(mgrTrait(h)==='ambitious') mgrMoraleAdd(h, 1); }); });   // амбициозному подиум — праздник
  // В неделю отдыха вечер утомляет вдвое меньше: при пяти-шести капах в неделю +4 за вечер съедали весь отдых.
  MGR.fatigue=Math.min(100, mgrFatigue()+(row.fncs || row.ewc ? 8 : 4)*(mgrTrain()==='rest' ? 0.5 : 1));
  if(!row.ewc) row.teams.forEach(t=>{ const x=MGR.teams.find(y=>y.id===t.id); if(x) mgrChemNight(x.cards); });
  MGR.focus={}; MGR.nightMod={};
  mgrConfNight(row, clubGot);
  try{ mgrDealNight(ev, row); }catch(e){}
  try{ mgrFansNight(row); }catch(e){}
  if((MGR.promoted||[]).length && row.teams.some(t=>Object.keys(t.kills||{}).some(h=>MGR.promoted.some(x=>hKey(x)===hKey(h))))) MGR.gradNights=(MGR.gradNights||0)+1;
  const b=MGR.board||(MGR.board={});
  row.teams.forEach(t=>{ if(t.final!==false && (b.best==null || t.place<b.best)) b.best=t.place; });
  // Хороший вечер: бонус спонсора и мораль +1; плохой (все вне топ-50%) — мораль −1.
  const good=row.teams.filter(t=>t.place<=3);
  if(good.length){
    const bonus=Math.round(mgrSponsor()*0.25/100)*100;
    MGR.club.cash+=bonus;
    if(bonus>0) MGR.inbox=(MGR.inbox||[]), MGR.inbox.unshift({id:'b'+ev.day+ev.id, day:ev.day, kind:'info', done:'info', text:T2.sponsorBonus(mgrMoney(bonus), ev.name)});
    good.forEach(t=>MGR.teams.filter(x=>x.id===t.id).forEach(x=>x.cards.forEach(h=>mgrMoraleAdd(h, 1))));
  }
  row.teams.filter(t=>t.place>(t.of||100)*0.5).forEach(t=>MGR.teams.filter(x=>x.id===t.id).forEach(x=>x.cards.forEach(h=>mgrMoraleAdd(h, -1))));
}
async function mgrPlay(){
  const ev=mgrEvents()[0]; if(!ev) return;
  if(mgrDeadlineStop(ev.day)) return;
  if(ev.kind==='fncs') return mgrPlayFncs(ev);
  if(ev.kind==='ewc') return mgrPlayEwc(ev);
  if(ev.kind==='car') return mgrPlayCar(ev);
  const T=mgrT(), cr=CAREER.career;
  const size={solo:1, duo:2, trio:3, squad:4}[ev.mode]||careerSquadSize();   // соло-кап: без solo:1 размер выходил пустым и клуб выставлял свои тройки (Notion «19.10», скрин 39)
  if(size>1 && !mgrFillShort(size)){ mgrShortAsk(ev, size); return; }   // неполный: запас встаёт сам, иначе — окно выбора
  await mgrWorldCatchUpLive(ev.day);
  mgrAdvanceTo(ev.day);
  const prevMode=CARD_MODE, prevSize=squadSize, prevDrafted=drafted, prevSet=ACTIVE_LANDING_SET;
  const club=mgrClubTeams(size).concat(mgrAcadTeams(size));   // академия — тем же лобби (mgrAcadTeams)
  const clubCards=club.flatMap(t=>t.squad);
  CARD_MODE=true; squadSize=size; drafted=clubCards;
  try{ useLandingSet(ccEvLandingSet(ev)); }catch(e){}
  mgrScreenReset();
  const vSize=careerVictoryField(size===1);
  const field=[...club, ...((size===1 ? careerSoloField(cr, clubCards, Math.max(1, vSize-(club.length-1)), true) : careerCupField(cr, clubCards, Math.max(1, vSize-(club.length-1)), 'mgr|'+ev.id, true))||[])];
  MGR_NIGHT=club;
  club.forEach(t=>{ t._mgrStyle=t._mgrStyle||'bal'; });
  mgrSetYou(club, await mgrPickTeam(club));
  try{ mgrBriefBox(field, club); }catch(e){ console.error('mgrBriefBox', e); }
  const ranked=await mgrRunStage(field, club, CC_VICTORY_R1_GAMES, victoryR1Points, CC_VICTORY_R1_KILL, ev.name, ccVictoryLobby(ev, size===1));
  try{ mgrWorldStore(ev, ranked, true); }catch(e){}
  const row={day:ev.day, kind:'night', name:ev.name, teams:[]};
  let clubGot=0;
  club.forEach(tm=>{
    const place=ranked.indexOf(tm)+1, prize=mgrCupPrize(ev, place, size, tm.wins);
    clubGot+=Math.round(prize*MGR_CUT*mgrOwnShare(tm.mgrId));   // гостям из других клубов — их доля
    row.teams.push({id:tm.mgrId, name:mgrPlainName(tm), place, of:ranked.length, pts:tm.stagePts||0, elims:tm.stageElims||0, wins:tm.wins||0, prize, kills:mgrKillsOf(tm)});
  });
  try{ careerPrAdd(ranked, {div:1, kind:'victory'}); }catch(e){}
  mgrAfterResults(ev, row, clubGot);
  const focus=club.find(t=>t.isYou) || club[0];
  const shell=createStageCardShell(ev.name+' — '+ranked.length);
  try{ await revealStageLog(focus, shell, true); finalizeStageCard(shell, ranked.indexOf(focus)+1, ranked.length, focus.stagePts||0, null, focus.gotVR, ''); }catch(e){}
  try{ await revealStandings(shell, ranked, focus, 0, null, null, p=>mgrCupPrize(ev, p, size, (ranked[p-1]||{}).wins)); }catch(e){}
  removeSkipButton();
  mgrReportBox(ev.name, row.teams, clubGot);
  CARD_MODE=prevMode; squadSize=prevSize; drafted=prevDrafted; try{ useLandingSet(prevSet); }catch(e){}
  CAREER_RUN=false;
  mgrSave();
}

/* ВСЕ ТУРНИРЫ — КАК В КАРЬЕРЕ ИГРОКА (его слово 8.10: «хочу сделать как в карьере игрока все турниры»; план одобрен:
   «хорошо, делай»). Victory-капы и EWC клуб играет своим вечером (все команды клуба в одном лобби), а Мейджоры, финалы,
   кубки дивизионов, Саммит, Глобалы, Reload, оценка — теми же раннерами, что карьера игрока: та же карта, вопросы по ходу,
   квалификации по раундам, таблицы и призы.
   Раннер карьеры играет за CAREER.player с напарниками CAREER.partners, а прогресс (кто куда прошёл, журнал, жетоны, форма)
   лежит в CAREER.career. Поэтому у каждой команды клуба — свой прогресс (MGR.tcar[id], поля MGR_TEAM_KEYS): перед вечером
   команда садится в теневую карьеру (mgrTeamIn), после — встаёт (mgrTeamOut), мир (сцена, PR, высадки, лента) общий.
   Пока команда сидит, MGR.tswap хранит, что было: вкладку закрыли посреди вечера — mgrEnter вернёт как было. */
const MGR_TEAM_KEYS=['log','tokens','major','major21','major22','major23','major24','majorx','majorxs','majorLc','globals','gclc',
  'summit','reload','rc','gc23','gcSim','div22','div23','d1','division','solo','solos','solosBy','solosRl','solosRlBy','soloSpots','soloBy','proam','proamInvs',
  'ewc24','ewc','mxDone','evSeen','evPicked','spots','form','energy','playStyle','table','noDiv','placed','keyGames','medals','lan','vpick',
  'balance','earnings','orgCut',
  /* Билет на финал недели (cr.wf) — тоже свой у каждого состава (жалоба 20.10: «в финалах дивизиона играет игрок моей
     команды, который не прошёл»). Его не было в списке, и он лежал в общей теневой карьере: прошёл кубок один состав —
     в субботу финал играли все составы клуба дивизиона 1. */
  'wf'];
const MGR_CAR_KINDS=['cup','final','eval','major','summit','globals','reload','gc'];   // соло, Про-Ам, сборные — у клуба свои
function mgrTeamIn(tm){
  if(MGR.tswap) mgrTeamOut();
  const cr=CAREER.career, keep={};
  MGR_TEAM_KEYS.forEach(k=>{ keep[k]=cr[k]; delete cr[k]; });
  const st=(MGR.tcar=MGR.tcar||{})[tm.mgrId];
  if(st) Object.assign(cr, st);
  else { cr.division=keep.division||1; cr.log=[]; cr.tokens=[]; }
  cr.balance=cr.balance||0; cr.earnings=cr.earnings||0;
  const sq=tm.squad||[], c0=sq[0]||{};
  let at=null; try{ at=Object.assign({}, attrsFor(c0)); delete at._floored; }catch(e){}
  MGR.tswap={id:tm.mgrId, c:keep, pl:CAREER.player, partners:CAREER.partners, log0:(cr.log||[]).length, earn0:cr.earnings, n:sq.length, evSize:CC_EVENT_SIZE};
  if(sq.length===1) CC_EVENT_SIZE=1;   // одиночка: вечер на одного (careerSquadSize/careerNoMate не ждут напарника)
  CAREER.player=Object.assign({}, CAREER.player, {handle:c0.handle, nick:c0.handle, cardRegion:c0.region, region:tm.mgrReg||MGR.region, attrs:at,
    ovr:Math.round(ccCardOvr(c0)||50), photo:null, role:null});
  CAREER.partners=sq.slice(1).map(c=>({handle:c.handle, card:c}));
  try{ mgrSeedIn(tm); mgrCarSeatSync(tm); }catch(e){ console.error('mgrSeedIn', e); }
}
/* ОБЩИЕ ЗАПИСИ МИРА И СЛОВО 'you' (жалоба 20.10: «ласт ченс сломан», «в финалах играет тот, кто не прошёл», «прошёл,
   играет, а в таблице не наш»). Раннер карьеры пишет свою строку в общие записи мира словом 'you': таблица Плей-Ина и
   прошедшие в финал Мейджора (cr.majorSeed.rows/through/lcq), прошедшие стадию Reload (cr.relSeed.through). В карьере
   игрока 'you' один. В менеджере эти записи общие на все составы клуба, и 'you' значило «тот, кто вёл вечер». Отсюда:
   хит у каждого состава считался хитом ведущего (ccMajorMyHeat — все составы клуба играли хит 2 из 3), состав с билетом
   садился в Ласт Ченс чужой строкой (ccMajorSeatedHandles 'you' не читает), финал собирался из «чужих» строк своих же.
   Теперь вне вечера в записях только настоящие строки. Когда состав садится (mgrTeamIn), ЕГО строка становится 'you';
   когда встаёт (mgrTeamOut) — снова его строка: прежняя, если вечера не было, или того, кем раннер закончил вечер
   (после смены камеры это другой состав). Чья строка — mgrRowOwner: точный состав, иначе состав клуба, в котором больше
   её игроков (правило подписанного игрока, см. mgrCarSeatSync). Записи старых сейвов с чужим 'you' не трогаются. */
let MGR_SEED_SWAP=null;
const mgrRowHs=r=>(Array.isArray(r) ? r : [r]).map(c=>hKey((c && c.h) || c)).filter(Boolean);
const mgrRowKey=r=>mgrRowHs(r).sort().join('|');
function mgrSeedLists(cr){
  const out=[], ms=cr && cr.majorSeed, rs=cr && cr.relSeed;
  if(ms) ['rows','through','lcq'].forEach(k=>{ if(Array.isArray(ms[k])) out.push({arr:ms[k], fn:ccMajorSeatRow}); });
  if(rs && Array.isArray(rs.through)) out.push({arr:rs.through, fn:ccStageSeatRow});
  return out;
}
/* Чья это строка мира среди составов клуба: где больше всего её игроков по контракту клуба (гость из другой организации
   своей квалификации в клуб не приносит); поровну — кто раньше в списке клуба. */
function mgrRowOwner(row){
  const hs=new Set(mgrRowHs(row)); let best=null, bn=0;
  (MGR.teams||[]).forEach(t=>{ const n=(t.cards||[]).filter(h=>hs.has(hKey(h))).length; if(n>bn){ bn=n; best=t.id; } });
  return best;
}
function mgrContracted(tm){ const T=(MGR.teams||[]).find(x=>x.id===(tm && tm.mgrId)); return new Set(((T && T.cards)||[]).map(hKey)); }
function mgrSeedIn(tm){
  MGR_SEED_SWAP={id:tm && tm.mgrId, squad:(tm && tm.squad)||[], seeds:[], ran:false};
  if(!tm || String(tm.mgrId||'').indexOf('s:')===0) return;
  const key=MGR_SEED_SWAP.squad.map(c=>hKey((c && c.handle) || c)).sort().join('|'), mine=mgrContracted(tm);
  mgrSeedLists(CAREER.career).forEach(x=>{
    const arr=x.arr; if(arr.indexOf('you')>=0) return;
    let at=arr.findIndex(r=>mgrRowKey(r)===key);
    if(at<0) at=arr.findIndex(r=>mgrRowHs(r).some(h=>mine.has(h)) && mgrRowOwner(r)===tm.mgrId);
    if(at<0) return;
    MGR_SEED_SWAP.seeds.push({arr, at, row:arr[at]}); arr[at]='you';
  });
}
function mgrSeedOut(){
  const sw=MGR_SEED_SWAP; MGR_SEED_SWAP=null; if(!sw) return;
  sw.seeds.forEach(s=>{ if(s.arr[s.at]==='you') s.arr[s.at]=s.row; });
  if(!sw.ran) return;
  const J=MGR_CAR_JOIN, you=(J && J.leadId===sw.id && J.youObj && (J.youObj.squad||[]).length) ? J.youObj : {squad:sw.squad};
  mgrSeedLists(CAREER.career).forEach(x=>{ for(let i=0; i<x.arr.length; i++) if(x.arr[i]==='you') x.arr[i]=x.fn(you); });
}
/* ПОДПИСАННЫЙ ИГРОК СОХРАНЯЕТ КВАЛИФИКАЦИЮ (жалоба 20.10: «игрок прошёл на Reload, я подписал его после квалы, а ЛАН он
   не сыграл»). Прогресс отборов у клуба свой у каждого состава (MGR.tcar), а квалификация человека, пока он был в
   другой организации, записана в мире: прошедшие стадию Reload (relSeed.through), места на Reload Championship
   (relSeats), прошедшие Плей-Ин и билеты финала Мейджора (majorSeed.rows/through). Правило: место в мире принадлежит
   составу клуба, в котором играет его хозяин (или вся его пара); если игроки строки разошлись по разным составам —
   составу, где их больше, при равенстве — раньше в списке клуба (mgrRowOwner). Одна строка — один состав. Этот состав
   получает тот же прогресс, что дала бы квалификация ему самому, и играет турнир вместо прежней пары; прежняя пара
   из поля уходит (mgrCarStrip заменяет игрока клуба в чужой строке). Тот же путь отдаёт прогресс и составу клуба,
   который прошёл стадию в лобби ведущего: его строка в записи мира — та же квалификация. Только повышает, никогда не
   отнимает. */
function mgrCarSeatSync(tm){
  if(!tm || String(tm.mgrId||'').indexOf('s:')===0) return;
  const cr=CAREER.career, size=careerSquadSize();
  const ms=cr.majorSeed;
  if(ms && ms.season===cr.season && ms.size===size){
    const m=cr.major, here=!!(m && m.n===ms.n);
    if((ms.through||[]).indexOf('you')>=0){
      if(!(here && (m.ticket || m.got==='final'))) cr.major=Object.assign({}, here ? m : {n:ms.n, got:'heats'}, {pass:(here && m.pass)||'heats', ticket:true});
    } else if((ms.rows||[]).indexOf('you')>=0){
      if(!(here && m.pass)) cr.major=Object.assign({}, here ? m : {n:ms.n}, {got:(here && m.got)||'playin', pass:'playin', ticket:!!(here && m.ticket)});
    }
  }
  const rs=cr.relSeed, NX={heat:'Heats', final:'Final'};
  if(rs && rs.season===cr.season && rs.size===size && NX[rs.next] && (rs.through||[]).indexOf('you')>=0){
    const series=+String(rs.set||'').slice(1), prev=CC_RELOAD_ORDER[CC_RELOAD_ORDER.indexOf(rs.next)-1], r=cr.reload;
    const row=series ? ccYearRows().find(x=>x[2]==='ReloadEliteSeries'+series+NX[rs.next]) : null;
    const ahead=!!(row && row[1]>=cr.day), later=!!(r && r.series>series);
    if(ahead && !later && !(r && r.series===series && CC_RELOAD_ORDER.indexOf(r.got)>=CC_RELOAD_ORDER.indexOf(prev))) cr.reload={series, got:prev};
  }
  if(Array.isArray(cr.relSeats) && !ccRelMySeats(cr).length){
    const mine=new Set([...mgrContracted(tm)].map(_gcNorm));
    const seat=cr.relSeats.find(r=>r && (r.s||1)===(cr.season||1) && (r.h||[]).some(h=>mine.has(_gcNorm(h))) && mgrRowOwner(r.h)===tm.mgrId);
    if(seat) cr.ewc=(cr.ewc||[]).concat([{series:0, place:0, day:cr.day, season:cr.season, kept:true}]);
  }
}
function mgrTeamOut(){
  const sw=MGR.tswap; if(!sw) return null;
  if(!CAREER || !CAREER.career){ MGR.tswap=null; return null; }   // вышел из менеджера посреди перемотки (errlog 26.10c)
  try{ mgrSeedOut(); }catch(e){ console.error('mgrSeedOut', e); MGR_SEED_SWAP=null; }
  const cr=CAREER.career, st={};
  const rows=(cr.log||[]).slice(sw.log0), got=Math.max(0, (cr.earnings||0)-(sw.earn0||0))*(sw.n||1);
  MGR_TEAM_KEYS.forEach(k=>{ if(cr[k]!==undefined) st[k]=cr[k]; delete cr[k]; });
  if(st.log && st.log.length>120) st.log=st.log.slice(-120);
  (MGR.tcar=MGR.tcar||{})[sw.id]=st;
  Object.keys(sw.c).forEach(k=>{ if(sw.c[k]!==undefined) cr[k]=sw.c[k]; });
  CAREER.player=sw.pl; CAREER.partners=sw.partners; CC_EVENT_SIZE=sw.evSize||0; MGR.tswap=null;
  return {rows, got};
}
// Турниры карьеры, куда проходит хоть одна команда клуба: {kind:'car', ck, id, day, name, mode, teams}.
let MGR_CAR_CACHE=null;
function mgrCarEvents(from, to){
  if(!MGR || !MGR.teams || MGR.tswap) return [];
  const cr=CAREER.career, size=careerSquadSize();
  const club=mgrClubTeams(size), solo=mgrClubTeams(1), acad=mgrAcadTeams(size), acad1=mgrAcadTeams(1); if(!club.length && !solo.length) return [];
  const key=[MGR.year, from, to, size, club.concat(solo, acad, acad1).map(t=>t.mgrId+':'+(t.squad||[]).map(c=>c.handle).join(',')).join('|'), (MGR.skipped||[]).length, JSON.stringify(MGR.tcar||{}).length].join('#');
  if(MGR_CAR_CACHE && MGR_CAR_CACHE.key===key) return MGR_CAR_CACHE.list.map(e=>Object.assign({}, e));
  const byDay=new Map(), day0=cr.day;
  let days=null; try{ days=careerEvents(); }catch(e){ days=new Map(); }
  /* Соло-турниры карьеры (Solo Series, FNCS Solos — 2025/2026; его слово 8.10 «не надо, чтоб пропускались») — каждый игрок
     клуба своим «составом из одного» (mgrClubTeams(1)), со своим прогрессом отборов (MGR.tcar['s:ник']). */
  /* Размер вечера Мейджора старых лет — из его спецификации (ccMXSpec: World Cup Solo — 1, Duos — 2, FNCS Season X — 3,
     C2S1 — 4). Тестер 8.10 (2019): «в соло играет дуо» — сольные недели World Cup играл дуо-состав, путёвка в Нью-Йорк
     писалась не тому, и июльские финалы клуб пропустил. Теперь такой вечер играет состав своего размера. */
  const evSize=(d, kind)=>{ if(kind!=='major') return 0; try{ const mj=careerMajorOn(d); const sp=mj && mj.yx ? ccMXSpec(mj.yx, mj.n) : null; return (sp && sp.size)||0; }catch(e){ return 0; } };
  const pass=(teams, kinds, mode, tsize)=>teams.forEach(tm=>{
    mgrTeamIn(tm);
    try{
      [...days.keys()].filter(d=>d>=from && d<=to).sort().forEach(d=>{
        const list=(days.get(d)||[]).filter(e=>kinds.indexOf(e.kind)>=0 && (CC_D1_ONLY.indexOf(e.kind)<0 || cr.division===1) && (tsize===1 && e.kind==='major' ? evSize(d, e.kind)===1 : (!evSize(d, e.kind) || evSize(d, e.kind)===tsize)));
        if(!list.length) return;
        const rank=e=>{ const i=CC_KIND_RANK.indexOf(e.kind); return i<0 ? 99 : i; };
        const e=list.slice().sort((a,b)=>rank(a)-rank(b)).find(x=>{ try{ return x.kind==='proam' ? mgrProAmCanOn(d) : careerCanPlayKindOn(d, x.kind); }catch(err){ return false; } });
        const eid=e ? 'car:'+e.id+(e.kind==='proam' ? '@'+tm.mgrId : '') : '';
        if(!e || (MGR.skipped||[]).indexOf(eid+'|'+d)>=0) return;
        const k=d+'|'+eid;
        if(!byDay.has(k)) byDay.set(k, {kind:'car', ck:e.kind, id:eid, cid:e.id, day:d, name:String(e.label||e.id).replace(/<[^>]+>/g, '')+(e.kind==='proam' ? ' · '+tm.name : ''), art:e.art||null,
                                       mode, teams:[]});
        byDay.get(k).teams.push(tm.mgrId);
      });
    } finally { mgrTeamOut(); cr.day=day0; }
  });
  pass(club, MGR_CAR_KINDS, ({2:'duo', 3:'trio', 4:'squad'})[size]||'duo', size);
  pass(solo, ['solo', 'major', 'proam'], 'solo', 1);
  pass(acad, MGR_CAR_KINDS, ({2:'duo', 3:'trio', 4:'squad'})[size]||'duo', size);   // академия — своими составами (mgrAcadTeams)
  pass(acad1, ['solo', 'major'], 'solo', 1);   // соло-неделя Мейджора (World Cup Solo) — тоже поодиночке; Про-Ам — приглашённый с креатором
  const list=[...byDay.values()].sort((a,b)=>a.day<b.day ? -1 : a.day>b.day ? 1 : 0);
  MGR_CAR_CACHE={key, list};
  return list.map(e=>Object.assign({}, e));
}

/* ВСЕ СОСТАВЫ КЛУБА — В ОДНОМ ЛОББИ (его слово 8.10: «у каждого состава одновременно должны проходить квалификации, они же
   в одном лобби»). Вечер играет один раннер карьеры — за состав, за которым смотришь (ведущий); остальные составы клуба
   садятся в то же поле (MGR_CAR_JOIN): если их пара уже в поле по составу (прошли раунд в таблице мира) — помечаются
   клубными, иначе встают вместо команды той же силы. Место — из итоговой таблицы вечера (careerMoneyAdd отдаёт и
   ранжирование, и призы раннера), иначе — по очкам последней стадии. Прогресс гостевого состава: исход тот же, что у
   ведущего (оба прошли / оба нет), — копия его записей квалификаций; спорный случай (ведущий прошёл, а состав ниже
   него, или наоборот) — свой быстрый вечер раннером только ради прогресса, строка и приз — из общего вечера. */
let MGR_CAR_JOIN=null;
const MGR_CAR_COPY=['tokens','major','major21','major22','major23','major24','majorx','majorxs','majorLc','globals','gclc','summit','reload','rc',
  'gc23','gcSim','div22','div23','d1','division','solo','solos','solosBy','solosRl','solosRlBy','soloSpots','soloBy','proam','proamInvs','ewc24','ewc','mxDone','evSeen','spots','table','noDiv','vpick','wf'];
const mgrCarKey=t=>(t && t.squad || []).map(c=>hKey((c && c.handle) || c)).sort().join('|');
const mgrCarIsHeat=o=>/heat|хит/i.test(String((o && o.stageName)||''));
function mgrCarJoinField(field, opts){
  const J=MGR_CAR_JOIN; if(!J || !Array.isArray(field) || !field.some(t=>t && t.isYou)) return;
  /* Хиты (его Notion 8.10: «почему-то все один хит играли»): у хита своё лобби по правилам турнира — состав клуба остаётся
     там, где его посадил жребий; в твоём хите он только если раннер сам его туда посадил. */
  const heat=mgrCarIsHeat(opts);
  J.teams.forEach(x=>{
    const k=mgrCarKey(x);
    const same=field.findIndex(t=>t && !t.isYou && mgrCarKey(t)===k);
    if(same>=0){ const t=field[same]; t.isClub=true; t.mgrId=x.mgrId; t.name=x.name; J.obj[x.mgrId]=t; return; }
    if(J.injected[x.mgrId] || heat) return;   // выбыл на прошлой стадии вечера — дальше его нет; в хит не подсаживаем
    const mem=new Set((x.squad||[]).map(c=>hKey(c.handle)));
    let i=field.findIndex(t=>t && !t.isYou && !t.isClub && (t.squad||[]).some(c=>mem.has(hKey((c && c.handle) || c))));
    if(i<0){ let bd=1e9; field.forEach((t,j)=>{ if(!t || t.isYou || t.isClub) return; const d=Math.abs((t.pow||0)-(x.pow||0)); if(d<bd){ bd=d; i=j; } }); }
    if(i<0) return;
    // В поле — копия: смена камеры (mgrCarMaybeSwap) переписывает объекты поля, а сам состав клуба нужен целым для раскладки.
    const y=Object.assign({}, x); ['stagePts','stageElims','wins','gamesLog','dead'].forEach(p=>{ delete y[p]; });
    y.isClub=true; field[i]=y; J.injected[x.mgrId]=true; J.obj[x.mgrId]=y;
  });
  mgrCarStrip(field);
}
/* ИГРОК КЛУБА ИГРАЕТ ТОЛЬКО ЗА КЛУБ (жалобы 20.10: «в финалах дивизиона играет игрок моей команды, который не прошёл»,
   «прошёл, играет, а в таблице не как наш»). Поле раннер собирает из ростера мира и записей мира, где люди клуба
   стоят в своих настоящих парах: из поля исключаются только игроки ведущего состава. Поэтому игрок другого состава
   клуба (не прошедшего, из соседнего хита, или прошедшего, но другим составом) сидел в поле чужой строкой — без
   цвета клуба, без приза клубу, иногда вдвоём с самим собой. Теперь после рассадки составов клуба в любой другой
   строке поля игрок по контракту клуба (составы и запас) и любой, кто уже сидит в составе клуба, заменяется
   свободным игроком того же региона ближайшей силы, которого в поле нет. */
/* То же правило у самого источника: пока состав клуба сидит в движке карьеры (MGR.tswap), поля, которые строит мир
   (careerCupField, careerSoloField — и в вечере клуба, и в вечерах мира вокруг него: соседние хиты, Ласт Ченс мира,
   финалы недели), людей клуба не выдают вовсе. Иначе мир досчитывал за них чужие строки, и такая строка потом
   «проходила» туда, куда состав клуба не проходил. Капы мира без клуба (mgrWorldSim) — как были. */
function mgrSeatedTaken(){
  // Не только в вечер карьеры: в мировых капах и Victory Cup клуба люди клуба тоже не выходят старой парой (два Pixx в одном капе).
  if(!MGR || !CAREER || !CAREER._mgr || !MGR.teams) return [];
  return MGR.teams.flatMap(mgrTeamPeople).concat(MGR.bench||[]);
}
function mgrCarStrip(field){
  if(!MGR || !Array.isArray(field)) return 0;
  const seated=new Set(), taken=new Set();
  field.forEach(t=>{ (t && t.squad || []).forEach(c=>{ const k=hKey((c && c.handle) || c); taken.add(k); if(t.isYou || t.isClub) seated.add(k); }); });
  const club=new Set(mgrAll().map(hKey));
  /* Один человек — одна строка (check-mgr-quals 21.10: «kami×2» в финале Reload). Клуб подписал charyy из пары
     charyy & Kami после отбора: строка отбора осталась с Kami, а сцена уже собрала Kami новую пару — и он вышел в поле
     дважды. Повтор не-клубного игрока в следующей строке меняется так же, как человек клуба. Порядок — порядок поля. */
  const once=new Set();
  field.forEach(t=>{ if(t && (t.isYou || t.isClub)) (t.squad||[]).forEach(c=>once.add(hKey((c && c.handle) || c))); });
  const dupIn=t=>{ const ks=(t.squad||[]).map(c=>hKey((c && c.handle) || c)); const d=new Set(ks.filter(k=>once.has(k) && !club.has(k) && !seated.has(k))); ks.forEach(k=>once.add(k)); return d; };
  let n=0;
  field.forEach((t, i)=>{
    if(!t || t.isYou || t.isClub) return;
    const dup=dupIn(t);
    const bad=k=>club.has(k) || seated.has(k) || dup.has(k);
    if(!(t.squad||[]).some(c=>bad(hKey((c && c.handle) || c)))) return;
    const sq=t.squad.map(c=>{
      const k=hKey((c && c.handle) || c); if(!bad(k)) return c;
      const reg=(c && c.region) || ccCareerRegion(), o=ccCardOvr(c)||0;
      let best=null, bd=1e9;
      (ccSceneRoster(reg)||[]).forEach(p=>{ const pk=hKey(p); if(taken.has(pk) || club.has(pk)) return; const d=Math.abs((ccCardOvr(p)||0)-o); if(d<bd){ bd=d; best=p; } });
      if(!best) return c;
      taken.add(hKey(best)); return best;
    });
    if(sq.every((c, j)=>c===t.squad[j])) return;
    const keep={}; Object.keys(t).forEach(k=>{ if(/^stage|^_carry|^wins$|^dead$|^gamesLog$|^mpTag$/.test(k)) keep[k]=t[k]; });
    let nt=null; try{ nt=careerTeam(sq); }catch(e){ nt=null; }
    if(!nt) return;
    nt.name=teamLabel(sq); field[i]=Object.assign(nt, keep); n++;
  });
  return n;
}
/* КАМЕРА — НА ПРОШЕДШИЙ СОСТАВ (его слово 8.10: «ты следишь за командой, она не проходит в финал, а другая из твоего клуба
   прошла — её второй этап не смотрится»). Раннер карьеры играет следующую стадию вечера, только если прошёл тот, за кем он
   следит (you). Поэтому после стадии, если свой состав ниже 30% поля, а другой состав клуба выше него, они меняются местами:
   объект you получает состав и очки прошедшего, раннер идёт дальше уже с ним. Строки, призы и прогресс отборов потом
   раскладываются обратно по составам (mgrCarNight, J.swap). Один раз за вечер. */
function mgrCarMaybeSwap(field){
  const J=MGR_CAR_JOIN; if(!J || J.swap || !Array.isArray(field)) return;
  const a=field.find(t=>t && t.isYou); if(!a) return;
  const sorted=field.slice().sort(mgrRankCmp), lp=sorted.indexOf(a)+1;
  /* Ласт Ченс (жалоба 20.10 «ласт ченс сломан»): отсечка открытого этапа — топ-50 из двух с половиной тысяч, а камера
     менялась, только если ведущий ниже 30% поля. Ведущий на 191-м месте не проходил, лобби не игралось вовсе, и
     прошедший отсечку состав клуба своего лобби так и не видел. Для этапа с отсечкой (J.cut) — меняемся, когда
     ведущий за чертой, а другой состав клуба над ней. */
  const cutN=(J.cut && field.length>J.cut) ? J.cut : 0;
  if(cutN ? lp<=cutN : lp<=Math.ceil(field.length*0.3)) return;
  let best=null, bp=cutN ? Math.min(lp, cutN+1) : lp;
  Object.keys(J.obj).forEach(id=>{ const t=J.obj[id], p=sorted.indexOf(t)+1; if(p>0 && p<bp){ bp=p; best=id; } });
  if(!best) return;
  const b=J.obj[best], ta=Object.assign({}, a), tb=Object.assign({}, b);
  Object.keys(a).forEach(k=>{ delete a[k]; }); Object.keys(b).forEach(k=>{ delete b[k]; });
  Object.assign(a, tb); a.isYou=true; a.isClub=false; delete a.mgrId;
  Object.assign(b, ta); b.isYou=false; b.isClub=true; b.mgrId=J.leadId;
  delete J.obj[best]; J.obj[J.leadId]=b;
  const r1=J.rec[best]; J.rec[J.leadId]=J.rec._you; if(r1) J.rec._you=r1; delete J.rec[best];
  J.swap={from:J.leadId, to:best};
}
function mgrCarJoinRecord(field, opts){
  const J=MGR_CAR_JOIN; if(!J || !Array.isArray(field)) return;
  const sorted=field.slice().sort(mgrRankCmp);
  if(J.swap && field.indexOf(J.obj[J.swap.from])>=0) J.fromAlive=true;   // свой состав тоже прошёл — его прогресс не откатывать
  { const y=field.find(t=>t && t.isYou); if(y){ J.youObj=y; const i=sorted.indexOf(y); J.rec._you={place:i+1, of:field.length, pts:Math.round(y.stagePts||0), elims:y.stageElims||0, wins:y.wins||0}; } }
  // Таблица последней стадии — для точного исхода составов клуба (mgrCarExact); список прошедших кубок — их билет на финал недели.
  J.sorted=sorted;
  if(opts && opts.stageName===L().ccCupLive) J.wfCut=ccWfCutKeys(sorted);
  Object.keys(J.obj).forEach(id=>{ const t=J.obj[id], i=sorted.indexOf(t); if(i<0) return;
    J.rec[id]=Object.assign(J.rec[id]||{}, {place:i+1, of:field.length, pts:Math.round(t.stagePts||0), elims:t.stageElims||0, wins:t.wins||0, stage:(opts && opts.stageName)||''}); });
}
function mgrCarHooks(on){
  if(on && !mgrCarHooks.sim){
    const sim=simulateGamesLive, money=careerMoneyAdd; mgrCarHooks.sim=sim; mgrCarHooks.money=money;
    simulateGamesLive=async function(teams){ try{ mgrDrillField(teams); }catch(e){} try{ mgrCarJoinField(teams, arguments[8]); }catch(e){ console.error('mgrCarJoinField', e); }
      // Составы клуба — в ОДНОЙ сотне большого поля (его слово 8.10: «все должны играть в одном лобби»; исключение — разные
      // хиты или не прошедшие: их просто нет в этом поле). opts.together — тот же механизм, что держит вместе людей гонки.
      try{ const o=arguments[8]; const tg=(teams||[]).filter(t=>t && (t.isYou || t.isClub)); if(o && tg.length>1 && !mgrCarIsHeat(o)) o.together=tg; }catch(e){}
      const res=await sim.apply(this, arguments); try{ mgrCarJoinRecord(teams, arguments[8]); mgrCarMaybeSwap(teams); }catch(e){ console.error('mgrCarMaybeSwap', e); } return res; };
    careerMoneyAdd=function(ranked, prize){ try{ const J=MGR_CAR_JOIN; if(J && ranked) Object.keys(J.obj).forEach(id=>{ const i=ranked.indexOf(J.obj[id]); if(i<0) return;
        J.rec[id]=Object.assign(J.rec[id]||{}, {place:i+1, of:ranked.length, prize:Math.round(prize(i+1, J.obj[id])||0), final:true}); }); }catch(e){}
      try{ mgrCarPayNote(ranked, prize); }catch(e){ console.error('mgrCarPayNote', e); }
      return money.apply(this, arguments); };
  } else if(!on && mgrCarHooks.sim){ simulateGamesLive=mgrCarHooks.sim; careerMoneyAdd=mgrCarHooks.money; mgrCarHooks.sim=null; mgrCarHooks.money=null; }
}
// Один вечер клуба: ведущий состав раннером, остальные — в его лобби. Возвращает части для mgrCarHarvest.
async function mgrCarNight(ev, teams, you, quiet, fast){
  const extras=teams.filter(t=>t!==you);
  // В лобби ведущего — составы его региона; составы других регионов играют свой вечер (mgrCarRun ниже, rec пустой).
  const sameReg=t=>(t.mgrReg||MGR.region)===(you.mgrReg||MGR.region);
  MGR_CAR_JOIN={teams:extras.filter(sameReg), obj:{}, rec:{}, injected:{}, before:null, after:null, leadId:you.mgrId};
  // Отсечка открытого этапа Ласт Ченса — по ней камера переходит к прошедшему составу (mgrCarMaybeSwap).
  try{ const me=ev.ck==='major' ? careerMajorOn(ev.day) : null;
    if(me && me.stage==='lcq' && !me.yx && !me.y21 && !me.y22 && !me.y23 && !me.y24)
      MGR_CAR_JOIN.cut=ccScaleStage(ccMajorStageSpec('lcq', me.n)).cut || ccTeams(CAREER_CUP_CUT); }catch(e){}
  mgrCarHooks(true);
  let lead=null;
  try{ lead=await mgrCarRun(ev, you, quiet, fast); } finally { mgrCarHooks(false); }
  const J=MGR_CAR_JOIN; MGR_CAR_JOIN=null;
  if(!J) throw RUN_ABANDONED;   // этот вечер уже сменил новый (его состояние забрал он)
  // Ведущий без строки журнала (сессия отборов) — его место из той же общей таблицы.
  if(lead && !(lead.rows||[]).length && J.rec._you){ const y=J.rec._you; lead.rows=[{season:CAREER.career.season, day:ev.day, place:y.place, of:y.of, pts:y.pts, elims:y.elims, wins:y.wins, kind:ev.ck, prize:0, shared:true}]; }
  let parts=[{tm:you, res:lead}], rest=extras;
  if(J.swap){
    // Раннер дальше шёл за другим составом: его строки — прошедшему; свой — место из общей таблицы, прогресс — как до вечера.
    const to=extras.find(t=>t.mgrId===J.swap.to);
    if(to){
      const stTo=(MGR.tcar=MGR.tcar||{})[to.mgrId]=(MGR.tcar[to.mgrId]||{division:(CAREER.career.division||1), log:[], tokens:[]});
      if(J.after) MGR_CAR_COPY.forEach(k=>{ if(JSON.stringify(J.before[k])!==JSON.stringify(J.after[k])) stTo[k]=J.after[k]===undefined ? undefined : JSON.parse(JSON.stringify(J.after[k])); });
      stTo.log=(stTo.log||[]).filter(x=>!(x.day===ev.day && x.kind===ev.ck)).concat((lead && lead.rows)||[]).slice(-120);
      const stFrom=MGR.tcar[you.mgrId]||{};
      const y=J.rec[J.swap.from]||{};
      // Этап, исход которого известен точно (mgrCarExact), — прогресс как до вечера плюс свой исход; иначе как было.
      const exact=mgrCarExactKind(ev);
      if(J.before && (exact || !J.fromAlive)) MGR_CAR_COPY.forEach(k=>{ if(J.before[k]===undefined) delete stFrom[k]; else stFrom[k]=JSON.parse(JSON.stringify(J.before[k])); });
      const exF=exact && y.place ? mgrCarExact(ev, you, y, J, stFrom) : null;
      const own={season:CAREER.career.season, day:ev.day, place:y.place||0, of:y.of||0, pts:y.pts||0, elims:y.elims||0, wins:y.wins||0, kind:ev.ck, prize:Math.round((y.prize||0)/Math.max(1,(you.squad||[]).length)), passed:exF ? exF.passed : (J.fromAlive ? undefined : false), shared:true};
      stFrom.log=(stFrom.log||[]).filter(x=>!(x.day===ev.day && x.kind===ev.ck)).concat([own]).slice(-120);
      MGR.tcar[you.mgrId]=stFrom;
      parts=[{tm:to, res:lead}, {tm:you, res:{rows:[own], got:y.prize||0}}];
      rest=extras.filter(t=>t!==to);
      delete J.rec[J.swap.from];
    }
  }
  const lrow=lead && (lead.rows||[]).slice(-1)[0];
  const alone=[];
  for(const tm of rest){
    const rec=J.rec[tm.mgrId];
    if(!rec){ alone.push(tm); continue; }   // в общий вечер не попал — свой (ниже)
    /* Один вечер — одна симуляция (его Notion 8.10: «два раза симулируется кап, надо чтоб один раз»). Ведущий строку не
       записал (сессия отборов Reload пишет итог в конце) или исход спорный — состав НЕ переигрывает вечер: место — из общей
       таблицы, прогресс ведущего копируется, только когда исход тот же. */
    const lp=lrow ? (lrow.place||0) : 0, lpass=lrow ? lrow.passed : undefined;
    const st=(MGR.tcar=MGR.tcar||{})[tm.mgrId]=(MGR.tcar[tm.mgrId]||{division:(CAREER.career.division||1), log:[], tokens:[]});
    // Кубок, финал недели, Мейджор, Reload — исход состава считается по его собственному месту и записям мира (mgrCarExact).
    const ex=mgrCarExact(ev, tm, rec, J, st);
    let same=false;
    if(!ex){
    /* Исход ведущего неизвестен (строки нет или без passed) — прогресс копируется, только если состав сыграл не хуже
       ведущего (его слово 8.10: «попадают команды, которые не квалились даже в финалы» — копировали вслепую). */
    same=(lpass==null) ? (lp>0 && rec.place<=lp) : ((lpass && rec.place<=lp) || (!lpass && rec.place>=lp));
    // Ведущий прошёл, а состав ниже него: прошёл ли и он — видно по таблице следующего раунда в записях ведущего (ники пары
    // появились там после вечера).
    if(!same && lpass!==false && J.after){ const b=JSON.stringify(J.before||{}), a=JSON.stringify(J.after);
      const hs=(tm.squad||[]).map(c=>JSON.stringify(String(c.handle)));
      const occ=(t,h)=>t.split(h).length-1;   // ники были и в таблице прошлого раунда — считаем, прибавились ли
      if(hs.length && hs.every(h=>occ(a,h)>occ(b,h))) same=true; }
    if(same && J.after){ MGR_CAR_COPY.forEach(k=>{ if(JSON.stringify(J.before[k])!==JSON.stringify(J.after[k])) st[k]=J.after[k]===undefined ? undefined : JSON.parse(JSON.stringify(J.after[k])); }); }
    }
    const row={season:CAREER.career.season, day:ev.day, place:rec.place, of:rec.of, pts:rec.pts||0, elims:rec.elims||0, wins:rec.wins||0,
               kind:ev.ck, stage:lrow ? lrow.stage : undefined, passed:ex ? ex.passed : (same ? lpass : undefined), prize:Math.round((rec.prize||0)/Math.max(1, (tm.squad||[]).length)), shared:true};
    const s2=MGR.tcar[tm.mgrId]; s2.log=(s2.log||[]).filter(x=>!(x.day===ev.day && x.kind===ev.ck)).concat([row]).slice(-120);
    parts.push({tm, res:{rows:[row], got:rec.prize||0}});
  }
  /* Не попавшие в лобби ведущего (другой хит, другой регион) играют свой вечер — и тоже вместе: следующий из них ведёт,
     составы его хита садятся к нему (раньше каждый играл свой хит отдельно, и два состава одного хита симулировали его
     дважды, видя друг друга чужими строками). */
  if(alone.length===1) parts.push({tm:alone[0], res:await mgrCarSolo(ev, alone[0])});
  else if(alone.length>1) parts.push(...await mgrCarNight(ev, alone, alone[0], true, true));
  return parts;
}
/* ТОЧНЫЙ ИСХОД СОСТАВА, КОТОРЫЙ ИГРАЛ В ЛОББИ ВЕДУЩЕГО (жалобы 20.10: «ласт ченс сломан», «в финалах дивизиона играет
   тот, кто не прошёл»). Раньше прогресс такого состава был копией прогресса ведущего, «если исход тот же», а при
   спорном исходе не писался вовсе — и состав, сыгравший финал Мейджора, играл его ещё раз назавтра, не прошедший
   Плей-Ин шёл на второй день Плей-Ина, прошедший кубок без ведущего оставался без финала недели, а победитель игры в
   лобби Ласт Ченса билета не получал. Для этапов, правила которых известны, исход теперь считается по месту самого
   состава в общей таблице (J.rec) и по записям мира после вечера (кто записан прошедшим), и пишется так, как написал
   бы раннер карьеры за него самого. Остальные турниры — прежним правилом. */
// Свой вечер состава, не попавшего в лобби ведущего (другой хит, другой регион): тоже без чужих строк с людьми клуба.
async function mgrCarSolo(ev, tm){
  MGR_CAR_JOIN={teams:[], obj:{}, rec:{}, injected:{}, before:null, after:null, leadId:tm.mgrId};
  mgrCarHooks(true);
  try{ return await mgrCarRun(ev, tm, true, true); } finally { mgrCarHooks(false); MGR_CAR_JOIN=null; }
}
function mgrCarMajorOf(ev){
  let me=null; try{ me=careerMajorOn(ev.day); }catch(e){ me=null; }
  return (me && !me.yx && !me.y21 && !me.y22 && !me.y23 && !me.y24 && CC_MAJOR_ORDER.indexOf(me.stage)>=0) ? me : null;
}
function mgrCarExactKind(ev){
  if(ev.ck==='cup' || ev.ck==='final' || ev.ck==='reload') return true;
  return ev.ck==='major' && !!mgrCarMajorOf(ev);
}
function mgrCarExact(ev, tm, rec, J, st){
  if(!rec || !st || !mgrCarExactKind(ev)) return null;
  const cr=CAREER.career, key=mgrCarKey(tm);
  const inRows=rows=>Array.isArray(rows) && rows.some(r=>r!=='you' && mgrRowKey(r)===key);
  const topCut=n=>(J.sorted||[]).slice(0, n);
  cr.day=ev.day;   // сессия кубка, день Мейджора и Reload читаются от сегодняшнего дня
  if(ev.ck==='final'){ delete st.wf; return {passed:undefined}; }   // билет на финал недели потрачен
  if(ev.ck==='cup'){
    if((st.division||1)!==1) return null;
    // Понедельник дивизиона 1 ничего не решает: очки в банке — таблица всего поля (cr.d1), она одна на всех.
    if(careerCupSession()===1){ if(J.after && J.after.d1) st.d1=JSON.parse(JSON.stringify(J.after.d1)); return {passed:undefined}; }
    const passed=rec.place<=careerCupCut(1);
    if(passed) st.wf={monday:careerMonday(ev.day), cut:J.wfCut||((J.after && J.after.wf && J.after.wf.cut)||'')};
    else delete st.wf;
    return {passed};
  }
  if(ev.ck==='reload'){
    const re=careerReloadOn(ev.day); if(!re) return null;
    if(careerReloadBanking(re)) return {passed:undefined};
    const cut=ccScaleStage(CC_RELOAD_STAGE[re.stage]).cut, NEXT={playin:'heat', heat:'final'};
    let passed=rec.place<=cut;
    if(NEXT[re.stage]){
      const rs=cr.relSeed, ok=!!(rs && rs.season===cr.season && rs.set===re.set && rs.next===NEXT[re.stage] && Array.isArray(rs.through));
      if(ok) passed=inRows(rs.through);
      // Ведущий не прошёл — записи прошедших нет (её пишет только прошедший): пишем её из той же таблицы, чтобы следующую
      // стадию состав играл с теми, с кем вышел.
      else if(passed && J.sorted) cr.relSeed={season:cr.season, size:careerSquadSize(), set:re.set, next:NEXT[re.stage], through:topCut(cut).map(ccStageSeatRow), out:null, pending:null};
    }
    if(passed) st.reload={series:re.series, got:re.stage};   // не прошёл — раннер ничего не пишет; место на ЛАН — mgrCarSeatSync
    return {passed};
  }
  const me=mgrCarMajorOf(ev); if(!me) return null;
  const ms=cr.majorSeed, msOk=!!(ms && ms.n===me.n && ms.season===cr.season);
  const spec=s=>ccScaleStage(ccMajorStageSpec(s, me.n));
  const prev=(st.major && st.major.n===me.n) ? st.major : null;
  let passed=false;
  if(me.stage==='playin'){
    passed=msOk ? inRows(ms.rows) : rec.place<=spec('playin').cut;
    // Таблицу Плей-Ина пишет только прошедший ведущий; без неё хиты сеялись бы силой, а не финишем.
    if(passed && !msOk && J.sorted) cr.majorSeed={n:me.n, season:cr.season, size:careerSquadSize(), rows:topCut(spec('playin').cut).map(ccMajorSeatRow)};
  } else if(me.stage==='heats'){
    passed=msOk ? inRows(ms.through) : ((rec.wins||0)>0 || rec.place<=spec('heats').cut);
  } else if(me.stage==='lcq' && ccIs2025()){
    // 2025: Ласт Ченс (и раунд 1 Showdown) проходят местом, как у раннера (lcByPlace).
    passed=rec.place<=spec('lcq').cut;
    // Прошедшие Ласт Ченс Мейджора играют лобби завтра — список комнаты свой у каждого состава (cr.majorLc, своя строка — 'you').
    if(passed && ccMajLc2025(me)) st.majorLc={n:me.n, season:cr.season, rows:topCut(spec('lcq').cut).map(t=>mgrCarKey(t)===key ? 'you' : ccMajorSeatRow(t))};
  } else if(me.stage==='lcq'){
    // 2026: билет — победа в лобби Ласт Ченса (в Мейджоре 1 — место в лобби по очкам), как у ведущего в раннере.
    const inLobby=rec.stage===L().ccMajLobby;
    const seats=ccLcLobbySeats(me, 1);
    passed=inLobby && (ccLcByPoints(me) ? rec.place<=seats : (rec.wins||0)>0);
  } else if(me.stage==='lclobby'){
    passed=(msOk && Array.isArray(ms.lcq)) ? inRows(ms.lcq) : ((rec.wins||0)>0 || rec.place<=spec('lclobby').cut);
  }
  if(me.stage==='final'){ st.major={n:me.n, got:'final', pass:'final', ticket:false}; return {passed:undefined}; }
  st.major={n:me.n, got:me.stage, pass:passed ? me.stage : (prev ? prev.pass||null : null),
            ticket:(passed && (me.stage==='heats' || me.stage==='lclobby' || (me.stage==='lcq' && !ccMajLc2025(me)))) ? true : !!(prev && prev.ticket)};
  return {passed};
}
// Один вечер одной команды раннером карьеры. quiet — без вопросов; fast — ещё и без анимации (перемотка, вторые команды).
async function mgrCarRun(ev, tm, quiet, fast){
  const cr=CAREER.career;
  cr.day=ev.day;
  mgrTeamIn(tm);
  let res=null, hold=null;
  const next={type:ev.ck, id:ev.cid, title:ev.name, label:ev.name, sub:'', day:ev.day};
  try{
    if(!careerCanPlayKindOn(ev.day, ev.ck)) return null;
    if(quiet) CC_FF={until:ccAddDays(ev.day, 1), played:[], trained:0, from:{day:ev.day, div:cr.division, balance:cr.balance||0, earnings:cr.earnings||0, reach:0, ovr:CAREER.player.ovr}};
    if(fast){ skipAnimation=true; hold=setInterval(()=>{ skipAnimation=true; }, 10); }
    // Как careerPlay, но без окон «метка высадки» и «состав сборной»: их ответ пришёл бы, когда команда уже встала.
    try{ const set=careerNightSet(next); useLandingSet((set && ZONE_SETS[set]) ? set : careerBrSet()); }catch(e){ try{ useLandingSet(careerBrSet()); }catch(e2){} }
    CC_MP_NIGHT=String(next.type)+':'+String(next.id||'');
    try{ ccEvDeltaStart(ccEvKey(next, ev.day)); }catch(e){}
    if(MGR_CAR_JOIN) MGR_CAR_JOIN.before=JSON.parse(JSON.stringify(MGR_CAR_COPY.reduce((o,k)=>{ o[k]=cr[k]; return o; }, {})));
    if(MGR_SEED_SWAP) MGR_SEED_SWAP.ran=true;   // 'you' в записях мира после вечера — строка того, кем раннер закончил
    await careerPlayRun(next);
    if(MGR_CAR_JOIN) MGR_CAR_JOIN.after=JSON.parse(JSON.stringify(MGR_CAR_COPY.reduce((o,k)=>{ o[k]=cr[k]; return o; }, {})));
  } finally {
    if(hold) clearInterval(hold);
    if(quiet) CC_FF=null;
    res=mgrTeamOut();
    cr.day=ev.day;
  }
  return res;
}
/* ВЫПЛАТЫ ВЕЧЕРА КАРЬЕРЫ — В «КЛУБЫ ПО СЕЗОНУ» (MGR.ctab) И ТАБЛИЦЫ МИРА. Каждая выплата раннера (careerMoneyAdd: финал
   недели, Reload, кубок, Мейджор; два раунда — две выплаты) снимается сразу, пока места и очки те, что в таблице:
   первые MGR_RESULTS_ROWS мест, все составы клуба и все, кому заплатили. Приз — весь состав (как J.rec.prize). */
let MGR_CAR_PAYS=[];
function mgrCarPayNote(ranked, prize){
  if(!ranked || !ranked.length || !MGR || !MGR.club) return;
  const rows=[];
  ranked.forEach((t, i)=>{
    if(!t) return;
    const p=Math.round(prize(i+1, t)||0), club=!!(t.isYou || t.isClub);
    if(!(p>0 || club || i<MGR_RESULTS_ROWS)) return;
    const sq=t.squad||[];
    let orgs=[...new Set(sq.map(c=>{ try{ return mgrOrgOf(c); }catch(e){ return null; } }).filter(Boolean))];
    if(club && orgs.indexOf(MGR.club.name)<0) orgs=[MGR.club.name].concat(orgs);
    rows.push({place:i+1, n:sq.map(c=>(c && (c.handle||c.nick))||'').filter(Boolean).join(' & ')||t.name||'-', orgs,
               pts:t.stagePts!=null ? Math.round(t.stagePts) : null, el:t.stageElims!=null ? t.stageElims : null, prize:p, mine:club || orgs.indexOf(MGR.club.name)>=0});
  });
  MGR_CAR_PAYS.push({n:ranked.length, rows});
}
function mgrCarWorldStore(ev, pays){
  if(!pays || !pays.length || !MGR) return;
  MGR.results=MGR.results||[];
  // Клуб сыграл вечер сам — мировая таблица того же события (без клуба, mgrWorldSim) больше не нужна: одна таблица на событие.
  if(ev.cid) MGR.results=MGR.results.filter(r=>!(r.id===ev.cid && r.day===ev.day && r.year===MGR.year && !r.played));
  if(!MGR.ctab || MGR.ctab.year!==MGR.year) MGR.ctab={year:MGR.year, by:{}};
  const counted=new Set();
  pays.forEach((p, k)=>{
    const id=ev.id+(k ? '#'+k : ''), last=k===pays.length-1;
    if(MGR.results.some(r=>r.id===id && r.day===ev.day && r.year===MGR.year)) return;
    MGR.results.unshift({id, day:ev.day, year:MGR.year, name:ev.name+(pays.length>1 ? ' · '+(k+1) : ''), played:true, n:p.n,
      rows:p.rows.filter(r=>r.place<=MGR_RESULTS_ROWS || r.mine), mode:ev.mode});
    p.rows.forEach(row=>{ if(!row.orgs.length) return; row.orgs.forEach(o=>{ const b=MGR.ctab.by[o]=MGR.ctab.by[o]||{org:o, prize:0, wins:0, top3:0, events:0};
      b.prize+=Math.round((row.prize||0)/row.orgs.length);
      if(!counted.has(o)){ counted.add(o); b.events++; }
      if(last){ if(row.place===1) b.wins++; if(row.place<=3) b.top3++; } }); });
  });
  MGR.results=MGR.results.slice(0, MGR_RESULTS_MAX);
}
// Итог вечера команды — в журнал клуба, кассу, мораль и ленту (как у Victory-капа, mgrAfterResults).
function mgrCarHarvest(ev, parts){
  try{ mgrCarWorldStore(ev, MGR_CAR_PAYS); }catch(e){ console.error('mgrCarWorldStore', e); }
  MGR_CAR_PAYS=[];
  const row={day:ev.day, kind:'night', name:ev.name, car:ev.ck, teams:[]};
  let clubGot=0;
  parts.forEach(p=>{
    const tm=p.tm, last=(p.res && p.res.rows || []).slice(-1)[0];
    if(!last) return;
    const prize=Math.round(p.res.got||0);
    clubGot+=Math.round(prize*MGR_CUT*mgrOwnShare(tm.mgrId));
    const kills={}; (tm.squad||[]).forEach(c=>{ kills[c.handle]=0; });
    row.teams.push({id:tm.mgrId, name:mgrPlainName(tm), place:last.place||0, of:last.of||0, pts:last.pts||0, elims:last.elims||0, wins:last.wins||0, prize,
                    kills, stage:last.stage||null, passed:last.passed, final:!last.stage || last.stage==='final'});
  });
  MGR.skipped=(MGR.skipped||[]).concat([ev.id+'|'+ev.day]);
  MGR_CAR_CACHE=null;
  if(row.teams.length) mgrAfterResults(ev, row, clubGot);
  return {row, clubGot};
}
/* ПРО-АМ В МЕНЕДЖЕРЕ (его слово 9.10: «делай, только травмы не надо» — Про-Ам был в списке несделанного). Как в карьере
   игрока (runCareerProAm, CC_PROAM_EVENTS): пишет сам Fortnite за CC_PROAM_INVITE_DAYS до остановки, зовёт громкие имена —
   здесь это игроки клуба, которые по рейтингу входят в девятнадцать про, из которых собирается поле Про-Ама
   (ccProAmField берёт сцену сверху: careerRealPlayers по убыванию овера). Клуб решает, отпускать ли; креатора игрок
   выбирает сам (его слово 8.10: «он сам решает, с кем играть») — первым из списка карьеры (свой регион, потом аудитория),
   двое из клуба одного креатора не берут. Вечер — раннером карьеры, у каждого свой (пара «про + креатор», не общее
   лобби клуба); приз — половина пары, как у ccShareOf; клубу — его доля, как с любого вечера. */
function mgrTProAm(){
  return ({
    ru:{ask:(h,ev,c,d,m)=>'Fortnite зовёт '+h+' на '+ev+' ('+c+', '+d+'): пара «про + креатор», с кем — решит сам, хочет '+m+'. Отпустить?', a:'Отпустить', b:'Не отпускать'},
    fr:{ask:(h,ev,c,d,m)=>'Fortnite invite '+h+' au '+ev+' ('+c+', '+d+') : duo « pro + créateur », il choisit lui-même — il veut '+m+'. Le laisser partir ?', a:'Accepter', b:'Refuser'},
    it:{ask:(h,ev,c,d,m)=>'Fortnite invita '+h+' al '+ev+' ('+c+', '+d+'): coppia «pro + creator», sceglie lui — vuole '+m+'. Lasciarlo andare?', a:'Lascia andare', b:'Rifiuta'},
    pt:{ask:(h,ev,c,d,m)=>'A Fortnite convida '+h+' para o '+ev+' ('+c+', '+d+'): dupla «pro + criador», ele escolhe — quer '+m+'. Liberar?', a:'Liberar', b:'Recusar'},
    de:{ask:(h,ev,c,d,m)=>'Fortnite lädt '+h+' zum '+ev+' ein ('+c+', '+d+'): Duo „Pro + Creator", er wählt selbst — er will '+m+'. Freigeben?', a:'Freigeben', b:'Ablehnen'},
    es:{ask:(h,ev,c,d,m)=>'Fortnite invita a '+h+' al '+ev+' ('+c+', '+d+'): dúo «pro + creador», elige él — quiere a '+m+'. ¿Dejarle ir?', a:'Dejar ir', b:'Rechazar'}
  })[LANG] || {ask:(h,ev,c,d,m)=>'Fortnite invites '+h+' to '+ev+' ('+c+', '+d+'): a pro + creator duo, he picks the creator himself — he wants '+m+'. Let him go?', a:'Let him go', b:'Decline'};
}
// Остановка Про-Ама в этот день, и игрок этого «соло-состава» (теневая карьера сидит) принял приглашение и ещё не ездил.
function mgrProAmCanOn(d){
  const ev=careerProAmOn(d); if(!ev) return false;
  const label=ccProAmKey(ev);
  if(ccProAmDone(label)) return false;
  const inv=careerProAmInv(label);
  return !!inv && inv.state==='yes';
}
function mgrProAmTick(){
  if(!MGR || !MGR.club || MGR.tswap || !CAREER || !CAREER.career) return;
  const today=CAREER.career.day; let day=today, ev=null;
  for(let i=0; i<=CC_PROAM_INVITE_DAYS; i++){ ev=careerProAmOn(day); if(ev) break; day=ccAddDays(day, 1); }
  if(!ev) return;
  const label=ccProAmKey(ev), tag=CAREER.career.season+'|'+label;
  MGR.proam=MGR.proam||{}; if(MGR.proam[tag]) return;
  MGR.proam[tag]={sent:today};
  let pool=[]; try{ pool=careerRealPlayers(new Set(), careerRng(ccHashStr('mgrproam|'+tag+'|'+MGR.year)), 'all'); }catch(e){ pool=[]; }
  const ovrs=pool.map(p=>ccCardOvr(p)||0).sort((a,b)=>b-a);
  const bar=ovrs.length ? ovrs[Math.min(ovrs.length, CC_PROAM_TEAMS-1)-1] : 999;
  const mine=MGR.teams.flatMap(t=>t.cards).map(h=>({h, o:ccCardOvr(mgrCard(h))||0})).filter(x=>x.o>=bar).sort((a,b)=>b.o-a.o).slice(0, 3);
  if(!mine.length) return;
  const T=mgrTProAm(), P=ccProAmEvent(label), city=(L().ccCity && L().ccCity[P.city]) || P.city;
  let picks=[]; try{ picks=careerProAmPickList(); }catch(e){ picks=ccProAmCreators(); }
  MGR.inbox=MGR.inbox||[];
  mine.forEach((x, i)=>{ const mate=picks[i]; if(!mate) return;
    MGR.inbox.unshift({id:'proam|'+tag+'|'+hKey(x.h), day:today, kind:'event', ev:'proam', h:x.h, label, pday:day, mate, a:T.a, b:T.b,
      text:T.ask(x.h, (L()[ev.label]||ev.label), city, ccDayLabel(day), mate)}); });
}
function mgrProAmAnswer(m, ok){
  if(!ok) return true;
  const id='s:'+hKey(m.h);
  const st=(MGR.tcar=MGR.tcar||{})[id]=(MGR.tcar[id]||{division:(CAREER.career.division||1), log:[], tokens:[]});
  st.proamInvs=st.proamInvs||{};
  st.proamInvs[m.label]={season:CAREER.career.season, state:'yes', mate:m.mate, day:m.pday, label:m.label};
  MGR_CAR_CACHE=null;
  return true;
}
function mgrCarTeams(ev){
  const club=mgrClubTeams(mgrEvSize(ev)).concat(mgrAcadTeams(mgrEvSize(ev)));
  return (ev.teams||[]).map(id=>club.find(t=>t.mgrId===id)).filter(Boolean);
}
// Перемотка: все команды — без вопросов и анимации.
async function mgrCarAuto(ev){
  MGR_CAR_PAYS=[];
  const teams=mgrCarTeams(ev);
  const parts=teams.length ? await mgrCarNight(ev, teams, teams[0], true, true) : [];
  try{ document.getElementById('majorStages').innerHTML=''; }catch(e){}
  mgrCarHarvest(ev, parts);
  mgrSave();
}
// «Играть» / «Симулировать»: остальные команды клуба — быстро, выбранная — на карте (Играть — с вопросами).
async function mgrPlayCar(ev){
  await mgrWorldCatchUpLive(ev.day);
  MGR_CAR_PAYS=[];
  mgrAdvanceTo(ev.day);
  const teams=mgrCarTeams(ev);
  if(!teams.length){ MGR.skipped=(MGR.skipped||[]).concat([ev.id+'|'+ev.day]); MGR_CAR_CACHE=null; mgrSave(); mgrOpenHub(); return; }
  // Вопрос «за каким составом смотреть» — и перед «Симулировать» (его слово 8.10); остальные — в том же лобби, в таблице.
  const you=teams.length>1 ? await mgrPickTeam(teams) : teams[0];
  mgrScreenReset();
  let parts=[], watch=null;
  /* Ушёл с экрана, пока вечер ждёт клика (лут руками, высадка): ожидание само не отменится, а состав клуба так и
     остался бы подменён, и вечер пропал бы из календаря. Обрыв прогона завершает вечер сразу. */
  const gen0=runGeneration;
  const left=new Promise((res, rej)=>{ watch=setInterval(()=>{ if(runGeneration!==gen0) rej(RUN_ABANDONED); }, 300); });
  try{ parts=await Promise.race([mgrCarNight(ev, teams, you, !!MGR_SIM_MODE, false), left]); clearInterval(watch); }
  catch(e){   // тестер 8.10: после вечера — пустая страница. Ошибка вечера не должна оставлять экран без клуба.
    clearInterval(watch); console.error('mgrPlayCar', e); try{ mgrCarHooks(false); }catch(e2){} MGR_CAR_JOIN=null; try{ mgrTeamOut(); }catch(e2){}
    // Ушёл с экрана посреди вечера: это не поломка, вечер остаётся в календаре (раньше FNCS вычёркивался навсегда).
    const left=e===RUN_ABANDONED;
    if(!left){ try{ ccErrLog('err', 'mgrPlayCar: '+String(e && e.message || e), String(e && e.stack || '').split('\n')[1]||''); }catch(e2){}
      MGR.skipped=(MGR.skipped||[]).concat([ev.id+'|'+ev.day]); }
    MGR_CAR_CACHE=null; CAREER_RUN=false; removeSkipButton(); mgrSave(); if(!left) mgrAfterNight(); return;
  }
  removeSkipButton();
  const h=mgrCarHarvest(ev, parts);
  CAREER_RUN=false;
  mgrSave();
  // Экран раннера уже нарисовал свою кнопку «в карьеру» (careerBackToHub → mgrAfterNight); итог клуба — под ним.
  if(h.row.teams.length) mgrReportBox(ev.name, h.row.teams, h.clubGot);
}
// FNCS: квалификация (6 игр, топ-33 дуо в пересчёте на формат) → финал (10 игр, призовые финала сезона).
async function mgrPlayFncs(ev){
  const T=mgrT(), T2=mgrT2(), cr=CAREER.career;
  const size={duo:2, trio:3, squad:4}[ev.mode]||careerSquadSize();
  if(size>1 && !mgrFillShort(size)){ mgrShortAsk(ev, size); return; }   // неполный: запас встаёт сам, иначе — окно выбора
  await mgrWorldCatchUpLive(ev.day);
  mgrAdvanceTo(ev.day);
  const prevMode=CARD_MODE, prevSize=squadSize, prevDrafted=drafted, prevSet=ACTIVE_LANDING_SET;
  const club=mgrClubTeams(size).concat(mgrAcadTeams(size)), clubCards=club.flatMap(t=>t.squad);
  if(mgrFac('boot')) club.forEach(t=>{ t.pow+=1; });   // буткемп-программа перед FNCS
  CARD_MODE=true; squadSize=size; drafted=clubCards;
  try{ useLandingSet(careerBrSet()); }catch(e){}
  mgrScreenReset();
  const qSize=ccTeams(100);
  const qField=[...club, ...careerCupField(cr, clubCards, Math.max(1, qSize-(club.length-1)), 'mgrq|'+ev.id, true, (typeof CC_FIELD_SHARP!=='undefined' && CC_FIELD_SHARP.final) || undefined)];
  MGR_NIGHT=club;
  club.forEach(t=>{ t._mgrStyle=t._mgrStyle||'bal'; });
  mgrSetYou(club, await mgrPickTeam(club));
  const qRanked=await mgrRunStage(qField, club, 6, victoryR1Points, CC_VICTORY_R1_KILL, ev.name+' · '+T2.fncsQ, qField.length);
  const cut=ccTeams(33);
  const finalists=qRanked.slice(0, cut);
  const rows=[]; let clubGot=0, note=[];
  club.forEach(tm=>{ const p=qRanked.indexOf(tm)+1; if(p>cut){ note.push(T2.out(mgrPlainName(tm))); rows.push({id:tm.mgrId, name:mgrPlainName(tm), place:p, of:qRanked.length, pts:tm.stagePts||0, elims:tm.stageElims||0, wins:tm.wins||0, prize:0, stage:T2.fncsQ, final:false}); } });
  const inFinal=club.filter(tm=>finalists.indexOf(tm)>=0);
  let ranked=qRanked;
  if(inFinal.length){
    inFinal.forEach(tm=>note.push(T2.qualified(mgrPlainName(tm))));
    finalists.forEach(t=>{ t.stagePts=0; t.stageElims=0; t.stageLog=[]; t.wins=0; });
    { const me=inFinal.find(t=>t.isYou) || inFinal[0]; inFinal.forEach(t=>{ t.isYou=(t===me); }); }
    finalists.forEach(t=>{ if(club.indexOf(t)<0) t.isYou=false; });
    MGR_NIGHT=inFinal;
    const prevDay=CC_PRIZE_DAY; CC_PRIZE_DAY=ev.day;
    ranked=await mgrRunStage(finalists, inFinal, 10, majorPoints, CC_M24_KILL, ev.name+' · '+T2.fncsF, finalists.length);
    try{ mgrWorldStore(ev, ranked, true); }catch(e){}
    inFinal.forEach(tm=>{
      const place=ranked.indexOf(tm)+1; let prize=0; try{ prize=Math.round(majorPrize(place)/Math.max(1, careerSquadSize())*size); }catch(e){}
      clubGot+=Math.round(prize*MGR_CUT*mgrOwnShare(tm.mgrId));
      rows.push({id:tm.mgrId, name:mgrPlainName(tm), place, of:ranked.length, pts:tm.stagePts||0, elims:tm.stageElims||0, wins:tm.wins||0, prize, stage:T2.fncsF, kills:mgrKillsOf(tm)});
    });
    try{ careerPrAdd(ranked, {div:1, kind:'major', stage:'final'}); }catch(e){}
    const focus=inFinal.find(t=>t.isYou) || inFinal[0];
    const shell=createStageCardShell(ev.name+' · '+T2.fncsF+' — '+ranked.length);
    try{ await revealStageLog(focus, shell, true); finalizeStageCard(shell, ranked.indexOf(focus)+1, ranked.length, focus.stagePts||0, null, focus.gotVR, ''); }catch(e){}
    try{ await revealStandings(shell, ranked, focus, 0, null, null, p=>{ try{ return Math.round(majorPrize(p)/Math.max(1, careerSquadSize())*size); }catch(e){ return 0; } }); }catch(e){}
    CC_PRIZE_DAY=prevDay;
  }
  const row={day:ev.day, kind:'night', name:ev.name, fncs:true, teams:rows};
  mgrAfterResults(ev, row, clubGot);
  removeSkipButton();
  mgrReportBox(ev.name, rows, clubGot, note.map(esc).join(' · '));
  CARD_MODE=prevMode; squadSize=prevSize; drafted=prevDrafted; try{ useLandingSet(prevSet); }catch(e){}
  CAREER_RUN=false;
  mgrSave();
}
function mgrAfterNight(){
  document.documentElement.classList.remove('ev-pal', 'ev-classic', 'ev-light');
  if(CAREER && CAREER.career){ CAREER.career.day=ccAddDays(CAREER.career.day, 1); }
  MGR_DREW=null;   // после матча — наверх, а не туда, где кончился экран результатов (его слово 8.10)
  mgrSave(); mgrOpenHub(); mgrSackCheck();
  try{ window.scrollTo(0, 0); const b=document.getElementById('mgBody'); if(b) b.scrollTop=0; }catch(e){}
}

/* ===== МЕНЕДЖЕР 22.11 (его «делай» на список «что в карьере менеджера изменить или добавить») =====
   Discord клуба, клуб-соперник сезона, скримы против выбранного клуба, буткемп перед турниром, стримы игроков (доход клуба),
   просьба игрока стримить больше, итоги сезона карточками. Числа - решение, не замер. */
const MGR_T22={
  ru:{discord:'Discord', general:'general', results:'results', scrims:'scrims', members:'участники',
    welcome:n=>'добро пожаловать, @'+n, welcome2:'погнали', winTop:(e,p)=>'#'+p+' на '+e+'!! ПОГНАЛИ', winTop2:'горжусь этим составом',
    bad:(e,p)=>'#'+p+' на '+e+'. идём дальше', bad2:'разбор завтра в 12:00', moan:'@менеджер можем поговорить? мне не нравится, как всё идёт',
    talkBtn:'Поговорить', contract:'@менеджер что с моим контрактом? он кончается в этом сезоне', contractBtn:'К составу',
    rivalLine:c=>'опять '+c+' в этом сезоне. в этот раз мы их обгоним', scrimLine:(c,w,l)=>'скримы с '+c+': '+w+'-'+l,
    noResults:'Результатов пока нет.', noScrims:'На этой неделе скримов не было. Соперника выбирают в «Клуб» → «Тренировки».',
    rivalTitle:'Клуб-соперник', rivalScore:(a,b)=>'В этом сезоне '+a+':'+b+' по очным турнирам', rivalNone:'В этом сезоне пока не пересекались',
    rivalEndW:c=>'Сезон выше, чем '+c+': доверие совета +3', rivalEndL:c=>'Сезон ниже, чем '+c+': доверие совета −1',
    scrimH:'Соперник по скримам', scrimN:'Неделя скримов - шесть игр против этого клуба: сыгранность первого состава +1, счёт - в Discord.', scrimAny:'Любой',
    bootTitle:'Буткемп', bootN:(e,c)=>'Неделя в буткемп-доме перед '+e+': +1.5 к силе на вечер, сыгранность +2. Стоит '+c, bootBtn:'Забронировать',
    bootOn:e=>'Буткемп перед '+e+' забронирован', bootNoCash:'Не хватает денег',
    contH:'Стримы игроков', contN:'Сколько игроки стримят. Клубу - 30% того, что они зарабатывают в эфире.',
    cOff:'Только игра', cSome:'Иногда стримят', cLots:'Стримят много', cOffN:'Без дохода и без усталости', cSomeN:'~10 эфиров в месяц',
    cLotsN:'~20 эфиров, усталость +3 в неделю, −0.5 к силе', contMonth:m=>'Стримы: '+m+' в месяц клубу',
    reqStream:h=>h+' хочет больше стримить: это фанаты и деньги, но меньше тренировок.', reqYes:'Разрешить', reqNo:'Отказать',
    wrapBtn:'Сезон в карточках', wTitle:y=>'Твой клуб '+y, wEv:'Сыграно вечеров', wEvS:(n,w)=>n+' вечеров · '+w+' побед', wBest:'Лучшее место',
    wMoney:'Призовые', wMoneyS:'Заработано на турнирах за сезон', wTop:'Лучший фраггер', wTopS:n=>n+' убийств', wBoard:'Оценка совета',
    wRival:c=>'Ты против '+c, wTroph:'Трофеи', wEnd:'До следующего сезона'},
  en:{discord:'Discord', general:'general', results:'results', scrims:'scrims', members:'members',
    welcome:n=>'welcome @'+n, welcome2:'lets get it', winTop:(e,p)=>'#'+p+' at '+e+'!! LETS GO', winTop2:'proud of this team',
    bad:(e,p)=>'#'+p+' at '+e+'. we go again', bad2:'review tomorrow 12:00', moan:'@manager can we talk? not happy with how things are going',
    talkBtn:'Talk', contract:'@manager what about my contract? it ends this season', contractBtn:'Open squad',
    rivalLine:c=>c+' again this season. we beat them this time', scrimLine:(c,w,l)=>'scrims vs '+c+': '+w+'-'+l,
    noResults:'No results yet.', noScrims:'No scrims this week. Pick an opponent in Club, Training.',
    rivalTitle:'Rival club', rivalScore:(a,b)=>'This season '+a+':'+b+' head to head', rivalNone:'Not met yet this season',
    rivalEndW:c=>'Finished ahead of '+c+': board confidence +3', rivalEndL:c=>'Finished behind '+c+': board confidence −1',
    scrimH:'Scrims opponent', scrimN:'A week of scrims is six games against this club: first squad chemistry +1, the score goes to Discord.', scrimAny:'Any',
    bootTitle:'Bootcamp', bootN:(e,c)=>'A week in a bootcamp house before '+e+': +1.5 power that evening, chemistry +2. Costs '+c, bootBtn:'Book',
    bootOn:e=>'Bootcamp booked before '+e, bootNoCash:'Not enough cash',
    contH:'Player streams', contN:'How much the players stream. The club takes 30% of what they earn on stream.',
    cOff:'Game only', cSome:'Some streams', cLots:'Stream a lot', cOffN:'No income, no fatigue', cSomeN:'~10 streams a month',
    cLotsN:'~20 streams, fatigue +3 a week, −0.5 power', contMonth:m=>'Streams: '+m+' a month to the club',
    reqStream:h=>h+' wants to stream more: fans and money, but less practice.', reqYes:'Allow', reqNo:'Refuse',
    wrapBtn:'Season in cards', wTitle:y=>'Your club '+y, wEv:'Evenings played', wEvS:(n,w)=>n+' evenings · '+w+' wins', wBest:'Best finish',
    wMoney:'Prize money', wMoneyS:'Won in events this season', wTop:'Top fragger', wTopS:n=>n+' eliminations', wBoard:'Board grade',
    wRival:c=>'You vs '+c, wTroph:'Trophies', wEnd:'See you next season'},
  fr:{discord:'Discord', general:'general', results:'results', scrims:'scrims', members:'membres',
    welcome:n=>'bienvenue @'+n, welcome2:'on y va', winTop:(e,p)=>'#'+p+' à '+e+' !! ALLEZ', winTop2:'fier de cette équipe',
    bad:(e,p)=>'#'+p+' à '+e+'. on repart', bad2:'débrief demain 12h', moan:'@manager on peut parler ? je ne suis pas content de la situation',
    talkBtn:'Parler', contract:'@manager et mon contrat ? il finit cette saison', contractBtn:'Voir l’effectif',
    rivalLine:c=>'encore '+c+' cette saison. cette fois on passe devant', scrimLine:(c,w,l)=>'scrims contre '+c+' : '+w+'-'+l,
    noResults:'Pas encore de résultats.', noScrims:'Pas de scrims cette semaine. Choisis un adversaire dans Club, Entraînement.',
    rivalTitle:'Club rival', rivalScore:(a,b)=>'Cette saison '+a+':'+b+' en face à face', rivalNone:'Pas encore croisés cette saison',
    rivalEndW:c=>'Saison devant '+c+' : confiance du conseil +3', rivalEndL:c=>'Saison derrière '+c+' : confiance du conseil −1',
    scrimH:'Adversaire de scrims', scrimN:'Une semaine de scrims, c’est six parties contre ce club : cohésion de la première équipe +1, le score va sur Discord.', scrimAny:'N’importe',
    bootTitle:'Bootcamp', bootN:(e,c)=>'Une semaine en bootcamp avant '+e+' : +1,5 de puissance ce soir-là, cohésion +2. Coût '+c, bootBtn:'Réserver',
    bootOn:e=>'Bootcamp réservé avant '+e, bootNoCash:'Pas assez d’argent',
    contH:'Streams des joueurs', contN:'Combien les joueurs streament. Le club prend 30 % de ce qu’ils gagnent en live.',
    cOff:'Que le jeu', cSome:'Quelques streams', cLots:'Beaucoup de streams', cOffN:'Pas de revenu, pas de fatigue', cSomeN:'~10 lives par mois',
    cLotsN:'~20 lives, fatigue +3 par semaine, −0,5 de puissance', contMonth:m=>'Streams : '+m+' par mois au club',
    reqStream:h=>h+' veut streamer plus : des fans et de l’argent, mais moins d’entraînement.', reqYes:'Autoriser', reqNo:'Refuser',
    wrapBtn:'La saison en cartes', wTitle:y=>'Ton club '+y, wEv:'Soirées jouées', wEvS:(n,w)=>n+' soirées · '+w+' victoires', wBest:'Meilleure place',
    wMoney:'Gains', wMoneyS:'Gagné en tournois cette saison', wTop:'Meilleur fragger', wTopS:n=>n+' éliminations', wBoard:'Note du conseil',
    wRival:c=>'Toi contre '+c, wTroph:'Trophées', wEnd:'À la saison prochaine'},
  it:{discord:'Discord', general:'general', results:'results', scrims:'scrims', members:'membri',
    welcome:n=>'benvenuto @'+n, welcome2:'andiamo', winTop:(e,p)=>'#'+p+' a '+e+'!! ANDIAMO', winTop2:'orgoglioso di questa squadra',
    bad:(e,p)=>'#'+p+' a '+e+'. si riparte', bad2:'analisi domani alle 12', moan:'@manager possiamo parlare? non sono contento di come vanno le cose',
    talkBtn:'Parla', contract:'@manager e il mio contratto? scade questa stagione', contractBtn:'Apri la rosa',
    rivalLine:c=>'ancora '+c+' quest’anno. questa volta li superiamo', scrimLine:(c,w,l)=>'scrim contro '+c+': '+w+'-'+l,
    noResults:'Ancora nessun risultato.', noScrims:'Niente scrim questa settimana. Scegli un avversario in Club, Allenamento.',
    rivalTitle:'Club rivale', rivalScore:(a,b)=>'Quest’anno '+a+':'+b+' negli scontri diretti', rivalNone:'Non ancora incontrati quest’anno',
    rivalEndW:c=>'Stagione davanti a '+c+': fiducia del consiglio +3', rivalEndL:c=>'Stagione dietro a '+c+': fiducia del consiglio −1',
    scrimH:'Avversario scrim', scrimN:'Una settimana di scrim sono sei partite contro questo club: intesa della prima squadra +1, il punteggio va su Discord.', scrimAny:'Qualsiasi',
    bootTitle:'Bootcamp', bootN:(e,c)=>'Una settimana in bootcamp prima di '+e+': +1,5 di forza quella sera, intesa +2. Costa '+c, bootBtn:'Prenota',
    bootOn:e=>'Bootcamp prenotato prima di '+e, bootNoCash:'Soldi insufficienti',
    contH:'Stream dei giocatori', contN:'Quanto streammano i giocatori. Al club va il 30% di ciò che guadagnano in live.',
    cOff:'Solo gioco', cSome:'Qualche stream', cLots:'Tanti stream', cOffN:'Niente entrate, niente fatica', cSomeN:'~10 live al mese',
    cLotsN:'~20 live, fatica +3 a settimana, −0,5 di forza', contMonth:m=>'Stream: '+m+' al mese al club',
    reqStream:h=>h+' vuole streammare di più: fan e soldi, ma meno allenamento.', reqYes:'Permetti', reqNo:'Rifiuta',
    wrapBtn:'La stagione in carte', wTitle:y=>'Il tuo club '+y, wEv:'Serate giocate', wEvS:(n,w)=>n+' serate · '+w+' vittorie', wBest:'Miglior piazzamento',
    wMoney:'Montepremi', wMoneyS:'Vinto nei tornei in stagione', wTop:'Miglior fragger', wTopS:n=>n+' eliminazioni', wBoard:'Voto del consiglio',
    wRival:c=>'Tu contro '+c, wTroph:'Trofei', wEnd:'Alla prossima stagione'},
  pt:{discord:'Discord', general:'general', results:'results', scrims:'scrims', members:'membros',
    welcome:n=>'bem-vindo @'+n, welcome2:'bora', winTop:(e,p)=>'#'+p+' no '+e+'!! BORA', winTop2:'orgulho desse time',
    bad:(e,p)=>'#'+p+' no '+e+'. vamos de novo', bad2:'revisão amanhã 12h', moan:'@manager podemos conversar? não estou feliz com como as coisas vão',
    talkBtn:'Conversar', contract:'@manager e meu contrato? acaba nesta temporada', contractBtn:'Abrir elenco',
    rivalLine:c=>c+' de novo nesta temporada. dessa vez passamos eles', scrimLine:(c,w,l)=>'scrims contra '+c+': '+w+'-'+l,
    noResults:'Ainda sem resultados.', noScrims:'Sem scrims nesta semana. Escolha um adversário em Clube, Treino.',
    rivalTitle:'Clube rival', rivalScore:(a,b)=>'Nesta temporada '+a+':'+b+' no confronto direto', rivalNone:'Ainda não se cruzaram nesta temporada',
    rivalEndW:c=>'Temporada à frente de '+c+': confiança da diretoria +3', rivalEndL:c=>'Temporada atrás de '+c+': confiança da diretoria −1',
    scrimH:'Adversário de scrims', scrimN:'Uma semana de scrims são seis partidas contra esse clube: entrosamento do primeiro time +1, o placar vai pro Discord.', scrimAny:'Qualquer',
    bootTitle:'Bootcamp', bootN:(e,c)=>'Uma semana numa casa de bootcamp antes do '+e+': +1,5 de força naquela noite, entrosamento +2. Custa '+c, bootBtn:'Reservar',
    bootOn:e=>'Bootcamp reservado antes do '+e, bootNoCash:'Dinheiro insuficiente',
    contH:'Lives dos jogadores', contN:'Quanto os jogadores fazem live. O clube fica com 30% do que eles ganham ao vivo.',
    cOff:'Só jogo', cSome:'Algumas lives', cLots:'Muitas lives', cOffN:'Sem renda, sem cansaço', cSomeN:'~10 lives por mês',
    cLotsN:'~20 lives, cansaço +3 por semana, −0,5 de força', contMonth:m=>'Lives: '+m+' por mês ao clube',
    reqStream:h=>h+' quer fazer mais live: fãs e dinheiro, mas menos treino.', reqYes:'Permitir', reqNo:'Recusar',
    wrapBtn:'Temporada em cartas', wTitle:y=>'Seu clube '+y, wEv:'Noites jogadas', wEvS:(n,w)=>n+' noites · '+w+' vitórias', wBest:'Melhor colocação',
    wMoney:'Premiação', wMoneyS:'Ganho em torneios na temporada', wTop:'Maior fragger', wTopS:n=>n+' eliminações', wBoard:'Nota da diretoria',
    wRival:c=>'Você contra '+c, wTroph:'Troféus', wEnd:'Até a próxima temporada'},
  de:{discord:'Discord', general:'general', results:'results', scrims:'scrims', members:'Mitglieder',
    welcome:n=>'willkommen @'+n, welcome2:'los geht’s', winTop:(e,p)=>'#'+p+' bei '+e+'!! LOS GEHT’S', winTop2:'stolz auf dieses Team',
    bad:(e,p)=>'#'+p+' bei '+e+'. weiter geht’s', bad2:'Review morgen 12 Uhr', moan:'@manager können wir reden? ich bin unzufrieden, wie es läuft',
    talkBtn:'Reden', contract:'@manager was ist mit meinem Vertrag? er läuft diese Saison aus', contractBtn:'Zum Kader',
    rivalLine:c=>'wieder '+c+' diese Saison. diesmal sind wir vorne', scrimLine:(c,w,l)=>'Scrims gegen '+c+': '+w+'-'+l,
    noResults:'Noch keine Ergebnisse.', noScrims:'Diese Woche keine Scrims. Gegner wählst du unter Club, Training.',
    rivalTitle:'Rivale', rivalScore:(a,b)=>'Diese Saison '+a+':'+b+' im direkten Vergleich', rivalNone:'Diese Saison noch nicht begegnet',
    rivalEndW:c=>'Saison vor '+c+': Vertrauen des Vorstands +3', rivalEndL:c=>'Saison hinter '+c+': Vertrauen des Vorstands −1',
    scrimH:'Scrim-Gegner', scrimN:'Eine Scrim-Woche sind sechs Spiele gegen diesen Club: Chemie des ersten Teams +1, das Ergebnis geht in den Discord.', scrimAny:'Egal',
    bootTitle:'Bootcamp', bootN:(e,c)=>'Eine Woche im Bootcamp-Haus vor '+e+': +1,5 Stärke an dem Abend, Chemie +2. Kostet '+c, bootBtn:'Buchen',
    bootOn:e=>'Bootcamp vor '+e+' gebucht', bootNoCash:'Nicht genug Geld',
    contH:'Streams der Spieler', contN:'Wie viel die Spieler streamen. Der Club bekommt 30 % ihrer Stream-Einnahmen.',
    cOff:'Nur Spielen', cSome:'Ab und zu streamen', cLots:'Viel streamen', cOffN:'Keine Einnahmen, keine Müdigkeit', cSomeN:'~10 Streams im Monat',
    cLotsN:'~20 Streams, Müdigkeit +3 pro Woche, −0,5 Stärke', contMonth:m=>'Streams: '+m+' pro Monat an den Club',
    reqStream:h=>h+' will mehr streamen: Fans und Geld, aber weniger Training.', reqYes:'Erlauben', reqNo:'Ablehnen',
    wrapBtn:'Saison in Karten', wTitle:y=>'Dein Club '+y, wEv:'Gespielte Abende', wEvS:(n,w)=>n+' Abende · '+w+' Siege', wBest:'Beste Platzierung',
    wMoney:'Preisgeld', wMoneyS:'In Turnieren diese Saison gewonnen', wTop:'Bester Fragger', wTopS:n=>n+' Eliminierungen', wBoard:'Note des Vorstands',
    wRival:c=>'Du gegen '+c, wTroph:'Trophäen', wEnd:'Bis zur nächsten Saison'},
  es:{discord:'Discord', general:'general', results:'results', scrims:'scrims', members:'miembros',
    welcome:n=>'bienvenido @'+n, welcome2:'vamos', winTop:(e,p)=>'#'+p+' en '+e+'!! VAMOS', winTop2:'orgulloso de este equipo',
    bad:(e,p)=>'#'+p+' en '+e+'. otra vez será', bad2:'análisis mañana a las 12', moan:'@manager ¿podemos hablar? no estoy contento con cómo va todo',
    talkBtn:'Hablar', contract:'@manager ¿y mi contrato? acaba esta temporada', contractBtn:'Abrir plantilla',
    rivalLine:c=>'otra vez '+c+' esta temporada. esta vez les pasamos', scrimLine:(c,w,l)=>'scrims contra '+c+': '+w+'-'+l,
    noResults:'Aún no hay resultados.', noScrims:'Sin scrims esta semana. Elige rival en Club, Entrenamiento.',
    rivalTitle:'Club rival', rivalScore:(a,b)=>'Esta temporada '+a+':'+b+' en duelos directos', rivalNone:'Aún no os habéis cruzado esta temporada',
    rivalEndW:c=>'Temporada por delante de '+c+': confianza de la directiva +3', rivalEndL:c=>'Temporada por detrás de '+c+': confianza de la directiva −1',
    scrimH:'Rival de scrims', scrimN:'Una semana de scrims son seis partidas contra este club: química del primer equipo +1, el marcador va a Discord.', scrimAny:'Cualquiera',
    bootTitle:'Bootcamp', bootN:(e,c)=>'Una semana en una casa de bootcamp antes de '+e+': +1,5 de fuerza esa noche, química +2. Cuesta '+c, bootBtn:'Reservar',
    bootOn:e=>'Bootcamp reservado antes de '+e, bootNoCash:'No hay dinero suficiente',
    contH:'Streams de los jugadores', contN:'Cuánto streamean los jugadores. El club se queda el 30 % de lo que ganan en directo.',
    cOff:'Solo jugar', cSome:'Algunos streams', cLots:'Muchos streams', cOffN:'Sin ingresos, sin cansancio', cSomeN:'~10 directos al mes',
    cLotsN:'~20 directos, cansancio +3 por semana, −0,5 de fuerza', contMonth:m=>'Streams: '+m+' al mes para el club',
    reqStream:h=>h+' quiere streamear más: fans y dinero, pero menos entrenamiento.', reqYes:'Permitir', reqNo:'Rechazar',
    wrapBtn:'La temporada en cartas', wTitle:y=>'Tu club '+y, wEv:'Noches jugadas', wEvS:(n,w)=>n+' noches · '+w+' victorias', wBest:'Mejor puesto',
    wMoney:'Premios', wMoneyS:'Ganado en torneos esta temporada', wTop:'Mejor fragger', wTopS:n=>n+' eliminaciones', wBoard:'Nota de la directiva',
    wRival:c=>'Tú contra '+c, wTroph:'Trofeos', wEnd:'Hasta la próxima temporada'}
};
function mgrT22(){ return MGR_T22[(typeof LANG!=='undefined' && MGR_T22[LANG]) ? LANG : 'en']; }

/* --- Клуб-соперник: ближайший к тебе клуб своего региона по средней силе двух лучших игроков, один на сезон. Счёт - по
   турнирам сезона, где были оба (MGR.results): чьё лучшее место выше. На итогах сезона: выше - доверие совета +3, ниже - −1. */
function mgrRivalClub(){
  if(MGR.rivalC && MGR.rivalC.year===MGR.year) return MGR.rivalC.org;
  let org=null;
  try{
    const by={};
    (ccSceneRoster(MGR.region)||[]).forEach(c=>{ const o=mgrOrgOf(c); if(!o || o===MGR.club.name) return; (by[o]=by[o]||[]).push(ccCardOvr(c)||0); });
    const me=MGR.club.avg||mgrTeamAvg()||70;
    const list=Object.keys(by).map(o=>{ const v=by[o].sort((a,b)=>b-a).slice(0, 2); return {o, avg:v.reduce((s,x)=>s+x, 0)/v.length}; });
    list.sort((a,b)=>Math.abs(a.avg-me)-Math.abs(b.avg-me) || a.o.localeCompare(b.o));
    org=list.length ? list[0].o : null;
  }catch(e){}
  MGR.rivalC={year:MGR.year, org:org};
  return org;
}
function mgrRivalScore(){
  const rv=mgrRivalClub(); if(!rv) return null;
  let me=0, them=0;
  (MGR.results||[]).filter(r=>r.year===MGR.year).forEach(r=>{
    const best=f=>{ let p=null; r.rows.forEach(x=>{ if(f(x) && (p==null || x.place<p)) p=x.place; }); return p; };
    const a=best(x=>x.mine || (x.orgs||[]).indexOf(MGR.club.name)>=0), b=best(x=>(x.orgs||[]).indexOf(rv)>=0);
    if(a==null || b==null) return;
    if(a<b) me++; else if(b<a) them++;
  });
  return {org:rv, me, them};
}
function mgrRivalTileHTML(){
  const s=mgrRivalScore(); if(!s) return '';
  const X=mgrT22();
  return '<div class="ch-tile mg22-rival"><h4>'+esc(X.rivalTitle)+'</h4><div class="mg22-rv"><span class="mg22-rv-logo">'+mgrLogo(s.org, true)+'</span><b>'+esc(s.org)+'</b>'+
    '<em>'+esc(s.me+s.them ? X.rivalScore(s.me, s.them) : X.rivalNone)+'</em></div></div>';
}
// На итогах сезона, один раз за год.
function mgrRivalSeasonEnd(){
  if((MGR.rivalEnd||{})[MGR.year]) return '';
  const s=mgrRivalScore(); if(!s || !(s.me+s.them)) return '';
  MGR.rivalEnd=Object.assign({}, MGR.rivalEnd, {[MGR.year]:true});
  const X=mgrT22(), won=s.me>s.them;
  if(won) mgrConfAdd(3); else if(s.them>s.me) mgrConfAdd(-1);
  return s.me===s.them ? '' : (won ? X.rivalEndW(s.org) : X.rivalEndL(s.org));
}

/* --- Скримы против клуба: при тренировке «скримы» выбранный соперник. Раз в неделю (mgrWeekly) шесть игр: доля побед -
   от разницы средней силы первого состава и двух лучших игроков соперника, с разбросом; сыгранность первого состава +1. */
function mgrScrimClubs(){
  const out=[], seen=new Set();
  const rv=mgrRivalClub(); if(rv){ out.push(rv); seen.add(rv); }
  try{
    const by={};
    (ccSceneRoster(MGR.region)||[]).forEach(c=>{ const o=mgrOrgOf(c); if(!o || o===MGR.club.name) return; (by[o]=by[o]||[]).push(ccCardOvr(c)||0); });
    Object.keys(by).map(o=>({o, v:Math.max(...by[o])})).sort((a,b)=>b.v-a.v).forEach(x=>{ if(out.length<8 && !seen.has(x.o)){ out.push(x.o); seen.add(x.o); } });
  }catch(e){}
  return out;
}
function mgrScrimOrgAvg(org){
  try{ const v=(ccSceneRoster(MGR.region)||[]).filter(c=>mgrOrgOf(c)===org).map(c=>ccCardOvr(c)||0).sort((a,b)=>b-a).slice(0, 2);
    return v.length ? v.reduce((s,x)=>s+x, 0)/v.length : 75; }catch(e){ return 75; }
}
function mgrScrimWeek(d){
  if(mgrTrain()!=='scrims') return;
  const t=MGR.teams[0]; if(!t || t.cards.length<2) return;
  const list=mgrScrimClubs(); const vs=MGR.scrimVs && list.indexOf(MGR.scrimVs)>=0 ? MGR.scrimVs : list[Math.floor(careerRng(ccHashStr('scrvs|'+d))()*list.length)];
  if(!vs) return;
  const rnd=careerRng(ccHashStr('scr|'+MGR.club.name+'|'+vs+'|'+d));
  const p=Math.max(0.1, Math.min(0.9, 0.5+(mgrTeamAvg()-mgrScrimOrgAvg(vs))*0.04));
  let w=0; for(let i=0;i<6;i++) if(rnd()<p) w++;
  MGR.chem=MGR.chem||{};
  for(let i=0;i<t.cards.length;i++) for(let j=i+1;j<t.cards.length;j++){ const k=mgrPairKey(t.cards[i], t.cards[j]); MGR.chem[k]=Math.min(10, (MGR.chem[k]||0)+1); }
  MGR.scrims=[{d, vs, w, l:6-w}].concat(MGR.scrims||[]).slice(0, 12);
}
function mgrScrimPickHTML(){
  if(mgrTrain()!=='scrims') return '';
  const X=mgrT22(), list=mgrScrimClubs(); if(!list.length) return '';
  return '<h3 class="mg-sub">'+esc(X.scrimH)+'</h3><p class="mg-note">'+esc(X.scrimN)+'</p><div class="mg-seg mg22-scr">'+
    [''].concat(list).map(o=>'<button class="'+((MGR.scrimVs||'')===o ? 'on' : '')+'" onclick="MGR.scrimVs='+(o ? '\''+jsq(o)+'\'' : 'null')+';mgrSave();mgrOpenHub()">'+esc(o || X.scrimAny)+'</button>').join('')+'</div>';
}

/* --- Буткемп: ближайший турнир клуба в течение 10 дней; цена $1500 на игрока первого состава. Сила вечера +1.5
   (mgrNightPow), сыгранность первого состава +2 сразу. */
const MGR_BOOT_PER=1500, MGR_BOOT_POW=1.5;
function mgrBootNext(){ const d=CAREER.career.day; return mgrEvents().find(e=>e.day>=d && e.day<=ccAddDays(d, 10)) || null; }
function mgrBootCost(){ return MGR_BOOT_PER*Math.max(1, ((MGR.teams[0]||{cards:[]}).cards).length); }
function mgrBootPow(){ const b=MGR.boot; return (b && b.day===CAREER.career.day) ? MGR_BOOT_POW : 0; }
function mgrBootBook(){
  const ev=mgrBootNext(); if(!ev || (MGR.boot && MGR.boot.day===ev.day)) return;
  const cost=mgrBootCost(); if((MGR.club.cash||0)<cost){ mgrToast(mgrT22().bootNoCash); return; }
  MGR.club.cash-=cost; MGR.boot={day:ev.day, name:ev.name};
  const t=MGR.teams[0]; MGR.chem=MGR.chem||{};
  if(t) for(let i=0;i<t.cards.length;i++) for(let j=i+1;j<t.cards.length;j++){ const k=mgrPairKey(t.cards[i], t.cards[j]); MGR.chem[k]=Math.min(10, (MGR.chem[k]||0)+2); }
  mgrSave(); mgrOpenHub();
}
function mgrBootTileHTML(){
  const ev=mgrBootNext(); if(!ev) return '';
  const X=mgrT22(), on=MGR.boot && MGR.boot.day===ev.day;
  return '<div class="ch-tile mg22-boot"><h4>'+esc(X.bootTitle)+'</h4>'+(on ? '<p class="mg-note">'+esc(X.bootOn(ev.name))+'</p>'
    : '<p class="mg-note">'+esc(X.bootN(ev.name, mgrMoney(mgrBootCost())))+'</p><button class="hero-btn hero-btn-go" onclick="mgrBootBook()">'+esc(X.bootBtn)+'</button>')+'</div>';
}

/* --- Стримы игроков: политика клуба MGR.content off/some/lots. Онлайн игрока - по его настоящим фолловерам Twitch и той же
   кривой, что у карьеры (ccTwAvgOf), донаты/сабы ~$0.1 со зрителя за эфир, клубу 30%. «Много» - усталость +3 в неделю и
   −0.5 к силе. Игрок, которому разрешили стримить больше (MGR.streamOk), стримит вдвое чаще при любой политике, кроме «только игра». */
const MGR_CONTENT={off:0, some:10, lots:20}, MGR_CONTENT_SHARE=0.3;
function mgrContent(){ return MGR.content||'off'; }
function mgrContentMonth(){
  const n=MGR_CONTENT[mgrContent()]||0; if(!n) return 0;
  let sum=0;
  mgrAll().forEach(h=>{
    let f=0; try{ f=(ccProSocial(h)||[])[0]||0; }catch(e){}
    if(!f) return;
    const v=(typeof ccTwAvgOf==='function' ? ccTwAvgOf(f) : f*0.002), times=n*((MGR.streamOk||{})[hKey(h)] ? 2 : 1);
    sum+=v*0.1*times;
  });
  return Math.round(sum*MGR_CONTENT_SHARE);
}
function mgrContentPow(){ return mgrContent()==='lots' ? -0.5 : 0; }
function mgrContentHTML(){
  const X=mgrT22(), c=mgrContent();
  return '<h3 class="mg-sub">'+esc(X.contH)+'</h3><p class="mg-note">'+esc(X.contN)+'</p><div class="mg-train">'+
    [['off', X.cOff, X.cOffN], ['some', X.cSome, X.cSomeN], ['lots', X.cLots, X.cLotsN]].map(([k,l,n])=>
      '<button class="mg-trb'+(c===k ? ' on' : '')+'" onclick="MGR.content=\''+k+'\';mgrSave();mgrOpenHub()"><b>'+esc(l)+'</b><small>'+esc(n)+'</small></button>').join('')+'</div>'+
    (c!=='off' ? '<p class="mg-note">'+esc(X.contMonth(mgrMoney(mgrContentMonth())))+'</p>' : '');
}
// Раз в месяц: игрок с аудиторией (от 50 тыс. на Twitch) и амбициями просит стримить больше - письмо kind 'stream'.
function mgrStreamAskMonth(m){
  if(mgrContent()==='off') return;
  const rnd=careerRng(ccHashStr('mgrstr|'+MGR.club.name+'|'+m));
  if(rnd()>0.35) return;
  const cand=mgrAll().filter(h=>{ let f=0; try{ f=(ccProSocial(h)||[])[0]||0; }catch(e){} return f>=50000 && !(MGR.streamOk||{})[hKey(h)] && ['ambitious','star'].indexOf(mgrTrait(h))>=0; });
  if(!cand.length) return;
  const h=cand[Math.floor(rnd()*cand.length)];
  MGR.inbox=MGR.inbox||[];
  if(MGR.inbox.some(x=>x.kind==='stream' && !x.done && hKey(x.h)===hKey(h))) return;
  MGR.inbox.unshift({id:'st'+m+hKey(h), day:CAREER.career.day, kind:'stream', h, text:mgrT22().reqStream(h)});
}
function mgrStreamAnswer(m, ok){
  if(ok){ MGR.streamOk=Object.assign({}, MGR.streamOk, {[hKey(m.h)]:true}); mgrMoraleAdd(m.h, 1); }
  else mgrMoraleAdd(m.h, -1);
}

/* --- Discord клуба: #general - разговоры дня (новенькие, итог последнего вечера, недовольные с кнопкой разговора, кончается
   контракт, перепалки из реплик тусовки карьеры, соперник), #results - вечера клуба, #scrims - недели скримов. Всё сеется днём. */
function mgrDcLines(){
  const d=CAREER.career.day;
  if(MGR.dc && MGR.dc.day===d) return MGR.dc.lines;
  const X=mgrT22(), L0=L(), rnd=careerRng(ccHashStr('mgrdc|'+MGR.club.name+'|'+d)), all=mgrAll();
  const lines=(MGR.dc && MGR.dc.lines ? MGR.dc.lines : []).slice(-30);
  if(all.length){
    const pick=()=>all[Math.floor(rnd()*all.length)];
    const from=ccAddDays(d, -3);
    (MGR.log||[]).filter(r=>r.kind==='sign' && r.day>=from).slice(0, 2).forEach(r=>{ const a=pick(); if(hKey(a)!==hKey(r.name)) lines.push({h:a, t:X.welcome(r.name), d}); lines.push({h:r.name, t:X.welcome2, d}); });
    const night=(MGR.log||[]).find(r=>r.kind==='night' && r.day>=ccAddDays(d, -2));
    if(night && night.teams && night.teams.length){
      const best=night.teams.slice().sort((a,b)=>(a.place||99)-(b.place||99))[0], a=pick(), b=pick();
      const good=best.place && best.place<=Math.max(3, Math.round((best.of||100)*0.1));
      lines.push({h:a, t:good ? X.winTop(night.name, best.place) : X.bad(night.name, best.place||'?'), d});
      if(b!==a) lines.push({h:b, t:good ? X.winTop2 : X.bad2, d});
    }
    const sad=all.filter(h=>mgrMorale(h)<0);
    if(sad.length && rnd()<0.7){ const h=sad[Math.floor(rnd()*sad.length)]; lines.push({h, t:X.moan, d, act:'talk'}); }
    const ending=all.filter(h=>mgrUntil(h)<=MGR.year && d.slice(5, 7)>='09');
    if(ending.length && rnd()<0.4){ const h=ending[Math.floor(rnd()*ending.length)]; lines.push({h, t:X.contract, d, act:'squad'}); }
    if(all.length>=2){
      const np=[['1a',0],['1b',1],['1c',0]], np2=[['4a',0],['4b',1],['4c',1]], np3=[['5a',0],['5b',1]], np4=[['6a',0],['6b',1]];
      const dl=[np, np2, np3, np4][Math.floor(rnd()*4)], A=pick(); let B=pick(); if(B===A) B=all[(all.indexOf(A)+1)%all.length];
      const win=rnd()<0.5, lose=Math.floor(rnd()*5);
      dl.forEach(([id, sp])=>{ const f=L0['crNp'+id]; if(typeof f==='function') lines.push({h:sp ? B : A, t:f(ccHandle(A), ccHandle(B), '', win ? 5 : lose, win ? lose : 5), d}); });
    }
    const rv=mgrRivalClub(); if(rv && rnd()<0.25) lines.push({h:pick(), t:X.rivalLine(rv), d});
    (MGR.scrims||[]).filter(s=>s.d>=ccAddDays(d, -1)).slice(0, 1).forEach(s=>lines.push({h:pick(), t:X.scrimLine(s.vs, s.w, s.l), d}));
  }
  MGR.dc={day:d, lines:lines.slice(-40)};
  return MGR.dc.lines;
}
function mgrDcAv(h){ const c=mgrCard(h); let f=''; try{ f=c ? (photoURL(c)||'') : ''; }catch(e){} const fb=String(ccHandle(h)||'?').slice(0, 2).toUpperCase();
  return f ? '<img src="'+esc(f)+'" alt="" loading="lazy" data-fb="'+esc(fb)+'" onerror="this.replaceWith(this.dataset.fb)">' : esc(fb); }
function mgrDiscordHTML(){
  const X=mgrT22(), d=CAREER.career.day, sub=MGR_SUB.discord||'general';
  const at=s=>(typeof ccDcAt==='function' ? ccDcAt(s) : s);
  const msg=(who, body, av, bot)=>'<div class="dc-msg"><span class="dc-av'+(bot ? ' bot' : '')+'">'+av+'</span><div class="dc-msg-in"><b>'+esc(who)+(bot ? '<i class="dc-bot">BOT</i>' : '')+'</b>'+body+'</div></div>';
  let body='';
  if(sub==='results'){
    const rows=(MGR.log||[]).filter(r=>r.kind==='night' && r.teams && r.teams.length).slice(0, 8);
    body=rows.length ? rows.map(r=>msg(MGR.club.name, '<p>'+esc(r.name)+' · '+esc(ccDayLabel(r.day))+'</p>'+r.teams.map(t=>'<p class="dc-sub">'+esc(t.name||'')+': #'+(t.place||'?')+(t.of ? ' / '+t.of : '')+'</p>').join(''), mgrLogo(MGR.club.name, true), true)).join('')
      : '<p class="dc-sub">'+esc(X.noResults)+'</p>';
  } else if(sub==='scrims'){
    const s=MGR.scrims||[];
    body=s.length ? s.map(x=>msg(MGR.club.name, '<p>'+esc(X.scrimLine(x.vs, x.w, x.l))+' · '+esc(ccDayLabel(x.d))+'</p>', mgrLogo(MGR.club.name, true), true)).join('') : '<p class="dc-sub">'+esc(X.noScrims)+'</p>';
  } else {
    body=mgrDcLines().map((x, i)=>{
      const act=x.d===d && x.act==='talk' ? '<div class="cr-replies"><button type="button" class="dc-btn sm" onclick="mgrTalk(\''+jsq(x.h)+'\')">'+esc(X.talkBtn)+'</button></div>'
        : x.d===d && x.act==='squad' ? '<div class="cr-replies"><button type="button" class="dc-btn ghost sm" onclick="mgrRenderHub(\'squad\')">'+esc(X.contractBtn)+'</button></div>' : '';
      return msg(ccHandle(x.h), '<p'+(x.act ? ' class="dc-ment"' : '')+'>'+at(esc(x.t))+'</p>'+act, mgrDcAv(x.h));
    }).join('');
  }
  const chans=[['general', X.general], ['results', X.results], ['scrims', X.scrims]];
  const mem=mgrAll().map(h=>{ const m=mgrMorale(h); return '<div class="cr-mem st-'+(m<0 ? 'off' : m>0 ? 'voice' : 'on')+'"><span class="dc-av">'+mgrDcAv(h)+'<i class="cr-dot" aria-hidden="true"></i></span><div class="cr-who"><b>'+esc(ccHandle(h))+' <em>'+(ccCardOvr(mgrCard(h))||'')+'</em></b><span>'+esc(mgrT5().mood(m))+'</span></div></div>'; }).join('');
  return '<div class="ch-tile dc-wrap mg22-dc"><div class="dc-srvs"><button class="dc-srv on" title="'+esc(MGR.club.name)+'">'+mgrLogo(MGR.club.name, true)+'</button></div>'+
    '<div class="dc-body"><h4 class="dc-name">'+esc(MGR.club.name)+'</h4>'+
    '<div class="mg22-chans">'+chans.map(([k, n])=>'<button type="button" class="mg22-chan'+(sub===k ? ' on' : '')+'" onclick="MGR_SUB.discord=\''+k+'\';mgrRenderHub(\'discord\')"># '+esc(n)+'</button>').join('')+'</div>'+
    '<div class="mg22-grid"><div class="dc-chan"><div class="dc-chan-h"># '+esc((chans.find(c=>c[0]===sub)||chans[0])[1])+'</div><div class="dc-chatlog">'+body+'</div></div>'+
    '<div class="dc-chan mg22-mem"><div class="dc-chan-h">'+esc(X.members)+' · '+mgrAll().length+'</div>'+mem+'</div></div></div></div>';
}

/* --- Итоги сезона карточками: тот же показ, что у карьеры (оверлей ccWrap), свои карточки. */
function mgrWrapOpen(){
  const X=mgrT22(), y=MGR.year;
  const nights=(MGR.log||[]).filter(r=>r.kind==='night' && String(r.day).slice(0, 4)<=String(y) && r.teams);
  let wins=0, best=null, bestName='';
  nights.forEach(r=>r.teams.forEach(t=>{ if(t.place===1) wins++; if(t.place && (best==null || t.place<best)){ best=t.place; bestName=r.name; } }));
  const earned=Math.max(0, (MGR.club.earned||0)-((MGR.board||{}).earned0||0));
  const cards=[{k:'year', big:String(y), t:X.wTitle(y), s:MGR.club.name}, {k:'events', big:String(nights.length), t:X.wEv, s:X.wEvS(nights.length, wins)}];
  if(best!=null) cards.push({k:'best', big:'#'+best, t:X.wBest, s:bestName});
  cards.push({k:'money', big:mgrMoney(earned), t:X.wMoney, s:X.wMoneyS});
  try{ const by=mgrKillsBy(nights), tk=mgrTopKiller(by); if(tk) cards.push({k:'mate', big:ccHandle(tk), t:X.wTop, s:X.wTopS(by[tk]||0)}); }catch(e){}
  const rs=mgrRivalScore(); if(rs && rs.me+rs.them) cards.push({k:'rival', big:rs.me+':'+rs.them, t:X.wRival(rs.org), s:''});
  cards.push({k:'train', big:mgrGrade(mgrConf()), t:X.wBoard, s:''});
  const tr=(MGR.trophies||[]).filter(x=>!x.year || x.year===y).length; if(tr) cards.push({k:'fans', big:String(tr), t:X.wTroph, s:''});
  cards.push({k:'end', big:'GG', t:X.wEnd, s:'fncsdraft.com'});
  CC_WRAP={d:{year:y}, cards, i:0};
  let el=document.getElementById('ccWrap');
  if(!el){ el=document.createElement('div'); el.id='ccWrap'; el.className='cc-wrap'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.onclick=e=>{ if(e.target===el) ccWrapClose(); }; document.body.appendChild(el); }
  el.hidden=false; ccWrapDraw();
}
function mgrWrapBtnHTML(){ return '<button type="button" class="cc-wrap-btn" onclick="mgrWrapOpen()">'+esc(mgrT22().wrapBtn)+'</button>'; }


/* --- Мобильный состав (22.11, пункт 9): один игрок с настоящей мобильной сцены региона (CC_MOBILE_ROSTER - игроки мобильных
   таблиц Epic 2026, рейтинг 62-92). Итог каждой Mobile Series (CC_CONSOLE_2026, plat mobile) - после её последнего дня:
   место по рейтингу среди мобильной сцены региона с разбросом ±6, призовые клубу по сетке MGR_MOB_PRIZE (решение, не замер:
   payT у Epic пустой). Зарплата - раз в месяц вместе с остальными. */
const MGR_T22M={
  ru:{tab:'Мобильный', note:'Мобильный состав играет Mobile Series: один игрок с мобильной сцены твоего региона. Призовые - клубу.', sign:w=>'Подписать · '+w+' в месяц', drop:'Отпустить', res:(n,p,o,z)=>n+': #'+p+' из '+o+(z ? ' · '+z : ''), none:'Серий ещё не было.', who:'В составе'},
  en:{tab:'Mobile', note:'The mobile roster plays Mobile Series: one player from your region’s mobile scene. Prize money goes to the club.', sign:w=>'Sign · '+w+' a month', drop:'Release', res:(n,p,o,z)=>n+': #'+p+' of '+o+(z ? ' · '+z : ''), none:'No series played yet.', who:'On the roster'},
  fr:{tab:'Mobile', note:'L’équipe mobile joue les Mobile Series : un joueur de la scène mobile de ta région. Les gains vont au club.', sign:w=>'Signer · '+w+' par mois', drop:'Libérer', res:(n,p,o,z)=>n+' : #'+p+' sur '+o+(z ? ' · '+z : ''), none:'Aucune série jouée.', who:'Dans l’effectif'},
  it:{tab:'Mobile', note:'La squadra mobile gioca le Mobile Series: un giocatore della scena mobile della tua regione. I premi vanno al club.', sign:w=>'Firma · '+w+' al mese', drop:'Svincola', res:(n,p,o,z)=>n+': #'+p+' su '+o+(z ? ' · '+z : ''), none:'Nessuna serie giocata.', who:'In rosa'},
  pt:{tab:'Mobile', note:'O time mobile joga a Mobile Series: um jogador da cena mobile da sua região. A premiação vai pro clube.', sign:w=>'Contratar · '+w+' por mês', drop:'Liberar', res:(n,p,o,z)=>n+': #'+p+' de '+o+(z ? ' · '+z : ''), none:'Nenhuma série ainda.', who:'No elenco'},
  de:{tab:'Mobile', note:'Das Mobile-Team spielt die Mobile Series: ein Spieler aus der Mobile-Szene deiner Region. Preisgeld geht an den Club.', sign:w=>'Verpflichten · '+w+' im Monat', drop:'Freigeben', res:(n,p,o,z)=>n+': #'+p+' von '+o+(z ? ' · '+z : ''), none:'Noch keine Serie gespielt.', who:'Im Kader'},
  es:{tab:'Móvil', note:'El equipo móvil juega las Mobile Series: un jugador de la escena móvil de tu región. Los premios van al club.', sign:w=>'Fichar · '+w+' al mes', drop:'Liberar', res:(n,p,o,z)=>n+': #'+p+' de '+o+(z ? ' · '+z : ''), none:'Aún no se ha jugado ninguna serie.', who:'En plantilla'}
};
function mgrT22M(){ return MGR_T22M[(typeof LANG!=='undefined' && MGR_T22M[LANG]) ? LANG : 'en']; }
const MGR_MOB_PRIZE=[[1, 3000], [3, 1500], [10, 500], [25, 150]];
function mgrMobPool(){ const R=(typeof CC_MOBILE_ROSTER!=='undefined' && CC_MOBILE_ROSTER[MGR.region]) || []; return R.map(x=>({name:x[0], nat:x[1], r:x[2]})); }
function mgrMobWage(r){ return Math.round((500+Math.max(0, r-60)*60)/50)*50; }
function mgrMobWageNow(){ return MGR.mobile ? mgrMobWage(MGR.mobile.r) : 0; }
function mgrMobSign(i){ const p=mgrMobPool()[i]; if(!p) return; MGR.mobile={name:p.name, nat:p.nat, r:p.r}; mgrSave(); mgrOpenHub(); }
function mgrMobDrop(){ MGR.mobile=null; mgrSave(); mgrOpenHub(); }
// Серии, у которых последний день уже прошёл: id → {name, last}.
function mgrMobSeries(){
  const list=(typeof CC_CONSOLE_2026!=='undefined' ? CC_CONSOLE_2026 : []).filter(v=>v.plat==='mobile'), by={};
  list.forEach(v=>{ const b=by[v.id]=by[v.id]||{id:v.id, name:v.name, last:v.day}; if(v.day>b.last) b.last=v.day; });
  return Object.values(by).sort((a,b)=>a.last<b.last ? -1 : 1);
}
function mgrMobTick(){
  if(!MGR || !MGR.mobile || !CAREER || !CAREER.career) return;
  const today=CAREER.career.day, done=MGR.mobDone=MGR.mobDone||{};
  const pool=mgrMobPool(); if(!pool.length) return;
  mgrMobSeries().filter(s=>s.last<today && !done[MGR.year+'|'+s.id]).forEach(s=>{
    done[MGR.year+'|'+s.id]=1;
    const rnd=careerRng(ccHashStr('mgrmob|'+MGR.club.name+'|'+MGR.year+'|'+s.id));
    const me=MGR.mobile.r+(rnd()*12-6);
    let place=1; pool.forEach(p=>{ if(p.name!==MGR.mobile.name && p.r+(rnd()*12-6)>me) place++; });
    const prize=(MGR_MOB_PRIZE.find(x=>place<=x[0])||[0, 0])[1];
    if(prize){ MGR.club.cash+=prize; MGR.club.earned=(MGR.club.earned||0)+prize; }
    MGR.mobLog=[{y:MGR.year, d:s.last, name:/MobileSeries/.test(s.id) ? s.name+' · '+s.id.replace(/^.*MobileSeries/, '') : s.name, place, of:pool.length, prize}].concat(MGR.mobLog||[]).slice(0, 24);
  });
}
function mgrMobileHTML(){
  try{ mgrMobTick(); }catch(e){ console.error('mgrMobTick', e); }
  const X=mgrT22M(), pool=mgrMobPool(), m=MGR.mobile;
  const log=(MGR.mobLog||[]).filter(x=>x.y===MGR.year);
  let h='<h3 class="mg-sub">'+esc(X.tab)+'</h3><p class="mg-note">'+esc(X.note)+'</p>';
  if(m) h+='<div class="ch-tile mg22-mob"><h4>'+esc(X.who)+'</h4><div class="mg22-rv"><b>'+esc(m.name)+'</b> <em>'+Math.round(m.r)+' · '+mgrMoney(mgrMobWage(m.r))+'</em>'+
    '<button class="cc-back" onclick="mgrMobDrop()">'+esc(X.drop)+'</button></div></div>';
  else h+='<div class="mg22-mobl">'+pool.slice(0, 12).map((p, i)=>'<div class="mg22-mobr"><b>'+esc(p.name)+'</b><em>'+Math.round(p.r)+'</em><button class="dc-btn sm" onclick="mgrMobSign('+i+')">'+esc(X.sign(mgrMoney(mgrMobWage(p.r))))+'</button></div>').join('')+'</div>';
  h+='<div class="ch-tile"><h4>Mobile Series</h4>'+(log.length ? log.map(x=>'<p class="mg-note">'+esc(X.res(x.name, x.place, x.of, x.prize ? mgrMoney(x.prize) : ''))+'</p>').join('') : '<p class="mg-note">'+esc(X.none)+'</p>')+'</div>';
  return h;
}

/* ---- Этап 23: профиль менеджера и навыки, место среди менеджеров, рекорды и легенды клуба, сравнение игроков,
   торг по предложениям, обмен, процент с перепродажи, аренда с выкупом, предконтракт, разбор соперника.
   Числа подобраны, не замерены. */
function mgrT23(){
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  return ru ? {
    me:'Профиль', meNoName:'Менеджер', meName:'Имя', meSave:'Сохранить', meClub:'Клуб', meUntil:'Контракт до', meWage:'Зарплата', meMoney:'Личные деньги', meRep:'Репутация',
    meRank:'Место среди менеджеров', meRankOf:(n, of)=>'#'+n+' из '+of, meHist:'Клубы', meFired:'уволен', meLeft:'ушёл сам', meNow:'сейчас', meBest:p=>'лучшее место #'+p,
    meFrom:(n, e, m)=>'Карьера игрока: '+n+', призовые '+e+(m ? ', Мейджоров: '+m : ''), meNew:(c, y)=>c+' продлил с тобой контракт до '+y,
    skH:'Навыки менеджера', skBuy:c=>'Курс · '+c, skMax:'максимум', skNoMoney:'Не хватает личных денег',
    sk:{neg:'Переговоры', youth:'Работа с молодыми', motiv:'Мотивация', tactic:'Тактика'},
    skN:{neg:'клубы и игроки просят на 3% меньше за уровень', youth:'академия растёт на 10% быстрее за уровень', motiv:'раз в месяц поднимает настрой недовольным, по игроку за уровень', tactic:'+0.2 к силе составов на турнире за уровень'},
    rkH:'Менеджеры сезона по призовым', rkYou:'ты', moyScene:y=>'Лучший менеджер сцены '+y,
    recH:'Рекорды клуба', recBuy:'Самая дорогая покупка', recSell:'Самая дорогая продажа', recKills:'Больше всех киллов за турнир', recPlace:'Лучшее место', recPrize:'Самые большие призовые',
    legH:'Легенды клуба', legRow:(n, k, a, b)=>n+' турниров, '+k+' киллов, '+(a===b ? a : a+' по '+b), recNone:'Рекордов пока нет: они появятся после первых турниров и сделок',
    cmp:'Сравнить', cmpH:'Сравнение', cmpPick:n=>n+' выбран, выбери второго', cmpClose:'Закрыть', cmpRating:'Рейтинг', cmpAge:'Возраст', cmpPot:'Потолок', cmpWage:'Зарплата', cmpValue:'Цена',
    cmpRole:'Роль', cmpClub:'Клуб', cmpTrait:'Характер', cmpKills:'Киллы за сезон', cmpMorale:'Настрой', cmpFree:'свободен',
    hagBtn:'Запросить больше', hagUp:(c, s)=>c+' поднял предложение до '+s, hagWalk:c=>c+' вышел из переговоров',
    soBtn:p=>'85% сейчас и '+p+'% с перепродажи', soPaid:(h, c, s)=>h+' перепродан, твоя доля: '+s+' (платит '+c+')',
    swH:'Отдать игрока в счёт суммы', swOn:(h, s)=>'В обмен: '+h+' (в счёт '+s+')', swGone:(h, c)=>h+' ушёл в '+c+' по обмену',
    loanBtn:s=>'Аренда до конца сезона · '+s, loanDone:(h, s)=>h+' в аренде до конца сезона. Право выкупа: '+s, loanBuy:s=>'Выкупить · '+s, loanBack:(h, c)=>'Аренда закончилась: '+h+' вернулся в '+c,
    loanBought:h=>h+' выкуплен и подписал контракт', loanTag:'в аренде',
    preTag:'контракт до конца сезона', preBtn:'Предконтракт', preMsg:'Предконтракт: игрок придёт бесплатно после сезона и просит больше обычного', preDone:h=>h+' подписал предконтракт и придёт после сезона',
    preIn:h=>h+' пришёл по предконтракту', preLost:h=>h+' не пришёл: его нет на сцене в новом сезоне', preWait:'Ждём после сезона',
    preWarn:(h, s)=>'У '+h+' контракт кончается после сезона, с ним говорят другие клубы. Продлить сейчас за '+s+' в месяц?', preOut:(h, c)=>h+' подписал предконтракт с '+c+' и уйдёт после сезона',
    preGone:(h, c)=>h+' ушёл в '+c+' по предконтракту', renewed:h=>h+' продлил контракт', renewBtn:(y, m)=>'Продлить до '+y+' · '+m+' в месяц',
    repRank:(t, n, of)=>t+': '+n+'-я сила из '+of, repStyles:'Кто ведёт сильнейших', repAggr:'Наверху много агрессивных составов: тихая высадка сбережёт твоих до концовки',
    repPlace:'Наверху играют от места: очки возьмут киллы, а не выживание', repMix:'Наверху стили разные: играй своё'
  } : {
    me:'Profile', meNoName:'Manager', meName:'Name', meSave:'Save', meClub:'Club', meUntil:'Contract until', meWage:'Salary', meMoney:'Personal money', meRep:'Reputation',
    meRank:'Rank among managers', meRankOf:(n, of)=>'#'+n+' of '+of, meHist:'Clubs', meFired:'sacked', meLeft:'left', meNow:'now', meBest:p=>'best place #'+p,
    meFrom:(n, e, m)=>'Player career: '+n+', prize money '+e+(m ? ', Majors: '+m : ''), meNew:(c, y)=>c+' extended your contract until '+y,
    skH:'Manager skills', skBuy:c=>'Course · '+c, skMax:'maxed', skNoMoney:'Not enough personal money',
    sk:{neg:'Negotiation', youth:'Youth work', motiv:'Motivation', tactic:'Tactics'},
    skN:{neg:'clubs and players ask 3% less per level', youth:'the academy grows 10% faster per level', motiv:'once a month lifts the mood of unhappy players, one per level', tactic:'+0.2 power to your rosters at a tournament per level'},
    rkH:'Managers of the season by prize money', rkYou:'you', moyScene:y=>'Best manager of the scene '+y,
    recH:'Club records', recBuy:'Record signing', recSell:'Record sale', recKills:'Most kills in a tournament', recPlace:'Best placement', recPrize:'Biggest prize',
    legH:'Club legends', legRow:(n, k, a, b)=>n+' tournaments, '+k+' kills, '+(a===b ? a : a+' to '+b), recNone:'No records yet: they come with the first tournaments and deals',
    cmp:'Compare', cmpH:'Comparison', cmpPick:n=>n+' picked, pick the second one', cmpClose:'Close', cmpRating:'Rating', cmpAge:'Age', cmpPot:'Potential', cmpWage:'Wage', cmpValue:'Value',
    cmpRole:'Role', cmpClub:'Club', cmpTrait:'Trait', cmpKills:'Kills this season', cmpMorale:'Mood', cmpFree:'free agent',
    hagBtn:'Ask for more', hagUp:(c, s)=>c+' raised the offer to '+s, hagWalk:c=>c+' walked away',
    soBtn:p=>'85% now and '+p+'% of the next sale', soPaid:(h, c, s)=>h+' was sold on, your share: '+s+' (paid by '+c+')',
    swH:'Give a player as part of the fee', swOn:(h, s)=>'In exchange: '+h+' (worth '+s+')', swGone:(h, c)=>h+' moved to '+c+' in the swap',
    loanBtn:s=>'Loan until the season ends · '+s, loanDone:(h, s)=>h+' is on loan until the season ends. Option to buy: '+s, loanBuy:s=>'Buy · '+s, loanBack:(h, c)=>'The loan is over: '+h+' went back to '+c,
    loanBought:h=>h+' was bought and signed a contract', loanTag:'on loan',
    preTag:'contract ends this season', preBtn:'Pre-contract', preMsg:'Pre-contract: the player joins for free after the season and asks for more than usual', preDone:h=>h+' signed a pre-contract and joins after the season',
    preIn:h=>h+' joined on a pre-contract', preLost:h=>h+' did not join: he is not on the scene in the new season', preWait:'Joins after the season',
    preWarn:(h, s)=>h+' is out of contract after the season and other clubs are talking to him. Extend now for '+s+' a month?', preOut:(h, c)=>h+' signed a pre-contract with '+c+' and leaves after the season',
    preGone:(h, c)=>h+' left for '+c+' on a pre-contract', renewed:h=>h+' extended his contract', renewBtn:(y, m)=>'Extend to '+y+' · '+m+' a month',
    repRank:(t, n, of)=>t+': power rank '+n+' of '+of, repStyles:'Who runs the strongest', repAggr:'Many aggressive rosters at the top: a quiet drop keeps yours alive for the endgame',
    repPlace:'The top plays for placement: kills will take the points, not survival', repMix:'Styles at the top are mixed: play your own game'
  };
}

/* ПРОФИЛЬ. Свой контракт, зарплата на личный счёт, репутация. Из карьеры игрока приезжают имя и репутация. */
const MGR_ME_REP0=30, MGR_SKILLS=['neg', 'youth', 'motiv', 'tactic'], MGR_SKILL_COST=[15000, 40000, 90000];
function mgrMe(){
  if(!MGR.me){
    const fc=(typeof window!=='undefined' && window.MGR_FROM_CAREER) || null;
    const fresh=!(MGR.history||[]).length && !(MGR.log||[]).some(r=>r && r.kind==='night');
    if(fc && fresh){ MGR.me={name:String(fc.name||'').slice(0, 24), rep:fc.rep, money:fc.money||0, skills:{}, from:{nick:fc.name, earned:fc.earned||0, majors:fc.majors||0}}; window.MGR_FROM_CAREER=null; }
    else MGR.me={name:'', rep:MGR_ME_REP0+Math.min(20, (MGR.history||[]).length*4)+Math.min(20, (MGR.trophies||[]).length*2), money:0, skills:{}};
  }
  const me=MGR.me; me.skills=me.skills||{};
  if(!me.until || me.club!==MGR.club.name){ me.club=MGR.club.name; me.until=MGR.year+1; me.since=MGR.year; }
  return me;
}
/* СВОЙ ПРОФИЛЬ НА СТАРТЕ: имя, страна, прошлое. Прошлое даёт малый стартовый плюс: бывший про — репутацию,
   остальные — первый уровень своего навыка (стоит MGR_SKILL_COST[0] в игре). После увольнения профиль тот же. */
const MGR_ME_BGS=[{id:'pro', rep:10}, {id:'analyst', sk:'tactic'}, {id:'agent', sk:'neg'}, {id:'coach', sk:'youth'}, {id:'psych', sk:'motiv'}];
let MGR_NEW_ME={name:'', nat:'', bg:'', age:'', motto:'', photo:''};
function mgrTMe(){
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  return ru ? {h:'Профиль менеджера', name:'Имя', nameHint:'Как тебя зовут на сцене', age:'Возраст', motto:'Девиз', mottoHint:'Например: «Побеждает тот, кто готовится»', photo:'+ фото', photoDel:'Убрать фото',
      nat:'Страна', natNone:'Не указана', natFind:'Найти страну', mapLabel:'Карта мира: нажми на страну', mapTip:'Нажми на страну на карте: покажем ближайший сервер, пинг и про-игроков оттуда.',
      server:'Ближайший сервер', ms:'мс', pros:'Про-игроков в игре', best:'Лучшие', pingNote:'Пинг примерный: по расстоянию до серверов Fortnite, не замер.',
      reg:{all:'Весь мир', eu:'Европа', na:'Сев. Америка', sa:'Юж. Америка', as:'Азия', me:'Ближний Восток', oc:'Океания'}, bg:'Прошлое', bgNone:'Без бонуса',
      bgs:{pro:'Бывший про-игрок', analyst:'Аналитик', agent:'Агент', coach:'Тренер академии', psych:'Психолог команды'},
      step:'Новый менеджер', stepHint:'Сначала ты сам: имя, страна и прошлое. Потом выбор клуба. Письма будут обращаться к тебе по имени.', next:'Далее: выбор клуба', edit:'Изменить', needName:'Впиши имя менеджера',
      welcome:(n, c)=>n+', добро пожаловать в '+c+'. Совет на тебя рассчитывает.',
      bgN:{pro:'+10 репутации: тебя знают', analyst:'Тактика 1 уровня', agent:'Переговоры 1 уровня', coach:'Работа с молодыми 1 уровня', psych:'Мотивация 1 уровня'}}
    : {h:'Manager profile', name:'Name', nameHint:'Your name on the scene', age:'Age', motto:'Motto', mottoHint:'For example: "Preparation wins"', photo:'+ photo', photoDel:'Remove photo',
      nat:'Country', natNone:'Not set', natFind:'Find a country', mapLabel:'World map: tap a country', mapTip:'Tap a country on the map to see the closest server, ping and pros from there.',
      server:'Closest server', ms:'ms', pros:'Pros in the game', best:'Best', pingNote:'Ping is an estimate from the distance to Fortnite servers, not a measurement.',
      reg:{all:'World', eu:'Europe', na:'North America', sa:'South America', as:'Asia', me:'Middle East', oc:'Oceania'}, bg:'Background', bgNone:'No bonus',
      bgs:{pro:'Former pro', analyst:'Analyst', agent:'Agent', coach:'Academy coach', psych:'Team psychologist'},
      step:'New manager', stepHint:'You first: name, country and background. Then pick a club. Messages will address you by name.', next:'Next: pick a club', edit:'Edit', needName:'Enter the manager name',
      welcome:(n, c)=>n+', welcome to '+c+'. The board is counting on you.',
      bgN:{pro:'+10 reputation: people know you', analyst:'Tactics level 1', agent:'Negotiation level 1', coach:'Youth work level 1', psych:'Motivation level 1'}};
}
function mgrNewMeSet(k, v){
  MGR_NEW_ME[k]=String(v||'').replace(/[<>]/g, '').slice(0, k==='motto' ? 60 : 24);
  if(k==='name' || k==='age' || k==='motto') return;
  // Страна на шаге профиля — без перерисовки экрана: карта, подпись и список обновляются на месте.
  if(k==='nat' && document.getElementById('mgwSvg')){
    const lb=document.getElementById('mgnNatLbl'), nat=MGR_NEW_ME.nat;
    if(lb) lb.innerHTML=nat ? ': '+flagImg(nat, 14)+esc(typeof natDisplay==='function' ? natDisplay(nat) : nat) : '';
    document.querySelectorAll('#mgnFlags button').forEach(b=>b.classList.toggle('on', b.dataset.n===nat));
    mgrWorldDraw(); return;
  }
  mgrOpenNew();
}
function mgrNewMePickNat(n){ mgrNewMeSet('nat', n); if(n) mgrWorldFocus(FLAG_CODE[n]); }
/* КАРТА МИРА для выбора страны: каждая страна залита своим флагом, клик — выбор. Контуры — world-map.js
   (tools/build-world-map.js), грузится только на этом шаге. Регионы и +/− приближают, карту можно тянуть. */
const MGW_REG={all:[0, 0, 1000, 560], eu:[440, 120, 230, 140], na:[40, 90, 300, 190], sa:[180, 290, 220, 230], as:[620, 150, 360, 230], me:[560, 220, 160, 110], oc:[780, 330, 220, 190]};
let MGW_VB=null, MGW_LOADING=false;
function mgrWorldLoad(){
  if(window.CC_WORLD || MGW_LOADING) return;
  MGW_LOADING=true;
  const s=document.createElement('script'); s.src='world-map.js?v=3';
  // После загрузки — новые страны и в поиске: шаг перерисовывается, если поле имени не в фокусе.
  s.onload=()=>{ MGW_LOADING=false; mgrWorldNames(); const a=document.activeElement; if(document.getElementById('mgwSvg') && !(a && a.tagName==='INPUT')) mgrOpenNew(); else mgrWorldDraw(); };
  s.onerror=()=>{ MGW_LOADING=false; };
  document.head.appendChild(s);
}
function mgrWorldHTML(){
  const T=mgrTMe(), R=T.reg;
  return '<div class="mgw"><div class="mgw-bar">'+Object.keys(MGW_REG).map(k=>'<button type="button" data-r="'+k+'" onclick="mgrWorldReg(this.dataset.r)">'+esc(R[k])+'</button>').join('')+'</div>'+
    '<div class="mgw-box"><svg id="mgwSvg" class="mgw-svg" role="group" aria-label="'+esc(T.mapLabel)+'"></svg>'+
    '<div class="mgw-zoom"><button type="button" aria-label="+" onclick="mgrWorldZoom(0.6)">+</button><button type="button" aria-label="−" onclick="mgrWorldZoom(1.6)">−</button></div></div><div id="mgwInfo">'+mgrWorldInfoHTML()+'</div></div>';
}
// Страны карты, которых нет среди игроков (Гренландия, Мали, Косово…): название из Intl, как у остальных — русское
// с английским в NAT_EN, чтобы флаг и подпись работали везде, где показывается страна менеджера.
function mgrWorldNames(){
  if(mgrWorldNames.done || !window.CC_WORLD) return; mgrWorldNames.done=true;
  let ru=null, en=null; try{ ru=new Intl.DisplayNames(['ru'], {type:'region'}); en=new Intl.DisplayNames(['en'], {type:'region'}); }catch(e){ return; }
  window.CC_WORLD.c.forEach(c=>{
    const k=c[0]; if(CC_NAT_BY_CODE[k]) return;
    let n=''; try{ n=ru.of(k.toUpperCase()); }catch(e){}
    if(!n || n.toUpperCase()===k.toUpperCase() || FLAG_CODE[n]) return;
    FLAG_CODE[n]=k; CC_NAT_BY_CODE[k]=n;
    try{ if(typeof NAT_EN!=='undefined' && !NAT_EN[n]) NAT_EN[n]=en.of(k.toUpperCase()); }catch(e){}
  });
}
function mgrWorldDraw(){
  const svg=document.getElementById('mgwSvg'); if(!svg) return;
  if(!window.CC_WORLD){ mgrWorldLoad(); return; }
  mgrWorldNames();
  const W=window.CC_WORLD, sel=FLAG_CODE[MGR_NEW_ME.nat]||'', NS='http://www.w3.org/2000/svg';
  const byCode=(typeof CC_NAT_BY_CODE!=='undefined') ? CC_NAT_BY_CODE : {};
  let defs='', body='', top='';
  // Каждый кусок страны (материк, острова, заморские земли) — со своей рамкой флага ([8] в world-map.js).
  W.c.forEach(c=>{
    const k=c[0], nat=byCode[k], img='flags/w320/'+k+'.png';
    const nm=esc(nat ? (typeof natDisplay==='function' ? natDisplay(nat) : nat) : k.toUpperCase());
    const parts=[[c[1], c[2], c[3], c[4], c[5]]].concat(c[8]||[]);
    let ps='';
    parts.forEach((q, i)=>{
      const id='mgwf-'+k+'-'+i;
      defs+='<pattern id="'+id+'" patternUnits="userSpaceOnUse" x="'+q[0]+'" y="'+q[1]+'" width="'+q[2]+'" height="'+q[3]+'"><rect width="'+q[2]+'" height="'+q[3]+'" fill="#c9d3e3"/><image href="'+img+'" x="0" y="0" width="'+q[2]+'" height="'+q[3]+'" preserveAspectRatio="none"/></pattern>';   // флаг целиком на кусок, как на картах-флагах
      ps+='<path d="'+q[4]+'" fill="url(#'+id+')" class="mgw-c'+(nat ? '' : ' off')+(k===sel ? ' on' : '')+'"'+(nat ? ' data-k="'+k+'"' : '')+'><title>'+nm+'</title></path>';
    });
    if(k===sel) top=ps; else body+=ps;
  });
  svg.setAttribute('viewBox', (MGW_VB||MGW_REG.all).join(' '));
  svg.innerHTML='<defs>'+defs+'</defs>'+body+top;
  if(!svg._mgw){ svg._mgw=1; mgrWorldBind(svg); }
  mgrWorldInfo();
}
function mgrWorldSet(vb){
  const W=1000, H=560, aw=Math.max(40, Math.min(W, vb[2])), ah=aw*H/W;
  const cx=vb[0]+vb[2]/2, cy=vb[1]+vb[3]/2;
  MGW_VB=[Math.max(0, Math.min(W-aw, cx-aw/2)), Math.max(0, Math.min(H-ah, cy-ah/2)), aw, ah].map(x=>Math.round(x*10)/10);
  const svg=document.getElementById('mgwSvg'); if(svg) svg.setAttribute('viewBox', MGW_VB.join(' '));
}
function mgrWorldReg(k){ mgrWorldSet(MGW_REG[k]||MGW_REG.all); }
function mgrWorldZoom(f){ const v=MGW_VB||MGW_REG.all; mgrWorldSet([v[0]+v[2]*(1-f)/2, v[1]+v[3]*(1-f)/2, v[2]*f, v[3]*f]); }
/* КАРТОЧКА СТРАНЫ под картой: ближайший сервер и примерный пинг до каждого (по расстоянию: свет в оптике
   ~200 км/мс туда-обратно, маршрут длиннее прямой в ~1.5 раза, плюс ~8 мс на сеть дома — оценка, не замер),
   и сколько про-игроков страны в игре, лучшие по рейтингу. */
const MGW_SERVERS=[{k:'EU', at:[8.7, 50.1]}, {k:'NAC', at:[-83, 40]}, {k:'NAW', at:[-121, 45.6]}, {k:'BR', at:[-46.6, -23.5]},
  {k:'ASIA', at:[139.7, 35.7]}, {k:'ME', at:[50.5, 26.1]}, {k:'OCE', at:[151.2, -33.9]}];
function mgrWorldPing(a, b){
  const R=6371, rad=Math.PI/180, dLa=(b[1]-a[1])*rad, dLo=(b[0]-a[0])*rad;
  const h=Math.sin(dLa/2)**2+Math.cos(a[1]*rad)*Math.cos(b[1]*rad)*Math.sin(dLo/2)**2;
  const km=2*R*Math.asin(Math.min(1, Math.sqrt(h)));
  return Math.round(km/100*1.5+8);
}
function mgrWorldInfoHTML(){
  const nat=MGR_NEW_ME.nat, k=FLAG_CODE[nat], T=mgrTMe();
  const c=k && window.CC_WORLD && window.CC_WORLD.c.find(x=>x[0]===k);
  if(!nat || !c || !c[7]) return '<p class="mg-hint mgw-tip">'+esc(T.mapTip)+'</p>';
  const pings=MGW_SERVERS.map(s=>({k:s.k, ms:mgrWorldPing(c[7], s.at)})).sort((a, b)=>a.ms-b.ms);
  // Про-игроки страны: лучшая карточка каждого ника по всем годам и регионам.
  const best=new Map();
  try{ (typeof allCardsPool==='function' ? allCardsPool() : []).forEach(p=>{ if(!p || p.nat!==nat) return; const h=String(p.handle).toLowerCase(), b=best.get(h); if(!b || (p.rating||0)>(b.rating||0)) best.set(h, p); }); }catch(e){}
  const pros=[...best.values()].sort((a, b)=>(b.rating||0)-(a.rating||0));
  const lv=ms=>ms<=40 ? 'ok' : ms<=90 ? 'mid' : 'bad';
  return '<div class="mgw-info"><div class="mgw-info-h">'+flagImg(nat, 18)+'<b>'+esc(typeof natDisplay==='function' ? natDisplay(nat) : nat)+'</b></div>'+
    '<div class="mgw-info-row"><em>'+esc(T.server)+'</em><span>'+esc(pings[0].k)+' · ≈'+pings[0].ms+' '+esc(T.ms)+'</span></div>'+
    '<div class="mgw-pings">'+pings.map(p=>'<span class="mgw-p '+lv(p.ms)+'"><b>'+esc(p.k)+'</b>≈'+p.ms+'</span>').join('')+'</div>'+
    '<div class="mgw-info-row"><em>'+esc(T.pros)+'</em><span>'+pros.length+'</span></div>'+
    (pros.length ? '<div class="mgw-info-row"><em>'+esc(T.best)+'</em><span>'+pros.slice(0, 3).map(p=>esc(p.handle)+' <small>'+Math.round(p.rating||0)+'</small>').join(' · ')+'</span></div>' : '')+
    '<p class="mg-hint">'+esc(T.pingNote)+'</p></div>';
}
function mgrWorldInfo(){ const el=document.getElementById('mgwInfo'); if(el) el.innerHTML=mgrWorldInfoHTML(); }
// Приблизить к выбранной стране (из поиска) — мелкую не потерять на карте мира.
function mgrWorldFocus(code){
  const c=window.CC_WORLD && window.CC_WORLD.c.find(x=>x[0]===code); if(!c) return;
  const w=Math.max(120, c[3]*3); mgrWorldSet([c[1]+c[3]/2-w/2, c[2]+c[4]/2-w*0.28, w, w*0.56]);
}
function mgrWorldBind(svg){
  let st=null;
  const pt=e=>{ const r=svg.getBoundingClientRect(), v=MGW_VB||MGW_REG.all; return [v[0]+(e.clientX-r.left)/r.width*v[2], v[1]+(e.clientY-r.top)/r.height*v[3], r]; };
  svg.addEventListener('pointerdown', e=>{ st={x:e.clientX, y:e.clientY, vb:(MGW_VB||MGW_REG.all).slice(), moved:false, id:e.pointerId}; });
  svg.addEventListener('pointermove', e=>{
    if(!st || e.pointerId!==st.id) return;
    const dx=e.clientX-st.x, dy=e.clientY-st.y;
    if(!st.moved && Math.hypot(dx, dy)<6) return;
    if(!st.moved){ st.moved=true; try{ svg.setPointerCapture(e.pointerId); }catch(_){} }
    const r=svg.getBoundingClientRect();
    mgrWorldSet([st.vb[0]-dx/r.width*st.vb[2], st.vb[1]-dy/r.height*st.vb[3], st.vb[2], st.vb[3]]);
  });
  const end=e=>{
    if(!st) return; const s=st; st=null;
    if(s.moved || e.type==='pointercancel') return;
    const t=document.elementFromPoint(e.clientX, e.clientY), k=t && t.getAttribute && t.getAttribute('data-k');
    if(k && CC_NAT_BY_CODE[k]) mgrNewMeSet('nat', CC_NAT_BY_CODE[k]);
  };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  svg.addEventListener('wheel', e=>{
    e.preventDefault();
    const p=pt(e), f=e.deltaY>0 ? 1.25 : 0.8, v=MGW_VB||MGW_REG.all;
    mgrWorldSet([p[0]-(p[0]-v[0])*f, p[1]-(p[1]-v[1])*f, v[2]*f, v[3]*f]);
  }, {passive:false});
}
// Поиск страны прячет лишние кнопки без перерисовки (фокус в поле не теряется).
function mgrNatFilter(q){
  q=String(q||'').trim().toLowerCase();
  const box=document.getElementById('mgnFlags'); if(box) box.hidden=!q;   // список — только под поиском, основной выбор на карте
  document.querySelectorAll('#mgnFlags button').forEach(b=>{ b.hidden=!!q && b.textContent.toLowerCase().indexOf(q)<0 && String(b.dataset.n).toLowerCase().indexOf(q)<0; });
}
function mgrNewMeNext(){
  if(!String(MGR_NEW_ME.name||'').trim()){ mgrToast(mgrTMe().needName); return; }
  MGR_NEW_ME.done=true; mgrOpenNew(); window.scrollTo(0, 0);
}
function mgrNewMeEdit(){ MGR_NEW_ME.done=false; mgrOpenNew(); window.scrollTo(0, 0); }
/* ФОТО МЕНЕДЖЕРА: как в карьере (ccPhotoShrink — до 320 px JPEG, иначе фото с телефона не влезет в сейв).
   Квадрат с фото или «+ фото»; на шаге профиля и во вкладке профиля в игре. */
const MGR_ME_AGE=[18, 70, 30];
function mgrMeAvatar(photo, size){
  const s=size||40;
  return photo ? '<img class="mgc-ava" src="'+esc(photo)+'" alt="" width="'+s+'" height="'+s+'">' : '';
}
function mgrMePhotoTile(photo, onchange){
  const T=mgrTMe();
  return '<label class="mgn-photo">'+(photo ? '<img src="'+esc(photo)+'" alt="">' : '<span>'+esc(T.photo)+'</span>')+
    '<input type="file" accept="image/*" hidden onchange="'+onchange+'"></label>'+
    (photo ? '' : '');
}
function mgrMeReadPhoto(input, then){
  const f=input && input.files && input.files[0]; if(!f) return;
  const r=new FileReader();
  r.onload=()=>{ const raw=String(r.result||''); (typeof ccPhotoShrink==='function' ? ccPhotoShrink : (u, t)=>t(u))(raw, then); };
  r.readAsDataURL(f); input.value='';
}
function mgrNewMePhoto(input){ mgrMeReadPhoto(input, url=>{ MGR_NEW_ME.photo=url; mgrOpenNew(); }); }
function mgrMePhoto(input){ mgrMeReadPhoto(input, url=>{ mgrMe().photo=url; mgrSave(); mgrRenderHub(); }); }
function mgrMePhotoDel(){ delete mgrMe().photo; mgrSave(); mgrRenderHub(); }
function mgrNewMeHTML(full){
  if(MGR_CARRY) return '';
  const T=mgrTMe(), m=MGR_NEW_ME;
  // На экране клуба — одной строкой, кто ты, и «Изменить».
  if(!full) return '<div class="mg-newopts mgn-me mgn-me-sum"><div class="mg-mrow"><small>'+esc(T.h)+'</small>'+mgrMeAvatar(m.photo, 32)+'<b>'+(m.nat ? flagImg(m.nat, 14) : '')+esc(m.name||'')+(m.age ? ', '+esc(String(mgrAgeOk(m.age))) : '')+(m.bg ? ' · '+esc(T.bgs[m.bg]) : '')+'</b>'+
    '<button class="cc-back" onclick="mgrNewMeEdit()">'+esc(T.edit)+'</button></div></div>';
  const nats=Object.keys(FLAG_CODE).map(n=>({n, l:(typeof natDisplay==='function' ? natDisplay(n) : n)})).sort((a,b)=>String(a.l).localeCompare(String(b.l)));
  return '<h3 class="cc-sect-h mgn-small-h">'+esc(T.h)+'</h3><div class="mg-newopts mgn-me">'+
    '<div class="mgn-me-top">'+mgrMePhotoTile(m.photo, 'mgrNewMePhoto(this)')+
    '<div class="mgn-me-fields"><div class="mgn-me-row"><label class="mg-mrow"><small>'+esc(T.name)+'</small><input class="mgc-inp" maxlength="24" value="'+esc(m.name)+'" placeholder="'+esc(T.nameHint)+'" oninput="mgrNewMeSet(\'name\', this.value)"></label>'+
    '<label class="mg-mrow mgn-age"><small>'+esc(T.age)+'</small><input class="mgc-inp" type="number" inputmode="numeric" min="'+MGR_ME_AGE[0]+'" max="'+MGR_ME_AGE[1]+'" value="'+esc(m.age||'')+'" placeholder="'+MGR_ME_AGE[2]+'" oninput="mgrNewMeSet(\'age\', this.value)"></label></div>'+
    '<label class="mg-mrow"><small>'+esc(T.motto)+'</small><input class="mgc-inp" maxlength="60" value="'+esc(m.motto||'')+'" placeholder="'+esc(T.mottoHint)+'" oninput="mgrNewMeSet(\'motto\', this.value)"></label>'+
    '</div></div>'+
    // Страна — кнопками с флагами (в системном списке картинки не показываются, эмодзи-флаги на Windows — буквы).
    '<div class="mg-mrow"><small>'+esc(T.nat)+'<span id="mgnNatLbl">'+(m.nat ? ': '+flagImg(m.nat, 14)+esc(typeof natDisplay==='function' ? natDisplay(m.nat) : m.nat) : '')+'</span></small>'+mgrWorldHTML()+
    '<input class="mgc-inp mgn-flag-q" placeholder="'+esc(T.natFind)+'" oninput="mgrNatFilter(this.value)" aria-label="'+esc(T.natFind)+'"><div class="mgn-flags" id="mgnFlags" hidden>'+
      '<button type="button" class="'+(!m.nat ? 'on' : '')+'" data-n="" onclick="mgrNewMePickNat(this.dataset.n)">'+esc(T.natNone)+'</button>'+
      nats.map(x=>'<button type="button" class="'+(m.nat===x.n ? 'on' : '')+'" data-n="'+esc(x.n)+'" onclick="mgrNewMePickNat(this.dataset.n)">'+flagImg(x.n, 14)+esc(x.l)+'</button>').join('')+'</div></div>'+
    '<div class="mg-mrow"><small>'+esc(T.bg)+'</small><div class="mg-seg">'+
      [{id:''}].concat(MGR_ME_BGS).map(b=>'<button class="'+(m.bg===b.id ? 'on' : '')+'" onclick="mgrNewMeSet(\'bg\', \''+b.id+'\')">'+esc(b.id ? T.bgs[b.id] : T.bgNone)+'</button>').join('')+'</div>'+
      (m.bg ? '<small>'+esc(T.bgN[m.bg])+'</small>' : '')+'</div></div>';
}
// Профиль из экрана нового клуба — один раз, при первом входе (MGR.me ещё нет).
function mgrMeApplyNew(){
  if(MGR.me) return;
  const me=mgrMe(), m=MGR_NEW_ME;
  MGR_NEW_ME.done=false;   // следующая новая игра снова начнётся с профиля (поля останутся заполненными)
  if(m.name){ MGR.inbox=MGR.inbox||[]; MGR.inbox.unshift({id:'welcome'+MGR.year, day:CAREER.career.day, kind:'info', done:'info', text:mgrTMe().welcome(m.name, MGR.club.name)}); }
  if(m.name) me.name=m.name;
  if(m.nat) me.nat=m.nat;
  if(m.photo) me.photo=m.photo;
  if(m.motto) me.motto=m.motto;
  if(mgrAgeOk(m.age)) me.age0=mgrAgeOk(m.age), me.ageYear=MGR.year;
  const b=MGR_ME_BGS.find(x=>x.id===m.bg);
  if(b){ me.bg=b.id; if(b.rep) me.rep=(me.rep||0)+b.rep; if(b.sk) me.skills[b.sk]=Math.max(1, me.skills[b.sk]||0); }
}
// Возраст в пределах MGR_ME_AGE или 0; в игре растёт с годами (age0 в год старта).
function mgrAgeOk(v){ const n=Math.round(+v); return n>=MGR_ME_AGE[0] && n<=MGR_ME_AGE[1] ? n : 0; }
function mgrMeAge(){ const me=mgrMe(); return me.age0 ? me.age0+Math.max(0, MGR.year-(me.ageYear||MGR.year)) : 0; }
function mgrMeRep(){ return Math.max(0, Math.min(100, Math.round(mgrMe().rep||0))); }
function mgrMeRepAdd(d){ const me=mgrMe(); me.rep=Math.max(0, Math.min(100, (me.rep||0)+d)); }
function mgrMeWage(){ const a=MGR.club.avg||75; return Math.round((1500+Math.max(0, a-70)*350)*(1+mgrMeRep()/100)/50)*50; }
function mgrSkill(k){ return (MGR && MGR.me && MGR.me.skills && MGR.me.skills[k])||0; }
function mgrSkillBuy(k){
  const me=mgrMe(), lv=mgrSkill(k); if(MGR_SKILLS.indexOf(k)<0 || lv>=MGR_SKILL_COST.length) return;
  const cost=MGR_SKILL_COST[lv];
  if((me.money||0)<cost){ mgrToast(mgrT23().skNoMoney); return; }
  me.money-=cost; me.skills[k]=lv+1; mgrSave(); mgrRenderHub();
}
function mgrMeRename(){
  const el=document.getElementById('mgMeName'); if(!el) return;
  mgrMe().name=String(el.value||'').replace(/[<>]/g, '').trim().slice(0, 24); mgrSave(); mgrRenderHub();
}
function mgrMeMonth(monthKey){
  const me=mgrMe(); if(me.paid===MGR.year+'|'+monthKey) return;
  me.paid=MGR.year+'|'+monthKey; me.money=(me.money||0)+mgrMeWage();
  const sad=mgrAll().filter(h=>mgrMorale(h)<0);
  for(let i=0; i<mgrSkill('motiv') && sad.length; i++){ const at=Math.floor(careerRng(ccHashStr('mgrmot|'+monthKey+'|'+i+'|'+MGR.year))()*sad.length); mgrMoraleAdd(sad.splice(at, 1)[0], 1); }
}
// Менеджеры региона по призовым клуба за сезон; свой клуб считается по своей кассе сезона.
function mgrMgrRank(){
  const T=mgrT23(), mine=(MGR.club.earned||0)-((MGR.board||{}).earned0||0);
  let tab=[]; try{ tab=mgrClubTable(); }catch(e){}
  const rows=tab.filter(r=>r.org!==MGR.club.name && (MGR.rivals||{})[r.org]).map(r=>({org:r.org, name:MGR.rivals[r.org], prize:r.prize||0}));
  rows.push({org:MGR.club.name, name:mgrMe().name || T.meNoName, prize:Math.max(0, mine), you:true});
  rows.sort((a,b)=>b.prize-a.prize || (a.you ? -1 : 1));
  return {rows:rows, at:rows.findIndex(r=>r.you)+1};
}
function mgrMgrRankHTML(){
  const T=mgrT23(), rk=mgrMgrRank(); if(rk.rows.length<2) return '';
  return '<h3 class="mg-sub">'+esc(T.rkH)+'</h3><ul class="mg-list">'+rk.rows.slice(0, 12).map((r,i)=>'<li'+(r.you ? ' class="mgc-you"' : '')+'><span>#'+(i+1)+'</span>'+esc(r.name)+(r.you ? ' ('+esc(T.rkYou)+')' : '')+' · '+esc(r.org)+' · '+mgrMoney(r.prize)+'</li>').join('')+
    (rk.at>12 ? '<li class="mgc-you"><span>#'+rk.at+'</span>'+esc(rk.rows[rk.at-1].name)+' ('+esc(T.rkYou)+') · '+mgrMoney(rk.rows[rk.at-1].prize)+'</li>' : '')+'</ul>';
}
// Итог сезона для репутации: цели совета, место, увольнение, первое место среди менеджеров.
function mgrMeSeason(okEarn, okPlace, fired){
  const me=mgrMe(); if(me.seasonDone===MGR.year) return;
  me.seasonDone=MGR.year;
  try{ mgrGoalSeason(); }catch(e){ console.error('mgrGoalSeason', e); }
  const best=(MGR.board||{}).best;
  mgrMeRepAdd((okEarn ? 4 : 0)+(okPlace ? 5 : 0)+(okEarn && okPlace ? 3 : 0)+(best===1 ? 5 : best!=null && best<=3 ? 2 : 0)-(fired ? 15 : 0));
  const rk=mgrMgrRank();
  if(rk.at===1 && rk.rows.length>=4 && rk.rows[0].prize>0){ mgrMeRepAdd(6); MGR.trophies=(MGR.trophies||[]).concat([{year:MGR.year, club:MGR.club.name, name:mgrT23().moyScene(MGR.year)}]); }
  if(!fired && me.until<=MGR.year){ me.until=MGR.year+2; MGR.inbox=MGR.inbox||[]; MGR.inbox.unshift({id:'mec'+MGR.year, day:CAREER.career.day, kind:'info', done:'info', text:mgrT23().meNew(MGR.club.name, me.until)}); }
}
function mgrMeHTML(){
  const T=mgrT23(), T2=mgrT2(), me=mgrMe(), rk=mgrMgrRank();
  const row=(k, v)=>'<div class="mgn-row"><em>'+esc(k)+'</em><b>'+v+'</b></div>';
  const hist=(MGR.history||[]).slice().reverse().map(x=>'<li><span>'+x.year+'</span>'+esc(x.club)+' · '+mgrMoney(x.earned||0)+(x.best!=null ? ' · '+esc(T.meBest(x.best)) : '')+(x.fired ? ' · '+esc(T.meFired) : x.left ? ' · '+esc(T.meLeft) : '')+'</li>').join('');
  const skills=MGR_SKILLS.map(k=>{ const lv=mgrSkill(k), max=lv>=MGR_SKILL_COST.length;
    return '<div class="mgc-skill"><b>'+esc(T.sk[k])+' <small>'+lv+'/'+MGR_SKILL_COST.length+'</small></b><small>'+esc(T.skN[k])+'</small>'+
      (max ? '<em>'+esc(T.skMax)+'</em>' : '<button class="hg-go" onclick="mgrSkillBuy(\''+k+'\')">'+esc(T.skBuy(mgrMoney(MGR_SKILL_COST[lv])))+'</button>')+'</div>'; }).join('');
  const TM=mgrTMe();
  return '<div class="ch-tile mgc-me"><h4>'+esc(T.me)+'</h4>'+
    '<div class="mgc-me-top">'+mgrMePhotoTile(me.photo, 'mgrMePhoto(this)')+'<div>'+(me.motto ? '<p class="mgc-motto">«'+esc(me.motto)+'»</p>' : '')+
      (me.photo ? '<button class="cc-back" onclick="mgrMePhotoDel()">'+esc(TM.photoDel)+'</button>' : '')+'</div></div>'+
    '<div class="mgc-name"><input id="mgMeName" class="mgc-inp" maxlength="24" value="'+esc(me.name||'')+'" placeholder="'+esc(T.meNoName)+'" aria-label="'+esc(T.meName)+'"><button class="hg-go" onclick="mgrMeRename()">'+esc(T.meSave)+'</button></div>'+
    (mgrMeAge() ? row(TM.age, String(mgrMeAge())) : '')+
    (me.nat ? row(mgrTMe().nat, flagImg(me.nat, 14)+esc(typeof natDisplay==='function' ? natDisplay(me.nat) : me.nat)) : '')+
    (me.bg ? row(mgrTMe().bg, esc(mgrTMe().bgs[me.bg]||me.bg)) : '')+
    row(T.meClub, esc(MGR.club.name))+row(T.meUntil, String(me.until))+row(T.meWage, mgrMoney(mgrMeWage())+' '+esc(mgrT().month))+row(T.meMoney, mgrMoney(me.money||0))+
    row(T.meRep, mgrMeRep()+' / 100')+(rk.rows.length>1 ? row(T.meRank, esc(T.meRankOf(rk.at, rk.rows.length))) : '')+
    (me.from ? '<p class="mg-hint">'+esc(T.meFrom(me.from.nick, mgrMoney(me.from.earned), me.from.majors))+'</p>' : '')+'</div>'+
    mgrGoalHTML()+'<div class="ch-tile"><h4>'+esc(T.skH)+'</h4><div class="mgc-skills">'+skills+'</div></div>'+
    '<div class="ch-tile"><h4>'+esc(T.meHist)+'</h4><ul class="mg-list"><li><span>'+MGR.year+'</span>'+esc(MGR.club.name)+' · '+esc(T.meNow)+'</li>'+hist+'</ul></div>';
}

/* РЕКОРДЫ И ЛЕГЕНДЫ. Считаются по журналу клуба; строка журнала помечается, чтобы не считаться дважды. */
function mgrRecTick(){
  const rec=MGR.rec=MGR.rec||{}, apps=MGR.apps=MGR.apps||{};
  const log=MGR.log||[];
  for(let i=log.length-1; i>=0; i--){
    const r=log[i]; if(!r || r._rec) continue; r._rec=1;
    const yr=r.year!=null ? r.year : MGR.year;
    if(r.kind==='sign' && r.sum>0 && (!rec.buy || r.sum>rec.buy.sum)) rec.buy={h:r.name, sum:r.sum, year:yr};
    if(r.kind==='sell' && r.sum>0 && (!rec.sell || r.sum>rec.sell.sum)) rec.sell={h:r.name, sum:r.sum, year:yr};
    if(r.kind!=='night') continue;
    (r.teams||[]).forEach(t=>{
      if(t.place>0 && t.of>=10 && (!rec.place || t.place<rec.place.p)) rec.place={p:t.place, ev:r.name, year:yr};
      if(t.prize>0 && (!rec.prize || t.prize>rec.prize.sum)) rec.prize={sum:t.prize, ev:r.name, year:yr};
      Object.keys(t.kills||{}).forEach(h=>{ const k=t.kills[h]||0, a=apps[hKey(h)]=apps[hKey(h)]||{h:h, n:0, k:0, y0:yr, y1:yr};
        a.n++; a.k+=k; a.y1=Math.max(a.y1, yr); a.y0=Math.min(a.y0, yr);
        if(k>0 && (!rec.kills || k>rec.kills.n)) rec.kills={h:h, n:k, ev:r.name, year:yr}; });
    });
  }
}
function mgrLegends(){
  const poy=new Set((MGR.awards||[]).filter(x=>x.kind==='poy' && x.h).map(x=>hKey(x.h)));
  return Object.keys(MGR.apps||{}).map(k=>MGR.apps[k]).filter(a=>a.n>=25 || a.k>=120 || poy.has(hKey(a.h))).sort((a,b)=>b.k-a.k).slice(0, 10);
}
function mgrRecordsHTML(){
  const T=mgrT23(), r=MGR.rec||{}, li=(k, v)=>'<li><span>'+esc(k)+'</span>'+v+'</li>';
  const rows=(r.buy ? li(T.recBuy, esc(r.buy.h)+' · '+mgrMoney(r.buy.sum)+' · '+r.buy.year) : '')+(r.sell ? li(T.recSell, esc(r.sell.h)+' · '+mgrMoney(r.sell.sum)+' · '+r.sell.year) : '')+
    (r.kills ? li(T.recKills, esc(r.kills.h)+' · '+r.kills.n+' · '+esc(r.kills.ev)+' '+r.kills.year) : '')+(r.place ? li(T.recPlace, '#'+r.place.p+' · '+esc(r.place.ev)+' '+r.place.year) : '')+
    (r.prize ? li(T.recPrize, mgrMoney(r.prize.sum)+' · '+esc(r.prize.ev)+' '+r.prize.year) : '');
  const leg=mgrLegends().map(a=>'<li><span>'+esc(a.h)+'</span>'+esc(T.legRow(a.n, a.k, a.y0, a.y1))+'</li>').join('');
  return '<h3 class="mg-sub">'+esc(T.recH)+'</h3>'+(rows ? '<ul class="mg-list mgc-rec">'+rows+'</ul>' : '<p class="mg-hint">'+esc(T.recNone)+'</p>')+
    (leg ? '<h3 class="mg-sub">'+esc(T.legH)+'</h3><ul class="mg-list mgc-rec">'+leg+'</ul>' : '');
}

/* СРАВНЕНИЕ. Два игрока рядом: свои и с рынка. */
let MGR_CMP=[];
function mgrCmpBtnHTML(h){
  const hq=esc(String(h).replace(/'/g, '')), on=MGR_CMP.some(x=>hKey(x)===hKey(h));
  return '<button class="mgt-star mgc-cmp'+(on ? ' on' : '')+'" title="'+esc(mgrT23().cmp)+'" aria-label="'+esc(mgrT23().cmp)+'" onclick="mgrCmp(\''+hq+'\')">⇄</button>';
}
function mgrCmp(h){
  try{ mgrMktEnsure(h); }catch(e){}
  const at=MGR_CMP.findIndex(x=>hKey(x)===hKey(h));
  if(at>=0) MGR_CMP.splice(at, 1); else MGR_CMP.push(h);
  if(MGR_CMP.length<2){ if(MGR_CMP.length) mgrToast(mgrT23().cmpPick(MGR_CMP[0])); mgrSheetClose(); mgrRenderHub(); return; }
  const pair=MGR_CMP.slice(0, 2); MGR_CMP=[];
  mgrSheetClose(); mgrCmpOpen(pair[0], pair[1]);
}
function mgrCmpOpen(a, b){
  const T=mgrT23(), T9=mgrT9(), ca=mgrCard(a), cb=mgrCard(b); if(!ca || !cb){ mgrRenderHub(); return; }
  const own=h=>mgrOwned().some(x=>hKey(x)===hKey(h)), by=mgrKillsBy(mgrSeasonNights());
  const wage=(h, c)=>own(h) ? mgrWage(h) : mgrSalary(c), pot=h=>mgrPot(h)||0;
  // dir: 1 больше лучше, -1 меньше лучше, 0 без подсветки
  const line=(k, va, vb, ta, tb, dir)=>{ const wa=dir && va!==vb && (dir>0 ? va>vb : va<vb), wb=dir && va!==vb && !wa;
    return '<div class="mgc-row"><b class="'+(wa ? 'win' : '')+'">'+ta+'</b><em>'+esc(k)+'</em><b class="'+(wb ? 'win' : '')+'">'+tb+'</b></div>'; };
  const ra=Math.round(ccCardOvr(ca)||0), rb=Math.round(ccCardOvr(cb)||0), aa=mgrAgeNow(a), ab=mgrAgeNow(b);
  const role=c=>esc(L()[(attrsFor(c)||{}).roleKey]||'-'), club=(h, c)=>esc(own(h) ? MGR.club.name : (mgrOrgOf(c) || T.cmpFree));
  const head=c=>'<div class="mgc-head">'+mgrAvaHTML(c)+'<b>'+(c.nat ? flagImg(c.nat, 13)+' ' : '')+esc(c.handle)+'</b></div>';
  const html='<h3>'+esc(T.cmpH)+'</h3><div class="mgc-heads">'+head(ca)+head(cb)+'</div>'+
    line(T.cmpRating, ra, rb, ra, rb, 1)+
    (aa!=null && ab!=null ? line(T.cmpAge, aa, ab, aa, ab, -1) : '')+
    line(T.cmpPot, pot(a), pot(b), esc(mgrPotText(a)), esc(mgrPotText(b)), 1)+
    line(T.cmpWage, wage(a, ca), wage(b, cb), mgrMoney(wage(a, ca)), mgrMoney(wage(b, cb)), -1)+
    line(T.cmpValue, mgrSaleValue(a), mgrSaleValue(b), mgrMoney(mgrSaleValue(a)), mgrMoney(mgrSaleValue(b)), 0)+
    line(T.cmpKills, by[a]||0, by[b]||0, by[a]||0, by[b]||0, 1)+
    line(T.cmpRole, 0, 0, role(ca), role(cb), 0)+
    line(T.cmpTrait, 0, 0, MGR_TRAIT_ICON[mgrTrait(a)]+' '+esc(T9.traits[mgrTrait(a)]), MGR_TRAIT_ICON[mgrTrait(b)]+' '+esc(T9.traits[mgrTrait(b)]), 0)+
    line(T.cmpClub, 0, 0, club(a, ca), club(b, cb), 0)+
    (own(a) || own(b) ? line(T.cmpMorale, own(a) ? mgrMorale(a) : 0, own(b) ? mgrMorale(b) : 0, own(a) ? mgrMorale(a) : '-', own(b) ? mgrMorale(b) : '-', own(a) && own(b) ? 1 : 0) : '')+
    '<button class="hero-btn hero-btn-go" data-mg="go">'+esc(T.cmpClose)+'</button>';
  mgrModal(html).then(()=>mgrRenderHub());
}

/* ПРЕДЛОЖЕНИЯ ЗА СВОИХ: торг и доля с перепродажи. */
const MGR_SELLON_PCT=15;
function mgrOfferMore(id){
  const T=mgrT23(), m=(MGR.inbox||[]).find(x=>x.id===id); if(!m || m.done || m.kind!=='offer' || m.hag) return;
  const rnd=careerRng(ccHashStr('mgrhag|'+id+'|'+m.h+'|'+MGR.year)), val=mgrSaleValue(m.h)||m.sum, ratio=m.sum/Math.max(1, val);
  const p=(ratio<0.9 ? 0.75 : ratio<1.1 ? 0.55 : 0.3)+0.08*mgrSkill('neg');
  if(rnd()<p){ m.sum=Math.round(m.sum*(1.12+rnd()*0.18)/100)*100; m.hag=1; m.text=mgrT2().offer(m.from, m.h, mgrMoney(m.sum)); mgrToast(T.hagUp(m.from, mgrMoney(m.sum))); }
  else { m.done='expired'; mgrToast(T.hagWalk(m.from)); }
  mgrSave(); mgrOpenHub();
}
function mgrOfferSellOn(id){
  const m=(MGR.inbox||[]).find(x=>x.id===id); if(!m || m.done || m.kind!=='offer') return;
  if(!mgrOwned().some(x=>hKey(x)===hKey(m.h)) || mgrLoanInOf(m.h)){ m.done='expired'; mgrSave(); mgrOpenHub(); return; }
  const now=Math.round(m.sum*(1-MGR_SELLON_PCT/100)/100)*100;
  MGR.sellOn=(MGR.sellOn||[]).concat([{h:m.h, club:m.from||'', pct:MGR_SELLON_PCT, base:m.sum, year:MGR.year}]).slice(-12);
  m.done='yes'; m.sum=now;
  MGR.club.cash+=now; mgrTransferAdd(now); mgrConfSell(now); mgrFeedPost('sell', {h:m.h, club:m.from||''}); mgrDrop(m.h);
  (MGR.inbox||[]).forEach(x=>{ if(x!==m && !x.done && x.kind==='offer' && hKey(x.h)===hKey(m.h)) x.done='expired'; });
  MGR.log.unshift({day:CAREER.career.day, kind:'sell', name:m.h, sum:now}); MGR.moves=MGR.moves||{}; MGR.moves[hKey(m.h)]=m.from||null;
  mgrSave(); mgrOpenHub();
}
function mgrOfferBtnsHTML(m){
  if(m.done || m.kind!=='offer' || m.sale) return '';
  const T=mgrT23();
  return (m.hag ? '' : '<button class="hero-btn hero-btn-alt mg-take" onclick="mgrOfferMore(\''+m.id+'\')">'+esc(T.hagBtn)+'</button>')+
    '<button class="hero-btn hero-btn-alt mg-take" onclick="mgrOfferSellOn(\''+m.id+'\')">'+esc(T.soBtn(MGR_SELLON_PCT))+'</button>';
}
function mgrSellOnWeek(d){
  const list=MGR.sellOn||[]; if(!list.length) return;
  MGR.sellOn=list.filter(s=>{
    if(MGR.year-s.year>3) return false;
    if(MGR.year===s.year) return true;   // перепродают не раньше следующего сезона
    const rnd=careerRng(ccHashStr('mgrso|'+hKey(s.h)+'|'+d+'|'+MGR.year));
    if(rnd()>=0.06) return true;
    const pay=Math.round(s.base*(1.1+rnd()*0.7)*s.pct/100/100)*100;
    MGR.club.cash+=pay; mgrTransferAdd(pay);
    MGR.inbox.unshift({id:'so'+hKey(s.h)+d, day:d, kind:'info', done:'info', from:s.club, text:mgrT23().soPaid(s.h, s.club, mgrMoney(pay))});
    return false;
  });
}

/* ПЕРЕГОВОРЫ С КЛУБОМ: игрок в обмен и аренда с правом выкупа. */
function mgrSwapList(){
  return mgrAll().filter(h=>!mgrLoanInOf(h)).map(h=>({h:h, v:Math.round(mgrSaleValue(h)*0.8/500)*500})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v).slice(0, 6);
}
function mgrNegBuyDefault(n){ return Math.max(0, Math.round(((n.buyCounter ? n.buyAsk : n.buyAsk*0.8)-(n.swapVal||0))/500)*500); }
function mgrLoanFee(n){ return Math.round(n.buyAsk*0.15/500)*500; }
function mgrLoanPrice(n){ return Math.round(n.buyAsk*0.9/500)*500; }
function mgrNegExtraHTML(n){
  if(n.step!=='club') return '';
  const T=mgrT23(), list=mgrSwapList();
  return (list.length ? '<small>'+esc(n.swap ? T.swOn(n.swap, mgrMoney(n.swapVal)) : T.swH)+'</small><div class="mg-seg mgc-swap">'+
      list.map(x=>'<button data-sw="'+esc(x.h)+'" class="'+(n.swap===x.h ? 'on' : '')+'">'+esc(x.h)+' · '+mgrMoney(x.v)+'</button>').join('')+'</div>' : '')+
    '<div class="mg-cta"><button class="hero-btn hero-btn-alt" data-act="loan">'+esc(T.loanBtn(mgrMoney(mgrLoanFee(n))))+'</button></div>';
}
function mgrNegSwapPick(h){
  const n=MGR_NEG; if(!n) return;
  if(n.swap===h){ n.swap=null; n.swapVal=0; }
  else { const x=mgrSwapList().find(y=>y.h===h); if(!x) return; n.swap=x.h; n.swapVal=x.v; }
  mgrNegDraw();
}
function mgrSwapDone(n){
  if(!n.swap || !n.club) return;
  mgrDrop(n.swap); MGR.moves=MGR.moves||{}; MGR.moves[hKey(n.swap)]=n.club;
  MGR.log.unshift({day:CAREER.career.day, kind:'leave', name:n.swap, sum:0});
  MGR.inbox=MGR.inbox||[]; MGR.inbox.unshift({id:'sw'+hKey(n.swap)+CAREER.career.day, day:CAREER.career.day, kind:'info', done:'info', from:n.club, text:mgrT23().swGone(n.swap, n.club)});
}
function mgrLoanInOf(h){ const k=(MGR.contracts||{})[hKey(h)]; return (k && k.loanIn) || null; }
function mgrLoanIn(){
  const n=MGR_NEG, T=mgrT23(); if(!n || n.step!=='club' || !n.club) return;
  const c=mgrCard(n.h); if(!c) return;
  const fee=mgrLoanFee(n), wage=Math.round(mgrSalary(c)/50)*50;
  if(MGR.club.cash<fee){ n.msg=mgrT2().noMoney; mgrNegDraw(); return; }
  if(MGR.club.wageCap!=null && wage>mgrWageRoom()){ n.msg=mgrT9().overCap(mgrMoney(MGR.club.wageCap)); mgrNegDraw(); return; }
  const box=document.getElementById('mgNeg'); if(box) box.remove();
  MGR.club.cash-=fee; mgrPlaceNew(n.h);
  MGR.contracts=MGR.contracts||{};
  MGR.contracts[hKey(n.h)]={salary:wage, since:CAREER.career.day, until:MGR.year, clause:0, loanIn:{club:n.club, price:mgrLoanPrice(n), year:MGR.year}};
  MGR.log.unshift({day:CAREER.career.day, kind:'sign', name:n.h, sum:fee});
  mgrToast(T.loanDone(n.h, mgrMoney(mgrLoanPrice(n))));
  MGR_NEG=null; mgrSave(); mgrOpenHub();
}
function mgrLoanBuy(h){
  const l=mgrLoanInOf(h), T=mgrT23(); if(!l) return;
  if(MGR.club.cash<l.price){ mgrToast(mgrT2().noMoney); return; }
  MGR.club.cash-=l.price; if(MGR.club.transfer!=null) MGR.club.transfer=Math.max(0, MGR.club.transfer-l.price);
  const k=MGR.contracts[hKey(h)]; delete k.loanIn; k.until=MGR.year+2; k.clause=Math.round(k.salary*12/1000)*1000;
  MGR.log.unshift({day:CAREER.career.day, kind:'sign', name:h, sum:l.price});
  mgrToast(T.loanBought(h)); mgrFeedPost('sign', {h:h}); mgrSave(); mgrRenderHub();
}
function mgrSheetExtraHTML(h){
  const l=mgrLoanInOf(h), hq=esc(String(h).replace(/'/g, ''));
  return mgrCmpBtnHTML(h)+(l ? '<button class="hg-go" onclick="mgrSheetClose();mgrLoanBuy(\''+hq+'\')">'+esc(mgrT23().loanBuy(mgrMoney(l.price)))+'</button>' : '');
}

/* ПРЕДКОНТРАКТ. У чужого игрока контракт кончается после сезона (у каждого четвёртого, по нику и году): со второй
   половины сезона с ним можно договориться, придёт бесплатно. Своих с истекающим контрактом так же уводят. */
function mgrPreOpen(){
  const from=MGR.season0||CAREER.career.day, to=ccYearTo();
  return ccDaysBetween(from, CAREER.career.day)>=ccDaysBetween(from, to)/2;
}
function mgrExpiring(c){
  const o=mgrOrgOf(c); if(!o || o===MGR.club.name) return false;
  return Math.abs(ccHashStr('mgrexp|'+hKey(c)+'|'+MGR.year))%4===0;
}
function mgrPreHas(h){ return (MGR.pre||[]).some(x=>hKey(x.h)===hKey(h)); }
function mgrMktExtraHTML(c){
  const T=mgrT23(), hq=esc(String(c.handle).replace(/'/g, ''));
  if(!mgrExpiring(c)) return mgrCmpBtnHTML(c.handle);
  return mgrCmpBtnHTML(c.handle)+(mgrPreHas(c.handle) ? '<em class="mgc-tag">'+esc(T.preWait)+'</em>'
    : mgrPreOpen() ? '<button class="hero-btn hero-btn-alt mg-take" onclick="mgrPreSign(\''+hq+'\')">'+esc(T.preBtn)+'</button>'
    : '<em class="mgc-tag">'+esc(T.preTag)+'</em>');
}
function mgrPreSign(h){
  mgrMktEnsure(h);
  const c=mgrCard(h), T2=mgrT2(); if(!c || !mgrExpiring(c) || !mgrPreOpen() || mgrPreHas(h)) return;
  if(mgrOwned().some(x=>hKey(x)===hKey(h))){ mgrToast(T2.already); return; }
  if((ccCardOvr(c)||0)>mgrSignCap(true)){ mgrToast(T2.tooGood(c.handle)); return; }
  const rnd=careerRng(ccHashStr('mgrpre|'+hKey(h)+'|'+MGR.year));
  MGR_NEG={h:c.handle, acad:false, owned:false, club:null, preClub:mgrOrgOf(c), pre:true, step:'player', buyAsk:0, buyCounter:false, buyDeal:0,
    wageAsk:Math.max(100, Math.round(mgrSalary(c)*mgrDiff().wage*(1.1+rnd()*0.15)*(1-0.03*mgrStaff('agent'))*(1-0.03*mgrSkill('neg'))/50)*50), wageCounter:false, years:2, clause:true, msg:mgrT23().preMsg};
  mgrNegDraw();
}
function mgrPreDone(n, wage){
  MGR.pre=(MGR.pre||[]).concat([{h:n.h, wage:wage, years:n.years, clause:n.clause ? mgrClauseOf(n) : 0, club:n.preClub||'', year:MGR.year}]);
  mgrToast(mgrT23().preDone(n.h)); MGR_NEG=null; mgrSave(); mgrOpenHub();
}
// Приход по предконтракту: в новом сезоне, как только клуб открыт.
function mgrPreArrive(){
  const due=(MGR.pre||[]).filter(x=>x.year<MGR.year); if(!due.length) return;
  MGR.pre=(MGR.pre||[]).filter(x=>x.year>=MGR.year);
  MGR.inbox=MGR.inbox||[];
  due.forEach(x=>{
    let c=null; try{ c=mgrCard(x.h); }catch(e){}
    const day=CAREER.career.day;
    if(!c || mgrOwned().some(y=>hKey(y)===hKey(x.h))){ MGR.inbox.unshift({id:'prl'+hKey(x.h)+MGR.year, day:day, kind:'info', done:'info', text:mgrT23().preLost(x.h)}); return; }
    mgrPlaceNew(x.h); MGR.contracts=MGR.contracts||{};
    MGR.contracts[hKey(x.h)]={salary:x.wage, since:day, until:MGR.year+x.years-1, clause:x.clause||0};
    MGR.log.unshift({day:day, kind:'sign', name:x.h, sum:0});
    MGR.inbox.unshift({id:'pri'+hKey(x.h)+MGR.year, day:day, kind:'info', done:'info', h:x.h, text:mgrT23().preIn(x.h)});
    mgrFeedPost('sign', {h:x.h});
  });
  mgrSave();
}
function mgrPreOutOf(h){ const p=(MGR.preOut||{})[hKey(h)]; return p && p.year===MGR.year ? p : null; }
function mgrRenewCan(h){ return mgrOwned().some(x=>hKey(x)===hKey(h)) && !mgrNoRenew(h) && !mgrOnLoan(h) && mgrUntil(h)<MGR.year+2; }
function mgrRenewSheet(h){
  if(!mgrRenewCan(h)) return;
  const m={h:h}; if(!mgrRenewNow(m, true)) return;
  (MGR.inbox||[]).forEach(x=>{ if(!x.done && x.kind==='renewnow' && hKey(x.h)===hKey(h)) x.done='yes'; });
  mgrSave(); mgrSheetOpen(h);
}
function mgrNoRenew(h){ return !!(mgrLoanInOf(h) || mgrPreOutOf(h)); }
function mgrPreWeek(d){
  if(!mgrPreOpen()) return;
  const T=mgrT23(); MGR.preWarn=MGR.preWarn||{}; MGR.preOut=MGR.preOut||{};
  let clubs=[]; try{ clubs=[...new Set((ccSceneRoster(MGR.region)||[]).map(c=>mgrOrgOf(c)).filter(o=>o && o!==MGR.club.name))]; }catch(e){}
  mgrAll().forEach(h=>{
    const k=hKey(h); if(mgrUntil(h)>MGR.year || mgrNoRenew(h)) return;
    if(MGR.preWarn[k]!==MGR.year){ MGR.preWarn[k]=MGR.year;
      MGR.inbox.unshift({id:'rn'+k+MGR.year, day:d, kind:'renewnow', h:h, sum:mgrRenewAsk(h), text:T.preWarn(h, mgrMoney(mgrRenewAsk(h)))}); return; }
    if(!clubs.length) return;
    const rnd=careerRng(ccHashStr('mgrpo|'+k+'|'+d+'|'+MGR.year));
    if(rnd()<(mgrMorale(h)<0 ? 0.12 : 0.05)){
      const by=clubs[Math.floor(rnd()*clubs.length)];
      MGR.preOut[k]={club:by, year:MGR.year};
      (MGR.inbox||[]).forEach(m=>{ if(!m.done && m.kind==='renewnow' && hKey(m.h)===k) m.done='expired'; });
      MGR.inbox.unshift({id:'po'+k+MGR.year, day:d, kind:'info', done:'info', h:h, from:by, text:T.preOut(h, by)});
    }
  });
}
// Ответ на «продлить сейчас»: true, если письмо закрыто.
function mgrRenewNow(m, ok){
  if(!ok){ m.done='no'; return true; }
  if(!mgrOwned().some(x=>hKey(x)===hKey(m.h)) || mgrNoRenew(m.h)){ m.done='expired'; return true; }
  const k=(MGR.contracts||{})[hKey(m.h)]||{}, sal=mgrRenewAsk(m.h);
  if(MGR.club.wageCap!=null && sal-(k.salary||mgrWage(m.h))>mgrWageRoom()){ mgrToast(mgrT9().capNo); return false; }
  MGR.contracts[hKey(m.h)]=Object.assign({}, k, {salary:sal, until:MGR.year+2, clause:Math.round(sal*12/1000)*1000});
  mgrMoraleAdd(m.h, 1); mgrToast(mgrT23().renewed(m.h)); m.done='yes'; return true;
}
// Конец сезона: арендованные возвращаются, подписавшие предконтракт уходят.
function mgrSeasonEnd23(){
  const T=mgrT23(), day=CAREER.career.day; MGR.inbox=MGR.inbox||[]; MGR.moves=MGR.moves||{};
  mgrAll().slice().forEach(h=>{
    const l=mgrLoanInOf(h), p=mgrPreOutOf(h); if(!l && !p) return;
    const to=l ? l.club : p.club;
    mgrDrop(h); MGR.moves[hKey(h)]=to||null; MGR.log.unshift({day:day, kind:'leave', name:h, sum:0});
    MGR.inbox.unshift({id:'se'+hKey(h)+MGR.year, day:day, kind:'info', done:'info', from:to, text:l ? T.loanBack(h, to) : T.preGone(h, to)});
  });
  MGR.preOut={}; MGR.preWarn={};
}

/* РАЗБОР СОПЕРНИКА. К списку сильнейших: чей менеджер как играет, какая по силе твоя команда и совет на вечер. */
function mgrReportMore(field, club, top){
  const T=mgrT23(), T7=mgrT7(), st={place:T7.stPlace, bal:T7.stBal, aggr:T7.stAggr};
  const sorted=field.slice().sort((a,b)=>(b.pow||0)-(a.pow||0));
  const mine=club.map(t=>'<p>'+esc(T.repRank(mgrPlainName(t), sorted.indexOf(t)+1, sorted.length))+'</p>').join('');
  const seen={}, styles=[];
  top.forEach(t=>{ const org=(t.squad||[]).map(c=>mgrOrgOf(c)).find(Boolean), m=org && (MGR.rivals||{})[org];
    if(!m || seen[org]) return; seen[org]=1; styles.push({org:org, m:m, s:mgrStyleOf(m)}); });
  const aggr=styles.filter(x=>x.s==='aggr').length, place=styles.filter(x=>x.s==='place').length;
  const tip=styles.length<2 ? '' : aggr>=styles.length/2 ? T.repAggr : place>=styles.length/2 ? T.repPlace : T.repMix;
  return '<div class="mg-tips">'+mine+(styles.length ? '<em>'+esc(T.repStyles)+'</em>'+styles.map(x=>'<p>'+esc(x.org)+': '+esc(x.m)+' · '+esc(st[x.s])+'</p>').join('') : '')+(tip ? '<p><b>'+esc(tip)+'</b></p>' : '')+'</div>';
}

// Общие тики этапа: при отрисовке хаба, раз в неделю и раз в месяц.
function mgrTick23(){ mgrMe(); mgrPreArrive(); mgrRecTick(); try{ mgrTick24(); }catch(e){ console.error('mgrTick24', e); } }
function mgrWeek23(d){ mgrSellOnWeek(d); mgrPreWeek(d); try{ mgrWeek24(d); }catch(e){ console.error('mgrWeek24', e); } }
/* ---- Этап 24: первые шаги менеджера, отчёт о развитии и рывок после подиума, причины настроя, проверка совета
   в середине сезона и своя цель сезона, упражнения недели с разным эффектом, истории в почте из нескольких писем,
   разбор соперника на экране турнира. Числа подобраны, не замерены. */
function mgrT24(){
  const ru=(typeof LANG!=='undefined' && LANG==='ru');
  return ru ? {
    stCap:'Первые шаги', stNext:'Дальше', stRew:'Награда: +1 к репутации менеджера',
    st:{train:'выбрать тренировку недели', night:'сыграть первый турнир', scout:'заказать отчёт скаута', staff:'нанять человека в штаб', sign:'подписать игрока',
      sponsor:'подписать спонсора', drill:'поставить упражнение недели', top10:'войти в топ-10 турнира', goal:'выбрать цель сезона', skill:'пройти первый курс'},
    stH:{train:'Клуб, вкладка «Тренировки».', night:'Центр, кнопка «Играть».', scout:'Трансферы, «Рынок»: кнопка «Скаут» у игрока.', staff:'Клуб, «Тренировки»: штаб под тренировками.',
      sign:'Трансферы, «Рынок».', sponsor:'Клуб, «Спонсоры».', drill:'Клуб, «Тренировки»: два упражнения под планом недели.', top10:'Место считается по итогу турнира.',
      goal:'Таблицы, «Профиль».', skill:'Таблицы, «Профиль»: курсы за личные деньги.'},
    devH:m=>'Развитие за месяц', devUp:l=>'Выросли: '+l, devNone:'За месяц никто не вырос', devStall:(h, w)=>h+' стоит: '+w,
    devWhy:{cap:'упёрся в потолок', tired:'команда вымотана', sad:'плохой настрой', bench:'сидит в запасе', luck:'месяц без прорыва'},
    devJump:(h, e)=>h+' прибавил после '+e,
    moodH:'Что влияет на настрой',
    mood:{bench:'сидит в запасе', promise:d=>'ждёт обещанного до '+d, lowWage:'зарплата ниже рынка', expiring:'контракт кончается после сезона', tired:'команда вымотана',
      chemUp:'сыгран с составом', chemDown:'в составе нет сыгранности', hot:'рядом вспыльчивый напарник', goodNight:'хороший последний турнир', badNight:'провальный последний турнир',
      preOut:'уходит после сезона', loan:'в аренде до конца сезона', none:'Ничего особенного: настрой ровный'},
    midOk:'Совет доволен серединой сезона: клуб идёт по плану', midBad:(e, p)=>'Совет недоволен серединой сезона: заработано '+e+', лучшее место '+p+'. Доверие упало',
    midMix:'Середина сезона: одна цель совета идёт по плану, вторая отстаёт',
    goalH:'Цель сезона', goalPick:'Выбери одну цель на сезон. Выполнишь: репутация и личные деньги.', goalRew:(r, m)=>'+'+r+' к репутации, '+m,
    goal:{cup:'Выиграть турнир', top3:'Три раза войти в топ-3', profit:s=>'Закончить сезон с плюсом '+s, youth:'Дать игроку до 18 лет 8 турниров'},
    goalBtn:'Выбрать', goalProg:(a, b)=>a+' из '+b, goalDone:n=>'Цель сезона выполнена: '+n, goalFail:n=>'Цель сезона не выполнена: '+n,
    drH:'Упражнения недели', drNote:'Два упражнения сверх плана. Каждое, кроме отдыха, добавляет усталости.', drSlot:n=>'Слот '+n,
    dr:{none:'Пусто', fight:'Файты', chem:'Сыгранность', mind:'Разговоры', rest:'Отдых'},
    drN:{none:'ничего', fight:'+0.6 в ближнем бою на турнире', chem:'+1 сыгранности каждой паре в неделю', mind:'раз в неделю поднимает настрой одному недовольному', rest:'−8 усталости в неделю'},
    sgFeud1:(a, b)=>a+' и '+b+' поссорились после скрима и не разговаривают', sgSide:a=>'Встать на сторону '+a, sgStay:'Не вмешиваться',
    sgFeud2a:b=>b+' считает, что ты выбрал сторону, и просит трансфер', sgPromise:'Пообещать место в основе', sgList:'Выставить на трансфер',
    sgFeud2b:'Состав просит тебя решить ссору: играть так дальше нельзя', sgTeam:s=>'Тимбилдинг · '+s, sgFine:'Оштрафовать обоих',
    sgPoach1:(c, h)=>'Слух: '+c+' ведёт разговоры с '+h, sgNoSale:'Заявить: не продаётся', sgSilent:'Промолчать',
    sgPoach2:(h, s)=>h+' узнал об интересе и просит '+s+' в месяц', sgRaise:'Дать прибавку', sgNoRaise:'Отказать',
    sgSp1:'Спонсор недоволен результатами и хочет разговора', sgSpTop:'Пообещать топ-10 на ближайшем турнире', sgSpContent:'Предложить контент вместо результата',
    sgSpOk:s=>'Обещание спонсору сдержано: бонус '+s, sgSpBad:s=>'Обещание спонсору не сдержано: штраф '+s+', доверие совета упало',
    brief:'Разбор соперника'
  } : {
    stCap:'First steps', stNext:'Next', stRew:'Reward: +1 manager reputation',
    st:{train:'pick the training of the week', night:'play your first tournament', scout:'order a scout report', staff:'hire someone to the staff', sign:'sign a player',
      sponsor:'sign a sponsor', drill:'set a drill of the week', top10:'finish a tournament in the top 10', goal:'pick a season goal', skill:'take your first course'},
    stH:{train:'Club, the Training tab.', night:'Centre, the Play button.', scout:'Transfers, Market: the Scout button on a player.', staff:'Club, Training: the staff under the training.',
      sign:'Transfers, Market.', sponsor:'Club, Sponsors.', drill:'Club, Training: two drills under the weekly plan.', top10:'Placement is taken from the final table.',
      goal:'Tables, Profile.', skill:'Tables, Profile: courses for personal money.'},
    devH:m=>'Development this month', devUp:l=>'Improved: '+l, devNone:'Nobody improved this month', devStall:(h, w)=>h+' is stuck: '+w,
    devWhy:{cap:'at his ceiling', tired:'the team is worn out', sad:'low mood', bench:'sits on the bench', luck:'a month without a breakthrough'},
    devJump:(h, e)=>h+' stepped up after '+e,
    moodH:'What moves his mood',
    mood:{bench:'sits on the bench', promise:d=>'waits for a promise until '+d, lowWage:'wage below the market', expiring:'contract ends after the season', tired:'the team is worn out',
      chemUp:'clicks with the roster', chemDown:'no chemistry in the roster', hot:'a hot-headed teammate nearby', goodNight:'a good last tournament', badNight:'a poor last tournament',
      preOut:'leaves after the season', loan:'on loan until the season ends', none:'Nothing special: the mood is even'},
    midOk:'The board is happy at mid-season: the club is on plan', midBad:(e, p)=>'The board is unhappy at mid-season: earned '+e+', best place '+p+'. Confidence dropped',
    midMix:'Mid-season: one board goal is on plan, the other is behind',
    goalH:'Season goal', goalPick:'Pick one goal for the season. Reach it for reputation and personal money.', goalRew:(r, m)=>'+'+r+' reputation, '+m,
    goal:{cup:'Win a tournament', top3:'Finish in the top 3 three times', profit:s=>'End the season '+s+' up', youth:'Give a player aged 18 or under 8 tournaments'},
    goalBtn:'Pick', goalProg:(a, b)=>a+' of '+b, goalDone:n=>'Season goal reached: '+n, goalFail:n=>'Season goal missed: '+n,
    drH:'Drills of the week', drNote:'Two drills on top of the plan. Each one, except rest, adds fatigue.', drSlot:n=>'Slot '+n,
    dr:{none:'Empty', fight:'Fights', chem:'Chemistry', mind:'Talks', rest:'Rest'},
    drN:{none:'nothing', fight:'+0.6 in close fights at a tournament', chem:'+1 chemistry to every pair a week', mind:'once a week lifts the mood of one unhappy player', rest:'−8 fatigue a week'},
    sgFeud1:(a, b)=>a+' and '+b+' fell out after a scrim and are not talking', sgSide:a=>'Take the side of '+a, sgStay:'Stay out of it',
    sgFeud2a:b=>b+' thinks you picked a side and asks for a transfer', sgPromise:'Promise a starting place', sgList:'Put on the transfer list',
    sgFeud2b:'The roster asks you to settle the quarrel: they cannot play like this', sgTeam:s=>'Team building · '+s, sgFine:'Fine both',
    sgPoach1:(c, h)=>'Rumour: '+c+' is talking to '+h, sgNoSale:'State: not for sale', sgSilent:'Say nothing',
    sgPoach2:(h, s)=>h+' heard about the interest and asks for '+s+' a month', sgRaise:'Give the raise', sgNoRaise:'Refuse',
    sgSp1:'The sponsor is unhappy with the results and wants a talk', sgSpTop:'Promise a top 10 at the next tournament', sgSpContent:'Offer content instead of results',
    sgSpOk:s=>'The promise to the sponsor is kept: bonus '+s, sgSpBad:s=>'The promise to the sponsor is broken: penalty '+s+', board confidence dropped',
    brief:'Opponent report'
  };
}
function mgrInfo24(id, text, extra){ MGR.inbox=MGR.inbox||[]; MGR.inbox.unshift(Object.assign({id:id, day:CAREER.career.day, kind:'info', done:'info', text:text}, extra||{})); }
function mgrNightsNow(){ let a=[]; try{ a=mgrSeasonNights(); }catch(e){} return a; }

/* ПЕРВЫЕ ШАГИ. Что уже сделано к первому показу, отмечается молча. */
const MGR_STEPS=[
  {id:'train', ok:()=>!!MGR.train},
  {id:'night', ok:()=>(MGR.log||[]).some(r=>r && r.kind==='night')},
  {id:'scout', ok:()=>Object.keys(MGR.scouted||{}).length>0},
  {id:'staff', ok:()=>['coach', 'agent', 'analyst', 'psych', 'smm'].some(k=>mgrStaff(k)>0)},
  {id:'sign', ok:()=>(MGR.log||[]).some(r=>r && r.kind==='sign')},
  {id:'sponsor', ok:()=>mgrSponsor()>0},
  {id:'drill', ok:()=>(MGR.drills||[]).some(k=>k && k!=='none')},
  {id:'top10', ok:()=>(MGR.log||[]).some(r=>r && r.kind==='night' && (r.teams||[]).some(t=>t.place>0 && t.place<=10 && t.of>=20))},
  {id:'goal', ok:()=>!!(MGR.goal && MGR.goal.id)},
  {id:'skill', ok:()=>MGR_SKILLS.some(k=>mgrSkill(k)>0)}
];
function mgrStepsTick(){
  const first=!MGR.steps; if(first) MGR.steps={done:{}};
  MGR_STEPS.forEach(s=>{
    if(MGR.steps.done[s.id]) return;
    let ok=false; try{ ok=!!s.ok(); }catch(e){}
    if(!ok) return;
    MGR.steps.done[s.id]=1;
    if(!first){ mgrMeRepAdd(1); }
  });
}
function mgrStepsHTML(){
  const T=mgrT24(), st=MGR.steps; if(!st) return '';
  const n=MGR_STEPS.filter(s=>st.done[s.id]).length; if(n>=MGR_STEPS.length) return '';
  const next=MGR_STEPS.find(s=>!st.done[s.id]);
  return '<div class="ch-tile mg24-steps"><em>'+esc(T.stCap)+' · '+n+'/'+MGR_STEPS.length+'</em><span class="nb-dots">'+
    MGR_STEPS.map(s=>'<i class="'+(st.done[s.id] ? 'on' : s===next ? 'next' : '')+'" title="'+esc(T.st[s.id])+'"></i>').join('')+'</span>'+
    '<b>'+esc(T.stNext)+': '+esc(T.st[next.id])+'</b><small>'+esc(T.stH[next.id])+' '+esc(T.stRew)+'</small></div>';
}

/* ОТЧЁТ О РАЗВИТИИ раз в месяц: кто вырос и почему стоят молодые. Рывок: после подиума игрок может прибавить сразу. */
function mgrDevReport(monthKey){
  const T=mgrT24(), dev=MGR.dev||{}, seen=MGR.devSeen;
  MGR.devSeen=Object.assign({}, dev);
  if(!seen) return;
  const all=mgrAllAcad(), up=all.filter(h=>(dev[hKey(h)]||0)>(seen[hKey(h)]||0));
  const stall=all.filter(h=>up.indexOf(h)<0 && mgrAgeNow(h)!=null && mgrAgeNow(h)<=21).slice(0, 3).map(h=>{
    const c=mgrCard(h), r=c ? (ccCardOvr(c)||0) : 0, pot=mgrPot(h)||97;
    const why=r>=Math.min(97, pot) ? 'cap' : mgrFatigue()>80 ? 'tired' : mgrMorale(h)<0 ? 'sad' : (MGR.bench||[]).indexOf(h)>=0 ? 'bench' : 'luck';
    return T.devStall(h, T.devWhy[why]); });
  if(!up.length && !stall.length) return;
  mgrInfo24('dv'+MGR.year+monthKey, T.devH(monthKey)+'. '+(up.length ? T.devUp(up.join(', ')) : T.devNone)+(stall.length ? '. '+stall.join('. ') : ''));
}
function mgrJumpTick(){
  const log=MGR.log||[], day=CAREER.career.day;
  for(let i=log.length-1; i>=0; i--){
    const r=log[i]; if(!r || r.kind!=='night' || r._jmp) continue; r._jmp=1;
    if(r.day!==day || (r.year!=null && r.year!==MGR.year)) continue;
    (r.teams||[]).forEach(t=>{ if(!(t.place>0 && t.place<=3 && t.of>=20)) return;
      Object.keys(t.kills||{}).forEach(h=>{
        if(!mgrOwned().some(x=>hKey(x)===hKey(h))) return;
        const c=mgrCard(h), rt=c ? (ccCardOvr(c)||0) : 99;
        if(rt>=Math.min(97, mgrPot(h)||97) || careerRng(ccHashStr('mgrjmp|'+hKey(h)+'|'+day+'|'+MGR.year))()>=0.35) return;
        MGR.dev=MGR.dev||{}; MGR.dev[hKey(h)]=(MGR.dev[hKey(h)]||0)+1;
        mgrInfo24('jm'+hKey(h)+day+MGR.year, mgrT24().devJump(h, r.name), {h:h});
      }); });
  }
}

/* ПРИЧИНЫ НАСТРОЯ. Сам настрой прежний (от −2 до +2); список говорит, что сейчас на него давит и что держит. */
function mgrMoodWhy(h){
  const T=mgrT24().mood, out=[], k=hKey(h), add=(s, t)=>out.push({s:s, t:t});
  const team=MGR.teams.find(t=>t.cards.some(x=>hKey(x)===k)), c=mgrCard(h);
  if((MGR.bench||[]).some(x=>hKey(x)===k)) add(-1, T.bench);
  const pr=(MGR.promises||[]).find(p=>hKey(p.h)===k); if(pr) add(1, T.promise(ccDayLabel(pr.due)));
  if(c && mgrWage(h)<mgrSalary(c)*0.9) add(-1, T.lowWage);
  if(mgrLoanInOf(h)) add(0, T.loan); else if(mgrPreOutOf(h)) add(-1, T.preOut); else if(mgrUntil(h)<=MGR.year) add(-1, T.expiring);
  if(mgrFatigue()>70) add(-1, T.tired);
  if(team && team.cards.length>1){ const ch=mgrTeamChem(team); if(ch>=6) add(1, T.chemUp); else if(ch<=1) add(-1, T.chemDown);
    if(team.cards.some(x=>hKey(x)!==k && mgrTrait(x)==='hothead')) add(-1, T.hot); }
  const last=(MGR.log||[]).find(r=>r && r.kind==='night' && (r.teams||[]).some(t=>t.kills && Object.keys(t.kills).some(x=>hKey(x)===k)));
  if(last){ const t=last.teams.find(t=>t.kills && Object.keys(t.kills).some(x=>hKey(x)===k));
    if(t && t.of>=10){ if(t.place<=Math.max(3, t.of*0.2)) add(1, T.goodNight); else if(t.place>t.of*0.6) add(-1, T.badNight); } }
  return out;
}
function mgrMoodWhyHTML(h){
  const T=mgrT24(), list=mgrMoodWhy(h);
  return '<div class="mg24-mood"><em>'+esc(T.moodH)+'</em>'+(list.length ? list.map(x=>'<span class="'+(x.s>0 ? 'up' : x.s<0 ? 'down' : '')+'">'+(x.s>0 ? '▲ ' : x.s<0 ? '▼ ' : '')+esc(x.t)+'</span>').join('') : '<span>'+esc(T.mood.none)+'</span>')+'</div>';
}

/* СЕРЕДИНА СЕЗОНА: совет сверяет обе цели. Своя цель сезона выбирается в профиле, итог считается в конце сезона. */
function mgrMidSeason(){
  if(MGR.midDone===MGR.year || !mgrPreOpen()) return;
  MGR.midDone=MGR.year;
  const T=mgrT24(), b=MGR.board||{}, earned=(MGR.club.earned||0)-(b.earned0||0);
  const okEarn=earned>=(b.earn||0)*0.45, okPlace=b.best!=null && b.best<=Math.round((b.place||50)*1.3);
  if(okEarn && okPlace){ mgrConfAdd(3); mgrInfo24('mid'+MGR.year, T.midOk); }
  else if(!okEarn && !okPlace){ mgrConfAdd(-5); mgrInfo24('mid'+MGR.year, T.midBad(mgrMoney(earned), b.best!=null ? '#'+b.best : '-')); }
  else mgrInfo24('mid'+MGR.year, T.midMix);
}
const MGR_GOALS={cup:{rep:6, money:20000}, top3:{rep:4, money:12000}, profit:{rep:4, money:12000}, youth:{rep:5, money:15000}};
function mgrGoalNeed(){ return Math.max(20000, Math.round((MGR.club.turnover||100000)*0.2/1000)*1000); }
function mgrGoalName(id){ const T=mgrT24(); return id==='profit' ? T.goal.profit(mgrMoney((MGR.goal && MGR.goal.need) || mgrGoalNeed())) : T.goal[id]; }
function mgrGoalPick(id){
  if(!MGR_GOALS[id] || (MGR.goal && MGR.goal.year===MGR.year)) return;
  MGR.goal={year:MGR.year, id:id, cash0:MGR.club.cash, need:mgrGoalNeed()}; mgrSave(); mgrRenderHub();
}
function mgrGoalState(){
  const g=MGR.goal; if(!g || g.year!==MGR.year) return null;
  const nights=mgrNightsNow(), teams=nights.flatMap(r=>r.teams||[]);
  if(g.id==='cup'){ const n=teams.filter(t=>t.place===1 && t.of>=20).length; return {a:Math.min(1, n), b:1, done:n>0}; }
  if(g.id==='top3'){ const n=teams.filter(t=>t.place>0 && t.place<=3 && t.of>=20).length; return {a:Math.min(3, n), b:3, done:n>=3}; }
  if(g.id==='profit'){ const d=MGR.club.cash-g.cash0; return {a:mgrMoney(Math.max(0, d)), b:mgrMoney(g.need), done:d>=g.need}; }
  const by={}; nights.forEach(r=>(r.teams||[]).forEach(t=>Object.keys(t.kills||{}).forEach(h=>{ by[h]=(by[h]||0)+1; })));
  const best=Object.keys(by).filter(h=>{ const a=mgrAgeNow(h); return a!=null && a<=18 && mgrOwned().some(x=>hKey(x)===hKey(h)); }).reduce((m, h)=>Math.max(m, by[h]), 0);
  return {a:Math.min(8, best), b:8, done:best>=8};
}
function mgrGoalSeason(){
  const g=MGR.goal; if(!g || g.year!==MGR.year || g.closed) return;
  g.closed=true;
  const st=mgrGoalState(), T=mgrT24(), R=MGR_GOALS[g.id], name=mgrGoalName(g.id);
  if(st && st.done){ mgrMeRepAdd(R.rep); mgrMe().money=(mgrMe().money||0)+R.money; mgrInfo24('gl'+MGR.year, T.goalDone(name)); }
  else mgrInfo24('gl'+MGR.year, T.goalFail(name));
}
function mgrGoalHTML(){
  const T=mgrT24(), g=MGR.goal && MGR.goal.year===MGR.year ? MGR.goal : null;
  if(g){ const st=mgrGoalState()||{a:0, b:0};
    return '<div class="ch-tile"><h4>'+esc(T.goalH)+'</h4><div class="mgn-row"><em>'+esc(mgrGoalName(g.id))+'</em><b>'+esc(T.goalProg(st.a, st.b))+'</b></div>'+
      '<p class="mg-hint">'+esc(T.goalRew(MGR_GOALS[g.id].rep, mgrMoney(MGR_GOALS[g.id].money)))+'</p></div>'; }
  return '<div class="ch-tile"><h4>'+esc(T.goalH)+'</h4><p class="mg-hint">'+esc(T.goalPick)+'</p><div class="mgc-skills">'+
    Object.keys(MGR_GOALS).map(id=>'<div class="mgc-skill"><b>'+esc(mgrGoalName(id))+'</b><small>'+esc(T.goalRew(MGR_GOALS[id].rep, mgrMoney(MGR_GOALS[id].money)))+'</small>'+
      '<button class="hg-go" onclick="mgrGoalPick(\''+id+'\')">'+esc(T.goalBtn)+'</button></div>').join('')+'</div></div>';
}

/* УПРАЖНЕНИЯ НЕДЕЛИ. Два слота сверх плана, у каждого свой эффект: ближний бой на турнире, сыгранность пар,
   настрой, усталость. Ближний бой идёт в closeEdge состава, а не в общую силу. */
const MGR_DRILLS=['none', 'fight', 'chem', 'mind', 'rest'], MGR_DRILL_EDGE=0.6;
function mgrDrillN(k){ return (MGR.drills||[]).filter(x=>x===k).length; }
function mgrDrillEdge(){ return MGR_DRILL_EDGE*mgrDrillN('fight'); }
// Турниры, которые клуб играет раннерами карьеры (Мейджоры, кубки дивизиона): та же прибавка, один раз на состав.
function mgrDrillField(teams){ const e=mgrDrillEdge(); if(!e) return; (teams||[]).forEach(t=>{ if(t && (t.isYou || t.isClub) && !t._drE){ t._drE=1; t.closeEdge=(t.closeEdge||0)+e; } }); }
function mgrDrillSet(slot, k){
  if(MGR_DRILLS.indexOf(k)<0 || !(slot===0 || slot===1)) return;
  MGR.drills=MGR.drills||['none', 'none']; MGR.drills[slot]=k; mgrSave(); mgrOpenHub();
}
function mgrDrillWeek(d){
  const dr=MGR.drills||[]; if(!dr.length) return;
  const work=dr.filter(k=>k && k!=='none' && k!=='rest').length;
  MGR.fatigue=Math.max(0, Math.min(100, (MGR.fatigue||0)+2*work-8*mgrDrillN('rest')));
  const nc=mgrDrillN('chem');
  if(nc){ MGR.chem=MGR.chem||{};
    MGR.teams.forEach(t=>{ for(let i=0;i<t.cards.length;i++) for(let j=i+1;j<t.cards.length;j++){ const k=mgrPairKey(t.cards[i], t.cards[j]); MGR.chem[k]=Math.min(10, (MGR.chem[k]||0)+nc); } }); }
  const sad=mgrAll().filter(h=>mgrMorale(h)<0);
  for(let i=0; i<mgrDrillN('mind') && sad.length; i++){ const at=Math.floor(careerRng(ccHashStr('mgrdrm|'+d+'|'+i+'|'+MGR.year))()*sad.length); mgrMoraleAdd(sad.splice(at, 1)[0], 1); }
}
function mgrDrillsHTML(){
  const T=mgrT24(), dr=MGR.drills||['none', 'none'];
  return '<h3 class="mg-sub">'+esc(T.drH)+'</h3><p class="mg-hint">'+esc(T.drNote)+'</p>'+[0, 1].map(s=>'<div class="mg24-drill"><em>'+esc(T.drSlot(s+1))+'</em><div class="mg-seg">'+
    MGR_DRILLS.map(k=>'<button class="'+((dr[s]||'none')===k ? 'on' : '')+'" title="'+esc(T.drN[k])+'" onclick="mgrDrillSet('+s+', \''+k+'\')">'+esc(T.dr[k])+'</button>').join('')+'</div>'+
    '<small>'+esc(T.drN[dr[s]||'none'])+'</small></div>').join('');
}

/* ИСТОРИИ В ПОЧТЕ. Одна за раз, из двух-трёх писем: следующий шаг зависит от прошлого ответа. Письмо идёт как
   событие с двумя кнопками (kind 'event', поле saga), ответ разбирает mgrSagaDo. */
function mgrSagaMsg(text, a, b, extra){
  const s=MGR.saga; s.msg='sg'+s.id+s.step+CAREER.career.day+MGR.year; s.asked=CAREER.career.day;
  MGR.inbox.unshift(Object.assign({id:s.msg, day:CAREER.career.day, kind:'event', saga:s.id, step:s.step, text:text, a:a, b:b}, extra||{}));
}
function mgrSagaStart(d){
  const T=mgrT24(), rnd=careerRng(ccHashStr('mgrsg|'+MGR.club.name+'|'+d+'|'+MGR.year));
  if(rnd()>=0.08) return;
  const duo=MGR.teams.find(t=>t.cards.length>=2);
  let clubs=[]; try{ clubs=[...new Set((ccSceneRoster(MGR.region)||[]).map(c=>mgrOrgOf(c)).filter(o=>o && o!==MGR.club.name))]; }catch(e){}
  const kinds=[].concat(duo ? ['feud'] : [], clubs.length && mgrAll().length ? ['poach'] : [], mgrSponsor()>0 ? ['sponsor'] : []);
  if(!kinds.length) return;
  const id=kinds[Math.floor(rnd()*kinds.length)];
  MGR.saga={id:id, step:1, due:d};
  if(id==='feud'){ const a=duo.cards[0], b=duo.cards[1]; MGR.saga.h=a; MGR.saga.h2=b; mgrSagaMsg(T.sgFeud1(a, b), T.sgSide(a), T.sgStay, {h:a}); }
  else if(id==='poach'){ const best=mgrAll().map(h=>mgrCard(h)).filter(Boolean).sort((x,y)=>(ccCardOvr(y)||0)-(ccCardOvr(x)||0))[0];
    if(!best){ MGR.saga=null; return; }
    MGR.saga.h=best.handle; MGR.saga.club=clubs[Math.floor(rnd()*clubs.length)]; mgrSagaMsg(T.sgPoach1(MGR.saga.club, best.handle), T.sgNoSale, T.sgSilent, {h:best.handle}); }
  else mgrSagaMsg(T.sgSp1, T.sgSpTop, T.sgSpContent);
}
function mgrSagaWeek(d){
  const s=MGR.saga, T=mgrT24();
  if(!s){ mgrSagaStart(d); return; }
  const open=(MGR.inbox||[]).find(m=>m.id===s.msg && !m.done);
  if(open){ if(ccDaysBetween(s.asked, d)>21 || s.year!=null && s.year!==MGR.year){ open.done='expired'; MGR.saga=null; } return; }
  const own=h=>mgrOwned().some(x=>hKey(x)===hKey(h));
  if(s.id==='feud'){
    if(s.step!==2 || d<s.due) return;
    if(!own(s.h) || !own(s.h2)){ MGR.saga=null; return; }
    if(s.pick==='side') mgrSagaMsg(T.sgFeud2a(s.h2), T.sgPromise, T.sgList, {h:s.h2});
    else mgrSagaMsg(T.sgFeud2b, T.sgTeam(mgrMoney(3000)), T.sgFine);
  } else if(s.id==='poach'){
    if(d<s.due) return;
    if(!own(s.h)){ MGR.saga=null; return; }
    if(s.step===2){ s.sum=Math.round(mgrWage(s.h)*1.2/50)*50; mgrSagaMsg(T.sgPoach2(s.h, mgrMoney(s.sum)), T.sgRaise, T.sgNoRaise, {h:s.h}); }
    else if(s.step===3){ const sum=Math.round(mgrSaleValue(s.h)*(s.raised ? 1.1 : 1.3)/100)*100;
      MGR.inbox.unshift({id:'sgo'+hKey(s.h)+d+MGR.year, day:d, kind:'offer', h:s.h, from:s.club, sum:sum, text:mgrT2().offer(s.club, s.h, mgrMoney(sum))}); MGR.saga=null; }
  } else if(s.id==='sponsor'){
    if(s.step!==2) return;
    const nights=mgrNightsNow(); if(nights.length<=(s.n0||0)) return;
    const last=(MGR.log||[]).find(r=>r && r.kind==='night'), best=last ? Math.min.apply(null, (last.teams||[]).map(t=>t.place>0 ? t.place : 999)) : 999;
    const month=mgrSponsor();
    if(best<=10){ const sum=Math.round(month*0.5/100)*100; MGR.club.cash+=sum; mgrInfo24('sgs'+d+MGR.year, T.sgSpOk(mgrMoney(sum))); }
    else { const sum=Math.round(month*0.25/100)*100; MGR.club.cash-=sum; mgrConfAdd(-3); mgrInfo24('sgs'+d+MGR.year, T.sgSpBad(mgrMoney(sum))); }
    MGR.saga=null;
  }
}
// Ответ на письмо истории. true: письмо закрыто.
function mgrSagaDo(m, ok){
  const s=MGR.saga; if(!s || s.msg!==m.id) return true;
  const d=CAREER.career.day, own=h=>mgrOwned().some(x=>hKey(x)===hKey(h));
  if(s.id==='feud'){
    if(s.step===1){
      if(ok){ mgrMoraleAdd(s.h, 1); mgrMoraleAdd(s.h2, -1); s.pick='side'; }
      else { MGR.chem=MGR.chem||{}; const k=mgrPairKey(s.h, s.h2); MGR.chem[k]=Math.max(0, (MGR.chem[k]||0)-3); s.pick='none'; }
      s.step=2; s.due=ccAddDays(d, 7);
    } else {
      if(s.pick==='side' && own(s.h2)){
        if(ok){ MGR.promises=(MGR.promises||[]).concat([{h:s.h2, kind:'start', made:d, due:ccAddDays(d, MGR_PROMISE_DAYS), base:mgrWage(s.h2), bar:MGR.club.avg||70}]); mgrMoraleAdd(s.h2, 1); }
        else { mgrSaleSet(s.h2, 'mid'); mgrMoraleAdd(s.h2, -1); }
      } else if(s.pick==='none'){
        if(ok){ MGR.club.cash-=3000; MGR.chem=MGR.chem||{}; const k=mgrPairKey(s.h, s.h2); MGR.chem[k]=Math.min(10, (MGR.chem[k]||0)+4); [s.h, s.h2].forEach(h=>{ if(own(h)) mgrMoraleAdd(h, 1); }); }
        else { [s.h, s.h2].forEach(h=>{ if(own(h)) mgrMoraleAdd(h, -1); }); mgrConfAdd(1); }
      }
      MGR.saga=null;
    }
  } else if(s.id==='poach'){
    if(s.step===1){
      if(ok){ const t=mgrTrait(s.h); mgrMoraleAdd(s.h, t==='ambitious' || t==='star' ? -1 : 1); mgrConfAdd(1); }
      s.step=2; s.due=ccAddDays(d, 7);
    } else {
      if(ok && own(s.h)){ MGR.contracts=MGR.contracts||{}; MGR.contracts[hKey(s.h)]=Object.assign({}, MGR.contracts[hKey(s.h)]||{}, {salary:s.sum}); mgrMoraleAdd(s.h, 1); s.raised=true; }
      else if(own(s.h)) mgrMoraleAdd(s.h, -1);
      s.step=3; s.due=ccAddDays(d, 7);
    }
  } else if(s.id==='sponsor'){
    if(ok){ s.step=2; s.n0=mgrNightsNow().length; }
    else { MGR.fatigue=Math.min(100, mgrFatigue()+8); MGR.club.cash+=Math.round(mgrSponsor()*0.3/100)*100; MGR.saga=null; }
  }
  return true;
}

// Разбор соперника: карточкой на экране турнира, перед первой игрой. Нужен аналитик.
function mgrBriefBox(field, club){
  const html=mgrReportHTML(field, club); if(!html) return;
  const host=document.getElementById('majorStages'); if(!host) return;
  const box=document.createElement('div'); box.className='stage-card mg24-brief';
  box.innerHTML='<h4>'+esc(mgrT24().brief)+'</h4>'+html;
  host.appendChild(box);
}

function mgrTick24(){ mgrStepsTick(); mgrJumpTick();
  try{ if(typeof svEv==='function'){ svEv('mgr_hub'); if((MGR.log||[]).some(r=>r && r.kind==='night')) svEv('mgr_night_1'); if((MGR.history||[]).length) svEv('mgr_season_2'); } }catch(e){} }
function mgrWeek24(d){ mgrDrillWeek(d); mgrSagaWeek(d); mgrMidSeason(); }
function mgrMonth24(monthKey){ mgrDevReport(monthKey); }
/*@@MGR-TILL@@*/
