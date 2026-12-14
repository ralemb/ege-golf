// Pure travel tournament calculations. No storage or UI dependencies.
function travelStandings(trip, days) {
  const planned = trip.rounds || [];
  const completed = planned.map(r => days.find(d => d.tripId === trip.id && d.tripRoundId === r.id) || null);
  const finished = planned.length > 0 && completed.every(Boolean);
  const rows = (trip.players || []).map(p => {
    const scores = completed.map(d => {
      const result = d?.players.find(x => x.playerId === p.playerId);
      if (!result || !Number.isFinite(result.brutto) || !Number.isFinite(result.vorgabe)) return null;
      return {brutto:result.brutto, netto:result.brutto-result.vorgabe};
    });
    const played = scores.filter(Boolean).length;
    return {playerId:p.playerId, name:p.name, scores, played,
      brutto:played ? scores.reduce((s,x)=>s+(x?.brutto??0),0):null,
      netto:played ? scores.reduce((s,x)=>s+(x?.netto??0),0):null,
      eligible:finished && played===planned.length};
  });
  const compare = key => (a,b) => b.played-a.played || (a[key]??Infinity)-(b[key]??Infinity) || a.playerId.localeCompare(b.playerId);
  const brutto = [...rows].sort(compare('brutto')), netto = [...rows].sort(compare('netto'));
  function candidates(key,exclude){
    if (!finished) return [];
    const eligible=rows.filter(p=>p.eligible && p.playerId!==exclude);
    if(!eligible.length)return [];
    const best=Math.min(...eligible.map(p=>p[key]));
    return eligible.filter(p=>p[key]===best).map(p=>p.playerId);
  }
  function winner(ids,selected){return ids.length===1?ids[0]:ids.includes(selected)?selected:null;}
  const grossCandidates=candidates('brutto',null);
  const grossWinner=winner(grossCandidates,trip.grossPlayoffWinnerId);
  const netCandidates=grossWinner?candidates('netto',grossWinner):[];
  const netWinner=winner(netCandidates,trip.netPlayoffWinnerId);
  return {brutto,netto,finished,completed:completed.filter(Boolean).length,planned:planned.length,
    grossCandidates,grossWinner,netCandidates,netWinner,
    grossPlayoffRequired:grossCandidates.length>1&&!grossWinner,
    netPlayoffRequired:netCandidates.length>1&&!netWinner};
}

// Historical Stableford and modern net strokes remain independent record categories.
// Only saved official travel rounds from 2027 onwards are included.
function lifetimeTravelStats(history,trips,days,players){
 const rows=new Map(),records=[],stations=[],cups=[];
 const key=name=>players.find(p=>p.name===name)?.id||'historic:'+name;
 const get=(id,name)=>{if(!rows.has(id))rows.set(id,{id,name,rounds:0,grossSum:0,birdies:0,grossCups:0,netCups:0,bestGross:null,bestStableford:null,bestNet:null,seasons:new Set()});return rows.get(id);};
 const add=(id,name,season,course,gross,birdies,stableford,netto)=>{
  const p=get(id,name);p.rounds++;p.seasons.add(String(season));if(Number.isFinite(stableford))p.bestStableford=p.bestStableford===null?stableford:Math.max(p.bestStableford,stableford);if(Number.isFinite(netto))p.bestNet=p.bestNet===null?netto:Math.min(p.bestNet,netto);p.grossSum+=gross;p.birdies+=birdies;p.bestGross=p.bestGross===null?gross:Math.min(p.bestGross,gross);
  records.push({id,name,season,course,gross,stableford,netto,birdies});
 };
 const cup=(id,name,kind,season)=>{if(!id)return;get(id,name)[kind==='gross'?'grossCups':'netCups']++;cups.push({id,name,kind,season});};
 for(const t of history){
  t.courses.forEach(course=>stations.push({season:t.season,course}));
  for(const [name,scores] of Object.entries(t.players))scores.forEach((v,i)=>add(key(name),name,t.season,t.courses[i],v[0],v[2],v[1],null));
  cup(key(t.grossWinner),t.grossWinner,'gross',t.season);cup(key(t.netWinner),t.netWinner,'net',t.season);
 }
 const official=trips.filter(t=>Number(t.season)>=2027);
 for(const t of official){
  const calc=travelStandings(t,days);
  for(const r of t.rounds){
   const d=days.find(x=>x.tripId===t.id&&x.tripRoundId===r.id);if(!d)continue;
   const course=r.courseSnapshot?.name||d.course||'–';stations.push({season:t.season,course});
   for(const p of d.players)add(p.playerId,p.name,t.season,course,p.brutto,p.birdie??0,null,p.brutto-p.vorgabe);
  }
  for(const [id,kind] of [[calc.grossWinner,'gross'],[calc.netWinner,'net']])if(id)cup(id,players.find(p=>p.id===id)?.name||t.players.find(p=>p.playerId===id)?.name||id,kind,t.season);
 }
 const best=(field,highest=false)=>{const a=records.filter(r=>Number.isFinite(r[field]));if(!a.length)return [];const v=(highest?Math.max:Math.min)(...a.map(r=>r[field]));return a.filter(r=>r[field]===v);};
 return {players:[...rows.values()].map(p=>(({seasons,...rest})=>({...rest,travelCount:seasons.size,avgGross:p.rounds?p.grossSum/p.rounds:null}))(p)),rounds:records.length,birdies:records.reduce((a,r)=>a+r.birdies,0),stations:stations.length,completedTrips:history.length+official.filter(t=>travelStandings(t,days).finished).length,bestGross:best('gross'),bestStableford:best('stableford',true),bestNet:best('netto'),cups};
}
