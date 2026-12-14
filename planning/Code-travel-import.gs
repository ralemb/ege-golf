// EGE Golf backend v0.1.2 – konsistenter API-Lesezugriff, Testbereinigung.
const HEADERS = {
  Spieltage: 'id datum golfplatz modus sonderwertungen_json regelversion revision erstellt_utc geaendert_utc geloescht_utc',
  Ergebnisse: 'spieltag_id spieler_id brutto vorgabe birdie eagle ass lady vierputt strafe',
  Spieler: 'id anzeigename aktiv',
  Regeln: 'version schluessel wert_json',
  Einstellungen: 'schluessel wert',
  'Änderungsprotokoll': 'revision zeit_utc aktion spieltag_id backup_vorher backup_nachher status'
};
const EXTRAS = ['birdie','eagle','ass','lady','vierputt','strafe'];
function fail_(s) { throw new Error(s); }
function config_() {
  const p = PropertiesService.getScriptProperties();
  const c = {db:p.getProperty('SPREADSHEET_ID'), folder:p.getProperty('BACKUP_FOLDER_ID'), password:p.getProperty('ADMIN_PASSWORD')};
  if (!c.db || !c.folder || !c.password || c.password.length < 12) fail_('Konfiguration fehlt oder Admin-Passwort zu kurz (mindestens 12 Zeichen).');
  return c;
}
function json_(x) { return ContentService.createTextOutput(JSON.stringify(x)).setMimeType(ContentService.MimeType.JSON); }
function locked_(fn) {
  const l = LockService.getScriptLock();
  if (!l.tryLock(10000)) fail_('System beschäftigt. Bitte erneut versuchen.');
  try { return fn(); } finally { l.releaseLock(); }
}
function db_(c) { return SpreadsheetApp.openById(c.db); }
function read_(db) {
  // Read via the same API used for writes, avoiding SpreadsheetApp read caches.
  const versionRows=Sheets.Spreadsheets.Values.get(db.getId(),"'Einstellungen'!A:B",{valueRenderOption:'UNFORMATTED_VALUE'}).values||[];
  const version=versionRows.filter(r=>r[0]==='schema_version');
  if(version.length!==1||!['1','2','3','4','5','6'].includes(String(version[0][1])))fail_('Datenstruktur ungültig.');
  const headers=headersFor_(String(version[0][1]));
  const names=Object.keys(headers);
  const response=Sheets.Spreadsheets.Values.batchGet(db.getId(),{
    ranges:names.map(n=>"'"+n.replace(/'/g,"''")+"'!A:"+String.fromCharCode(64+headers[n].split(' ').length)),
    valueRenderOption:'UNFORMATTED_VALUE'
  });
  const s={};
  names.forEach((n,i)=>{
    const h=headers[n].split(' '), rows=response.valueRanges[i].values||[];
    if(JSON.stringify(rows[0])!==JSON.stringify(h))fail_('Datenstruktur ungültig.');
    s[n]=rows.slice(1).filter(r=>r[0]!==''&&r[0]!=null).map(r=>h.map((_,j)=>r[j]??''));
  });
  return s;
}
function setting_(s,k) { const r=s.Einstellungen.find(r=>r[0]===k); if(!r) fail_('Einstellung fehlt.'); return String(r[1]); }
function setSetting_(s,k,v) { const r=s.Einstellungen.find(r=>r[0]===k); if(!r) fail_('Einstellung fehlt.'); r[1]=String(v); }
function revision_(s) { return integer_(Number(setting_(s,'revision')),0,Number.MAX_SAFE_INTEGER-1); }
function integer_(v,min,max) { if(!Number.isSafeInteger(v)||v<min||v>max) fail_('Ungültige Ganzzahl.'); return v; }
function number_(v,min,max) { if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max) fail_('Ungültige Zahl.'); return v; }
function str_(v,max,empty) {
  if(typeof v!=='string'||v.length>max||(!empty&&!v.trim())||/^[\s]*[=+@-]/.test(v)||/[\x00-\x1f]/.test(v)) fail_('Ungültiger Text.');
  return v.trim();
}
function id_(v) { if(typeof v!=='string'||! /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(v)) fail_('Ungültige ID.'); return v; }
function date_(v) {
  if(typeof v!=='string'||!/^20\d\d-\d\d-\d\d$/.test(v)) fail_('Ungültiges Datum.');
  const d=new Date(v+'T00:00:00Z'); if(!Number.isFinite(d.getTime())||d.toISOString().slice(0,10)!==v) fail_('Ungültiges Datum.'); return v;
}
function rules_(s,version) {
  const r=Object.create(null); s.Regeln.filter(x=>x[0]===version).forEach(x=>{r[x[1]]=JSON.parse(String(x[2]));});
  return validateRules_(r);
}
function validateRules_(r) {
  if(!r||typeof r!=='object') fail_('Regeln fehlen.');
  const out={best_n:integer_(r.best_n,1,100),place_points:{},special_points:{},special_count:integer_(r.special_count,0,10),specials_always_count:r.specials_always_count,extras:{}};
  if(typeof out.specials_always_count!=='boolean') fail_('Ungültige Sonderwertungsregel.');
  for(let n=2;n<=(Object.prototype.hasOwnProperty.call(r.extras||{},'zehner')?4:5);n++){
    const a=r.place_points&&r.place_points[n]; if(!Array.isArray(a)||a.length!==n) fail_('Platzpunkte ungültig.');
    out.place_points[n]=a.map(v=>number_(v,0,100));
    out.special_points[n]=number_(r.special_points&&r.special_points[n],0,100);
  }
  if(out.special_points[2]!==0) fail_('Bei zwei Spielern keine Sonderwertung.');
  EXTRAS.forEach(k=>out.extras[k]=number_(r.extras&&r.extras[k],-100,100));
  if(Object.prototype.hasOwnProperty.call(r.extras||{},'zehner'))out.extras.zehner=number_(r.extras.zehner,-100,100);
  return out;
}
function dayRows_(s,d,old,rev,now) {
  if(!d||typeof d!=='object') fail_('Spieltag fehlt.');
  const id=id_(d.id), version=old?old[5]:setting_(s,'aktive_regelversion'), r=rules_(s,version);
  if(!['brutto','netto'].includes(d.mode)) fail_('Spielform ungültig.');
  if(!Array.isArray(d.players)||d.players.length<2||d.players.length>(Number(setting_(s,'schema_version'))>=3?4:5)) fail_('2 bis '+(Number(setting_(s,'schema_version'))>=3?4:5)+' Spieler erforderlich.');
  const seen=new Set(), results=d.players.map(p=>{
    const pid=id_(p.playerId);
    if(seen.has(pid)||!s.Spieler.some(x=>x[0]===pid&&(x[2]===true||(old&&s.Ergebnisse.some(e=>e[0]===id&&e[1]===pid))))) fail_('Spieler ungültig oder doppelt.');
    seen.add(pid);
    return [id,pid,integer_(p.brutto,1,500),number_(p.vorgabe??0,-100,150),...EXTRAS.map(k=>integer_(p[k]??0,0,100))];
  });
  const a=d.specials??[];
  if(!Array.isArray(a)||a.length>r.special_count||(seen.size<3&&a.length)) fail_('Sonderwertungen ungültig.');
  const specials=a.map(x=>{const winner=x.winner||''; if(winner&&!seen.has(winner)) fail_('Sonderwertungsgewinner ungültig.'); return {name:str_(x.name,100,false),winner};});
  return {day:[id,date_(d.date),str_(d.course??'',160,true),d.mode,JSON.stringify(specials),version,rev,old?old[7]:now,now,''],results};
}

function coursePublic_(r){return {id:r[0],name:r[1],variant:r[2],holes:r[3],par:r[4],cr:r[5],slope:r[6],active:r[7]===true,regular:typeof r[8]==='boolean'?r[8]:r[7]===true,travel:typeof r[9]==='boolean'?r[9]:r[7]===true&&r[3]===18};}
function hcpiValue_(v){
 if(v===null)return '';
 number_(v,-54,54);
 if(Math.abs(v*10-Math.round(v*10))>1e-8)fail_('Ungültiger Handicap-Index (eine Nachkommastelle).');
 return v;
}
function courseRow_(p){
 if(!p||typeof p.active!=='boolean'||![9,18].includes(p.holes))fail_('Ungültige Platzdaten.');
 const par=integer_(p.par,p.holes*3,p.holes*6),cr=number_(p.cr,p.holes*2,p.holes*7);
 if(Math.abs(cr*10-Math.round(cr*10))>1e-8)fail_('Ungültiges Course Rating.');
 return [id_(p.id),str_(p.name,120,false),str_(p.variant,80,false),p.holes,par,cr,integer_(p.slope,55,155),p.active];
}

function courseHandicap_(hcpi,c){
 const h=hcpiValue_(hcpi);if(h==='')fail_('Ungültiger Handicap-Index.');
 const index=c.holes===9?Math.round(h*5)/10:h;
 return Math.round(index*c.slope/113+c.cr-c.par+1e-10);
}
function attachRoundMetadata_(s,d,old,x){
 const historical=old&&old[10];
 if(!d.courseId){
   if(historical||old&&old[11])fail_('Spieltag benötigt die neue App-Version.');
   x.day.push('','');x.results.forEach(e=>e.push('','',''));return;
 }
 const cid=id_(d.courseId);
 let course;
 if(historical===cid&&old[11])course=JSON.parse(old[11]);
 else {const row=s.Golfplätze.find(c=>c[0]===cid&&c[7]===true&&(c.length<10||c[8]===true));if(!row)fail_('Ungültiger Golfplatz.');course={...coursePublic_(row),ratingCategory:'Herren Gelb',formulaVersion:'DGV-2024-6.1'};}
 x.day[2]=course.name+' · '+course.variant;
 x.day.push(cid,JSON.stringify(course));
 x.results.forEach((e,i)=>{
   const p=d.players[i];
   if(!Object.prototype.hasOwnProperty.call(p,'hcpi')||typeof p.manualHandicap!=='boolean')fail_('Spieltag benötigt Handicap-Angaben.');
   const hcpi=hcpiValue_(p.hcpi);
   const calculated=hcpi===''?'':courseHandicap_(hcpi,course);
   if(p.manualHandicap){e[3]=integer_(p.vorgabe,-100,150);}
   else {if(calculated===''&&d.mode==='netto')fail_('Ungültiger Handicap-Index: manuelle Vorgabe erforderlich.');e[3]=calculated===''?0:calculated;}
   e.push(hcpi,calculated,p.manualHandicap);
 });
}
function public_(s) {
  const versions=Object.create(null); [...new Set(s.Regeln.map(r=>r[0]))].forEach(v=>versions[v]=rules_(s,v));
  return {ok:true,schemaVersion:Number(setting_(s,'schema_version')),roundMetadata:setting_(s,'schema_version')!=='1',tennerEnabled:Number(setting_(s,'schema_version'))>=3,playoffEnabled:Number(setting_(s,'schema_version'))>=4,travelEnabled:Number(setting_(s,'schema_version'))>=5,courseFlagsEnabled:Number(setting_(s,'schema_version'))>=6,trips:(s.Reisen||[]).map(r=>({...JSON.parse(r[2]),id:r[0],season:r[1],grossPlayoffWinnerId:r[3]||null,netPlayoffWinnerId:r[4]||null})),courses:(s.Golfplätze||[]).map(coursePublic_),defaultCourseId:s.Einstellungen.find(r=>r[0]==='standard_platz_id')?.[1]||null,revision:revision_(s),activeRuleVersion:setting_(s,'aktive_regelversion'),rules:versions,
    players:s.Spieler.map(r=>({id:r[0],name:r[1],active:r[2]===true,hcpi:r[3]===''||r[3]==null?null:r[3]})),
    days:s.Spieltage.filter(r=>!r[9]).map(r=>({id:r[0],date:String(r[1]).slice(0,10),course:r[2],mode:r[3],specials:JSON.parse(r[4]),ruleVersion:r[5],revision:Number(r[6]),createdAt:r[7],updatedAt:r[8],courseId:r[10]||null,courseSnapshot:r[11]?JSON.parse(r[11]):null,playoffWinnerId:r[12]||null,tripId:r[13]||null,tripRoundId:r[14]||null,majorFactor:r[15]||1,
      players:s.Ergebnisse.filter(e=>e[0]===r[0]).map(e=>Object.assign({playerId:e[1],brutto:e[2],vorgabe:e[3],hcpi:e[10]===''||e[10]==null?null:e[10],calculatedHandicap:e[11]===''||e[11]==null?null:e[11],manualHandicap:typeof e[12]==='boolean'?e[12]:null,zehner:e[13]??0},Object.fromEntries(EXTRAS.map((k,i)=>[k,e[i+4]]))))}))};
}
function snapshot_(folder,s,label) {
  const stamp=new Date().toISOString().replace(/[:.]/g,'-');
  const body=JSON.stringify({format:'ege-golf-v'+setting_(s,'schema_version'),createdAt:new Date().toISOString(),state:s});
  return folder.createFile('ege-'+stamp+'-r'+revision_(s)+'-'+label+'-'+Utilities.getUuid()+'.json',body,MimeType.PLAIN_TEXT).getId();
}
// Sheets API batchUpdate is atomic across all six tabs. Use RAW typed cell values.
function write_(db,s) {
  const existing=read_(db), version=setting_(s,'schema_version'), oldVersion=setting_(existing,'schema_version');
  if(!['1','2','3','4','5','6'].includes(version)||Number(version)<Number(oldVersion))fail_('Datenstruktur ungültig.');
  const headers=headersFor_(version);
  validateShape(s,headers);
  const meta=Sheets.Spreadsheets.get(db.getId(),{fields:'sheets(properties(sheetId,title,gridProperties(rowCount,columnCount)))'});
  const req=[], used=new Set(meta.sheets.map(x=>x.properties.sheetId));
  Object.keys(headers).forEach(n=>{
    const h=headers[n].split(' '), rows=s[n], count=Math.max((existing[n]||[]).length,rows.length);
    let sh=meta.sheets.find(x=>x.properties.title===n)?.properties;
    if(!sh){
      if(!((n==='Golfplätze'&&oldVersion==='1'&&version==='2')||(n==='Reisen'&&oldVersion==='4'&&version==='5')))fail_('Datenstruktur ungültig.');
      let id=1;while(used.has(id))id++;
      used.add(id);sh={sheetId:id,title:n,gridProperties:{rowCount:Math.max(100,count+1),columnCount:h.length}};
      req.push({addSheet:{properties:sh}});
    }else{
      if(n==='Golfplätze'&&oldVersion==='1')fail_('Datenstruktur ungültig: teilweise Migration.');
      if(count+1>sh.gridProperties.rowCount)req.push({appendDimension:{sheetId:sh.sheetId,dimension:'ROWS',length:count+1-sh.gridProperties.rowCount}});
      if(h.length>sh.gridProperties.columnCount)req.push({appendDimension:{sheetId:sh.sheetId,dimension:'COLUMNS',length:h.length-sh.gridProperties.columnCount}});
    }
    const values=[h,...rows].map(r=>({values:r.map(v=>({userEnteredValue:typeof v==='number'?{numberValue:v}:typeof v==='boolean'?{boolValue:v}:{stringValue:String(v??'')}}))}));
    req.push({updateCells:{range:{sheetId:sh.sheetId,startRowIndex:0,endRowIndex:count+1,startColumnIndex:0,endColumnIndex:h.length},rows:values,fields:'userEnteredValue'}});
  });
  Sheets.Spreadsheets.batchUpdate({requests:req},db.getId());
}
function admin_(c,p) {
  const cache=CacheService.getScriptCache(), k='admin_attempts';
  const attempts=Number(cache.get(k)||0);
  if(attempts>=8) fail_('Admin-Zugriff vorübergehend gesperrt.');
  const hash=v=>Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,String(v),Utilities.Charset.UTF_8);
  const a=hash(typeof p==='string'&&p.length<=256?p:''),b=hash(c.password);
  let diff=0; for(let i=0;i<a.length;i++)diff|=a[i]^b[i];
  if(diff){cache.put(k,String(attempts+1),900);fail_('Admin-Passwort falsch.');}
  cache.remove(k);
}
function throttle_() {
  const p=PropertiesService.getScriptProperties(), minute=String(Math.floor(Date.now()/60000));
  const parts=(p.getProperty('WRITE_RATE')||'').split(':');
  const n=parts[0]===minute?Number(parts[1]):0;
  if(n>=12) fail_('Zu viele Änderungen. Bitte später erneut versuchen.');
  p.setProperty('WRITE_RATE',minute+':'+(n+1));
}
function backupFiles_(folder) {
  const it=folder.getFiles(), out=[];
  while(it.hasNext()){const f=it.next();if(/^ege-.*\.json$/.test(f.getName())&&!f.getName().includes('-candidate-'))out.push({id:f.getId(),name:f.getName(),createdAt:f.getDateCreated().toISOString()});}
  return out.sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
}
function restoreState_(folder,id) {
  const file=DriveApp.getFileById(id_(id)), parents=file.getParents();
  let allowed=false;while(parents.hasNext())if(parents.next().getId()===folder.getId())allowed=true;
  if(!allowed||!/^ege-.*\.json$/.test(file.getName())||file.getName().includes('-candidate-')||file.getSize()>10000000) fail_('Sicherung ungültig.');
  const x=JSON.parse(file.getBlob().getDataAsString()); if(!['ege-golf-v1','ege-golf-v2','ege-golf-v3','ege-golf-v4','ege-golf-v5','ege-golf-v6'].includes(x.format)||!x.state)fail_('Sicherungsformat ungültig.');
  const s=x.state;
  const version=setting_(s,'schema_version');
  if(x.format!=='ege-golf-v'+version)fail_('Sicherungsformat ungültig.');
  validateShape(s,headersFor_(version));
  public_(s); return s;
}
function mutate_(c,db,s,b) {
  const rev=revision_(s); if(b.expectedRevision!==rev)fail_('Daten inzwischen geändert. Bitte neu laden.');
  const next=JSON.parse(JSON.stringify(s)), now=new Date().toISOString(), nr=rev+1;
  let target='';
  switch(b.action){
    case 'saveDay': {
      target=id_(b.day&&b.day.id); const old=next.Spieltage.find(r=>r[0]===target);
      if(old&&old[9])fail_('Spieltag wurde gelöscht.');
      const x=dayRows_(next,b.day,old,nr,now);
      if(setting_(next,'schema_version')!=='1'){
        if(Number(setting_(next,'schema_version'))>=5&&b.day.tripId)attachTravelMetadata_(next,b.day,x);else attachRoundMetadata_(next,b.day,old,x);
      }
      if(Number(setting_(next,'schema_version'))>=3)x.results.forEach((e,i)=>{if(!Object.prototype.hasOwnProperty.call(b.day.players[i],'zehner'))fail_('Spieltag benötigt die neue App-Version.');e.push(integer_(b.day.players[i].zehner,0,100));});
      if(Number(setting_(next,'schema_version'))>=4)attachPlayoff_(b.day,x);
      if(Number(setting_(next,'schema_version'))>=5)attachTravel_(next,b.day,old,x);
      next.Spieltage=next.Spieltage.filter(r=>r[0]!==target).concat([x.day]);
      next.Ergebnisse=next.Ergebnisse.filter(r=>r[0]!==target).concat(x.results);if(Number(setting_(next,'schema_version'))>=5&&x.day[13])clearTravelPlayoffs_(next,x.day[13]);break;
    }
    case 'deleteDay': {
      target=id_(b.id); const d=next.Spieltage.find(r=>r[0]===target&&!r[9]);if(!d)fail_('Spieltag nicht vorhanden.');
      d[6]=nr;d[8]=now;d[9]=now;if(d[13])clearTravelPlayoffs_(next,d[13]);break;
    }
    case 'saveTrip': {target=saveTravelPlan_(next,b.trip);break;}
    case 'importTravel2027': {target=importTravel2027_(next);break;}
    case 'travelPlayoffs': {target=saveTravelPlayoffs_(next,b);break;}
    case 'updateHandicap': {
      if(setting_(next,'schema_version')==='1')fail_('Datenstruktur ungültig.');
      target=id_(b.playerId);
      const p=next.Spieler.find(r=>r[0]===target&&r[2]===true);
      if(!p)fail_('Spieler ungültig.');
      p[3]=hcpiValue_(b.hcpi);break;
    }
    case 'updateCourses': {
      if(setting_(next,'schema_version')==='1'||!Array.isArray(b.courses)||b.courses.length<1||b.courses.length>200)fail_('Ungültige Platzliste.');
      const rows=b.courses.map(p=>{const r=courseRow_(p);if(Number(setting_(next,'schema_version'))>=6){if(typeof p.regular!=='boolean'||typeof p.travel!=='boolean'||(p.travel&&p.holes!==18))fail_('Ungültige Platzkennzeichnung.');r[7]=p.regular||p.travel;r.push(p.regular,p.travel);}return r;}),ids=new Set(rows.map(r=>r[0]));
      if(ids.size!==rows.length||next.Golfplätze.some(r=>!ids.has(r[0])))fail_('Ungültige Platzliste: bestehende Plätze nur deaktivieren.');
      const home=id_(b.defaultCourseId);
      if(!rows.some(r=>r[0]===home&&r[7]&&(r.length<10||r[8])))fail_('Ungültiger Standardplatz.');
      next.Golfplätze=rows;setSetting_(next,'standard_platz_id',home);break;
    }
    case 'updateRules': {
      if(Number(setting_(next,'schema_version'))>=3)fail_('Regeln werden derzeit nur gemeinsam festgelegt.');
      const r=validateRules_(b.rules),v='v-'+Utilities.getUuid();
      Object.keys(r).forEach(k=>next.Regeln.push([v,k,JSON.stringify(r[k])]));
      setSetting_(next,'aktive_regelversion',v);break;
    }
    case 'updatePlayers': {
      if(!Array.isArray(b.players)||b.players.length<2||b.players.length>50)fail_('Spielerliste ungültig.');
      const ids=new Set(),names=new Set();
      const rows=b.players.map(p=>{const id=id_(p.id),name=str_(p.name,80,false);if(ids.has(id)||names.has(name.toLowerCase())||typeof p.active!=='boolean')fail_('Spieler ungültig oder doppelt.');ids.add(id);names.add(name.toLowerCase());return [id,name,p.active];});
      if(next.Spieler.some(r=>!ids.has(r[0]))||rows.filter(r=>r[2]).length<2)fail_('Bestehende Spieler nur deaktivieren, mindestens zwei aktiv.');
      if(setting_(next,'schema_version')!=='1')rows.forEach(r=>r.push(next.Spieler.find(p=>p[0]===r[0])?.[3]??''));
      next.Spieler=rows;break;
    }
    case 'restoreBackup': {
      let restored=restoreState_(DriveApp.getFolderById(c.folder),b.backupId);
      const version=setting_(next,'schema_version');
      if(version==='6')restored=migrateCourseFlagsV6_(restored);
      else if(version==='5')restored=migrateTravelV5_(restored);
      else if(version==='4')restored=migratePlayoffV4_(restored);
      else if(version==='3')restored=migrateRulesV3_(restored);
      else if(version==='2')restored=migrateState(restored);
      else if(setting_(restored,'schema_version')!=='1')fail_('Sicherungsformat ungültig.');
      Object.keys(headersFor_(version)).filter(n=>n!=='Änderungsprotokoll').forEach(n=>next[n]=restored[n]);
      next.Spieltage.forEach(r=>r[6]=nr);break;
    }
    default:fail_('Aktion unbekannt.');
  }
  throttle_(); setSetting_(next,'revision',nr);
  const folder=DriveApp.getFolderById(c.folder);
  const before=snapshot_(folder,s,'before');
  // Stage a complete recovery snapshot BEFORE atomic commit; failed commit leaves a labelled candidate.
  const after=snapshot_(folder,next,'candidate');
  next['Änderungsprotokoll'].push([nr,now,b.action,target,before,after,'committed']);
  write_(db,next);
  // Candidate contains the complete business state, but not its own audit entry.
  // Never report a failed write solely because post-commit file renaming failed.
  let warning='';
  try { const f=DriveApp.getFileById(after);f.setName(f.getName().replace('-candidate-','-after-')); } catch(e){warning='Daten gespeichert; Backup-Markierung prüfen.';}
  return {ok:true,revision:nr,warning};
}
function handle_(b) {
  return locked_(()=>{
    const c=config_(), db=db_(c), s=read_(db);
    if(b.action==='list')return public_(s);
    const adminActions=['updateRules','updatePlayers','updateCourses','saveTrip','importTravel2027','listBackups','restoreBackup'];
    if(adminActions.includes(b.action))admin_(c,b.adminPassword);
    if(b.action==='listBackups')return {ok:true,backups:backupFiles_(DriveApp.getFolderById(c.folder)),revision:revision_(s)};
    if(!['saveDay','deleteDay','updateRules','updatePlayers','updateHandicap','updateCourses','saveTrip','importTravel2027','travelPlayoffs','restoreBackup'].includes(b.action))fail_('Aktion unbekannt.');
    return mutate_(c,db,s,b);
  });
}
function doGet(e) {
  try{return json_(handle_({action:'list'}));}catch(err){return json_({ok:false,error:'Daten konnten nicht geladen werden.'});}
}
function doPost(e) {
  try {
    const raw=e&&e.postData&&e.postData.contents;
    if(!raw||raw.length>50000)fail_('Anfrage ungültig.');
    const b=JSON.parse(raw);if(!b||typeof b!=='object'||Array.isArray(b))fail_('Anfrage ungültig.');
    return json_(handle_(b));
  } catch(err) {
    // Do not return provider errors (may contain IDs or details).
    const message=String(err.message||'');
    const safe=['Konfiguration','System beschäftigt','Ungültig','Datenstruktur','Einstellung','Regeln','Platzpunkte','Bei zwei','Spieltag','Spielform','2 bis','Spieler','Sonderwertung','Admin-','Zu viele','Sicherung','Daten inzwischen','Bestehende','Aktion','Anfrage','Reise'];
    return json_({ok:false,error:safe.some(p=>message.startsWith(p))?message:'Vorgang fehlgeschlagen. Daten neu laden und Sicherungen prüfen.'});
  }
}
function testSetup() {
  const c=config_(),db=db_(c),s=read_(db);public_(s);
  const f=DriveApp.getFolderById(c.folder);
  // Read-only verification of advanced Sheets service.
  Sheets.Spreadsheets.get(db.getId(),{fields:'spreadsheetId'});
  Logger.log('Datenbank, Tabellenstruktur, Backup-Ordner und Sheets API OK: '+f.getName());
}
function testBackup() {
  locked_(()=>{const c=config_(),s=read_(db_(c)),f=DriveApp.getFolderById(c.folder);const id=snapshot_(f,s,'test');restoreState_(f,id);Logger.log('Backup erstellt und gelesen. Keine Daten geändert.');});
}

