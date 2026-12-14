// EGE-Reise UI: shared plan and results, no second score store.
let travelDraft=null;
function currentTrip(){return remoteTrips.find(t=>t.season===state.season);}
function travelPlayerName(id){return remotePlayers.find(p=>p.id===id)?.name||id;}
function travelReadOnly(){return state.loading||state.fetching||state.mutating||remoteRevision===null;}
function travelNewDraft(t){
 return t?JSON.parse(JSON.stringify(t)):{id:newId(),season:state.season,ready:false,players:remotePlayers.filter(p=>p.active).slice(0,4).map(p=>({playerId:p.id,hcpi:null})),rounds:Array.from({length:4},(_,i)=>({id:newId(),courseId:String(state.season)==='2027'&&remoteCourses.some(c=>c.id===TRAVEL_2027_PROPOSAL[i].id&&travelCourse(c))?TRAVEL_2027_PROPOSAL[i].id:'',date:String(state.season)==='2027'?TRAVEL_2027_PROPOSAL[i].date:state.season+'-01-01'}))};
}
function travelCupTable(title,rows,key,winner,trip,calc){
 return `<div class="card"><h2>${title}</h2><div class="scroll"><table><thead><tr><th class="l">Spieler</th>${trip.rounds.map((_,i)=>'<th>R'+(i+1)+'</th>').join('')}<th>Ges.</th></tr></thead><tbody>${rows.map(p=>`<tr class="${p.playerId===winner?'lead':''}"><td class="l"><b>${esc(p.name)}</b>${p.playerId===winner?' <span title="Pokalsieger">🏆</span>':''}${calc.finished&&!p.eligible?'<span class="cell-sub">nicht pokalberechtigt</span>':''}${key==='netto'&&p.playerId===calc.grossWinner?'<span class="cell-sub">Brutto-Pokalsieger</span>':''}</td>${p.scores.map(s=>'<td>'+ (s?fmt(s[key]):'–')+'</td>').join('')}<td class="total">${p[key]===null?'–':fmt(p[key])}</td></tr>`).join('')}</tbody></table></div></div>`;
}
function travelPlanHtml(t){
 const draft=travelDraft, locked=t&&state.days.some(d=>d.tripId===t.id);
 const players=remotePlayers.filter(p=>p.active||draft.players.some(q=>q.playerId===p.id));
 return `<div class="card"><h2>Reise vorbereiten</h2><p class="muted">Vorläufig speichern ist ohne HCPI möglich. Vor der ersten Runde aktuelle Ratings und HCPI bestätigen.</p><label class="f"><span><input type="checkbox" id="trip_ready" style="width:auto;min-height:0" ${draft.ready!==false?'checked':''} ${locked?'disabled':''}> Ratings und Reise-HCPI verbindlich freigeben</span></label><p class="muted">Bei Freigabe werden die aktuellen Platzdaten übernommen. Nach der ersten Runde bleiben Teilnehmer und HCPI fest.</p>
 ${players.map(p=>{const x=draft.players.find(q=>q.playerId===p.id);return `<div class="hcp-edit-row"><label><input type="checkbox" data-trip-player="${esc(p.id)}" ${x?'checked':''} ${locked?'disabled':''}> ${esc(p.name)}</label><input aria-label="Reise-HCPI ${esc(p.name)}" data-trip-hcpi="${esc(p.id)}" inputmode="decimal" value="${x?.hcpi==null?'':esc(x.hcpi)}" ${!x||locked?'disabled':''}></div>`;}).join('')}
 ${draft.rounds.map((r,i)=>{const used=t&&state.days.some(d=>d.tripId===t.id&&d.tripRoundId===r.id);const cs=used?r.courseSnapshot:remoteCourses.find(c=>c.id===r.courseId)||r.courseSnapshot;return `<div class="pcard"><b>Runde ${i+1} · 18 Loch</b><label class="f">Datum<input type="date" data-trip-date="${i}" value="${esc(r.date)}" ${used?'disabled':''}></label><label class="f">Golfplatz<select data-trip-course="${i}" ${used?'disabled':''}><option value="">Bitte auswählen</option>${remoteCourses.filter(c=>c.holes===18&&(travelCourse(c)||c.id===r.courseId)).map(c=>`<option value="${esc(c.id)}" ${c.id===r.courseId?'selected':''}>${esc(c.name+' · '+c.variant)}</option>`).join('')}</select></label>${cs?`<p class="muted">Par ${cs.par} · CR ${fmt(cs.cr)} · Slope ${cs.slope}</p>`:''}${!used?`<div class="row"><button class="btn small ghost" data-trip-move="${i}" data-direction="-1" ${i===0||t&&state.days.some(d=>d.tripId===t.id&&d.tripRoundId===draft.rounds[i-1]?.id)?'disabled':''}>↑</button><button class="btn small ghost" data-trip-move="${i}" data-direction="1" ${i===draft.rounds.length-1||t&&state.days.some(d=>d.tripId===t.id&&d.tripRoundId===draft.rounds[i+1]?.id)?'disabled':''}>↓</button><button class="btn small ghost" data-trip-remove="${i}">Runde entfernen</button></div>`:''}</div>`;}).join('')}
 ${!locked?'<button class="btn ghost" id="trip_copy_hcpi">Aktuelle HCPI übernehmen</button> ':''}<button class="btn ghost" id="trip_add_round">Runde hinzufügen</button><label class="f">Admin-Passwort<input type="password" id="trip_pw" autocomplete="off"></label><button class="btn" id="trip_save_plan">Reiseplanung speichern</button> <button class="btn ghost" id="trip_cancel_plan">Abbrechen</button><div id="trip_message" role="status"></div></div>`;
}
// Display-only proposal: no scores, no frozen HCPI, no automatic database writes.
const TRAVEL_2027_PROPOSAL=[
 {date:'2027-05-27',id:'dk-sonderborg-58',name:'Sønderborg Golfklub',tee:'58',par:72,cr:71.1,slope:127},
 {date:'2027-05-28',id:'dk-aero-gelb',name:'Ærø Golfklub',tee:'Gelb',par:72,cr:71.2,slope:129},
 {date:'2027-05-29',id:'dk-aabenraa-gelb',name:'Aabenraa Golfklub',tee:'Gelb',par:71,cr:70.9,slope:125},
 {date:'2027-05-30',id:'dk-benniksgaard-55',name:'Benniksgaard Golf Club',tee:'55',par:72,cr:70.7,slope:126}
];
function travelHeroHtml(t){
 const season=String(state.season),proposal=season==='2027'&&!t?TRAVEL_2027_PROPOSAL:[],count=t?t.rounds.length:proposal.length;
 const title=season==='2027'?'Dänemark':'EGE-Reise';
 const entries=HISTORICAL_TRIPS.map(x=>({season:x.season,gross:x.grossWinner,net:x.netWinner}));
 for(const x of remoteTrips.filter(x=>Number(x.season)>=2027&&Number(x.season)<Number(season))){const c=travelStandings(x,state.days);if(c.finished)entries.push({season:x.season,gross:c.grossWinner?travelPlayerName(c.grossWinner):null,net:c.netWinner?travelPlayerName(c.netWinner):null});}
 entries.sort((a,b)=>Number(b.season)-Number(a.season));
 const holders=season==='2026'?'':`<div class="card hall-section travel-defenders"><h2>Titelverteidiger</h2><div class="hall-trip-winners"><div class="hall-gold"><small>Brutto-Wanderpokal</small><strong>${esc(entries.find(e=>e.gross)?.gross||'–')}</strong></div><div class="hall-silver"><small>Netto-Wanderpokal</small><strong>${esc(entries.find(e=>e.net)?.net||'–')}</strong></div></div></div>`;
 return `<div class="card major-hero"><div class="major-eyebrow">EGE MAJOR · ${esc(season)}</div><h2>${esc(title)}</h2><p>Brutto- &amp; Netto-Wanderpokal</p><div class="major-metrics"><div><b>${count||'–'}</b><small>Runden</small></div><div><b>${count?count*18:'–'}</b><small>Loch</small></div><div><b>×1,5</b><small>Platzpunkte</small></div></div></div>${holders}`;
}
function travelProposalHtml(){
 return `<div class="card hall-section major-plan"><h2>Turnierplan 2027</h2><p class="major-plan-note">Vorläufige Planung · Ratings noch nicht für 2027 bestätigt. 29./30. Mai vorläufig angenommen.</p>${TRAVEL_2027_PROPOSAL.map((r,i)=>`<div class="major-round"><span class="major-round-number ${i===3?'major-final':''}">R${i+1}</span><div><small>${fmtDate(r.date)} · ${i===3?'Finalrunde':'Turnierrunde'}</small><b>${esc(r.name)}</b><small>Herren ${esc(r.tee)} · Par ${r.par} · CR ${fmt(r.cr)} · Slope ${r.slope}</small></div></div>`).join('')}<p class="muted">Die Vorschau speichert keine Spielvorgaben. Reiseplätze und HCPI werden vor der verbindlichen Reiseplanung im Adminbereich bestätigt.</p></div>`;
}
function viewTravel(){
 if(!remoteTravelEnabled)return '<div class="card"><h2>EGE-Reise</h2><p>Die Reisefunktion ist vorbereitet. Die gemeinsame Datenbank muss noch freigeschaltet werden.</p></div>';
 const t=currentTrip(),ro=travelReadOnly(),disabled=ro?'disabled':'';
 let h=travelHeroHtml(t);if(!t&&String(state.season)==='2027')h+=travelProposalHtml();
 if(!t)return h+(String(state.season)==='2027'?'':'<div class="card muted">Noch keine Reise für diese Saison geplant.</div>');
 const calc=travelStandings(t,state.days);
 if(t.ready===false)h+='<div class="card major-plan-note"><b>Vorläufig gespeichert</b><br>Ergebniserfassung erst nach verbindlicher Freigabe von Ratings und HCPI.</div>';
 h+=`<div class="card"><b>${calc.completed} von ${calc.planned} Runden · ${calc.planned*18} Loch</b><progress style="width:100%" value="${calc.completed}" max="${calc.planned}"></progress><p class="muted">Nur vollständige Teilnehmer sind am Ende pokalberechtigt. Brutto-Pokal hat Vorrang.</p></div>`;
 h+=travelCupTable('Brutto-Pokal',calc.brutto,'brutto',calc.grossWinner,t,calc)+travelCupTable('Netto-Pokal',calc.netto,'netto',calc.netWinner,t,calc);
 if(calc.grossPlayoffRequired||calc.netPlayoffRequired){const gross=calc.grossPlayoffRequired,ids=gross?calc.grossCandidates:calc.netCandidates;h+=`<div class="card"><h2>Stechen · ${gross?'Brutto':'Netto'}-Pokal</h2><div class="chips">${ids.map(id=>`<button class="chip" data-trip-cup="${esc(id)}" data-trip-cup-type="${gross?'gross':'net'}" ${disabled}>${esc(travelPlayerName(id))}</button>`).join('')}</div></div>`;}
 h+=`<div class="card hall-section major-plan"><h2>Reiserunden</h2>${t.rounds.map((r,i)=>{const d=state.days.find(d=>d.tripId===t.id&&d.tripRoundId===r.id);return `<div class="major-round"><span class="major-round-number ${i===t.rounds.length-1?'major-final':''}">R${i+1}</span><div><small>${fmtDate(r.date)} · ${i===t.rounds.length-1?'Finalrunde':'Turnierrunde'}</small><b>${esc(r.courseSnapshot.name)}</b><small>Par ${r.courseSnapshot.par} · CR ${fmt(r.courseSnapshot.cr)} · Slope ${r.courseSnapshot.slope}</small><button class="btn small ghost" data-trip-round="${esc(r.id)}" ${t.ready===false?'disabled':disabled}>${d?'Bearbeiten':'Erfassen'}</button>${d?` <button class="btn small ghost" data-del="${esc(d.id)}" ${disabled}>Löschen</button>`:''}</div></div>`;}).join('')}</div>`;
 return h+travelStatsHtml(t);
}
function travelAdminHtml(){
 const t=currentTrip(),ro=travelReadOnly();
 if(ro)return '';
 return `<details class="card" ${travelDraft?.season===state.season?'open':''}><summary><b>Reiseplanung · ${esc(state.season)}</b></summary>${travelDraft?.season===state.season?travelPlanHtml(t):`<p class="muted">${t?'Gespeicherte Reise · '+(t.ready===false?'vorläufig':'freigegeben'):'Noch keine gespeicherte Reise.'}</p><button class="btn ghost" id="trip_edit_plan">${t?'Reiseplanung bearbeiten':'Reise vorbereiten'}</button>`}</details>`;
}
async function travelMutate(body){
 if(travelReadOnly())return;
 const revision=remoteRevision;state.mutating=true;remoteRevision=null;
 document.querySelectorAll('#app button,#app input,#app select').forEach(e=>e.disabled=true);
 try{const r=await requestApi({...body,expectedRevision:revision});if(!Number.isSafeInteger(r.revision))throw Error('Antwort ungültig.');if(body.action!=='updateCourses')travelDraft=null;state.mutating=false;await load();if(r.warning)alert(r.warning);}
 catch(e){state.mutating=false;state.error='Reiseänderung nicht bestätigt: '+e.message+' · Bitte aktualisieren.';render();}
}
function travelStartRound(t,r){
 if(travelReadOnly()||t.ready===false)return;
 if(state.form&&!confirm('Andere ungespeicherte Eingabe verwerfen?'))return;
 const d=state.days.find(d=>d.tripId===t.id&&d.tripRoundId===r.id);
 if(d){state.form=JSON.parse(JSON.stringify(d));state.form._edit=true;}
 else{const f=blankForm();Object.assign(f,{tripId:t.id,tripRoundId:r.id,majorFactor:1.5,date:r.date,courseId:r.courseId,courseSnapshot:r.courseSnapshot,course:r.courseSnapshot.name+' · '+r.courseSnapshot.variant,mode:'netto',players:t.players.map(p=>({...blankPlayer(p.name),hcpi:p.hcpi,manualHandicap:false}))});state.form=f;}
 refreshHandicaps(state.form);setView('entry');
}
function bindTravel(admin=false){
 if(travelReadOnly())return;
 const t=currentTrip(),bind=(id,fn)=>{const el=document.getElementById(id);if(el)el.onclick=fn;};
 bind('trip_edit_plan',()=>{travelDraft=travelNewDraft(t);render();});
 const readyBox=document.getElementById('trip_ready');if(readyBox)readyBox.onchange=()=>{travelDraft.ready=readyBox.checked;};
 bind('trip_copy_hcpi',()=>{travelDraft.players.forEach(p=>p.hcpi=remotePlayers.find(x=>x.id===p.playerId)?.hcpi??null);render();});
 document.querySelectorAll('[data-trip-move]').forEach(el=>el.onclick=()=>{const i=+el.dataset.tripMove,j=i+Number(el.dataset.direction),a=travelDraft.rounds;if(j<0||j>=a.length)return;const used=r=>t&&state.days.some(d=>d.tripId===t.id&&d.tripRoundId===r.id);if(used(a[i])||used(a[j]))return;[a[i],a[j]]=[a[j],a[i]];render();});
 bind('trip_cancel_plan',()=>{travelDraft=null;render();});
 bind('trip_add_round',()=>{if(travelDraft.rounds.length<20){travelDraft.rounds.push({id:newId(),courseId:'',date:state.season+'-01-01'});render();}});
 document.querySelectorAll('[data-trip-player]').forEach(el=>el.onchange=()=>{const id=el.dataset.tripPlayer;if(el.checked){if(travelDraft.players.length>=4){el.checked=false;return;}travelDraft.players.push({playerId:id,hcpi:remotePlayers.find(p=>p.id===id)?.hcpi??null});}else travelDraft.players=travelDraft.players.filter(p=>p.playerId!==id);render();});
 document.querySelectorAll('[data-trip-hcpi]').forEach(el=>el.oninput=()=>{const p=travelDraft.players.find(p=>p.playerId===el.dataset.tripHcpi);if(p)p.hcpi=el.value.trim()===''?null:Number(el.value.replace(',','.'));});
 document.querySelectorAll('[data-trip-date]').forEach(el=>el.oninput=()=>travelDraft.rounds[+el.dataset.tripDate].date=el.value);
 document.querySelectorAll('[data-trip-course]').forEach(el=>el.onchange=()=>{const r=travelDraft.rounds[+el.dataset.tripCourse];r.courseId=el.value;delete r.courseSnapshot;render();});
 document.querySelectorAll('[data-trip-remove]').forEach(el=>el.onclick=()=>{if(travelDraft.rounds.length>1){travelDraft.rounds.splice(+el.dataset.tripRemove,1);render();}});
 bind('trip_save_plan',()=>{const pw=$('#trip_pw').value;$('#trip_pw').value='';const d=travelDraft;if(!pw||d.players.length<2||d.players.some(p=>p.hcpi===null?d.ready!==false:(!Number.isFinite(p.hcpi)||Math.abs(p.hcpi)>54||Math.abs(p.hcpi*10-Math.round(p.hcpi*10))>1e-8))||d.rounds.some(r=>!r.courseId||!r.date.startsWith(d.season+'-'))||new Set(d.rounds.map(r=>r.courseId)).size!==d.rounds.length){$('#trip_message').textContent='Bitte Admin-Passwort, gültige HCPI, unterschiedliche Plätze und Daten der Saison angeben.';return;}if(d.ready!==false&&!confirm('Aktuelle Ratings und Reise-HCPI verbindlich bestätigen?'))return;travelMutate({action:'saveTrip',trip:{...d,refreshRatings:true},adminPassword:pw});});
 document.querySelectorAll('[data-trip-round]').forEach(el=>el.onclick=()=>travelStartRound(t,t.rounds.find(r=>r.id===el.dataset.tripRound)));
 document.querySelectorAll('[data-trip-cup]').forEach(el=>el.onclick=()=>{const gross=el.dataset.tripCupType==='gross';if(confirm('Pokal-Stechgewinner bestätigen?'))travelMutate({action:'travelPlayoffs',tripId:t.id,grossPlayoffWinnerId:gross?el.dataset.tripCup:t.grossPlayoffWinnerId,netPlayoffWinnerId:gross?null:el.dataset.tripCup});});
 bindDays();
 if(admin)bindTravelCourseAdmin();
}

