const APP_VERSION = '0.4.5';
const betaVersionLabel=document.getElementById('betaVersion');
if(betaVersionLabel)betaVersionLabel.textContent='Version '+APP_VERSION;
const state = { days: [], view: 'standings', season: String(new Date().getFullYear()), loading: true, error: '', form: null };

function setView(v) {
  if (state.mutating) return;
  if(state.view==='admin'&&v!=='admin')travelDraft=null;
  state.view = v;
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('active', b.dataset.view === v));
  if (v === 'entry' && !state.form && remoteRevision!==null && !state.loading) state.form = blankForm();
  render();
  window.scrollTo(0, 0);
}
document.querySelectorAll('#nav button').forEach(b => b.onclick = () => {if(b.dataset.view==='entry'&&state.view!=='entry'&&state.form?.tripId){if(!confirm('Reiseeingabe verwerfen?'))return;state.form=null;}setView(b.dataset.view);});
$('#season').onchange = e => { if(state.mutating){e.target.value=state.season;return;} if(state.form&&state.view==='entry'&&!confirm('Ungespeicherte Eingabe beim Saisonwechsel verwerfen?')){e.target.value=state.season;return;} state.form=null;travelDraft=null;state.season = e.target.value; render(); };

async function load() {
  if (state.fetching || state.mutating) return;
  state.fetching=true;
  state.loading = true; state.error = ''; remoteRevision=null; render();
  try { state.days = await store.list(); }
  catch (e) { state.days=readCachedSnapshot()||[]; state.error = 'Daten konnten nicht geladen werden: ' + e.message; }
  state.loading = false; state.fetching=false;
  try { render(); } catch(e) { $('#app').textContent='Darstellungsfehler: '+e.message+' – bitte Seite neu laden.'; }
}

function render() {
  $('#modeLabel').textContent = state.loading ? '…' : remoteRevision===null ? '(offline)' : state.season==='2026'?'(Testjahr)':'';
  const ss = [...new Set([...seasons(),...remoteTrips.map(t=>t.season),'2026','2027'])];
  if (!ss.includes(state.season)) ss.push(state.season);
  $('#season').innerHTML = ss.sort().reverse().map(s => `<option value="${esc(s)}" ${s === state.season ? 'selected' : ''}>${esc(s)}${s==='2026'?' · Testjahr':''}</option>`).join('');
  const app = $('#app');
  let html = '';
  if (state.error) html += `<div class="banner err">${esc(state.error)}</div>`;
  const readOnly=state.loading||remoteRevision===null;
  if(state.loading&&!snapshotInfo){app.innerHTML='<div class="banner ok" role="status">Aktuelle Spielstände werden geladen …</div><div class="spinner"></div>';return;}
  const storageStatus = `<div class="banner storage-status ${readOnly?"warn":"ok"}" role="status">${state.loading?"Aktualisiere … · letzter bestätigter Stand":readOnly?"Keine Verbindung · letzter bestätigter Stand":'<span class="storage-full">Gemeinsamer Google-Speicher · Datenstand </span><span class="storage-short">✓ Synchronisiert · </span>'+remoteRevision}${readOnly&&snapshotInfo?" · "+new Date(snapshotInfo.at).toLocaleString("de-DE"):""} ${state.loading?"":'<button class="btn small ghost" data-reload>Aktualisieren</button>'}</div>`;
  if(readOnly)html += storageStatus;
  if(readOnly&&(!snapshotInfo||state.view==='entry')) {app.innerHTML=html;return;}
  if (state.view==='entry' && !state.form) state.form=blankForm();
  html += ({ standings: viewStandings, days: viewDays, entry: viewEntry, stats: viewStats, highlights: viewHighlights, settings: viewSettings, admin: viewAdmin, travel: viewTravel, hall: viewHall })[state.view]();
  if(!readOnly)html += '<footer class="storage-footer" aria-label="Synchronisierungsstatus">'+storageStatus+'<button type="button" class="admin-footer-link" data-open-admin>Administration ⚙</button></footer>';
  app.innerHTML = html;
  if (state.view === 'entry') bindEntry();
  if (state.view === 'settings') bindCourseHandicapAdmin();
  if (state.view === 'admin' && !readOnly) {bindSettings();bindTravel(true);}
  if(readOnly){app.querySelectorAll('[data-edit],[data-del],[data-open-entry]').forEach(b=>b.disabled=true);return;}
  if (state.view === 'days') bindDays();
  if (state.view === 'travel') bindTravel();
}

/* ===================================================================
   Ansicht: Gesamtwertung
   =================================================================== */
function viewStandings() {
  const st = standings(state.season).filter(s => s.games > 0 || CONFIG.PLAYERS.includes(s.name));
  const days = seasonDays(state.season);
  if (!days.length) return `<div class="card empty">Für ${esc(state.season)} gibt es noch keine Spieltage.<br><br><button class="btn" data-open-entry="true">Ersten Spieltag eintragen</button></div>`;
  let h = `<div class="card"><h2>Gesamtwertung ${esc(state.season)}</h2><div class="scroll"><table class="standings-table">
    <thead><tr><th>#</th><th class="l">Spieler</th><th>Gesamt</th><th>Spiele</th><th>Siege</th><th><span title="Spieltagspunkte der besten Runden">Best ${CONFIG.BEST_N}</span></th><th title="Bonus und Malus">+/−</th>${CONFIG.SPECIALS_ALWAYS_COUNT ? '<th>Nearest/Longest</th>' : ''}</tr></thead><tbody>`;
  st.forEach((s, i) => {
    const rank = i > 0 && st[i - 1].total === s.total ? '' : i + 1;
    h += `<tr class="${[i === 0 && s.games ? 'lead' : '', i === 2 ? 'dinner-cut' : ''].filter(Boolean).join(' ')}"><td>${rank ? `<span class="rank r${rank}">${rank}</span>` : ''}</td>
      <td class="l"><b>${esc(s.name)}</b></td><td class="total">${fmt(s.total)}</td><td>${s.games}</td><td>${s.wins}</td>
      <td>${fmt(s.dayPts)}${s.struck ? `<span class="cell-sub">${s.struck} <abbr title="gestrichen">str.</abbr></span>` : ''}</td>
      <td class="standings-extras"><span class="day-extra-positive">${s.bonus ? signed(s.bonus) : '–'}</span><span class="day-extra-negative">${s.malus ? signed(s.malus) : '–'}</span></td>
      ${CONFIG.SPECIALS_ALWAYS_COUNT ? `<td>${fmt(s.always - s.bonus - s.malus)}</td>` : ''}</tr>`;
  });
  h += `</tbody></table></div><p class="legend">Spieltagspunkte: Platzierung${CONFIG.SPECIALS_ALWAYS_COUNT ? '' : ' + Nearest/Longest'}, es zählen die besten ${CONFIG.BEST_N} Spieltage. Bonus und Malus zählen immer.</p><div class="dinner-note"><strong>Jahreswertung &amp; Weihnachtsfeier</strong><p>Der Erstplatzierte gewinnt die Jahreswertung. Die Dritt- und Viertplatzierten laden die beiden Erstplatzierten im Rahmen der gemeinsamen Weihnachtsfeier zum Essen ein.</p><p>Bei Punktgleichheit entscheidet ein Stechen gemäß den EGE-Statuten über die endgültige Platzierung.</p></div></div>`;

  // Matrix: Punkte je Spieltag
  const players = st.filter(s => s.games > 0);
  const per = {}; days.forEach(d => computeDay(d).forEach(r => per[d.id + '|' + r.name] = r));
  h += `<div class="card"><h2>Punkte je Spieltag</h2><div class="scroll"><table><thead><tr><th class="l">Spieltag</th>${players.map(p => `<th>${esc(p.name)}</th>`).join('')}</tr></thead><tbody>`;
  days.map((d,i)=>({d,i})).reverse().forEach(({d,i}) => {
    h += `<tr><td class="l"><b>${i + 1}.</b> ${fmtDate(d.date)}<span class="cell-sub">${d.players.length}er · ${d.mode === 'netto' ? 'Netto' : 'Brutto'}</span></td>`;
    players.forEach(p => {
      const r = per[d.id + '|' + p.name];
      if (!r) { h += `<td class="muted">–</td>`; return; }
      const counted = p.counted.has(d.id);
      const ex = r.alwaysPts;
      h += `<td><span class="${counted ? '' : 'struck'}">${fmt(r.dayPts)}</span>${ex ? `<span class="cell-sub ${ex > 0 ? 'pos' : 'neg'}">${signed(ex)}</span>` : ''}</td>`;
    });
    h += `</tr>`;
  });
  h += `</tbody></table></div><p class="legend">Große Zahl = Spieltagspunkte (<span class="struck">durchgestrichen</span> = Streichergebnis). Kleine Zahl = Bonus/Malus, zählt immer.</p></div>`;
  return h;
}