// Run only in the editor, before publishing. Uses one reserved fictitious round;
// restores the original business state, retaining audit history and snapshots.
function testRoundTrip() {
  const c=config_();
  cleanupFailedIntegration_();
  const initial=handle_({action:'list'});
  const id='integration-'+Utilities.getUuid();
  const p=initial.players.filter(x=>x.active).slice(0,2);
  if(p.length!==2) fail_('Zwei aktive Spieler erforderlich.');
  const d={id,date:'2026-12-13',course:'TEST – Integration',mode:'brutto',players:p.map((x,i)=>({playerId:x.id,brutto:80+i,vorgabe:0})),specials:[]};
  const expect=(condition,message)=>{if(!condition)fail_(message);};
  const rejects=(fn)=>{try{fn();}catch(e){return true;}return false;};
  expect(rejects(()=>handle_({action:'listBackups',adminPassword:c.password+'-wrong'})),'Admin-Schutz fehlgeschlagen.');
  const backups=handle_({action:'listBackups',adminPassword:c.password});
  expect(backups.ok,'Admin-Zugriff fehlgeschlagen.');
  Logger.log('OK: Admin-Passwort falsch/richtig');
  expect(rejects(()=>handle_({action:'saveDay',expectedRevision:initial.revision,day:{...d,players:[d.players[0],d.players[0]]}})),'Validierung fehlgeschlagen.');
  Logger.log('OK: doppelte Spieler abgewiesen');
  let created=handle_({action:'saveDay',expectedRevision:initial.revision,day:d});
  let current=handle_({action:'list'});
  expect(current.days.some(x=>x.id===id&&x.players.some(y=>y.playerId===p[0].id&&Number(y.brutto)===80)),'Speichern fehlgeschlagen.');
  expect(rejects(()=>handle_({action:'deleteDay',expectedRevision:initial.revision,id})),'Revisionsschutz fehlgeschlagen.');
  Logger.log('OK: Speichern und Revisionsschutz');
  d.players[0].brutto=85;
  const edited=handle_({action:'saveDay',expectedRevision:created.revision,day:d});
  current=handle_({action:'list'});
  expect(current.days.some(x=>x.id===id&&x.players.some(y=>y.playerId===p[0].id&&Number(y.brutto)===85)),'Bearbeiten fehlgeschlagen.');
  const deleted=handle_({action:'deleteDay',expectedRevision:edited.revision,id});
  expect(!handle_({action:'list'}).days.some(x=>x.id===id),'Löschen fehlgeschlagen.');
  Logger.log('OK: Bearbeiten und Löschen');
  const audit=read_(db_(c))['Änderungsprotokoll'];
  const restoreId=audit.find(x=>Number(x[0])===edited.revision)[5];
  const restored=handle_({action:'restoreBackup',expectedRevision:deleted.revision,backupId:restoreId,adminPassword:c.password});
  expect(handle_({action:'list'}).days.some(x=>x.id===id&&x.players.some(y=>y.playerId===p[0].id&&Number(y.brutto)===85)),'Wiederherstellung fehlgeschlagen.');
  const originalId=audit.find(x=>Number(x[0])===created.revision)[4];
  handle_({action:'restoreBackup',expectedRevision:restored.revision,backupId:originalId,adminPassword:c.password});
  expect(!handle_({action:'list'}).days.some(x=>x.id===id),'Bereinigung fehlgeschlagen.');
  Logger.log('OK: Wiederherstellung und Bereinigung. Test erfolgreich.');
}
// Explicit editor-only seed. Never callable via the public action dispatcher.
function seedDemoData() {
  const first=handle_({action:'list'});
  if(first.days.length)fail_('Demo-Import nur bei leerer Datenbank.');
  const c=config_();
  locked_(()=>{
    const db=db_(c),s=read_(db);
    if(s.Spieltage.length)fail_('Demo-Import nur bei leerem Spieltagbestand.');
    const ps=s.Spieler.filter(x=>x[2]===true).slice(0,4);
    if(ps.length!==4)fail_('Vier aktive Spieler erforderlich.');
    const next=JSON.parse(JSON.stringify(s)),rev=revision_(s)+1,now=new Date().toISOString();
    for(let i=0;i<10;i++){
      const n=i===2?2:i===4?3:4;
      const d={id:'demo-'+i,date:'2026-'+String(3+Math.floor(i/2)).padStart(2,'0')+'-'+(i%2?'21':'07'),course:'Demo Golfclub',mode:i%3===0?'netto':'brutto',players:ps.slice(0,n).map((p,j)=>({playerId:p[0],brutto:80+(i*7+j*11)%24,vorgabe:10+j*3,birdie:(i+j)%3===0?1:0,vierputt:(i+j)%5===0?1:0})),specials:n===2?[]:[{name:'Nearest to the Pin',winner:ps[i%3][0]},{name:'Longest Drive',winner:ps[(i+1)%3][0]}]};
      const x=dayRows_(next,d,null,rev,now);if(setting_(next,'schema_version')!=='1'){x.day.push('','');x.results.forEach(e=>e.push('','',''));}if(Number(setting_(next,'schema_version'))>=3)x.results.forEach(e=>e.push(0));if(Number(setting_(next,'schema_version'))>=4)x.day.push('');if(Number(setting_(next,'schema_version'))>=5)x.day.push('','','');next.Spieltage.push(x.day);next.Ergebnisse.push(...x.results);
    }
    setSetting_(next,'revision',rev);
    const folder=DriveApp.getFolderById(c.folder),before=snapshot_(folder,s,'before'),after=snapshot_(folder,next,'candidate');
    next['Änderungsprotokoll'].push([rev,now,'seedDemoData','',before,after,'committed']);
    write_(db,next);
    const f=DriveApp.getFileById(after);f.setName(f.getName().replace('-candidate-','-after-'));
    Logger.log('10 Demo-Spieltage dauerhaft gespeichert.');
  });
}

