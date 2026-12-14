// Explicit rule configuration enables historical calculations without changing global defaults.
function playoffCandidates(day){
 if(!day||!Array.isArray(day.players)||day.players.length<2||day.players.some(p=>p.brutto==null||String(p.brutto).trim()===''||!Number.isInteger(Number(p.brutto))||Number(p.brutto)<1||Number(p.brutto)>500||(day.mode==='netto'&&(p.vorgabe==null||String(p.vorgabe).trim()===''||!Number.isFinite(Number(p.vorgabe))))))return [];
 const score=p=>Number(p.brutto)-(day.mode==='netto'?Number(p.vorgabe):0);
 const best=Math.min(...day.players.map(score));
 const candidates=day.players.filter(p=>score(p)===best).map(p=>p.name);
 return candidates.length>1?candidates:[];
}
function computeDay(day, rules = CONFIG) {
  const n = day.players.length;
  const table = (rules.PLACE_POINTS[n] || []).map(p => p * (day.tripId && day.majorFactor===1.5 ? 1.5 : 1));
  const rows = day.players.map(p => ({
    ...p,
    net: num(p.brutto) - (day.mode === 'netto' ? num(p.vorgabe) : 0)
  }));
  // Platzierung: weniger Schläge = besser; Gleichstand teilt sich die Punkte der belegten Plätze
  const sorted = [...rows].sort((a, b) => a.net - b.net);
  for (let i = 0; i < sorted.length;) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1].net === sorted[i].net) j++;
    const slice = table.slice(i, j + 1);
    const avg = slice.reduce((s, x) => s + x, 0) / (slice.length || 1);
    for (let k = i; k <= j; k++) { sorted[k].place = i + 1; sorted[k].placePts = avg; sorted[k].tied = j > i; }
    i = j + 1;
  }
  const candidates=playoffCandidates(day);
  if(candidates.includes(day.playoffWinner)){
    const winner=rows.find(r=>r.name===day.playoffWinner);
    winner.place=1;winner.placePts=table[0];winner.tied=false;winner.playoffWon=true;
    const remaining=table.slice(1,candidates.length);
    const shared=remaining.reduce((a,b)=>a+b,0)/remaining.length;
    rows.filter(r=>r!==winner&&candidates.includes(r.name)).forEach(r=>{r.place=2;r.placePts=shared;r.tied=candidates.length>2;});
  }
  const sp = n >= 3 ? (rules.SPECIAL_POINTS[n] || 0) : 0;
  rows.forEach(r => {
    r.specialsWon = n >= 3 ? (day.specials || []).filter(s => s.winner === r.name).length : 0;
    r.specialPts = r.specialsWon * sp;
    r.bonus = 0; r.malus = 0;
    rules.EXTRAS.forEach(x => {
      const v = num(r[x.key]) * x.pts;
      if (x.pts > 0) r.bonus += v; else r.malus += v;
    });
    r.dayPts = r.placePts + (rules.SPECIALS_ALWAYS_COUNT ? 0 : r.specialPts);
    r.alwaysPts = r.bonus + r.malus + (rules.SPECIALS_ALWAYS_COUNT ? r.specialPts : 0);
    r.total = r.dayPts + r.alwaysPts;
  });
  return rows;
}

function allPlayers() {
  const set = [...CONFIG.PLAYERS];
  state.days.forEach(d => d.players.forEach(p => { if (!set.includes(p.name)) set.push(p.name); }));
  return set;
}
function seasonDays(season) {
  return state.days.filter(d => String(d.date).slice(0, 4) === String(season))
    .sort((a, b) => (a.date + (a.createdAt || '')).localeCompare(b.date + (b.createdAt || '')));
}
function seasons() {
  const s = new Set(state.days.map(d => String(d.date).slice(0, 4)));
  s.add(String(new Date().getFullYear()));
  return [...s].sort().reverse();
}

function standings(season) {
  const days = seasonDays(season);
  const res = Object.create(null);
  const init = name => res[name] || (res[name] = { name, games: 0, list: [], bonus: 0, malus: 0, always: 0, wins: 0, specials: 0, counted: new Set(), stats: {}, brutto: [] });
  allPlayers().forEach(init);
  days.forEach(d => computeDay(d).forEach(r => {
    const s = init(r.name);
    s.games++;
    s.list.push({ id: d.id, pts: r.dayPts });
    s.bonus += r.bonus; s.malus += r.malus;
    s.always += r.alwaysPts;
    if (r.place === 1) s.wins++;
    s.specials += r.specialsWon;
    CONFIG.EXTRAS.forEach(x => s.stats[x.key] = (s.stats[x.key] || 0) + num(r[x.key]));
    if (num(r.brutto) > 0) s.brutto.push(num(r.brutto));
  }));
  Object.values(res).forEach(s => {
    const best = [...s.list].sort((a, b) => b.pts - a.pts).slice(0, CONFIG.BEST_N);
    best.forEach(b => s.counted.add(b.id));
    s.dayPts = best.reduce((t, b) => t + b.pts, 0);
    s.struck = s.list.length - best.length;
    s.total = s.dayPts + s.always;
  });
  return Object.values(res).sort((a, b) => b.total - a.total || b.wins - a.wins || a.name.localeCompare(b.name));
}


function birdieBallPoints(key){return CONFIG.EXTRAS.find(x=>x.key===key)?.pts??0;}
function highlights(season) {
  const keys=['birdie','eagle','ass'];
  const extras=keys.map(key=>({key,pts:birdieBallPoints(key)}));
  const rows=new Map(CONFIG.PLAYERS.map(name=>[name,{name,total:0,events:Object.fromEntries(keys.map(k=>[k,[]])),points:Object.fromEntries(keys.map(k=>[k,0])),counts:Object.fromEntries(keys.map(k=>[k,0]))}]));
  for(const d of seasonDays(season).reverse()) for(const p of d.players){
    if(!rows.has(p.name))rows.set(p.name,{name:p.name,total:0,events:Object.fromEntries(keys.map(k=>[k,[]])),points:Object.fromEntries(keys.map(k=>[k,0])),counts:Object.fromEntries(keys.map(k=>[k,0]))});
    const row=rows.get(p.name);
    for(const x of extras){const count=num(p[x.key]);if(count<=0)continue;const points=count*x.pts;row.events[x.key].push({date:d.date,course:d.course||'',count,points});row.counts[x.key]+=count;row.points[x.key]+=points;row.total+=points;}
  }
  return [...rows.values()].sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name));
}