function travelCourseAdminHtml(){
 return '<details class="card"><summary><b>Golfplätze verwalten (Admin)</b></summary><p class="muted">Gemeinsame Golfplatzliste · Abschläge in der Variante hinterlegen. Für die Reise vorgesehene 18-Loch-Plätze mit EGE-Reise kennzeichnen. Neue Plätze stehen nach dem Speichern zur Auswahl. Bereits gespeicherte Reise-Platzdaten bleiben unverändert.</p><button class="btn ghost" id="course_import_2027">Dänemark 2027 · vier Reiseplätze vorbereiten</button><p class="muted">Übernimmt nur fehlende Plätze als Entwurf. Bestehende Ratings bleiben unverändert. Speicherung mit Admin-Passwort.</p><div id="course_draft"></div><label class="f">Admin-Passwort<input type="password" id="course_pw" autocomplete="off" maxlength="256"></label><button class="btn" id="course_save">Änderungen speichern</button></details>';
}
function bindTravelCourseAdmin(){
 // Reuse the same admin editor and backend, preserving the unsaved trip plan.
 bindCourseHandicapAdmin();
}
function travelStatsHtml(t){
 const days=state.days.filter(d=>d.tripId===t.id);
 if(!days.length)return '';
 const rows=t.players.map(p=>{
  const results=days.flatMap(d=>d.players.filter(x=>x.playerId===p.playerId));
  return {name:p.name,results,nearest:days.reduce((a,d)=>a+d.specials.filter(s=>/nearest/i.test(s.name)&&s.winner===p.name).length,0),longest:days.reduce((a,d)=>a+d.specials.filter(s=>/longest/i.test(s.name)&&s.winner===p.name).length,0)};
 });
 const scores=days.flatMap(d=>d.players.map(p=>({name:p.name,brutto:p.brutto,netto:p.brutto-p.vorgabe,round:t.rounds.findIndex(r=>r.id===d.tripRoundId)+1})));
 const best=(k)=>{const min=Math.min(...scores.map(p=>p[k]));return scores.filter(p=>p[k]===min).map(p=>esc(p.name)+' · R'+p.round).join(', ')+' · '+fmt(min);};
 return `<details class="card"><summary><b>Reisestatistik</b></summary><div class="scroll"><table><thead><tr><th class="l">Spieler</th><th>Runden</th><th>Nearest</th><th>Longest</th>${CONFIG.EXTRAS.map(x=>'<th>'+esc(x.short)+'</th>').join('')}</tr></thead><tbody>${rows.map(p=>`<tr><td class="l"><b>${esc(p.name)}</b></td><td>${p.results.length}</td><td>${p.nearest}</td><td>${p.longest}</td>${CONFIG.EXTRAS.map(x=>'<td>'+p.results.reduce((n,r)=>n+num(r[x.key]),0)+'</td>').join('')}</tr>`).join('')}</tbody></table></div><p><b>Beste Brutto-Runde:</b> ${best('brutto')}</p><p><b>Beste Netto-Runde:</b> ${best('netto')}</p></details>`;
}
function travelHallHtml(){
 const records=remoteTrips.filter(t=>t.season!=='2026').map(t=>({t,calc:travelStandings(t,state.days)})).filter(x=>x.calc.grossWinner&&x.calc.netWinner).sort((a,b)=>b.t.season.localeCompare(a.t.season));
 return `<details class="card"><summary><b>EGE-Ruhmeshalle</b></summary>${records.length?`<div class="scroll"><table><thead><tr><th>Jahr</th><th>Brutto-Pokal</th><th>Netto-Pokal</th></tr></thead><tbody>${records.map(({t,calc})=>`<tr><td>${esc(t.season)}</td><td>${esc(travelPlayerName(calc.grossWinner))}</td><td>${esc(travelPlayerName(calc.netWinner))}</td></tr>`).join('')}</tbody></table></div>`:'<p class="muted">Noch keine abgeschlossene offizielle Reise. Historische Pokalsieger werden separat ergänzt.</p>'}</details>`;
}