function cleanupFailedIntegration_() {
  const c=config_(), current=handle_({action:'list'});
  const s=read_(db_(c));
  if(!s.Spieltage.length)return;
  // Restore the empty baseline only for the two verified abandoned test rounds.
  const allowed=['integration-460cdd8d-bd97-43ac-af7e-467bcd1665cb','integration-2c05ec34-b153-4169-ab74-bddfacb5bc47'];
  if(current.revision!==2||s.Spieltage.length!==2||!s.Spieltage.every(r=>allowed.includes(r[0])&&r[2]==='TEST – Integration'))fail_('Testbereinigung: unerwarteter Datenbestand; keine Änderung.');
  const entry=s['Änderungsprotokoll'].find(r=>Number(r[0])===1&&r[2]==='saveDay'&&r[3]===allowed[0]);
  if(!entry)fail_('Testbereinigung: Protokoll fehlt.');
  handle_({action:'restoreBackup',expectedRevision:current.revision,backupId:entry[4],adminPassword:c.password});
  if(read_(db_(c)).Spieltage.length)fail_('Testbereinigung fehlgeschlagen.');
  Logger.log('OK: beide abgebrochenen Tests bereinigt.');
}

const V1_HEADERS={Spieltage:'id datum golfplatz modus sonderwertungen_json regelversion revision erstellt_utc geaendert_utc geloescht_utc',Ergebnisse:'spieltag_id spieler_id brutto vorgabe birdie eagle ass lady vierputt strafe',Spieler:'id anzeigename aktiv',Regeln:'version schluessel wert_json',Einstellungen:'schluessel wert','Änderungsprotokoll':'revision zeit_utc aktion spieltag_id backup_vorher backup_nachher status'};
const V2_HEADERS={...V1_HEADERS,Spieltage:V1_HEADERS.Spieltage+' platz_id platz_snapshot_json',Ergebnisse:V1_HEADERS.Ergebnisse+' hcpi_snapshot vorgabe_berechnet vorgabe_manuell',Spieler:V1_HEADERS.Spieler+' hcpi',Golfplätze:'id anlage variante lochzahl par cr slope aktiv'};
const V3_HEADERS={...V2_HEADERS,Ergebnisse:V2_HEADERS.Ergebnisse+' zehner'};
function headersFor_(v){if(v==='1')return V1_HEADERS;if(v==='2')return V2_HEADERS;if(v==='3')return V3_HEADERS;if(v==='4')return V4_HEADERS;if(v==='5')return V5_HEADERS;if(v==='6')return V6_HEADERS;fail_('Datenstruktur ungültig.');}
const V4_HEADERS={...V3_HEADERS,Spieltage:V3_HEADERS.Spieltage+' stechgewinner_id'};
const V5_HEADERS={...V4_HEADERS,Spieltage:V4_HEADERS.Spieltage+' reise_id reiserunde_id major_faktor',Reisen:'id saison plan_json brutto_stechen_id netto_stechen_id'};
const V6_HEADERS={...V5_HEADERS,Golfplätze:V5_HEADERS.Golfplätze+' regulaer reise'};
const HOME_ROWS=[['re-18','GC Recklinghausen','1–18',18,72,71.7,131,true],['re-9a','GC Recklinghausen','1–9',9,35,35.5,130,true],['re-9b','GC Recklinghausen','10–18',9,37,36.1,134,true]];
function validateShape(s,headers){
 if(!s||typeof s!=='object')throw Error('Missing state');
 for(const [name,h] of Object.entries(headers)){
  if(!Array.isArray(s[name])||s[name].some(r=>!Array.isArray(r)||r.length!==h.split(' ').length||r.some(v=>!['string','number','boolean'].includes(typeof v)||(typeof v==='number'&&!Number.isFinite(v)))))throw Error('Invalid '+name);
 }
}
function migrateState(s){
 const version=s?.Einstellungen?.filter(r=>r[0]==='schema_version');
 if(version?.length!==1)throw Error('Missing or duplicate schema version');
 const v=String(version[0][1]);
 if(v==='2'){validateShape(s,V2_HEADERS);return JSON.parse(JSON.stringify(s));}
 if(v!=='1')throw Error('Unsupported schema');
 validateShape(s,V1_HEADERS);
 const n=JSON.parse(JSON.stringify(s));
 if(Object.prototype.hasOwnProperty.call(n,'Golfplätze')||n.Einstellungen.some(r=>r[0]==='standard_platz_id'))throw Error('Unexpected partial migration');
 n.Spieler.forEach(r=>r.push(''));
 n.Spieltage.forEach(r=>r.push('',''));
 n.Ergebnisse.forEach(r=>r.push('','',''));
 n.Golfplätze=HOME_ROWS.map(r=>[...r]);
 n.Einstellungen.find(r=>r[0]==='schema_version')[1]='2';
 n.Einstellungen.push(['standard_platz_id','re-18']);
 validateShape(n,V2_HEADERS);
 return n;
}