/* ===================================================================
   Ansicht: Spieltage
   =================================================================== */
function viewDays() {
  const days = seasonDays(state.season);
  if (!days.length) return `<div class="card empty">Noch keine Spieltage in ${esc(state.season)}.</div>`;
  const countedByPlayer = new Map(standings(state.season).map(p=>[p.name,p.counted]));
  return days.map((d, i) => ({ d, i })).reverse().map(({ d, i }) => {
    const rows = computeDay(d).sort((a, b) => a.place - b.place || a.net - b.net || b.dayPts - a.dayPts || a.name.localeCompare(b.name));
    const sp = (d.specials || []).filter(s => d.players.length >= 3 && (s.winner || s.name));
    const trip=d.tripId?remoteTrips.find(t=>t.id===d.tripId):null;
    const round=trip?trip.rounds.findIndex(r=>r.id===d.tripRoundId)+1:0;
    return `<div class="card match-day-card${d.tripId?' major-day-card':''}">
      <div class="dayhead"><div>${d.tripId?`<div class="major-day-label"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 3h10v7a5 5 0 0 1-10 0ZM7 5H3v3a5 5 0 0 0 5 5M17 5h4v3a5 5 0 0 1-5 5M12 15v5M7 21h10"/></svg> EGE-Major${round?' · Runde '+round:''}${trip?.name?' · '+esc(trip.name):''}</div>`:''}<h3 style="margin:0">${i + 1}. Spieltag · ${fmtDate(d.date)}</h3>
        <div class="muted">${d.course ? esc(d.course) + ' · ' : ''}${d.players.length} Spieler · ${d.mode === 'netto' ? 'Netto' : 'Brutto'}-Zählspiel</div></div>
        </div>
      <div class="day-results">
        ${rows.map((r,i)=>`<div class="day-player"><span class="rank r${r.place}">${r.place}</span><div class="day-player-info"><b>${esc(r.name)}</b><div class="day-strokes">${d.mode==='netto'?esc(r.brutto)+' · Vorg. '+fmt(num(r.vorgabe))+' · <strong>Netto '+fmt(r.net)+'</strong>':'<strong>'+esc(r.brutto)+'</strong>'}</div>${r.playoffWon?'<span class="cell-sub day-extra-special">Stechen gewonnen</span>':''}${dayResultExtras(r,sp)}</div><div class="day-total"><strong class="${countedByPlayer.get(r.name)?.has(d.id)?'':'day-points-struck'}">${fmt(r.dayPts)}</strong><span>${countedByPlayer.get(r.name)?.has(d.id)?'Punkte':'Streichergebnis'}</span><small class="day-point-breakdown" title="Immer zählende Zusatzpunkte" aria-label="${esc('Immer zählende Zusatzpunkte '+signed(r.alwaysPts))}">${r.alwaysPts?'<span class="'+(r.alwaysPts>0?'day-extra-positive':'day-extra-negative')+'">'+signed(r.alwaysPts)+'</span>':''}</small></div></div>`).join('')}
      </div>
      <div class="day-quiet-actions"><button type="button" class="day-quiet-edit" data-edit="${esc(d.id)}">Bearbeiten</button><button type="button" class="day-quiet-delete" data-del="${esc(d.id)}">Löschen</button></div>
    </div>`;
  }).join('');
}
function dayResultExtras(r,sp){
  const special=[],positive=[],negative=[],neutral=[];
  for(const x of CONFIG.EXTRAS.filter(x=>num(r[x.key]))){
    const label=esc(num(r[x.key])+'× '+x.short);
    (x.pts>0?positive:x.pts<0?negative:neutral).push(label);
  }
  for(const x of sp.filter(x=>x.winner===r.name)){
    special.push(esc(/nearest/i.test(x.name)?'Nearest':/longest/i.test(x.name)?'Longest':x.name||'Sonderwertung'));
  }
  return [[special,'day-extra-special'],[positive,'day-extra-positive'],[negative,'day-extra-negative'],[neutral,'muted']].filter(([items])=>items.length).map(([items,cls])=>`<span class="cell-sub day-extras ${cls}">${items.join(' · ')}</span>`).join('');
}
function extrasText(r) {
  const parts = CONFIG.EXTRAS.filter(x => num(r[x.key])).map(x => `<span class="${x.pts>0?'day-extra-positive':x.pts<0?'day-extra-negative':'muted'}">${esc(num(r[x.key])+'× '+x.short)}</span>`);
  return parts.length ? `<span class="cell-sub day-extras">${parts.join(' · ')}</span>` : '';
}
function bindDays() {
  document.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => {
    if(state.mutating||state.fetching||remoteRevision===null)return;
    const d = state.days.find(x => x.id === b.dataset.edit);
    state.form = JSON.parse(JSON.stringify(d)); state.form._edit = true;
    if(state.form.courseId)refreshHandicaps(state.form);
    setView('entry');
  });
  document.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
    const d = state.days.find(x => x.id === b.dataset.del);
    if(state.mutating||state.fetching||remoteRevision===null)return;
    if (!confirm(`Spieltag vom ${fmtDate(d.date)} wirklich löschen?`)) return;
    if(state.mutating || state.fetching) return;
    state.mutating=true; b.disabled=true;
    try { await store.remove(d.id); state.mutating=false; await load(); }
    catch (e) { state.mutating=false; state.error = 'Löschen nicht bestätigt: ' + e.message + '. Bitte Daten aktualisieren und prüfen.'; render(); }
  });
}

/* ===================================================================
   Ansicht: Spieltag eintragen
   =================================================================== */
function blankForm() {
  const c=remoteRoundMetadata?remoteCourses.find(p=>p.id===remoteDefaultCourseId&&regularCourse(p)):null;
  const f={ id: newId(), date: state.season===today().slice(0,4)?today():state.season+'-01-01', course: c?c.name+' · '+c.variant:'', courseId:c?.id||null, mode: 'netto', players: [],
    specials: Array.from({ length: CONFIG.SPECIAL_COUNT }, (_, i) => ({ name: i === 0 ? 'Nearest to the Pin' : 'Longest Drive', winner: '' })) };
  refreshHandicaps(f);return f;
}
function blankPlayer(name) {
  const p = { name, brutto: '', vorgabe: '', hcpi:remotePlayers.find(x=>x.name===name)?.hcpi??null, manualHandicap:false };
  CONFIG.EXTRAS.forEach(x => p[x.key] = 0);
  return p;
}

function selectedCourse(f){return f.courseId?(f.courseSnapshot?.id===f.courseId?f.courseSnapshot:remoteCourses.find(c=>c.id===f.courseId)):null;}
function refreshHandicaps(f){
 const c=selectedCourse(f);if(!c)return;
 f.players.forEach(p=>{const h=p.hcpi; p.calculatedHandicap=coursePlayingHandicap(h,c);
 if(!p.manualHandicap)p.vorgabe=p.calculatedHandicap??'';});
}
// Home shortcuts are display aliases only; existing course IDs and rating data stay authoritative.
const HOME_FAVORITES = [['re-18','VGR 18'],['re-9a','VGR 1–9'],['re-9b','VGR 10–18']];
function entryPlayerNames(f) {
  const names = f.tripId ? (remoteTrips.find(t=>t.id===f.tripId)?.players||[]).map(p=>p.name) : [...new Set([...CONFIG.PLAYERS,...f.players.map(p=>p.name)])];
  const handicap = name => {
    const saved = f.tripId ? remoteTrips.find(t=>t.id===f.tripId)?.players.find(p=>p.name===name)?.hcpi : f._edit ? f.players.find(p=>p.name===name)?.hcpi : undefined;
    const h = saved ?? remotePlayers.find(p=>p.name===name)?.hcpi;
    return typeof h==='number' && Number.isFinite(h) ? h : Infinity;
  };
  return names.sort((a,b)=>{const x=handicap(a),y=handicap(b);return x===y?0:x<y?-1:1;});
}
function entryCourseHtml(f) {
  if(f.tripId)return `<div class="entry-course"><div class="entry-field-label">Golfplatz · EGE-Reise</div><b>${esc(f.course)}</b><div class="muted">Par ${f.courseSnapshot.par} · CR ${fmt(f.courseSnapshot.cr)} · Slope ${f.courseSnapshot.slope}</div></div>`;
  const favorites = remoteRoundMetadata ? HOME_FAVORITES.filter(([id])=>remoteCourses.some(c=>c.id===id&&regularCourse(c))) : [];
  const favoriteIds = new Set(favorites.map(([id])=>id));
  const isFavorite = favoriteIds.has(f.courseId);
  const buttons = favorites.length ? `<div class="course-favorites" role="group" aria-label="Golfplatz-Favoriten">${favorites.map(([id,label])=>`<button type="button" class="chip ${f.courseId===id?'on':''}" data-course-favorite="${esc(id)}" aria-pressed="${f.courseId===id}">${esc(label)}</button>`).join('')}</div>` : '';
  const options = remoteCourses.filter(c=>(regularCourse(c)||c.id===f.courseId)&&!favoriteIds.has(c.id)).map(c=>`<option value="${esc(c.id)}" ${c.id===f.courseId?'selected':''}>${esc(c.name+' · '+c.variant)}</option>`).join('');
  const missing = f.courseId&&!remoteCourses.some(c=>c.id===f.courseId)?`<option selected value="${esc(f.courseId)}">${esc(f.course)}</option>`:'';
  const select = remoteRoundMetadata ? `<select id="f_course_select" aria-label="Anderer Golfplatz"><option value="" disabled ${isFavorite?'selected':''}>Anderen Golfplatz auswählen …</option><option value="__free__" ${!f.courseId?'selected':''}>Freie Platzangabe</option>${options}${missing}</select>` : '';
  return `<div class="entry-course"><div class="entry-field-label">Golfplatz</div>${buttons}${select}${!f.courseId?`<input id="f_course" aria-label="Freie Platzangabe" value="${esc(f.course)}" placeholder="z. B. GC Musterhausen">`:''}</div>`;
}
function entryNetScore(p){
  if(p.brutto==null||p.vorgabe==null||String(p.brutto).trim()===''||String(p.vorgabe).trim()===''||p._invalidHcpi&&!p.manualHandicap)return '–';
  const b=Number(p.brutto),v=Number(p.vorgabe);
  return Number.isInteger(b)&&b>=1&&b<=500&&Number.isFinite(v)&&v>=-100&&v<=150?fmt(b-v):'–';
}
function viewEntry() {
  const f = state.form;
  const names = entryPlayerNames(f);
  f.players.sort((a,b)=>names.indexOf(a.name)-names.indexOf(b.name));
  const sel = f.players.map(p => p.name);
  const n = sel.length;
  let h = `<div class="card"><h2>${f.tripId?'EGE-Reise · '+(f._edit?'Runde bearbeiten':'Runde erfassen'):f._edit ? 'Spieltag bearbeiten' : 'Neuer Spieltag'}</h2>
    <div class="entry-date-course">
      <label class="f">Datum<input type="date" id="f_date" value="${esc(f.date)}" ${f.tripId?"readonly":""}></label>
      ${entryCourseHtml(f)}
    </div>
    <div style="margin-top:14px"><div class="muted" style="font-weight:600;margin-bottom:6px">Spielform</div>
      <div class="seg entry-mode" role="group" aria-label="Spielform"><button type="button" ${f.tripId?"disabled":""} data-mode="brutto" aria-pressed="${f.mode==='brutto'}" class="${f.mode === 'brutto' ? 'on' : ''}">${f.mode==='brutto'?'✓ ':''}Brutto</button><button type="button" data-mode="netto" aria-pressed="${f.mode==='netto'}" class="${f.mode === 'netto' ? 'on' : ''}">${f.mode==='netto'?'✓ ':''}Netto (mit Spielvorgabe)</button></div></div>
  </div>
  <div class="card"><h2>Wer hat heute gespielt?</h2>
    <div class="chips entry-players">${names.map(nm => `<button type="button" aria-pressed="${sel.includes(nm)}" class="chip ${sel.includes(nm) ? 'on' : ''}" data-player="${esc(nm)}">${esc(nm)}</button>`).join('')}</div>
    <p class="muted" style="margin:10px 0 0">${n < 2 ? 'Mindestens 2 Spieler auswählen.' : n > 4 ? 'Maximal 4 Spieler.' :
      `${n} Spieler → Platzierung: ${CONFIG.PLACE_POINTS[n].map(p=>fmt(p*(f.tripId?1.5:1))).join(' / ')} Punkte${n >= 3 ? ` · Nearest/Longest je ${CONFIG.SPECIAL_POINTS[n]} Punkte` : ' · keine Nearest/Longest'}`}</p>
  </div>`;

  if (n >= 2 && n <= 4) {
    h += `<div class="card"><h2>Ergebnisse</h2>`;
    f.players.forEach((p, i) => {
      h += `<div class="pcard entry-player-card"><div class="name">${esc(p.name)}</div>
        <div class="round-score-fields" style="margin-bottom:10px">
          <label class="f">Brutto-Schläge gesamt<input type="number" inputmode="numeric" min="0" data-i="${i}" data-k="brutto" value="${esc(p.brutto)}"></label>
          ${f.mode==='netto'||f.courseId?`<label class="f">Spielvorgabe<input type="number" inputmode="decimal" data-i="${i}" data-k="vorgabe" value="${esc(p.vorgabe)}" ${f.courseId&&!p.manualHandicap?'readonly':''} placeholder="${f.courseId?'–':'0'}"></label>`:''}
          ${f.mode==='netto'||f.courseId?`<label class="f">Netto-Score<input readonly aria-label="Netto-Score ${esc(p.name)}" data-net-score="${i}" value="${esc(entryNetScore(p))}" tabindex="-1"></label>`:''}
          ${f.tripId?`<label class="f">Reise-HCPI<input readonly value="${esc(p.hcpi)}"></label>`:f.courseId?`<label class="f">HCPI<input inputmode="decimal" data-hcpi-i="${i}" value="${p.hcpi==null?'':esc(String(p.hcpi).replace('.',','))}" placeholder="–"></label><label class="course-check"><input type="checkbox" data-manual-i="${i}" ${p.manualHandicap?'checked':''}> Manuelle Vorgabe</label><span class="muted" data-calculated-i="${i}">Berechnet: ${p.calculatedHandicap??'–'}</span>${!f._edit?`<button type="button" class="btn small ghost hcp-current-save" data-current-hcp="${i}">Als aktuellen HCPI speichern</button>`:''}`:''}
        </div>
        <div class="grid">${CONFIG.EXTRAS.map(x => `<div class="counter ${x.pts > 0 ? 'bonus' : 'malus'}">${esc(x.label)} (${signed(x.pts)})
          <div class="ctl"><button data-i="${i}" data-k="${x.key}" data-d="-1">−</button><span id="c_${i}_${x.key}">${num(p[x.key])}</span><button data-i="${i}" data-k="${x.key}" data-d="1">+</button></div></div>`).join('')}</div>
      </div>`;
    });
    h += `</div>`;
    if (n >= 3) {
      h += `<div class="card"><h2>Nearest/Longest</h2>${f.specials.map((s, i) => `<div class="entry-special-row">
        <div class="entry-special-name" id="special_name_${i}">${esc(s.name)}</div>
        <label class="f">Gewinner<select aria-labelledby="special_name_${i}" data-sp="${i}" data-spk="winner"><option value="">– keiner –</option>${sel.map(nm => `<option ${s.winner === nm ? 'selected' : ''}>${esc(nm)}</option>`).join('')}</select></label></div>`).join('')}</div>`;
    }
    h += `<div class="card"><h2>Vorschau</h2><div id="entry_playoff"></div><div id="preview"></div>
      <div class="row" style="margin-top:14px"><button class="btn block" id="f_save">${f._edit ? 'Änderungen speichern' : 'Spieltag speichern'}</button>
      ${f._edit||f.tripId ? '<button class="btn ghost block" id="f_cancel">Abbrechen</button>' : ''}</div><div id="f_msg"></div></div>`;
  }
  return h;
}

function previewHtml() {
  const f = state.form;
  if(f.courseId&&f.mode==='netto'&&f.players.some(p=>String(p.vorgabe).trim()===''||p._invalidHcpi))return '<p class="muted">Bitte zunächst die Spielvorgaben vervollständigen.</p>';
  if (f.players.some(p => String(p.brutto).trim() === '')) return `<p class="muted">Bitte für alle Spieler die Brutto-Schläge eintragen.</p>`;
  const rows = computeDay(f).sort((a, b) => a.place - b.place);
  return `<div class="scroll"><table><thead><tr><th>Pl.</th><th class="l">Spieler</th><th>Summe</th><th>${f.mode === 'netto' ? 'Netto' : 'Brutto'}</th><th>Platzierung</th>${f.players.length >= 3 ? '<th>Nearest/Longest</th>' : ''}<th>Bonus/Malus</th></tr></thead><tbody>
    ${rows.map(r => `<tr><td><span class="rank r${r.place}">${r.place}</span></td><td class="l"><b>${esc(r.name)}</b></td><td class="total">${fmt(r.total)}</td><td>${fmt(r.net)}</td><td>${fmt(r.placePts)}</td>${f.players.length >= 3 ? `<td>${fmt(r.specialPts)}</td>` : ''}<td class="${r.bonus + r.malus >= 0 ? 'pos' : 'neg'}">${signed(r.bonus + r.malus)}</td></tr>`).join('')}
    </tbody></table></div>`;
}

function bindEntry() {
  const f = state.form;
  const upd = () => {
    const candidates=remotePlayoffEnabled?playoffCandidates(f):[];
    if(!candidates.includes(f.playoffWinner))f.playoffWinner='';
    const box=$('#entry_playoff');
    if(box){
      box.innerHTML=candidates.length?`<div class="pcard playoff-box"><b>Stechen um den Tagessieg</b><p class="muted">Wer hat das Stechen gewonnen?</p><div class="chips">${candidates.map(n=>`<button type="button" class="chip ${f.playoffWinner===n?'on':''}" aria-pressed="${f.playoffWinner===n}" data-entry-playoff="${esc(n)}">${esc(n)}</button>`).join('')}</div>${f.playoffWinner?'':'<p class="muted">Bitte vor dem Speichern einen Stechgewinner auswählen.</p>'}</div>`:'';
      box.querySelectorAll('[data-entry-playoff]').forEach(b=>b.onclick=()=>{f.playoffWinner=b.dataset.entryPlayoff;upd();});
    }
    document.querySelectorAll('[data-net-score]').forEach(el=>{el.value=entryNetScore(f.players[Number(el.dataset.netScore)]);}); const pv = $('#preview'); if (pv) pv.innerHTML = previewHtml(); };
  $('#f_date').oninput = e => f.date = e.target.value;
  if($('#f_course'))$('#f_course').oninput = e => f.course = e.target.value;
  const chooseCourse = id=>{
   if(f._edit&&f.courseId&&!id){alert('Ein gespeicherter Platz kann nicht durch Freitext ersetzt werden.');render();return;}
   f.playoffWinner='';f.courseId=id||null;
   const c=selectedCourse(f);if(c)f.course=c.name+' · '+c.variant;else{f.course='';f.players.forEach(p=>{if(!p.manualHandicap)p.vorgabe='';});}
   f.players.forEach(p=>{if(typeof p.manualHandicap!=='boolean')p.manualHandicap=false;});refreshHandicaps(f);render();
  };
  if($('#f_course_select'))$('#f_course_select').onchange=e=>chooseCourse(e.target.value==='__free__'?null:e.target.value);
  document.querySelectorAll('[data-course-favorite]').forEach(btn=>btn.onclick=()=>chooseCourse(btn.dataset.courseFavorite));
  document.querySelectorAll('[data-hcpi-i]').forEach(el=>el.oninput=()=>{
   const i=Number(el.dataset.hcpiI),p=f.players[i],raw=el.value.trim().replace(',','.').replace('−','-');
   p.hcpi=raw===''?null:/^[+-]?\d+(\.\d)?$/.test(raw)&&Math.abs(Number(raw))<=54?Number(raw):null;
   p._invalidHcpi=raw!==''&&p.hcpi===null;f.playoffWinner='';
   refreshHandicaps(f);const v=document.querySelector('input[data-i="'+i+'"][data-k="vorgabe"]');if(v&&!p.manualHandicap)v.value=p.vorgabe;const calc=document.querySelector('[data-calculated-i="'+i+'"]');if(calc)calc.textContent='Berechnet: '+(p.calculatedHandicap??'–');upd();
  });
  document.querySelectorAll('[data-current-hcp]').forEach(btn=>btn.onclick=async()=>{
    if(state.mutating||state.fetching||remoteRevision===null)return;
    const p=f.players[Number(btn.dataset.currentHcp)];
    if(!p||p._invalidHcpi||typeof p.hcpi!=='number'){alert('Bitte zunächst einen gültigen HCPI eingeben.');return;}
    const revision=remoteRevision;state.mutating=true;remoteRevision=null;
    document.querySelectorAll('#app input,#app select,#app button').forEach(el=>el.disabled=true);
    try{
      const result=await requestApi({action:'updateHandicap',playerId:playerId(p.name),hcpi:p.hcpi,expectedRevision:revision});
      if(!Number.isSafeInteger(result.revision))throw Error('Antwort ungültig.');
      state.mutating=false;await load();alert(result.warning||'Aktueller HCPI gespeichert. Deine Spieltagseingaben bleiben erhalten.');
    }catch(e){state.mutating=false;state.error='HCPI-Änderung nicht bestätigt: '+e.message+'. Bitte aktualisieren.';render();}
  });
  document.querySelectorAll('[data-manual-i]').forEach(el=>el.onchange=()=>{f.playoffWinner='';f.players[Number(el.dataset.manualI)].manualHandicap=el.checked;refreshHandicaps(f);render();});
  document.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { f.playoffWinner='';f.mode = b.dataset.mode; render(); });
  document.querySelectorAll('[data-player]').forEach(b => b.onclick = () => {
    f.playoffWinner='';const nm = b.dataset.player;
    if (f.players.some(p => p.name === nm)) {
      f.players = f.players.filter(p => p.name !== nm);
      f.specials.forEach(s => { if (s.winner === nm) s.winner = ''; });
    } else if (f.players.length < 4) {
      const p=blankPlayer(nm);if(f.tripId){const saved=remoteTrips.find(t=>t.id===f.tripId)?.players.find(x=>x.name===nm);if(!saved)return;p.hcpi=saved.hcpi;}f.players.push(p);refreshHandicaps(f);
      // viewEntry applies the same handicap order to selection and results.
    }
    render();
  });
  document.querySelectorAll('input[data-i]').forEach(inp => inp.oninput = () => { f.playoffWinner='';f.players[+inp.dataset.i][inp.dataset.k] = inp.value; upd(); });
  document.querySelectorAll('button[data-d]').forEach(b => b.onclick = () => {
    const p = f.players[+b.dataset.i], k = b.dataset.k;
    p[k] = Math.max(0, num(p[k]) + +b.dataset.d);
    $(`#c_${b.dataset.i}_${k}`).textContent = p[k]; upd();
  });
  document.querySelectorAll('select[data-sp][data-spk="winner"]').forEach(el => el.onchange = () => { f.specials[+el.dataset.sp].winner = el.value; upd(); });
  const cancel = $('#f_cancel'); if (cancel) cancel.onclick = () => { state.form = null; setView(f.tripId?'travel':'days'); };
  const save = $('#f_save');
  if (save) save.onclick = async () => {
    const msg = $('#f_msg');
    if (!f.date) { msg.innerHTML = `<div class="banner err" style="margin-top:10px">Bitte ein Datum wählen.</div>`; return; }
    if (f.players.some(p => String(p.brutto).trim() === '' || !Number.isInteger(Number(p.brutto)) || Number(p.brutto) < 1 || Number(p.brutto) > 500)) { msg.innerHTML = `<div class="banner err" style="margin-top:10px">Bitte für alle Spieler gültige Brutto-Schläge eintragen.</div>`; return; }
    if(f.courseId&&f.players.some(p=>p._invalidHcpi||(p.manualHandicap&&(String(p.vorgabe).trim()===''||!Number.isInteger(Number(p.vorgabe))))||(!p.manualHandicap&&p.hcpi==null&&f.mode==='netto'))){msg.textContent='Bitte gültigen HCPI oder eine manuelle ganzzahlige Spielvorgabe für alle Spieler eintragen.';return;}
    if(remotePlayoffEnabled&&f.mode==='netto'&&f.players.some(p=>String(p.vorgabe).trim()===''||!Number.isFinite(Number(p.vorgabe)))){msg.textContent='Bitte alle Spielvorgaben eintragen.';return;}
    if(remotePlayoffEnabled&&playoffCandidates(f).length&&!playoffCandidates(f).includes(f.playoffWinner)){msg.textContent='Bitte den Gewinner des Stechens auswählen.';return;}
    const day = JSON.parse(JSON.stringify(f));
    delete day._edit;
    if (day.players.length < 3) day.specials = [];
    day.createdAt = day.createdAt || new Date().toISOString();
    if(state.mutating || state.fetching) return;
    state.mutating=true;
    document.querySelectorAll('#app input,#app select,#app button').forEach(el=>el.disabled=true); save.textContent = 'Speichere …';
    try {
      await store.save(day);
      state.mutating=false;
      state.form = null;
      state.season = day.date.slice(0, 4);
      setView(day.tripId?'travel':'days');
      await load();
    } catch (e) {
      state.mutating=false;
      if(remoteRevision===null){state.error='Speichern nicht bestätigt: '+e.message+'. Bitte aktualisieren und Spieltag prüfen.';render();return;}
      document.querySelectorAll('#app input,#app select,#app button').forEach(el=>el.disabled=false); save.textContent = 'Erneut versuchen';
      msg.innerHTML = `<div class="banner err" style="margin-top:10px">Speichern nicht bestätigt: ${esc(e.message)}. Bitte aktualisieren und den Spieltag prüfen, bevor du erneut speicherst.</div>`;
    }
  };
  upd();
}