function viewHall(){
 const official=remoteTrips.filter(t=>Number(t.season)>=2027).sort((a,b)=>b.season.localeCompare(a.season));
 return `${hallHonoursHtml()}
 <div class="card hall-section hall-chronicle"><h2>EGE-Reisen · Chronik</h2>${official.length?official.map(t=>{const calc=travelStandings(t,state.days);return `<details class="hall-trip">${hallTripHeading(t.season+" · "+(t.name||(String(t.season)==="2027"?"Dänemark":"EGE-Reise")),t.rounds.map(r=>r.courseSnapshot?.name||"–").join(" · "),calc.completed+"/"+calc.planned+" Runden")}<div class="hall-trip-body"><p>Brutto-Pokal: ${calc.grossWinner?esc(travelPlayerName(calc.grossWinner)):'–'}<br>Netto-Pokal: ${calc.netWinner?esc(travelPlayerName(calc.netWinner)):'–'}</p><p><b>Golfplätze</b></p>${t.rounds.map(r=>'<div class="course-summary">'+esc(r.courseSnapshot.name)+' · '+fmtDate(r.date)+'</div>').join('')}${travelCupTable('Brutto',calc.brutto,'brutto',calc.grossWinner,t,calc)}${travelCupTable('Netto',calc.netto,'netto',calc.netWinner,t,calc)}${travelStatsHtml(t)}</div></details>`;}).join(''):''}${historicalTravelHtml()}</div>
 ${lifetimeTravelHtml()}
 ${historicalYearsHtml()}
 <div class="card hall-section hall-milestone"><h2>Meilensteine</h2><p><b>★ Hole-in-One · Ramon</b></p><p>14.08.2023 · Bahn 12 · Vestischer Golfclub Recklinghausen</p><p class="muted">Zeuge: Claus Ackfeld</p></div>`;
}