/* Staged migration: editor only, no automatic schema change. */
function schemaMigrationPreview() {
  return locked_(()=>{
    const c=config_(), db=db_(c), old=read_(db), next=migrateState(old);
    const result={revision:revision_(old),players:next.Spieler.length,days:next.Spieltage.length,results:next.Ergebnisse.length,courses:next.Golfplätze.length};
    Logger.log(JSON.stringify(result));return result;
  });
}

/* Explicit editor-only migration. Deploy compatible backend before invoking. */
function schemaMigrationCommit() {
 return locked_(()=>{
  const c=config_(),db=db_(c),old=read_(db);
  if(setting_(old,'schema_version')!=='1')return {ok:true,unchanged:true,revision:revision_(old)};
  const next=migrateState(old),nr=revision_(old)+1,now=new Date().toISOString();
  setSetting_(next,'revision',nr);
  const folder=DriveApp.getFolderById(c.folder),before=snapshot_(folder,old,'before'),after=snapshot_(folder,next,'candidate');
  next['Änderungsprotokoll'].push([nr,now,'schemaMigrationV2','',before,after,'committed']);
  write_(db,next);
  let warning='';
  try{const f=DriveApp.getFileById(after);f.setName(f.getName().replace('-candidate-','-after-'));}catch(e){warning='Backup-Markierung prüfen.';}
  const actual=read_(db);validateShape(actual,V2_HEADERS);
  if(revision_(actual)!==nr)fail_('Datenstruktur ungültig nach Migration.');
  const result={ok:true,revision:nr,warning};Logger.log(JSON.stringify(result));return result;
 });
}