/* ===================================================================
   Ansicht: Statistik
   =================================================================== */
function viewHighlights(){
  const rows=highlights(state.season), keys=['birdie','eagle','ass'];
  const labels={birdie:'Birdie',eagle:'Eagle',ass:'Hole-in-One'};
  const values=keys.map(k=>birdieBallPoints(k));
  const summary='<div class="card"><h2>Birdie-Bälle '+esc(state.season)+'</h2><table class="birdie-summary"><thead><tr><th class="l">Spieler</th><th>Gesamt</th><th>Birdies</th><th>Eagles</th><th><abbr title="Hole-in-One">HIO</abbr></th></tr></thead><tbody>'+rows.map(r=>'<tr><td class="l"><b>'+esc(r.name)+'</b></td><td class="total">'+fmt(r.total)+'</td>'+keys.map(k=>'<td>'+ (r.counts[k]||'–')+'</td>').join('')+'</tr>').join('')+'</tbody></table><p class="legend">Birdie: '+fmt(values[0])+' Pkt. · Eagle: '+fmt(values[1])+' Pkt. · HIO: '+fmt(values[2])+' Pkt. Alle Erfolge zählen. Punktwerte wie in der Gesamtwertung. Nur Birdie, Eagle und Hole-in-One zählen.</p><div class="dinner-note"><strong>Birdie-Bälle &amp; Weihnachtsfeier</strong><p>Die Dritt- und Viertplatzierten schenken den beiden Erstplatzierten im Rahmen der gemeinsamen Weihnachtsfeier jeweils eine Packung neuer Golfbälle. Die Gewinner dürfen die Golfbälle frei wählen. Die Auswahl ist vorab mit ihnen abzustimmen.</p><p>Bei Punktgleichheit erhält der Spieler mit weniger absolvierten Runden den besseren Platz. Bei gleicher Rundenzahl entscheidet das höhere Handicap.</p></div></div>';
  const details='<div class="card"><h2>Einzelerfolge</h2>'+rows.map(r=>{
    const events=keys.flatMap(k=>r.events[k].map(e=>({...e,key:k}))).sort((a,b)=>b.date.localeCompare(a.date));
    const counts=keys.filter(k=>r.counts[k]).map(k=>r.counts[k]+'× '+labels[k]).join(' · ');
    return '<details class="birdie-player"><summary><span class="birdie-name"><b>'+esc(r.name)+'</b><span class="cell-sub">'+esc(counts||'Noch keine Erfolge')+'</span></span><strong class="birdie-total">'+fmt(r.total)+' Pkt.</strong></summary><div class="birdie-events">'+(events.length?events.map(e=>'<div class="birdie-event"><span class="birdie-event-icon" aria-hidden="true">⚑</span><div class="birdie-event-text"><b>'+e.count+'× '+labels[e.key]+'</b><span class="cell-sub">'+esc(fmtDate(e.date))+' · '+esc(e.course||'Platz nicht angegeben')+'</span></div><strong class="birdie-total">'+signed(e.points)+'</strong></div>').join(''):'<p class="muted">Noch keine Einzelerfolge in dieser Saison.</p>')+'</div></details>';
  }).join('')+'</div>';
  return summary+details;
}
function compareCurrentHandicap(a,b){
  const handicap=name=>{const h=remotePlayers.find(p=>p.name===name)?.hcpi;return typeof h==='number'&&Number.isFinite(h)?h:Infinity;};
  const x=handicap(a),y=handicap(b);return x===y?a.localeCompare(b,'de'):x<y?-1:1;
}
function viewStats() {
  const st = standings(state.season).filter(s => s.games > 0).sort((a,b)=>compareCurrentHandicap(a.name,b.name));
  if (!st.length) return `<div class="card empty">Noch keine Daten für ${esc(state.season)}.</div>`;
  const avg = a => a.length ? fmt(a.reduce((s, x) => s + x, 0) / a.length) : '–';
  const rows = [
    ['Spiele', s => s.games],
    ['Siege', s => s.wins],
    ['Nearest/Longest gewonnen', s => s.specials],
    ['Ø Brutto-Schläge', s => avg(s.brutto)],
    ['Bestes Brutto', s => s.brutto.length ? Math.min(...s.brutto) : '–'],
    ...CONFIG.EXTRAS.map(x => [x.label, s => s.stats[x.key] || 0, x.pts > 0 ? 'pos' : 'neg']),
    ['Bonuspunkte', s => signed(s.bonus), 'pos'],
    ['Maluspunkte', s => signed(s.malus), 'neg'],
    ['Ø Punkte pro Spiel (alles)', s => fmt((s.list.reduce((t, x) => t + x.pts, 0) + s.always) / s.games)]
  ];
  const groups=[['Spiel & Ergebnisse',rows.slice(0,5)],['Bonus & Malus',rows.slice(5,5+CONFIG.EXTRAS.length)],['Punkte',rows.slice(5+CONFIG.EXTRAS.length)]];
  return `<div class="card stats-card"><h2>Statistik ${esc(state.season)}</h2><p class="muted stats-note">Spieler nach aktuellem HCPI sortiert</p><div class="scroll"><table class="stats-table"><thead><tr><th scope="col" class="l">Statistik</th>${st.map(s=>{const h=remotePlayers.find(p=>p.name===s.name)?.hcpi;return `<th scope="col">${esc(s.name)}<span class="stats-hcpi">HCPI ${h==null?'–':esc(String(h).replace('.',','))}</span></th>`;}).join('')}</tr></thead>
  ${groups.map(([label,items])=>`<tbody><tr class="stats-section"><th scope="rowgroup" colspan="${st.length+1}">${label}</th></tr>${items.map(([l,f,c])=>`<tr class="stats-data"><th scope="row" class="l">${esc(l)}</th>${st.map(s=>`<td class="${c||''}">${f(s)}</td>`).join('')}</tr>`).join('')}</tbody>`).join('')}
  </table></div></div>`;
}