function hallTripHeading(title,subtitle,count){
 return `<summary class="hall-trip-summary"><span class="hall-trip-title"><b>${esc(title)}</b><small>${esc(subtitle)}</small></span><span class="hall-round-count">${esc(count)}</span><svg class="hall-trip-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary>`;
}
function historicalTravelHtml(){
 const trips=[...HISTORICAL_TRIPS].reverse();
 const table=(t,k,title,winner,style)=>`<section class="hall-score-section ${style}"><h3>${title}</h3><div class="scroll"><table class="hall-score-table"><thead><tr><th class="l">Spieler</th>${t.courses.map((_,i)=>'<th>R'+(i+1)+'</th>').join('')}<th>Ges.</th></tr></thead><tbody>${Object.entries(t.players).map(([name,scores])=>({name,values:scores.map(v=>v[k]),sum:scores.reduce((a,v)=>a+v[k],0)})).sort((a,b)=>k===0?a.sum-b.sum:b.sum-a.sum).map(p=>`<tr class="${p.name===winner?'hall-score-winner':''}"><td class="l">${esc(p.name)}${p.name===winner?'<span class="hall-winner-dot" aria-label="Pokalsieger"> ◆</span>':''}</td>${p.values.map(v=>'<td>'+v+'</td>').join('')}<td class="total">${p.sum}</td></tr>`).join('')}</tbody></table></div></section>`;
 return trips.map(t=>`<details class="hall-trip">${hallTripHeading(t.season+' · '+t.name,t.courses.join(' · '),t.courses.length+' Runden')}<div class="hall-trip-body">
 <div class="hall-trip-winners"><div class="hall-gold"><small>Brutto-Pokal</small><strong>${esc(t.grossWinner)}</strong></div><div class="hall-silver"><small>Netto-Pokal</small><strong>${esc(t.netWinner)}</strong></div></div>
 <h3 class="hall-inner-heading">Gespielte Golfplätze</h3><div class="hall-course-list">${t.courses.map((c,i)=>`<div><span>R${i+1}</span><b>${esc(c)}</b></div>`).join('')}</div>
 ${t.note?'<p class="hall-trip-note">'+esc(t.note)+'</p>':''}
 ${table(t,0,'Brutto · Schläge',t.grossWinner,'hall-score-gold')}${table(t,1,'Netto · Stableford',t.netWinner,'hall-score-silver')}${table(t,2,'Birdies',null,'hall-score-neutral')}
 <p class="hall-source">Quelle: ${esc(t.source)}</p></div></details>`).join('');
}

