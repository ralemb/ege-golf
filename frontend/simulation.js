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

const simState={scenario:'realistic',seed:2027,best:8,skill:[0,0,0,0],weights:null,counts:null,volatility:[4,4,4,4],hcp:[17,14,19,22],extras:true,points:null,special:null,extraPoints:null,batch:null};
function simOptions(){return {scenario:simState.scenario,seed:simState.seed,skill:simState.skill,weights:simState.weights,counts:simState.counts,volatility:simState.volatility,hcp:simState.hcp,extras:simState.extras};}
function simCurrentRules(best=simState.best){const r=simRules(best);if(simState.points)r.PLACE_POINTS=simState.points;if(simState.special)r.SPECIAL_POINTS=simState.special;if(simState.extraPoints)r.EXTRAS=r.EXTRAS.map(x=>({...x,pts:simState.extraPoints[x.key]}));return r;}
function simTable(headers,rows){return '<div class="scroll"><table class="stats-table"><thead><tr>'+headers.map(h=>'<th>'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map((v,i)=>'<td class="'+(i===0?'l':'')+'">'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';}
function simView(view){
 const days=simGenerate(simOptions()),rules=simCurrentRules(),st=simStandings(days,rules);
 const banner='<div class="card sim-banner"><b>SAISONLABOR · Nur Simulation</b><p>Keine echten Daten, keine Speicherung. Szenario: '+esc(SIM_SCENARIOS[simState.scenario].label)+' · Zufallsstart '+simState.seed+'</p><button class="btn small ghost" data-sim-settings>Simulation einstellen</button></div>';
 if(view==='settings'||view==='entry')return banner+simSettings();
 if(view==='days')return banner+days.slice().reverse().map(d=>'<div class="card"><h3>'+esc(fmtDate(d.date))+' · '+d.players.length+'er-Match</h3>'+simTable(['Spieler','Brutto','Netto','Platz','Punkte','+/−'],computeDay(d,rules).sort((a,b)=>a.place-b.place||b.dayPts-a.dayPts).map(p=>[p.name+(p.playoffWon?' (Stechen)':''),p.brutto,p.net,p.place,fmt(p.dayPts)+(st.find(x=>x.name===p.name).counted.has(d.id)?'':' (str.)'),signed(p.alwaysPts)]))+'</div>').join('');
 if(view==='highlights')return banner+'<div class="card"><h2>Birdie-Bälle · Simulation</h2>'+simTable(['Spieler','Punkte','Birdies','Eagles','HIO'],SIM_NAMES.map(name=>{const ps=days.flatMap(d=>d.players).filter(p=>p.name===name);const c=['birdie','eagle','ass'].map(k=>ps.reduce((a,p)=>a+p[k],0));return [name,c.reduce((a,n,i)=>a+n*rules.EXTRAS.find(x=>x.key===['birdie','eagle','ass'][i]).pts,0),...c];}).sort((a,b)=>b[1]-a[1]))+'</div>';
 if(view==='stats')return banner+'<div class="card"><h2>Teilnahme und Leistung</h2>'+simTable(['Spieler','2er','3er','4er','Ø Netto','Siege'],st.map(p=>[p.name,p.sizes[2],p.sizes[3],p.sizes[4],p.avgNet===null?'–':fmt(p.avgNet),p.wins]))+'</div>'+simComparison(days);
 return banner+'<div class="card"><h2>Gesamtwertung · Beste '+rules.BEST_N+'</h2>'+simTable(['Spieler','Gesamt','Spiele','Siege','Runden','+/−','Str.'],st.map(p=>[p.name,fmt(p.total),p.games,p.wins,fmt(p.dayPts),signed(p.always),p.struck]))+'<p class="muted">Gleiche Jahrespunkte = geteilter erster Platz in der Simulation; ein echtes Jahresstechen wird nicht modelliert.</p></div>'+simComparison(days);
}
function simComparison(days){
 const limits=[8,10,12,14],rows=limits.map(n=>simStandings(days,simCurrentRules(n)));
 return '<div class="card"><h2>Dieselbe Saison im Vergleich</h2>'+simTable(['Spieler',...limits.map(n=>'Beste '+n)],SIM_NAMES.map(name=>[name,...rows.map(r=>fmt(r.find(p=>p.name===name).total))]))+'<h3>Massensimulation</h3><p class="muted">1.000 unabhängige Saisons mit denselben Annahmen; für alle Regelvarianten identische Runden. Geteilte Gesamtsiege zählen anteilig.</p><button class="btn" id="sim_batch">1.000 Saisons berechnen</button><div id="sim_batch_result">'+(simState.batch?simBatchHtml(simState.batch):'')+'</div></div>';
}
function simBatchHtml(b){return '<h3>Geschätzte Gewinnwahrscheinlichkeit</h3>'+simTable(['Spieler',...b.map(r=>'Beste '+r.best)],SIM_NAMES.map((n,i)=>[n,...b.map(r=>fmt(r.wins[i]*100)+' %')]))+'<h3>Ø absolvierte Runden</h3>'+simTable(['Spieler','Runden'],SIM_NAMES.map((n,i)=>[n,fmt(b[0].games[i])]))+'<p class="muted">Modellergebnisse, keine Prognose. Netto-Ergebnisse normalverteilt; Ereignisraten und Teilnahmegewichte sind Annahmen.</p>';}
function simSettings(){
 const spec=SIM_SCENARIOS[simState.scenario],counts=simState.counts||spec.counts,weights=simState.weights||spec.weights,r=simCurrentRules();
 const input=(key,val,min,max,step=1)=>'<input type="number" inputmode="decimal" data-sim-key="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+val+'">';
 return '<div class="card"><h2>Szenario</h2><label class="f">Vorlage<select id="sim_scenario">'+Object.entries(SIM_SCENARIOS).map(([k,v])=>'<option value="'+k+'" '+(k===simState.scenario?'selected':'')+'>'+esc(v.label)+'</option>').join('')+'</select></label><div class="round-score-fields">'+counts.map((v,i)=>'<label class="f">'+(4-i)+'er-Matches'+input('counts:'+i,v,0,60)+'</label>').join('')+'</div><label class="f">Zufallsstart'+input('seed',simState.seed,0,4294967295)+'</label><button class="btn ghost" id="sim_new_seed">Neue Saison erzeugen</button></div><div class="card"><h2>Spielerprofile</h2><p class="muted">Teilnahmegewicht beeinflusst nur 2er-/3er-Matches. Netto-Abweichung: negativ = stärker; Schwankung in Schlägen. Alle Runden über 18 Loch.</p>'+SIM_NAMES.map((n,i)=>'<div class="pcard"><b>'+n+'</b><div class="round-score-fields">'+[['weights','Teilnahmegewicht',weights[i],.1,10,.1],['skill','Netto-Abweichung',simState.skill[i],-10,10,.5],['volatility','Schwankung',simState.volatility[i],1,12,.5],['hcp','Spielvorgabe',simState.hcp[i],0,54,1]].map(([k,l,v,a,b,c])=>'<label class="f">'+l+input(k+':'+i,v,a,b,c)+'</label>').join('')+'</div></div>').join('')+'</div><div class="card"><h2>Simulationsregeln</h2><label class="f">Beste Spieltage'+input('best',simState.best,1,60)+'</label>'+[2,3,4].map(n=>'<h3>'+n+'er-Match</h3><div class="round-score-fields">'+r.PLACE_POINTS[n].map((v,i)=>'<label class="f">'+(i+1)+'. Platz'+input('points:'+n+':'+i,v,0,30,.5)+'</label>').join('')+(n>2?'<label class="f">Nearest/Longest je'+input('special:'+n,r.SPECIAL_POINTS[n],0,20,.5)+'</label>':'')+'</div>').join('')+'<h3>Bonus/Malus</h3><label class="course-check"><input type="checkbox" id="sim_extras" '+(simState.extras?'checked':'')+'> Ereignisse simulieren</label><div class="round-score-fields">'+r.EXTRAS.map(x=>'<label class="f">'+esc(({ass:'Hole-in-One',zehner:'10er',strafe:'Andere Strafen'})[x.key]||x.key)+input('extra:'+x.key,x.pts,-30,30,.5)+'</label>').join('')+'</div><button class="btn ghost" id="sim_reset">EGE-Punkte wiederherstellen</button></div><div class="card"><button class="btn block" id="sim_apply">Simulation auswerten</button><p class="muted">Nur gültige Zahlen innerhalb der Feldgrenzen werden übernommen. Keine Änderungen an echten Regeln.</p></div>';
}
function simBind(){
 const scenario=document.getElementById('sim_scenario');
 if(scenario)scenario.onchange=()=>{simState.scenario=scenario.value;simState.weights=null;simState.counts=null;simState.batch=null;render();};
 document.querySelectorAll('[data-sim-key]').forEach(el=>el.onchange=()=>{
  if(el.value.trim()===''||!el.checkValidity()){el.value=el.defaultValue;return;}
  const [key,a,b]=el.dataset.simKey.split(':'),v=Number(el.value);
  if(key==='seed'||key==='best')simState[key]=v;
  else if(key==='points'){simState.points=simState.points||simRules().PLACE_POINTS;simState.points[a][b]=v;}
  else if(key==='special'){simState.special=simState.special||simRules().SPECIAL_POINTS;simState.special[a]=v;}
  else if(key==='extra'){simState.extraPoints=simState.extraPoints||Object.fromEntries(simRules().EXTRAS.map(x=>[x.key,x.pts]));simState.extraPoints[a]=v;}
  else {simState[key]=simState[key]||[...SIM_SCENARIOS[simState.scenario][key]];simState[key][a]=v;}
  simState.batch=null;
 });
 const bind=(id,fn)=>{const el=document.getElementById(id);if(el)el.onclick=fn;};
 bind('sim_new_seed',()=>{simState.seed=(simState.seed+1)>>>0;simState.batch=null;render();});
 bind('sim_reset',()=>{simState.best=8;simState.points=null;simState.special=null;simState.extraPoints=null;simState.batch=null;render();});
 bind('sim_apply',()=>setView('standings'));
 const ex=document.getElementById('sim_extras');if(ex)ex.onchange=()=>{simState.extras=ex.checked;simState.batch=null;};
 document.querySelectorAll('[data-sim-settings]').forEach(b=>b.onclick=()=>setView('settings'));
 bind('sim_batch',()=>{simState.batch=simBatch(simOptions(),[8,10,12,14].map(n=>simCurrentRules(n)),1000);document.getElementById('sim_batch_result').innerHTML=simBatchHtml(simState.batch);});
}