/* ===================================================================
   Ansicht: Regeln & Einstellungen
   =================================================================== */

function viewCourseHandicapAdmin(){
 if(remoteSchemaVersion<2||!remoteCourses.length)return '';
 const editable=remoteRevision!==null&&!state.loading;
 const favorites=HOME_FAVORITES.map(([id,label])=>({label,course:remoteCourses.find(c=>c.id===id&&regularCourse(c))}));
 return `<div class="card"><h2>Aktuelle Handicaps</h2><p class="muted">Jeder kann seinen HCPI aktualisieren. Frühere Spieltage bleiben unverändert.</p><div class="hcp-vorgaben-heading">Spielvorgaben · VGR</div>
 ${remotePlayers.filter(p=>p.active).sort((a,b)=>compareCurrentHandicap(a.name,b.name)).map(p=>`<div class="hcp-overview-player"><div class="hcp-edit-row"><b>${esc(p.name)}</b><label class="hcp-current-field"><span>HCPI</span><input aria-label="HCPI ${esc(p.name)}" data-hcp-input="${esc(p.id)}" inputmode="decimal" placeholder="–" value="${p.hcpi==null?'':esc(String(p.hcpi).replace('.',','))}" ${editable?'':'disabled'}></label><button class="btn small ghost" data-hcp-save="${esc(p.id)}" ${editable?'':'disabled'}>Speichern</button></div><div class="hcp-vorgaben" aria-label="Spielvorgaben ${esc(p.name)}">${favorites.map(({label,course})=>{const v=coursePlayingHandicap(p.hcpi,course);return `<div class="hcp-vorgabe"><span>${esc(label)}</span><strong>${v===null?'–':esc(v)}</strong></div>`;}).join('')}</div></div>`).join('')}</div>`;
}
function bindCourseHandicapAdmin(){
 const mutate=async body=>{
   if(state.mutating||state.fetching||remoteRevision===null)return;
   const revision=remoteRevision;state.mutating=true;remoteRevision=null;
   document.querySelectorAll('#app button,#app input,#app select').forEach(e=>e.disabled=true);
   try{const result=await requestApi({...body,expectedRevision:revision});if(!Number.isSafeInteger(result.revision))throw Error('Antwort ungültig.');state.form=null;state.mutating=false;await load();alert(result.warning||'Gespeichert.');}
   catch(e){state.mutating=false;state.error='Änderung nicht bestätigt: '+e.message+'. Bitte aktualisieren.';render();}
 };
 document.querySelectorAll('[data-hcp-save]').forEach(btn=>btn.onclick=()=>{
   const id=btn.dataset.hcpSave,el=[...document.querySelectorAll('[data-hcp-input]')].find(x=>x.dataset.hcpInput===id);
   if(!el)return;
   const raw=el.value.trim().replace(',','.').replace('−','-'),hcpi=raw===''?null:Number(raw);
   if(hcpi!==null&&(!/^[+-]?\d+(\.\d)?$/.test(raw)||!Number.isFinite(hcpi)||Math.abs(hcpi)>54)){alert('Bitte einen HCPI mit höchstens einer Nachkommastelle eingeben.');return;}
   mutate({action:'updateHandicap',playerId:id,hcpi});
 });
 const out=$('#course_draft'),save=$('#course_save'),pw=$('#course_pw');
 if(!out||!save||!pw)return;
 let draft=remoteCourses.map(p=>({...p})),home=remoteDefaultCourseId,opened=null;
 const referenced=id=>state.days.some(d=>d.courseId===id)||remoteTrips.some(t=>t.rounds.some(r=>r.courseId===id));
 const canDelete=p=>p.id!==remoteDefaultCourseId&&p.id!==home&&!referenced(p.id);

 const draw=()=>{
   const active=p=>remoteCourseFlagsEnabled?p.regular||p.travel:p.active;
   const groups=[['Reguläre Plätze',p=>active(p)&&p.regular],['Reiseplätze',p=>active(p)&&!p.regular],['Archivierte Plätze',p=>!active(p)]];
   out.innerHTML=groups.map(([title,filter])=>{const items=draft.map((p,i)=>({p,i})).filter(({p})=>filter(p));return items.length?`<h3 class="course-group-title">${title} · ${items.length}</h3>`+items.map(({p,i})=>`<details class="course-editor-card" data-course-panel="${i}" ${opened===p.id?'open':''}><summary><span><b>${esc(p.name||'Neuer Golfplatz')}</b><small>${esc(p.variant)} · Par ${esc(p.par)} · CR ${esc(p.cr)} · Slope ${esc(p.slope)}</small></span><span class="course-editor-tags">${p.id===home?'Standard':p.regular&&p.travel?'Regulär + Reise':active(p)?'':'Archiv'}</span></summary><div class="course-editor-fields"><label class="f">Golfanlage<input data-course-i="${i}" data-course-k="name" value="${esc(p.name)}" maxlength="120"></label><label class="f">Variante / Abschlag<input data-course-i="${i}" data-course-k="variant" value="${esc(p.variant)}" maxlength="80"></label><div class="course-rating-grid">${[['holes','Lochzahl'],['par','Par'],['cr','CR'],['slope','Slope']].map(([k,l])=>`<label class="f">${l}<input inputmode="decimal" data-course-i="${i}" data-course-k="${k}" value="${esc(p[k])}"></label>`).join('')}</div>${remoteCourseFlagsEnabled?`<label class="course-check"><input type="checkbox" data-course-i="${i}" data-course-k="regular" ${p.regular?'checked':''}> Reguläre Spieltage</label><label class="course-check"><input type="checkbox" data-course-i="${i}" data-course-k="travel" ${p.travel?'checked':''}> Für Reiseplanung verfügbar (18 Loch)</label>`:`<label class="course-check"><input type="checkbox" data-course-i="${i}" data-course-k="active" ${p.active?'checked':''}> Aktiv</label>`}<label class="course-check"><input type="radio" name="course_home" data-course-home="${i}" ${p.id===home?'checked':''}> Standardplatz</label><div class="course-editor-actions"><button type="button" class="btn small ghost" data-course-close="${i}">Fertig</button><button type="button" class="btn small ghost course-remove" data-course-remove="${i}" ${p.id===home?'disabled':''}>${remoteCourses.some(c=>c.id===p.id)?'Archivieren':'Entwurf löschen'}</button>${remoteCourses.some(c=>c.id===p.id)&&canDelete(p)?`<button type="button" class="btn small ghost course-remove" data-course-delete="${i}">Endgültig löschen</button>`:''}</div>${remoteCourses.some(c=>c.id===p.id)&&!canDelete(p)?'<p class="muted">Standardplatz oder bereits zugeordnet: endgültiges Löschen gesperrt.</p>':''}</div></details>`).join(''):'';}).join('')+'<button type="button" class="btn ghost" id="course_add">+ Golfplatz hinzufügen</button>';
   out.querySelectorAll('[data-course-k]').forEach(el=>el.oninput=()=>{const p=draft[Number(el.dataset.courseI)],k=el.dataset.courseK;p[k]=['active','regular','travel'].includes(k)?el.checked:['holes','par','cr','slope'].includes(k)?(el.value.trim()===''?NaN:Number(el.value.replace(',','.'))):el.value;});
   out.querySelectorAll('[data-course-home]').forEach(el=>el.onchange=()=>{home=draft[Number(el.dataset.courseHome)].id;opened=home;draw();});
   out.querySelectorAll('[data-course-close]').forEach(el=>el.onclick=()=>{opened=null;draw();});
   out.querySelectorAll('[data-course-remove]').forEach(el=>el.onclick=()=>{const i=Number(el.dataset.courseRemove),p=draft[i];if(p.id===home)return;if(remoteCourses.some(c=>c.id===p.id)){if(!confirm('Golfplatz archivieren? Frühere Ergebnisse bleiben erhalten.'))return;p.regular=false;p.travel=false;p.active=false;}else draft.splice(i,1);opened=null;draw();});
   out.querySelectorAll('[data-course-delete]').forEach(el=>el.onclick=()=>{const i=Number(el.dataset.courseDelete),p=draft[i];if(!p||!canDelete(p))return;if(!confirm(p.name+' · '+p.variant+' endgültig löschen? Die Löschung erfolgt erst beim Speichern mit Admin-Passwort.'))return;draft.splice(i,1);opened=null;draw();});
   $('#course_add').onclick=()=>{if(draft.length>=200)return;const p={id:newId(),name:'',variant:'1–18',holes:18,par:72,cr:'',slope:'',active:true,regular:true,travel:false};draft.push(p);opened=p.id;draw();};
 };
 draw();
 save.onclick=()=>{
   const password=pw.value;pw.value='';
   if(!password){alert('Bitte Admin-Passwort eingeben.');return;}
   if(draft.some(p=>!p.name.trim()||!p.variant.trim()||![9,18].includes(p.holes)||!Number.isInteger(p.par)||!Number.isFinite(p.cr)||!Number.isInteger(p.slope)||p.slope<55||p.slope>155)||(remoteCourseFlagsEnabled&&draft.some(p=>p.travel&&p.holes!==18))||!draft.some(p=>p.id===home&&(remoteCourseFlagsEnabled?p.regular:p.active))){alert('Bitte gültige Platzdaten und einen aktiven Standardplatz angeben.');return;}
   if(!confirm('Golfplatzdaten für alle Nutzer aktualisieren?'))return;
   mutate({action:'updateCourses',courses:draft,defaultCourseId:home,deleteCourseIds:remoteCourses.filter(c=>!draft.some(p=>p.id===c.id)).map(c=>c.id),adminPassword:password});
 };
}