function historicalYearsHtml(){
 const years=[...HISTORICAL_YEARS].reverse();
 const trophy='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h10v7a5 5 0 0 1-10 0ZM7 5H3v3a5 5 0 0 0 5 5M17 5h4v3a5 5 0 0 1-5 5M12 15v5M7 21h10"/></svg>';
 const yearCard=t=>{
 const leaders=t.players.filter(p=>t.birdieLeaders.includes(p.name));
 const points=leaders.length?Math.max(...leaders.map(p=>p.birdiePoints)):null;
 const sorted=[...t.players].sort((a,b)=>a.name.localeCompare(b.name));
 return `<details class="hall-trip hall-year">${hallTripHeading(t.season,'Birdie-Bälle: '+t.birdieLeaders.join(' & '),t.players.length+' Spieler')}<div class="hall-trip-body">
 <div class="hall-year-winner hall-gold"><span class="hall-year-trophy">${trophy}</span><div><small>${leaders.length>1?'Geteilte Birdie-Bälle-Wertung':'Birdie-Bälle-Sieger'}</small><strong>${esc(t.birdieLeaders.join(' & '))}</strong></div><div class="hall-year-points"><b>${points===null?'–':fmt(points)}</b><small>${leaders.length>1?'Pkt. je':'Punkte'}</small></div></div>
 <section class="hall-score-section hall-score-neutral"><h3>Spiele &amp; Matchsiege</h3><div class="scroll"><table class="hall-year-table"><thead><tr><th class="l">Spieler</th><th>Spiele</th><th>Siege</th><th>Quote</th></tr></thead><tbody>${sorted.map(p=>`<tr><td class="l"><b>${esc(p.name)}</b></td><td>${fmt(p.rounds)}</td><td>${fmt(p.wins)}</td><td>${p.rounds?Math.round(p.wins/p.rounds*100)+' %':'–'}</td></tr>`).join('')}</tbody></table></div></section>
 <section class="hall-score-section hall-score-gold"><h3>Birdie-Bälle · Originalwertung</h3><div class="scroll"><table class="hall-year-table"><thead><tr><th class="l">Spieler</th><th>Birdie-Punkte</th></tr></thead><tbody>${[...sorted].sort((a,b)=>b.birdiePoints-a.birdiePoints).map(p=>`<tr class="${t.birdieLeaders.includes(p.name)?'hall-score-winner':''}"><td class="l"><b>${esc(p.name)}</b></td><td class="total">${fmt(p.birdiePoints)}</td></tr>`).join('')}</tbody></table></div></section>
 <section class="hall-score-section hall-score-neutral"><h3>Weitere Jahresstatistik</h3><div class="scroll"><table class="hall-year-table"><thead><tr><th class="l">Spieler</th><th>${esc(t.penaltyLabel)}</th>${t.season==='2026'?'<th>Longest + Nearest</th>':''}</tr></thead><tbody>${sorted.map(p=>`<tr><td class="l"><b>${esc(p.name)}</b></td><td>${fmt(p.penalties)}</td>${t.season==='2026'?'<td>'+(p.nearestLongest===null?'–':fmt(p.nearestLongest))+'</td>':''}</tr>`).join('')}</tbody></table></div></section>
 <p class="hall-source">${esc(t.rule)} · Quelle: ${esc(t.source)}, Seite ${t.sourcePage}. – = nicht dokumentiert.</p></div></details>`;
 };
 return `<div class="card hall-section hall-chronicle hall-years"><h2>Jahreschronik · 2022–2026</h2><p class="hall-lifetime-caption">Unsere Jahreswertungen vor der EGE-App</p>${years.map(yearCard).join('')}<details class="hall-stat-info"><summary>Hinweise zu den historischen Wertungen</summary><p>Die damaligen Originalwertungen bleiben erhalten. Reiseereignisse können in diesen Jahreszahlen bereits enthalten sein. Offizielle EGE-Jahressieger werden erst ab 2027 ermittelt.</p></details></div>`;
}

