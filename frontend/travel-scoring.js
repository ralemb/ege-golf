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
