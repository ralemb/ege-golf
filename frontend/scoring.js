/* Pure scoring engine, independently implemented from the agreed rules. */
(function(g){
const rules={best_n:8,place_points:{2:[6,2],3:[6,2,0],4:[6,4,2,0],5:[6,5,3,2,0]},special_points:{2:0,3:2,4:2,5:2},special_count:2,specials_always_count:false,extras:{birdie:2,eagle:6,ass:20,lady:-2,vierputt:-2,strafe:-2}};
function round(day,r=rules){
 const rows=day.players.map(p=>({...p,net:p.brutto-(day.mode==='netto'?p.vorgabe||0:0)})).sort((a,b)=>a.net-b.net);
 for(let start=0;start<rows.length;){let end=start+1;while(end<rows.length&&rows[end].net===rows[start].net)end++;
 const points=r.place_points[rows.length].slice(start,end).reduce((a,b)=>a+b,0)/(end-start);
 for(let j=start;j<end;j++){const p=rows[j];p.place=start+1;p.placePts=points;p.specialsWon=rows.length>=3?(day.specials||[]).filter(s=>s.winner===p.playerId).length:0;p.specialPts=p.specialsWon*r.special_points[rows.length];p.bonus=0;p.malus=0;
 for(const [k,v] of Object.entries(r.extras)){const x=(p[k]||0)*v;if(x>=0)p.bonus+=x;else p.malus+=x;}
 p.dayPts=points+(r.specials_always_count?0:p.specialPts);p.alwaysPts=p.bonus+p.malus+(r.specials_always_count?p.specialPts:0);p.total=p.dayPts+p.alwaysPts;}
 start=end;}return rows;
}
function standings(days,players,r=rules){
 const map=new Map(players.map(p=>[p.id,{...p,games:0,wins:0,bonus:0,malus:0,always:0,specials:0,entries:[],brutto:[],extras:{}}]));
 for(const d of days)for(const p of round(d,r)){const s=map.get(p.playerId);if(!s)continue;s.games++;s.wins+=Number(p.place===1);s.bonus+=p.bonus;s.malus+=p.malus;s.always+=p.alwaysPts;s.specials+=p.specialsWon;s.brutto.push(p.brutto);s.entries.push({id:d.id,points:p.dayPts});for(const k of Object.keys(r.extras))s.extras[k]=(s.extras[k]||0)+(p[k]||0);}
 return [...map.values()].map(s=>{const best=[...s.entries].sort((a,b)=>b.points-a.points).slice(0,r.best_n);s.counted=new Set(best.map(x=>x.id));s.dayPts=best.reduce((a,b)=>a+b.points,0);s.total=s.dayPts+s.always;return s;}).sort((a,b)=>b.total-a.total||b.wins-a.wins||a.name.localeCompare(b.name));
}
g.EGEScore={rules,round,standings};if(typeof module!=='undefined')module.exports=g.EGEScore;
})(globalThis);