function lifetimeTravelHtml(){
 const a=lifetimeTravelStats(HISTORICAL_TRIPS,remoteTrips,state.days,remotePlayers);
 const trophy='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h10v7a5 5 0 0 1-10 0ZM7 5H3v3a5 5 0 0 0 5 5M17 5h4v3a5 5 0 0 1-5 5M12 15v5M7 21h10"/></svg>';
 const record=(label,rows,key,unit,style)=>`<div class="hall-record ${style}"><div class="hall-record-label">${label}</div>${rows.length?rows.map(r=>`<div class="hall-record-result"><div><strong>${esc(r.name)}</strong><small>${esc(r.course)} · ${esc(r.season)}</small></div><div class="hall-record-value"><b>${fmt(r[key])}</b><small>${unit}</small></div></div>`).join(''):'<p class="hall-record-empty">Noch kein Ergebnis</p>'}</div>`;
 const cups=[...a.players].sort((x,y)=>(y.grossCups+y.netCups)-(x.grossCups+x.netCups)||x.name.localeCompare(y.name));
 const players=[...a.players].sort((x,y)=>x.name.localeCompare(y.name));
 const metrics=[['Reisen',p=>p.travelCount,true],['Einzelrunden',p=>p.rounds,true],['Birdies',p=>p.birdies,true],['Ø Brutto',p=>p.avgGross,false],['Bestes Brutto',p=>p.bestGross,false],['Bestes Stableford',p=>p.bestStableford,true],['Bestes Netto-Zählspiel',p=>p.bestNet,false]];
 const statRow=([label,get,highest])=>{const values=players.map(get),known=values.filter(Number.isFinite),best=known.length?(highest?Math.max:Math.min)(...known):null;return `<tr><th scope="row">${label}</th>${values.map(v=>`<td class="${v!==null&&v===best?'hall-stat-best':''}">${v===null||v===undefined?'–':label==='Ø Brutto'?v.toFixed(1).replace('.',','):fmt(v)}</td>`).join('')}</tr>`;};
 return `<div class="card hall-section hall-lifetime"><h2>Ewige EGE-Reisestatistik</h2><p class="hall-lifetime-caption">Seit 2022 · alle dokumentierten Reisen</p><div class="hall-metrics">${[[a.completedTrips,"Reisen"],[a.stations,"Platzstationen"],[a.rounds,"Einzelrunden"],[a.birdies,"Birdies"]].map(([v,label])=>`<div><strong>${v}</strong><small>${label}</small></div>`).join("")}</div>
 <h3 class="hall-stat-heading">Pokalbilanz</h3><div class="scroll"><table class="hall-cup-balance"><thead><tr><th class="l">Spieler</th><th><span class="hall-cup-gold">${trophy}</span>Brutto</th><th><span class="hall-cup-silver">${trophy}</span>Netto</th><th>Gesamt</th></tr></thead><tbody>${cups.map(p=>`<tr><td class="l"><b>${esc(p.name)}</b></td><td class="hall-cup-gold">${p.grossCups||'–'}</td><td class="hall-cup-silver">${p.netCups||'–'}</td><td class="total">${p.grossCups+p.netCups}</td></tr>`).join('')}</tbody></table></div>
 <h3 class="hall-stat-heading">Spielervergleich</h3><div class="scroll"><table class="hall-player-compare"><thead><tr><th class="l">Statistik</th>${players.map(p=>'<th>'+esc(p.name)+'</th>').join('')}</tr></thead><tbody>${metrics.map(statRow).join('')}</tbody></table></div>
 <h3 class="hall-stat-heading">Reiserekorde</h3><div class="hall-record-list">${record('Beste Brutto-Runde',a.bestGross,'gross','Schläge','hall-gold')}${record('Beste Stableford-Runde',a.bestStableford,'stableford','Punkte','hall-silver')}${record('Beste Netto-Zählspielrunde · ab 2027',a.bestNet,'netto','Schläge','hall-silver')}</div>
 <details class="hall-stat-info"><summary>Hinweise zur Statistik</summary><p>Historische Reisen 2022–2026 und gespeicherte offizielle Reiserunden ab 2027. Testspieltage 2026 ausgeschlossen. Brutto-Schläge und dokumentierte Birdies gemeinsam, Stableford und Netto-Schläge getrennt. Keine Addition mit Jahreschronik. Reisen pro Spieler zählen ab der ersten gespielten Runde. Platzstationen sind gespielte Reiserunden, nicht unterschiedliche Anlagen.</p></details></div>`;
}