/* Rules update for the 2026 test season and first official season 2027. */
function migrateRulesV3_(old){
 const version=setting_(old,'schema_version');
 if(version==='3'){validateShape(old,V3_HEADERS);return JSON.parse(JSON.stringify(old));}
 const next=migrateState(old);
 if(setting_(next,'aktive_regelversion')!=='v1'||next.Spieltage.some(r=>r[5]!=='v1'))fail_('Regeln: unerwartete Regelversion.');
 const counts={};next.Ergebnisse.forEach(e=>counts[e[0]]=(counts[e[0]]||0)+1);
 if(Object.values(counts).some(n=>n>4))fail_('Regeln: bestehendes Fünfer-Match zuerst prüfen.');
 const r=rules_(next,'v1');
 r.place_points[2]=[2,0];r.place_points[3]=[4,2,0];delete r.place_points[5];delete r.special_points[5];
 r.extras.strafe=-1;r.extras.zehner=-2;
 const checked=validateRules_(r);
 next.Regeln=next.Regeln.filter(row=>row[0]!=='v1').concat(Object.entries(checked).map(([k,v])=>['v1',k,JSON.stringify(v)]));
 next.Ergebnisse.forEach(e=>e.push(0));setSetting_(next,'schema_version','3');
 validateShape(next,V3_HEADERS);return next;
}
function rulesMigrationCommit(){
 return locked_(()=>{
  const c=config_(),db=db_(c),old=read_(db);
  if(Number(setting_(old,'schema_version'))>=3)return {ok:true,unchanged:true,revision:revision_(old)};
  if(setting_(old,'schema_version')!=='2')fail_('Datenstruktur ungültig.');
  const next=migrateRulesV3_(old),nr=revision_(old)+1,now=new Date().toISOString();
  setSetting_(next,'revision',nr);
  const folder=DriveApp.getFolderById(c.folder),before=snapshot_(folder,old,'before'),after=snapshot_(folder,next,'candidate');
  next['Änderungsprotokoll'].push([nr,now,'rulesMigrationV3','',before,after,'committed']);
  write_(db,next);
  let warning='';
  try{const f=DriveApp.getFileById(after);f.setName(f.getName().replace('-candidate-','-after-'));}catch(e){warning='Backup-Markierung prüfen.';}
  const actual=read_(db);validateShape(actual,V3_HEADERS);
  if(revision_(actual)!==nr)fail_('Datenstruktur ungültig nach Migration.');
  const result={ok:true,revision:nr,warning};Logger.log(JSON.stringify(result));return result;
 });
}