function viewTestLab(){
 return `<details class="card"><summary style="cursor:pointer;font-size:0.9rem;font-weight:600">EGE-Testlabor</summary><p class="muted" style="margin-top:12px">Nur Simulation · keine Speicherung · unabhängig von der Saison. Verwendet die vereinbarten neuen Platzierungs- und Sonderpunkte.</p>
 <label class="f">Teilnehmer<select id="lab_count"><option>2</option><option>3</option><option selected>4</option></select></label>
 <label class="f">Spielform<select id="lab_mode"><option value="netto">Netto</option><option value="brutto">Brutto</option></select></label>
 <div id="lab_players"></div><div id="lab_result" aria-live="polite"></div></details>`;
}
function bindTestLab(){
 const count=$('#lab_count'),mode=$('#lab_mode'),players=$('#lab_players'),out=$('#lab_result');
 if(!count||!mode||!players||!out)return;
 const rules={...CONFIG,PLACE_POINTS:{2:[3,0],3:[4,2,0],4:[6,4,2,0]},SPECIAL_POINTS:{2:0,3:1,4:2}};
 let winner='', values=Array.from({length:4},(_,i)=>({name:CONFIG.PLAYERS[i]||'Spieler '+(i+1),brutto:[80,84,86,90][i],vorgabe:[8,12,11,12][i]}));
 const day=()=>({mode:mode.value,players:values.slice(0,Number(count.value)),playoffWinner:winner});
 function result(){
  const d=day();if(d.players.some(p=>String(p.brutto).trim()===''||!Number.isInteger(Number(p.brutto))||Number(p.brutto)<1||Number(p.brutto)>500||(d.mode==='netto'&&(String(p.vorgabe).trim()===''||!Number.isFinite(Number(p.vorgabe)))))){winner='';out.textContent='Bitte alle Schlagzahlen und Vorgaben gültig eingeben.';return;}
  const candidates=playoffCandidates(d);if(!candidates.includes(winner))winner='';
  d.playoffWinner=winner;
  const rows=computeDay(d,rules).sort((a,b)=>a.place-b.place);
  out.innerHTML=(candidates.length?`<div class="pcard"><b>Stechen um den Tagessieg</b><p class="muted">Wer hat das Stechen gewonnen?</p><div class="chips">${candidates.map(n=>`<button type="button" class="chip ${winner===n?'on':''}" aria-pressed="${winner===n}" data-lab-winner="${esc(n)}">${esc(n)}</button>`).join('')}</div></div>`:'')+(candidates.length&&!winner?'<p class="muted">Vorläufige Punkteteilung – Stechgewinner auswählen.</p>':'')+`<div class="scroll"><table><thead><tr><th>Pl.</th><th class="l">Spieler</th><th>${d.mode==='netto'?'Netto':'Brutto'}</th><th>Punkte</th></tr></thead><tbody>${rows.map(r=>`<tr><td>${r.place}</td><td class="l">${esc(r.name)}${r.playoffWon?' · Stechen gewonnen':''}</td><td>${fmt(r.net)}</td><td><b>${fmt(r.placePts)}</b></td></tr>`).join('')}</tbody></table></div>`;
  out.querySelectorAll('[data-lab-winner]').forEach(b=>b.onclick=()=>{winner=b.dataset.labWinner;result();});
 }
 function draw(){
  players.innerHTML=values.slice(0,Number(count.value)).map((p,i)=>`<div class="pcard"><b>${esc(p.name)}</b><div class="round-score-fields"><label class="f">Brutto<input type="number" min="1" max="500" inputmode="numeric" data-lab-i="${i}" data-lab-k="brutto" value="${esc(p.brutto)}"></label>${mode.value==='netto'?`<label class="f">Spielvorgabe<input type="number" inputmode="decimal" data-lab-i="${i}" data-lab-k="vorgabe" value="${esc(p.vorgabe)}"></label>`:''}</div></div>`).join('');
  players.querySelectorAll('[data-lab-i]').forEach(el=>el.oninput=()=>{values[Number(el.dataset.labI)][el.dataset.labK]=el.value;winner='';result();});result();
 }
 count.onchange=mode.onchange=()=>{winner='';draw();};draw();
}
function viewSettings() {
  const sizes = Object.keys(CONFIG.PLACE_POINTS).map(Number).filter(n=>n<=4);
  return `${viewCourseHandicapAdmin()}<div class="card"><h2>Regeln</h2><div class="scroll"><table class="rules"><thead><tr><th>Spieler</th>${[1,2,3,4].map(i => `<th>${i}.</th>`).join('')}<th>Nearest/Longest</th></tr></thead><tbody>
    ${sizes.map(n => `<tr><td><b>${n}er</b></td>${[0,1,2,3].map(i => `<td>${CONFIG.PLACE_POINTS[n][i] ?? '–'}</td>`).join('')}<td>${CONFIG.SPECIAL_POINTS[n] ? 'je ' + CONFIG.SPECIAL_POINTS[n] : 'keine'}</td></tr>`).join('')}
    </tbody></table></div>
    <div class="scroll" style="margin-top:12px"><table class="extra-rules"><tbody>${CONFIG.EXTRAS.map(x => `<tr><td class="l">${esc(x.label)}${x.key==='ass'?' <small class="muted rule-aside">(Albatross wird gleich gewertet)</small>':''}${x.key==='strafe'?'<div class="rule-aside muted">Mehr als 3 Minuten zu spät<br>Keinen Birdie-Schnaps dabei, aber Birdie gespielt<br>Absichtliches Schlägerwerfen<br>Absichtliche Beschädigung am Platz</div>':''}</td><td class="${x.pts>0?'pos':'neg'}"><b>${signed(x.pts)}</b></td></tr>`).join('')}</tbody></table></div>
    <ul class="muted" style="padding-left:18px;margin:12px 0 0">
      <li>Weniger Schläge = besserer Platz. Bei Netto wird die Spielvorgabe vom Brutto abgezogen.</li>
      <li>${remotePlayoffEnabled?'Gleichstand um den Tagessieg: Stechen entscheidet den ersten Platz; übrige schlaggleiche Spieler teilen die verbleibenden Platzierungspunkte. Andere Gleichstände teilen die belegten Platzpunkte.':'Gleichstand: Die Spieler teilen sich die Punkte der belegten Plätze. Stechregel folgt nach Aktivierung.'}</li>
      <li>Es zählen die besten ${CONFIG.BEST_N} Spieltage${CONFIG.SPECIALS_ALWAYS_COUNT ? '' : ' (Platzierung + Nearest/Longest)'}.</li>
      <li>Bonus und Malus zählen immer, auch an gestrichenen Spieltagen.</li>
    </ul></div>

  `;
}
function viewAdmin(){
 if(remoteRevision===null||state.loading)return '<div class="card">Administration benötigt eine aktuelle Verbindung.</div>';
 return `<div class="card"><h2>Administration</h2><p class="muted">Saison ${esc(state.season)} · Änderungen werden mit Admin-Passwort bestätigt.</p><button class="btn small ghost" data-close-admin>Zurück zur App</button></div>
 ${travelCourseAdminHtml()}
 ${remoteTravelEnabled?travelAdminHtml():''}
 ${viewTestLab()}
  <div class="card"><h2>Gemeinsamer Speicher</h2>
    <p class="muted">Die Spieltage werden gemeinsam in unserer Google-Datenbank gespeichert. Regelverwaltung folgt separat.</p>
    <p class="muted">App-Version ${APP_VERSION} · Datenbankrevision ${remoteRevision??snapshotInfo?.revision??'–'} · Letzte Anfrage: ${lastLoadMs===null?'–':lastLoadMs+' ms'}</p>
  </div>
  ${remoteRevision===null||state.loading?'':`<div class="card"><h2>Administration · Datensicherungen</h2>
  <p class="muted">Nur mit Admin-Passwort. Das Passwort wird nicht gespeichert. Eine Wiederherstellung ersetzt den gesamten fachlichen Datenbestand, nicht nur die ausgewählte Saison.</p>
  <label class="f">Admin-Passwort<input type="password" id="admin_pw" autocomplete="off" maxlength="256"></label>
  <button class="btn" id="admin_list">Sicherungen anzeigen</button>
  <div id="admin_result" role="status"></div>
  </div><div class="card"><h2>Administration · Spieler</h2>
  <p class="muted">Spieler können umbenannt, hinzugefügt oder deaktiviert werden. Frühere Ergebnisse bleiben ihrer festen Spieler-ID zugeordnet. Namensänderungen erscheinen auch in früheren Wertungen.</p>
  <label class="f">Admin-Passwort<input type="password" id="players_pw" autocomplete="off" maxlength="256"></label>
  <button class="btn" id="players_open">Spieler verwalten</button>
  <div id="players_result" role="status"></div></div>`}`;
}