function hallHonoursHtml(){
 const entries=HISTORICAL_TRIPS.map(t=>({season:t.season,name:t.name,gross:t.grossWinner,net:t.netWinner}));
 for(const t of remoteTrips.filter(t=>Number(t.season)>=2027)){
  const c=travelStandings(t,state.days);if(!c.finished)continue;
  entries.push({season:t.season,name:t.name||(String(t.season)==='2027'?'Dänemark':'–'),gross:c.grossWinner?travelPlayerName(c.grossWinner):null,net:c.netWinner?travelPlayerName(c.netWinner):null});
 }
 entries.sort((a,b)=>Number(b.season)-Number(a.season));
 const trophy='<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 7h18v13a9 9 0 0 1-18 0ZM15 10H7v5a9 9 0 0 0 9 9M33 10h8v5a9 9 0 0 1-9 9M24 29v10M15 42h18M18 39h12"/></svg>';
 const holder=(key,label,style)=>{const t=entries.find(x=>x[key]);return `<div class="hall-holder ${style}"><div class="hall-trophy">${trophy}</div><div><div class="hall-holder-label">${label}</div><strong>${esc(t?.[key]||'–')}</strong><small>${t?'EGE-Reise '+esc(t.season)+' · '+esc(t.name):'Noch offen'}</small></div></div>`;};
 return `<div class="card hall-section hall-honours"><h2>Aktuelle Titelträger</h2>${holder('gross','Brutto-Wanderpokal','hall-gold')}${holder('net','Netto-Wanderpokal','hall-silver')}</div>
 <div class="card hall-section hall-honours"><h2>Ehrenliste der Reisen</h2><div class="scroll"><table class="hall-honour-table"><thead><tr><th class="l">Jahr</th><th class="l">Reise</th><th>Brutto</th><th>Netto</th></tr></thead><tbody>${entries.map(t=>`<tr><td class="l"><b>${esc(t.season)}</b></td><td class="l">${esc(t.name)}</td><td>${esc(t.gross||'–')}</td><td>${esc(t.net||'–')}</td></tr>`).join('')}</tbody></table></div></div>`;
}
