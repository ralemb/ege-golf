/* Isolated, reproducible season simulation. No API, persistence or production state writes. */
const SIM_SCENARIOS={
 compact:{label:'Kompakte Saison',counts:[8,2,2],weights:[1,1,1,1]},
 realistic:{label:'Realistische Saison',counts:[10,6,4],weights:[1,1,1,1]},
 frequent:{label:'Vielspieler-Saison',counts:[15,10,10],weights:[1,1,1,1]},
 unequal:{label:'Ungleiche Teilnahme',counts:[8,6,12],weights:[5,3,1.5,.4]},
 four:{label:'Überwiegend zu viert',counts:[12,2,2],weights:[1,1,1,1]},
 small:{label:'Wenige gemeinsame Runden',counts:[4,8,12],weights:[1,1,1,1]}
};
const SIM_NAMES=['Marc','Ramon','Ralf','Claus'];
function simRandom(seed){
 let x=seed>>>0;
 return ()=>{x=(x+0x6D2B79F5)>>>0;let t=x;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};
}
function simGenerate({seed=1,scenario='realistic',counts,weights,skill=[0,0,0,0],hcp=[17,14,19,22],volatility=[4,4,4,4],extras=true}={}){
 const rng=simRandom(seed),spec=SIM_SCENARIOS[scenario]||SIM_SCENARIOS.realistic;
 counts=counts||spec.counts;weights=weights||spec.weights;
 const normal=()=>Math.sqrt(-2*Math.log(Math.max(rng(),1e-12)))*Math.cos(2*Math.PI*rng());
 const pick=a=>a[Math.floor(rng()*a.length)];
 const order=counts.flatMap((c,i)=>Array.from({length:c},()=>4-i));
 for(let i=order.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
 return order.map((n,k)=>{
  const pool=[0,1,2,3],selected=[];
  while(selected.length<n){let t=rng()*pool.reduce((a,i)=>a+Math.max(.001,weights[i]),0);let j=pool.findIndex(i=>(t-=Math.max(.001,weights[i]))<0);if(j<0)j=pool.length-1;selected.push(pool.splice(j,1)[0]);}
  const players=selected.map(i=>{
   const net=Math.max(55,Math.min(110,Math.round(77+skill[i]+normal()*volatility[i])));
   const p={name:SIM_NAMES[i],brutto:net+hcp[i],vorgabe:hcp[i]};
   // Assumed event rates per 18 holes, not estimates of these actual golfers.
   const rate=Math.max(.35,Math.min(2,1-(hcp[i]-17)*.035));
   for(const [key,prob] of Object.entries({birdie:.30*rate,eagle:.012*rate,ass:.001,lady:.08/rate,vierputt:.12/rate,zehner:.10/rate,strafe:.05}))p[key]=extras?Number(rng()<prob):0;
   if(extras&&rng()<.04*rate)p.birdie++;
   return p;
  });
  const date=new Date(Date.UTC(2027,2,1)+Math.round(k*250/Math.max(1,order.length-1))*86400000).toISOString().slice(0,10);
  const day={id:'sim-'+k,date,course:'Simulation · 18 Loch',mode:'netto',players,specials:n>=3?[{name:'Nearest',winner:pick(players).name},{name:'Longest',winner:pick(players).name}]:[]};
  const tied=playoffCandidates(day);if(tied.length)day.playoffWinner=pick(tied);
  return day;
 });
}
function simRules(best=8,base=CONFIG){
 return {...base,BEST_N:best,PLACE_POINTS:{2:[3,0],3:[4,2,0],4:[6,4,2,0]},SPECIAL_POINTS:{2:0,3:1,4:2},SPECIALS_ALWAYS_COUNT:false,EXTRAS:[{key:'birdie',pts:2},{key:'eagle',pts:6},{key:'ass',pts:20},{key:'lady',pts:-2},{key:'vierputt',pts:-2},{key:'zehner',pts:-2},{key:'strafe',pts:-1}]};
}
function simStandings(days,rules){
 const rows=SIM_NAMES.map(name=>({name,games:0,wins:0,bonus:0,malus:0,always:0,net:0,list:[],sizes:{2:0,3:0,4:0}}));
 for(const day of days)for(const r of computeDay(day,rules)){
  const p=rows.find(p=>p.name===r.name);p.games++;p.wins+=Number(r.place===1);p.net+=r.net;p.bonus+=r.bonus;p.malus+=r.malus;p.always+=r.alwaysPts;p.sizes[day.players.length]++;p.list.push({id:day.id,pts:r.dayPts});
 }
 for(const p of rows){const best=[...p.list].sort((a,b)=>b.pts-a.pts).slice(0,rules.BEST_N);p.counted=new Set(best.map(x=>x.id));p.dayPts=best.reduce((a,b)=>a+b.pts,0);p.struck=p.games-best.length;p.total=p.dayPts+p.always;p.avgNet=p.games?p.net/p.games:null;}
 return rows.sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name));
}
function simBatch(options,rulesList,trials=1000){
 const results=rulesList.map(r=>({best:r.BEST_N,wins:[0,0,0,0],points:[0,0,0,0],games:[0,0,0,0],ties:0}));
 for(let i=0;i<trials;i++){
  const days=simGenerate({...options,seed:(options.seed+i*2654435761)>>>0});
  rulesList.forEach((rules,j)=>{
   const rows=simStandings(days,rules),top=rows.filter(p=>Math.abs(p.total-rows[0].total)<1e-9),out=results[j];
   if(top.length>1)out.ties++;
   for(const p of rows){const k=SIM_NAMES.indexOf(p.name);out.points[k]+=p.total/trials;out.games[k]+=p.games/trials;if(top.includes(p))out.wins[k]+=1/top.length/trials;}
  });
 }
 return results;
}