function bindPlayerAdmin(){
  const pw=$('#players_pw'),open=$('#players_open'),out=$('#players_result');
  if(!pw||!open||!out)return;
  let draft=[],base=null;
  function draw(){
    out.innerHTML='<div style="margin-top:12px">'+draft.map((p,i)=>'<div style="margin-bottom:12px"><label class="f">Spieler '+(i+1)+'<input data-player-name="'+i+'" maxlength="80" value="'+esc(p.name)+'"></label><label><input type="checkbox" data-player-active="'+i+'" '+(p.active?'checked':'')+'> Aktiv</label></div>').join('')+'<button class="btn ghost" id="players_add">Spieler hinzufügen</button> <button class="btn" id="players_save">Änderungen speichern</button><p class="muted">Mindestens zwei Spieler müssen aktiv bleiben. Zum Speichern Passwort erneut eingeben.</p></div>';
    out.querySelectorAll('[data-player-name]').forEach(el=>el.oninput=()=>{draft[Number(el.dataset.playerName)].name=el.value;});
    out.querySelectorAll('[data-player-active]').forEach(el=>el.onchange=()=>{draft[Number(el.dataset.playerActive)].active=el.checked;});
    $('#players_add').onclick=()=>{if(state.mutating||draft.length>=50)return;draft.push({id:newId(),name:'',active:true});draw();};
    $('#players_save').onclick=async()=>{
      if(state.mutating||state.fetching||remoteRevision===null||remoteRevision!==base)return;
      const players=draft.map(p=>({...p,name:p.name.trim()}));
      if(players.some(p=>!p.name||p.name.length>80||/^[=+@-]/.test(p.name))||new Set(players.map(p=>p.name.toLowerCase())).size!==players.length||players.filter(p=>p.active).length<2){alert('Bitte eindeutige gültige Namen und mindestens zwei aktive Spieler angeben.');return;}
      const password=pw.value;pw.value='';
      if(!password){alert('Bitte Admin-Passwort erneut eingeben.');return;}
      if(!confirm('Spielerliste für alle Nutzer aktualisieren?'))return;
      state.mutating=true;remoteRevision=null;out.textContent='Spieler werden gespeichert …';
      try{
        const result=await requestApi({action:'updatePlayers',adminPassword:password,expectedRevision:base,players});
        if(!Number.isSafeInteger(result.revision))throw Error('Antwort ungültig.');
        state.form=null;state.mutating=false;await load();
        alert(result.warning||'Spielerliste vom Server bestätigt.');
      }catch(e){state.mutating=false;state.error='Spieleränderung nicht bestätigt: '+e.message+'. Bitte aktualisieren.';render();}
    };
  }
  open.onclick=async()=>{
    if(state.mutating||state.fetching||remoteRevision===null)return;
    const password=pw.value;pw.value='';
    if(!password){out.textContent='Bitte Admin-Passwort eingeben.';return;}
    state.mutating=true;open.disabled=true;out.textContent='Zugriff wird geprüft …';
    try{
      const result=await requestApi({action:'listBackups',adminPassword:password});
      if(result.revision!==remoteRevision){out.textContent='Daten inzwischen geändert. Bitte aktualisieren.';return;}
      base=result.revision;draft=remotePlayers.map(p=>({...p})).sort((a,b)=>compareCurrentHandicap(a.name,b.name));draw();
    }catch(e){out.textContent='Zugriff nicht bestätigt: '+e.message;}
    finally{state.mutating=false;open.disabled=false;}
  };
}