/* Editor-only agreed scoring adjustment; no schema change. */
function applyTwoPlayerPoints_(state){
 if(Number(setting_(state,'schema_version'))<3||setting_(state,'aktive_regelversion')!=='v1')fail_('Regeln: unerwartete Regelversion.');
 const next=JSON.parse(JSON.stringify(state)), row=next.Regeln.find(r=>r[0]==='v1'&&r[1]==='place_points');
 const rules=rules_(next,'v1');
 rules.place_points[2]=[3,0];rules.special_points[3]=1;
 const checked=validateRules_(rules);row[2]=JSON.stringify(checked.place_points);
 next.Regeln.find(r=>r[0]==='v1'&&r[1]==='special_points')[2]=JSON.stringify(checked.special_points);
 return next;
}
function updateTwoPlayerPoints(){
 return locked_(()=>{
  const c=config_(),db=db_(c),old=read_(db),next=applyTwoPlayerPoints_(old);
  if(JSON.stringify(rules_(old,'v1').place_points[2])==='[3,0]'&&rules_(old,'v1').special_points[3]===1)return {ok:true,unchanged:true,revision:revision_(old)};
  const nr=revision_(old)+1,now=new Date().toISOString();
  setSetting_(next,'revision',nr);
  const folder=DriveApp.getFolderById(c.folder),before=snapshot_(folder,old,'before'),after=snapshot_(folder,next,'candidate');
  next['Änderungsprotokoll'].push([nr,now,'updateTwoPlayerPoints','',before,after,'committed']);
  write_(db,next);
  let warning='';
  try{const f=DriveApp.getFileById(after);f.setName(f.getName().replace('-candidate-','-after-'));}catch(e){warning='Backup-Markierung prüfen.';}
  const actual=read_(db);if(JSON.stringify(rules_(actual,'v1').place_points[2])!=='[3,0]'||rules_(actual,'v1').special_points[3]!==1)fail_('Regeln: Kontrolle fehlgeschlagen.');
  const result={ok:true,revision:nr,warning};Logger.log(JSON.stringify(result));return result;
 });
}

function attachPlayoff_(day,x){
 if(!Object.prototype.hasOwnProperty.call(day,'playoffWinnerId'))fail_('Spieltag benötigt die neue App-Version.');
 const scores=x.results.map(e=>e[2]-(day.mode==='netto'?e[3]:0));
 const best=Math.min(...scores), candidates=x.results.filter((e,i)=>scores[i]===best).map(e=>e[1]);
 const winner=day.playoffWinnerId;
 if(candidates.length>1){
  if(typeof winner!=='string'||!candidates.includes(winner))fail_('Spieltag: gültigen Stechgewinner auswählen.');
 }else if(winner!==null&&winner!=='')fail_('Spieltag: kein Stechen erforderlich.');
 x.day.push(winner||'');
}
function migratePlayoffV4_(old){
 if(setting_(old,'schema_version')==='4'){validateShape(old,V4_HEADERS);return JSON.parse(JSON.stringify(old));}
 const next=applyTwoPlayerPoints_(migrateRulesV3_(old));
 next.Spieltage.forEach(r=>r.push(''));
 setSetting_(next,'schema_version','4');validateShape(next,V4_HEADERS);return next;
}
function playoffMigrationCommit(){
 return locked_(()=>{
  const c=config_(),db=db_(c),old=read_(db);
  if(Number(setting_(old,'schema_version'))>=4)return {ok:true,unchanged:true,revision:revision_(old)};
  if(setting_(old,'schema_version')!=='3')fail_('Datenstruktur ungültig.');
  const next=migratePlayoffV4_(old),nr=revision_(old)+1,now=new Date().toISOString();
  setSetting_(next,'revision',nr);
  const folder=DriveApp.getFolderById(c.folder),before=snapshot_(folder,old,'before'),after=snapshot_(folder,next,'candidate');
  next['Änderungsprotokoll'].push([nr,now,'playoffMigrationV4','',before,after,'committed']);
  write_(db,next);
  let warning='';
  try{const f=DriveApp.getFileById(after);f.setName(f.getName().replace('-candidate-','-after-'));}catch(e){warning='Backup-Markierung prüfen.';}
  const actual=read_(db);validateShape(actual,V4_HEADERS);
  if(revision_(actual)!==nr)fail_('Datenstruktur ungültig nach Migration.');
  const result={ok:true,revision:nr,warning};Logger.log(JSON.stringify(result));return result;
 });
}

/* Editor-only 2027 bonus/malus adjustment; existing raw scores are untouched. */
function applyReducedExtras_(old){
 if(Number(setting_(old,'schema_version'))<4||setting_(old,'aktive_regelversion')!=='v1'||old.Spieltage.some(r=>r[5]!=='v1'))fail_('Regeln: unerwartete Regelversion.');
 const next=JSON.parse(JSON.stringify(old)),rules=rules_(next,'v1');
 rules.extras={birdie:1,eagle:5,ass:10,lady:-1,vierputt:-1,strafe:-1,zehner:-1};
 const checked=validateRules_(rules);
 next.Regeln.find(r=>r[0]==='v1'&&r[1]==='extras')[2]=JSON.stringify(checked.extras);
 return next;
}
function updateReducedExtras(){
 return locked_(()=>{
  const c=config_(),db=db_(c),old=read_(db),next=applyReducedExtras_(old);
  const desired=rules_(next,'v1').extras, matches=s=>Object.keys(desired).every(k=>rules_(s,'v1').extras[k]===desired[k]);
  if(matches(old))return {ok:true,unchanged:true,revision:revision_(old)};
  const nr=revision_(old)+1,now=new Date().toISOString();
  setSetting_(next,'revision',nr);
  const folder=DriveApp.getFolderById(c.folder),before=snapshot_(folder,old,'before'),after=snapshot_(folder,next,'candidate');
  next['Änderungsprotokoll'].push([nr,now,'updateReducedExtras','',before,after,'committed']);
  write_(db,next);
  let warning='';
  try{const f=DriveApp.getFileById(after);f.setName(f.getName().replace('-candidate-','-after-'));}catch(e){warning='Backup-Markierung prüfen.';}
  const actual=read_(db);if(!matches(actual)||revision_(actual)!==nr)fail_('Regeln: Kontrolle fehlgeschlagen.');
  const result={ok:true,revision:nr,warning};Logger.log(JSON.stringify(result));return result;
 });
}

/* EGE-Reise schema 5: separate plan, shared results, immutable round snapshots. */
function migrateTravelV5_(old){
 if(setting_(old,'schema_version')==='5'){validateShape(old,V5_HEADERS);return JSON.parse(JSON.stringify(old));}
 const next=migratePlayoffV4_(old);
 next.Spieltage.forEach(r=>r.push('','',''));next.Reisen=[];
 setSetting_(next,'schema_version','5');validateShape(next,V5_HEADERS);return next;
}
function travelMigrationCommit(){
 return locked_(()=>{
  const c=config_(),db=db_(c),old=read_(db);
  if(Number(setting_(old,'schema_version'))>=5)return {ok:true,unchanged:true,revision:revision_(old)};
  if(setting_(old,'schema_version')!=='4')fail_('Datenstruktur ungültig.');
  const next=migrateTravelV5_(old),nr=revision_(old)+1,now=new Date().toISOString();
  setSetting_(next,'revision',nr);
  const folder=DriveApp.getFolderById(c.folder),before=snapshot_(folder,old,'before'),after=snapshot_(folder,next,'candidate');
  next['Änderungsprotokoll'].push([nr,now,'travelMigrationV5','',before,after,'committed']);
  write_(db,next);
  let warning='';
  try{const f=DriveApp.getFileById(after);f.setName(f.getName().replace('-candidate-','-after-'));}catch(e){warning='Backup-Markierung prüfen.';}
  const actual=read_(db);validateShape(actual,V5_HEADERS);
  if(revision_(actual)!==nr)fail_('Datenstruktur ungültig nach Migration.');
  const result={ok:true,revision:nr,warning};Logger.log(JSON.stringify(result));return result;
 });
}
function travelRow_(s,id){
 if(Number(setting_(s,'schema_version'))<5)fail_('Reise noch nicht freigeschaltet.');
 const row=s.Reisen.find(r=>r[0]===id);if(!row)fail_('Reise nicht gefunden.');return row;
}
function clearTravelPlayoffs_(s,id){const r=travelRow_(s,id);r[3]='';r[4]='';}
function saveTravelPlan_(s,t){
 if(Number(setting_(s,'schema_version'))<5)fail_('Reise noch nicht freigeschaltet.');
 if(!t||!Array.isArray(t.players)||t.players.length<2||t.players.length>4||!Array.isArray(t.rounds)||t.rounds.length<1||t.rounds.length>20)fail_('Reise: ungültige Planung.');
 const id=id_(t.id),season=String(t.season);
 if(!/^20\d\d$/.test(season)||s.Reisen.some(r=>r[1]===season&&r[0]!==id))fail_('Reise: nur eine Reise je Saison.');
 const old=s.Reisen.find(r=>r[0]===id);
 if(old&&old[1]!==season)fail_('Reise: Saison nicht änderbar.');
 const previous=old?JSON.parse(old[2]):null,played=s.Spieltage.filter(r=>r[13]===id);
 const ready=t.ready===undefined?(previous?.ready!==false):t.ready;
 if(typeof ready!=='boolean'||(played.length&&!ready))fail_('Reise: Freigabe nach Spielbeginn nicht widerrufbar.');
 const refresh=t.refreshRatings===true||(!played.length&&ready&&previous?.ready===false);
 if(t.refreshRatings!==undefined&&typeof t.refreshRatings!=='boolean')fail_('Reise: ungültige Rating-Aktualisierung.');
 const players=t.players.map(p=>{
  const pid=id_(p.playerId),prior=previous?.players.find(x=>x.playerId===pid);
  if(!s.Spieler.some(r=>r[0]===pid&&(r[2]===true||prior)))fail_('Reise: Spieler ungültig.');
  const hcpi=hcpiValue_(p.hcpi);if(hcpi===''&&ready)fail_('Reise: HCPI erforderlich.');
  return {playerId:pid,hcpi:hcpi===''?null:hcpi};
 });
 if(new Set(players.map(p=>p.playerId)).size!==players.length)fail_('Reise: doppelte Spieler.');
 if(played.length&&JSON.stringify([...players].sort((a,b)=>a.playerId.localeCompare(b.playerId)))!==JSON.stringify([...previous.players].sort((a,b)=>a.playerId.localeCompare(b.playerId))))fail_('Reise: Teilnehmer und HCPI nach erster Runde gesperrt.');
 const rounds=t.rounds.map(r=>{
  const rid=id_(r.id),cid=id_(r.courseId),date=date_(r.date);
  if(date.slice(0,4)!==season)fail_('Reise: Rundendatum außerhalb der Saison.');
  const prior=previous?.rounds.find(x=>x.id===rid),used=played.some(d=>d[14]===rid);
  if(used&&(!prior||prior.courseId!==cid||prior.date!==date))fail_('Reise: gespielte Runde nicht umplanbar.');
  if(prior&&prior.courseId===cid&&(used||!refresh))return {...prior,date};
  const course=s.Golfplätze.find(c=>c[0]===cid&&c[7]===true&&c[3]===18&&(c.length<10||c[9]===true));
  if(!course)fail_('Reise: aktiver 18-Loch-Platz erforderlich.');
  return {id:rid,courseId:cid,date,courseSnapshot:{...coursePublic_(course),ratingCategory:'Herren Gelb',formulaVersion:'DGV-2024-6.1'}};
 });
 if(new Set(rounds.map(r=>r.id)).size!==rounds.length||new Set(rounds.map(r=>r.courseId)).size!==rounds.length)fail_('Reise: doppelte Runde oder Golfplatz.');
 if(played.some(d=>!rounds.some(r=>r.id===d[14])))fail_('Reise: gespeicherte Runde nicht entfernbar.');
 const name=t.name===undefined?previous?.name:str_(t.name,80,false);
 const plan=JSON.stringify({players,rounds,...(name?{name}:{}),...(t.ready!==undefined||previous?.ready!==undefined?{ready}:{})});
 if(old){if(old[2]!==plan){old[2]=plan;old[3]='';old[4]='';}}
 else s.Reisen.push([id,season,plan,'','']);
 return id;
}
function attachTravel_(s,d,old,x){
 const tid=d.tripId||'',rid=d.tripRoundId||'';
 if(old&&((old[13]||'')!==tid||(old[14]||'')!==rid))fail_('Reise: Zuordnung einer gespeicherten Runde nicht änderbar.');
 if(!tid&&!rid){x.day.push('','','');return;}
 const row=travelRow_(s,id_(tid)),plan=JSON.parse(row[2]),round=plan.rounds.find(r=>r.id===id_(rid));
 if(plan.ready===false)fail_('Reise: Ratings und HCPI zuerst freigeben.');
 if(!round||d.mode!=='netto'||d.date!==round.date||d.courseId!==round.courseId)fail_('Reise: falsche Runde, Datum, Platz oder Spielform.');
 if(s.Spieltage.some(r=>r[0]!==d.id&&!r[9]&&r[13]===tid&&r[14]===rid))fail_('Reise: Runde bereits erfasst.');
 const course=round.courseSnapshot;
 x.day[2]=course.name+' · '+course.variant;x.day[10]=course.id;x.day[11]=JSON.stringify(course);
 x.results.forEach(e=>{
  const p=plan.players.find(p=>p.playerId===e[1]);if(!p)fail_('Reise: Spieler nicht in Reiseplanung.');
  const h=courseHandicap_(p.hcpi,course);
  if(e[10]!==p.hcpi||e[12]!==false||e[3]!==h)fail_('Reise: festgeschriebenen HCPI und berechnete Vorgabe verwenden.');
  e[3]=h;e[10]=p.hcpi;e[11]=h;e[12]=false;
 });
 x.day.push(tid,rid,1.5);
}
function travelCandidates_(s,row){
 const t=JSON.parse(row[2]),rounds=t.rounds.map(r=>s.Spieltage.find(d=>!d[9]&&d[13]===row[0]&&d[14]===r.id));
 if(!rounds.every(Boolean))return {gross:[],net:[],grossWinner:null,netWinner:null};
 const totals=t.players.map(p=>({id:p.playerId,results:rounds.map(d=>s.Ergebnisse.find(e=>e[0]===d[0]&&e[1]===p.playerId))})).filter(p=>p.results.every(Boolean)).map(p=>({id:p.id,brutto:p.results.reduce((a,e)=>a+e[2],0),netto:p.results.reduce((a,e)=>a+e[2]-e[3],0)}));
 const best=(key,exclude)=>{const a=totals.filter(p=>p.id!==exclude),min=Math.min(...a.map(p=>p[key]));return a.filter(p=>p[key]===min).map(p=>p.id);};
 const winner=(a,id)=>a.length===1?a[0]:a.includes(id)?id:null;
 const gross=best('brutto'),grossWinner=winner(gross,row[3]),net=grossWinner?best('netto',grossWinner):[],netWinner=winner(net,row[4]);
 return {gross,net,grossWinner,netWinner};
}
function saveTravelPlayoffs_(s,b){
 const row=travelRow_(s,id_(b.tripId));
 const g=b.grossPlayoffWinnerId||'',n=b.netPlayoffWinnerId||'';
 row[3]='';row[4]='';
 let c=travelCandidates_(s,row);
 if(g&&(c.gross.length<2||!c.gross.includes(g)))fail_('Reise: ungültiger Brutto-Stechgewinner.');
 row[3]=g;c=travelCandidates_(s,row);
 if(n&&(c.net.length<2||!c.net.includes(n)))fail_('Reise: ungültiger Netto-Stechgewinner.');
 row[4]=n;return row[0];
}