function bindSettings() {
  bindTestLab();
  bindPlayerAdmin();
  bindCourseHandicapAdmin();
  const pw=$('#admin_pw'), list=$('#admin_list'), out=$('#admin_result');
  if(!pw||!list||!out)return;
  let listedRevision=null, allowed=[];
  const message=t=>{out.textContent=t;};
  list.onclick=async()=>{
    if(state.mutating||state.fetching||remoteRevision===null)return;
    const password=pw.value; pw.value='';
    if(!password){message('Bitte Admin-Passwort eingeben.');return;}
    state.mutating=true;list.disabled=true;message('Sicherungen werden geladen …');
    try {
      const result=await requestApi({action:'listBackups',adminPassword:password});
      if(!Array.isArray(result.backups)||!Number.isSafeInteger(result.revision))throw Error('Antwort ungültig.');
      listedRevision=result.revision;allowed=result.backups;
      if(listedRevision!==remoteRevision){message('Datenstand inzwischen geändert. Bitte aktualisieren.');return;}
      if(!allowed.length){message('Keine Sicherungen vorhanden.');return;}
      out.innerHTML='<p class="muted">Sicherungen: '+allowed.length+' · Datenstand '+listedRevision+'</p><label class="f">Sicherung auswählen<select id="admin_backup">'+allowed.map((b,i)=>'<option value="'+i+'">'+esc(b.name)+' · '+esc(new Date(b.createdAt).toLocaleString('de-DE'))+'</option>').join('')+'</select></label><p class="muted">Zur Wiederherstellung das Admin-Passwort erneut eingeben.</p><button class="btn danger" id="admin_restore">Ausgewählte Sicherung wiederherstellen</button>';
      $('#admin_restore').onclick=async()=>{
        if(state.mutating||state.fetching||remoteRevision===null||remoteRevision!==listedRevision)return;
        const b=allowed[Number($('#admin_backup').value)];
        if(!b)return;
        const password=pw.value;pw.value='';
        if(!password){alert('Bitte Admin-Passwort erneut eingeben.');return;}
        if(!confirm('Gesamten Datenbestand durch diese Sicherung ersetzen? '+b.name))return;
        if(prompt('Zur Bestätigung WIEDERHERSTELLEN eingeben')!=='WIEDERHERSTELLEN')return;
        state.mutating=true; remoteRevision=null;message('Wiederherstellung läuft …');
        try {
          const result=await requestApi({action:'restoreBackup',adminPassword:password,backupId:b.id,expectedRevision:listedRevision});
          if(!Number.isSafeInteger(result.revision))throw Error('Antwort ungültig.');
          try{localStorage.removeItem(SNAPSHOT_KEY);}catch{}
          snapshotInfo=null;state.days=[];state.form=null;state.mutating=false;
          await load();
          alert(result.warning||'Wiederherstellung vom Server bestätigt. Datenstand bitte kontrollieren.');
        } catch(e) {
          state.mutating=false;state.error='Wiederherstellung nicht bestätigt: '+e.message+'. Bitte aktualisieren und Daten prüfen.';render();
        }
      };
    } catch(e){message('Sicherungen konnten nicht geladen werden: '+e.message);}
    finally{state.mutating=false;list.disabled=false;}
  };
}
document.querySelector('#app').addEventListener('click', e => { if(e.target.closest('[data-open-admin]'))setView('admin'); if(e.target.closest('[data-close-admin]'))setView('standings'); if(e.target.closest('[data-open-entry]')&&!state.loading&&remoteRevision!==null) setView('entry'); if(e.target.closest('[data-reload]')) { if(state.mutating||state.fetching)return; if(state.view==='entry'&&state.form&&!confirm('Eingabe verwerfen und aktuellen Datenstand laden?'))return;state.form=null;setView('standings');load(); } });
state.days=readCachedSnapshot()||[];
load();