function attachTravelMetadata_(s,d,x){
 const row=travelRow_(s,id_(d.tripId)),plan=JSON.parse(row[2]),round=plan.rounds.find(r=>r.id===d.tripRoundId);
 if(plan.ready===false)fail_('Reise: Ratings und HCPI zuerst freigeben.');
 if(!round||d.courseId!==round.courseId||d.mode!=='netto')fail_('Reise: ungültige Rundendaten.');
 const course=round.courseSnapshot;
 x.day.push(course.id,JSON.stringify(course));x.day[2]=course.name+' · '+course.variant;
 x.results.forEach((e,i)=>{
  const p=plan.players.find(p=>p.playerId===e[1]),input=d.players[i];
  if(!p||input.hcpi!==p.hcpi||input.manualHandicap!==false)fail_('Reise: festgeschriebenen HCPI verwenden.');
  const h=courseHandicap_(p.hcpi,course);e[3]=h;e.push(p.hcpi,h,false);
 });
}

function migrateCourseFlagsV6_(old){
 if(setting_(old,'schema_version')==='6'){validateShape(old,V6_HEADERS);return JSON.parse(JSON.stringify(old));}
 const next=migrateTravelV5_(old);
 const used=new Set(next.Reisen.flatMap(r=>JSON.parse(r[2]).rounds.map(r=>r.courseId)));
 next.Golfplätze.forEach(r=>r.push(r[7]===true,r[7]===true&&r[3]===18&&used.has(r[0])));
 setSetting_(next,'schema_version','6');validateShape(next,V6_HEADERS);return next;
}
function courseFlagsMigrationCommit(){
 return locked_(()=>{
  const c=config_(),db=db_(c),old=read_(db);
  if(setting_(old,'schema_version')==='6')return {ok:true,unchanged:true,revision:revision_(old)};
  if(setting_(old,'schema_version')!=='5')fail_('Datenstruktur ungültig.');
  const next=migrateCourseFlagsV6_(old),nr=revision_(old)+1,now=new Date().toISOString();
  setSetting_(next,'revision',nr);
  const folder=DriveApp.getFolderById(c.folder),before=snapshot_(folder,old,'before'),after=snapshot_(folder,next,'candidate');
  next['Änderungsprotokoll'].push([nr,now,'courseFlagsMigrationV6','',before,after,'committed']);
  write_(db,next);
  let warning='';
  try{const f=DriveApp.getFileById(after);f.setName(f.getName().replace('-candidate-','-after-'));}catch(e){warning='Backup-Markierung prüfen.';}
  const actual=read_(db);validateShape(actual,V6_HEADERS);
  if(revision_(actual)!==nr)fail_('Datenstruktur ungültig nach Migration.');
  const result={ok:true,revision:nr,warning};Logger.log(JSON.stringify(result));return result;
 });
}

function importTravel2027_(s){
 if(setting_(s,'schema_version')!=='6')fail_('Reise: Datenstruktur nicht verfügbar.');
 if(s.Reisen.some(r=>String(r[1])==='2027'))fail_('Reise: 2027 ist bereits angelegt. Bestehende Planung bleibt unverändert.');
 const courses=[
 ['dk-sonderborg-58','Sønderborg Golfklub','18 Loch · Herren 58',18,72,71.1,127,true,false,true],
 ['dk-aero-gelb','Ærø Golfklub','18 Loch · Herren Gelb',18,72,71.2,129,true,false,true],
 ['dk-aabenraa-gelb','Aabenraa Golfklub','18 Loch · Herren Gelb',18,71,70.9,125,true,false,true],
 ['dk-benniksgaard-55','Benniksgaard Golf Club','18 Loch · Herren 55',18,72,70.7,126,true,false,true]
 ];
 const players=s.Spieler.filter(p=>p[2]===true);
 if(players.length!==4)fail_('Reise: Komplettimport benötigt vier aktive Spieler.');
 for(const course of courses){
  const existing=s.Golfplätze.find(c=>c[0]===course[0]);
  if(existing){if(existing[3]!==18||existing[9]!==true)fail_('Reise: vorhandenen Platz für Reiseplanung aktivieren.');}
  else {if(s.Golfplätze.length>=200)fail_('Zu viele Golfplätze.');s.Golfplätze.push(course);}
 }
 return saveTravelPlan_(s,{id:'ege-2027',season:'2027',name:'Dänemark',ready:false,players:players.map(p=>({playerId:p[0],hcpi:null})),rounds:courses.map((c,i)=>({id:'ege-2027-r'+(i+1),courseId:c[0],date:'2027-05-'+(27+i)}))});
}
