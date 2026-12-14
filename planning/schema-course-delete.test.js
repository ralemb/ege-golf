const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const {V1_HEADERS,V2_HEADERS}=require('./schema-v2.js');
const source=fs.readFileSync(__dirname+'/Code-course-delete.gs','utf8');
const clone=x=>JSON.parse(JSON.stringify(x));
function setup(){
 const rules={best_n:8,place_points:{2:[6,2],3:[6,2,0],4:[6,4,2,0],5:[6,5,3,2,0]},special_points:{2:0,3:2,4:2,5:2},special_count:2,specials_always_count:false,extras:{birdie:2,eagle:6,ass:20,lady:-2,vierputt:-2,strafe:-2}};
 const state={Spieltage:[['d1','2026-07-21','Demo','netto','[]','v1',13,'a','b','']],Ergebnisse:[['d1','p1',90,17,1,0,0,0,0,0],['d1','p2',91,18,0,0,0,0,0,0]],Spieler:[['p1','Marc',true],['p2','Ramon',true]],Regeln:Object.entries(rules).map(([k,v])=>['v1',k,JSON.stringify(v)]),Einstellungen:[['schema_version','1'],['revision','13'],['aktive_regelversion','v1']], 'Änderungsprotokoll':[]};
 let sheets=Object.entries(V1_HEADERS).map(([title,h],i)=>({properties:{sheetId:i, title,gridProperties:{rowCount:100,columnCount:h.split(' ').length}},rows:[h.split(' '),...clone(state[title])]}));
 const files=new Map();let seq=0, fail=false, writes=0;
 const db={getId:()=> 'db'};
 const folder={getId:()=> 'folder',createFile:(name,body)=>{const id='file'+(++seq);files.set(id,{name,body});return {getId:()=>id}}};
 function file(id){const f=files.get(id);return {getName:()=>f.name,setName:n=>f.name=n,getSize:()=>f.body.length,getBlob:()=>({getDataAsString:()=>f.body}),getParents:()=>{let once=true;return {hasNext:()=>once,next:()=>{once=false;return folder}}}}}
 const values=range=>clone(sheets.find(x=>x.properties.title===range.split("'")[1]).rows);
 const ctx=vm.createContext({Logger:{log(){}},MimeType:{PLAIN_TEXT:'text'},PropertiesService:{getScriptProperties:()=>({getProperty:k=>({SPREADSHEET_ID:'db',BACKUP_FOLDER_ID:'folder',ADMIN_PASSWORD:'test-password-only'})[k]||'',setProperty(){}})},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},SpreadsheetApp:{openById:()=>db},DriveApp:{getFolderById:()=>folder,getFileById:file},CacheService:{getScriptCache:()=>({get:()=>null,put(){},remove(){}})},Utilities:{getUuid:()=>String(++seq),DigestAlgorithm:{SHA_256:'sha256'},Charset:{UTF_8:'utf8'},computeDigest:(alg,v)=>Array.from(require('node:crypto').createHash('sha256').update(v).digest())},Sheets:{Spreadsheets:{Values:{get:(id,range)=>({values:values(range)}),batchGet:(id,opt)=>({valueRanges:opt.ranges.map(r=>({values:values(r)}))})},get:()=>({sheets:sheets.map(x=>({properties:clone(x.properties)}))}),batchUpdate:({requests})=>{if(fail)throw Error('simulated atomic failure');const next=clone(sheets);for(const q of requests){if(q.addSheet)next.push({properties:q.addSheet.properties,rows:[]});if(q.appendDimension){const a=q.appendDimension;next.find(x=>x.properties.sheetId===a.sheetId).properties.gridProperties[a.dimension==='ROWS'?'rowCount':'columnCount']+=a.length}if(q.updateCells){const u=q.updateCells;const sh=next.find(x=>x.properties.sheetId===u.range.sheetId);sh.rows=u.rows.map(r=>r.values.map(c=>Object.values(c.userEnteredValue)[0]));}}sheets=next;writes++;}}}});
 vm.runInContext(source,ctx);
 const run=(expr)=>clone(vm.runInContext(expr,ctx));
 return {state,run,files,setFail:v=>fail=v,writes:()=>writes};
}
test('preview, atomic migration, old backup, repeated migration',()=>{const t=setup();assert.equal(t.run('schemaMigrationPreview()').courses,3);assert.equal(t.writes(),0);assert.equal(t.run('schemaMigrationCommit()').revision,14);assert.equal(t.writes(),1);const s=t.run('read_(db_(config_()))');assert.equal(s.Golfplätze.length,3);assert.deepEqual(s.Ergebnisse[0].slice(0,10),t.state.Ergebnisse[0]);assert.equal(s.Spieler[0][3],'');assert.equal(t.run('schemaMigrationCommit()').unchanged,true);assert.equal(t.writes(),1);const before=[...t.files].find(([id,f])=>f.name.includes('-before-'))[0];assert.equal(t.run('restoreState_(DriveApp.getFolderById("folder"),'+JSON.stringify(before)+')').Einstellungen[0][1],'1');const pub=t.run('handle_({action:"list"})');assert.equal(pub.days[0].players[0].vorgabe,17);});
test('failed atomic write keeps schema and revision',()=>{const t=setup();t.setFail(true);assert.throws(()=>t.run('schemaMigrationCommit()'));assert.equal(t.run('read_(db_(config_()))').Einstellungen[0][1],'1');assert.equal(t.writes(),0);assert.equal(t.files.size,2);});
test('old client can save legacy round after migration',()=>{const t=setup();t.run('schemaMigrationCommit()');t.run('handle_({action:"saveDay",expectedRevision:14,day:{id:"d1",date:"2026-07-21",course:"Demo",mode:"netto",players:[{playerId:"p1",brutto:89,vorgabe:17},{playerId:"p2",brutto:91,vorgabe:18}],specials:[]}})');assert.equal(t.run('handle_({action:"list"})').days[0].players[0].brutto,89);});

test('public handicap update, validation, historical results unchanged',()=>{const t=setup();t.run('schemaMigrationCommit()');const before=t.run('handle_({action:"list"})');assert.equal(before.players[0].hcpi,null);assert.equal(before.defaultCourseId,'re-18');assert.equal(before.courses.length,3);t.run('handle_({action:"updateHandicap",expectedRevision:14,playerId:"p1",hcpi:14.6})');const after=t.run('handle_({action:"list"})');assert.equal(after.players[0].hcpi,14.6);assert.deepEqual(after.days,before.days);assert.throws(()=>t.run('handle_({action:"updateHandicap",expectedRevision:15,playerId:"p1",hcpi:14.66})'));assert.throws(()=>t.run('handle_({action:"updateHandicap",expectedRevision:14,playerId:"p1",hcpi:10})'));assert.equal(t.writes(),2);});
test('course admin only, update default, reject removal and inactive default',()=>{const t=setup();t.run('schemaMigrationCommit()');const courses=t.run('handle_({action:"list"})').courses;const body={action:'updateCourses',expectedRevision:14,courses,defaultCourseId:'re-9a'};const invoke=b=>t.run('handle_('+JSON.stringify(b)+')');assert.throws(()=>invoke(body));assert.throws(()=>invoke({...body,adminPassword:'test-password-only',courses:courses.slice(1)}));assert.throws(()=>invoke({...body,adminPassword:'test-password-only',courses:courses.map(c=>c.id==='re-9a'?{...c,active:false}:c)}));invoke({...body,adminPassword:'test-password-only'});assert.equal(t.run('handle_({action:"list"})').defaultCourseId,'re-9a');assert.equal(t.writes(),2);});

test('DGV 9 and 18 hole calculation including rounding boundary',()=>{const t=setup();t.run('schemaMigrationCommit()');for(const [h,id,expected] of [[1.6,'re-9a',1],[1.7,'re-9a',2],[14.6,'re-18',17],[14.6,'re-9a',9],[14.6,'re-9b',8],[0,'re-18',0]])assert.equal(t.run('courseHandicap_('+h+',coursePublic_(read_(db_(config_())).Golfplätze.find(r=>r[0]==='+JSON.stringify(id)+')))'),expected);});
test('round stores rating and HCPI snapshots; manual override and legacy guard',()=>{const t=setup();t.run('schemaMigrationCommit()');const invoke=b=>t.run('handle_('+JSON.stringify(b)+')');const day={id:'new1',date:'2027-04-10',courseId:'re-9a',mode:'netto',players:[{playerId:'p1',brutto:45,hcpi:1.7,manualHandicap:false,vorgabe:99},{playerId:'p2',brutto:48,hcpi:14.6,manualHandicap:true,vorgabe:10}],specials:[]};invoke({action:'saveDay',expectedRevision:14,day});let pub=invoke({action:'list'});let d=pub.days.find(x=>x.id==='new1');assert.equal(d.players[0].vorgabe,2);assert.equal(d.players[1].vorgabe,10);assert.equal(d.players[1].calculatedHandicap,9);assert.equal(d.courseSnapshot.slope,130);invoke({action:'updateHandicap',expectedRevision:15,playerId:'p1',hcpi:10});pub=invoke({action:'list'});assert.deepEqual(pub.days.find(x=>x.id==='new1'),d);assert.throws(()=>invoke({action:'saveDay',expectedRevision:16,day:{...day,courseId:null}}));invoke({action:'updateCourses',expectedRevision:16,adminPassword:'test-password-only',courses:pub.courses.map(c=>c.id==='re-9a'?{...c,slope:140}:c),defaultCourseId:'re-18'});invoke({action:'saveDay',expectedRevision:17,day});assert.equal(invoke({action:'list'}).days.find(x=>x.id==='new1').courseSnapshot.slope,130);});
test('missing HCPI requires explicit manual handicap for netto',()=>{const t=setup();t.run('schemaMigrationCommit()');const day={id:'new2',date:'2027-04-10',courseId:'re-18',mode:'netto',players:[{playerId:'p1',brutto:90,hcpi:null,manualHandicap:false},{playerId:'p2',brutto:91,hcpi:14.6,manualHandicap:false}],specials:[]};assert.throws(()=>t.run('handle_('+JSON.stringify({action:'saveDay',expectedRevision:14,day})+')'));assert.equal(t.writes(),1);});

test('rules migration v3 preserves records, changes only agreed values and adds tenner',()=>{const t=setup();t.run('schemaMigrationCommit()');const before=t.run('read_(db_(config_()))');assert.equal(t.run('rulesMigrationCommit()').revision,15);const after=t.run('read_(db_(config_()))');assert.deepEqual(after.Spieltage,before.Spieltage);assert.deepEqual(after.Ergebnisse.map(e=>e.slice(0,13)),before.Ergebnisse);assert.ok(after.Ergebnisse.every(e=>e[13]===0));const p=t.run('handle_({action:"list"})');assert.equal(p.tennerEnabled,true);assert.deepEqual(p.rules.v1.place_points,{'2':[2,0],'3':[4,2,0],'4':[6,4,2,0]});assert.equal(p.rules.v1.extras.zehner,-2);assert.equal(p.rules.v1.extras.strafe,-1);assert.equal(t.run('rulesMigrationCommit()').unchanged,true);});
test('tenner stored separately, old client rejected, historical restore upgraded',()=>{const t=setup();t.run('schemaMigrationCommit()');t.run('rulesMigrationCommit()');const invoke=b=>t.run('handle_('+JSON.stringify(b)+')');const day={id:'new',date:'2027-01-10',course:'Demo',mode:'brutto',players:[{playerId:'p1',brutto:80,zehner:2,strafe:1},{playerId:'p2',brutto:81,zehner:0}],specials:[]};assert.throws(()=>invoke({action:'saveDay',expectedRevision:15,day:{...day,players:day.players.map(({zehner,...p})=>p)}}));invoke({action:'saveDay',expectedRevision:15,day});const p=invoke({action:'list'}).days.find(d=>d.id==='new').players[0];assert.equal(p.zehner,2);assert.equal(p.strafe,1);const before=[...t.files].find(([id,f])=>f.name.includes('-before-'))[0];invoke({action:'restoreBackup',expectedRevision:16,backupId:before,adminPassword:'test-password-only'});assert.equal(invoke({action:'list'}).schemaVersion,3);assert.equal(invoke({action:'list'}).rules.v1.extras.zehner,-2);});
test('migration failure leaves original schema intact',()=>{const t=setup();t.run('schemaMigrationCommit()');t.setFail(true);assert.throws(()=>t.run('rulesMigrationCommit()'));assert.equal(t.run('read_(db_(config_()))').Einstellungen[0][1],'2');});

test('v4 migration preserves historical results, requires explicit valid winner and saves ID',()=>{
 const t=setup();t.run('schemaMigrationCommit()');t.run('rulesMigrationCommit()');t.run('updateTwoPlayerPoints()');
 const before=t.run('read_(db_(config_()))');assert.equal(t.run('playoffMigrationCommit()').revision,17);
 const after=t.run('read_(db_(config_()))');assert.deepEqual(after.Ergebnisse,before.Ergebnisse);assert.deepEqual(after.Spieltage.map(r=>r.slice(0,12)),before.Spieltage);assert.equal(after.Spieltage[0][12],'');
 const invoke=b=>t.run('handle_('+JSON.stringify(b)+')');
 const day={id:'new',date:'2027-01-10',course:'Demo',mode:'netto',players:[{playerId:'p1',brutto:80,vorgabe:8,zehner:0},{playerId:'p2',brutto:84,vorgabe:12,zehner:0}],specials:[]};
 const save=d=>invoke({action:'saveDay',expectedRevision:17,day:d});
 assert.throws(()=>save(day));assert.throws(()=>save({...day,playoffWinnerId:null}));assert.throws(()=>save({...day,playoffWinnerId:'p3'}));
 save({...day,playoffWinnerId:'p2'});const d=invoke({action:'list'}).days.find(d=>d.id==='new');assert.equal(d.playoffWinnerId,'p2');assert.equal(d.players[1].brutto,84);assert.equal(invoke({action:'list'}).playoffEnabled,true);
 assert.throws(()=>invoke({action:'saveDay',expectedRevision:18,day:{...day,playoffWinnerId:'p2',players:day.players.map((p,i)=>({...p,brutto:p.brutto+i}))}}));
});
test('v4 validates server-calculated handicap before accepting winner',()=>{
 const t=setup();t.run('schemaMigrationCommit()');t.run('rulesMigrationCommit()');t.run('playoffMigrationCommit()');
 const day={id:'rated',date:'2027-01-10',courseId:'re-18',mode:'netto',players:[{playerId:'p1',brutto:80,hcpi:0,manualHandicap:false,vorgabe:0,zehner:0},{playerId:'p2',brutto:80,hcpi:14.6,manualHandicap:false,vorgabe:0,zehner:0}],specials:[]};
 const save=d=>t.run('handle_('+JSON.stringify({action:'saveDay',expectedRevision:16,day:d})+')');
 assert.throws(()=>save({...day,playoffWinnerId:'p1'}));save({...day,playoffWinnerId:null});
});
test('v4 restores old backups without losing new schema or scoring rules',()=>{
 const t=setup();t.run('schemaMigrationCommit()');t.run('rulesMigrationCommit()');t.run('playoffMigrationCommit()');
 const id=[...t.files].find(([id,f])=>f.name.includes('-before-'))[0];
 t.run('handle_('+JSON.stringify({action:'restoreBackup',expectedRevision:16,backupId:id,adminPassword:'test-password-only'})+')');
 const p=t.run('handle_({action:"list"})');assert.equal(p.schemaVersion,4);assert.deepEqual(p.rules.v1.place_points[2],[3,0]);assert.equal(p.rules.v1.special_points[3],1);assert.equal(p.days[0].playoffWinnerId,null);
});

function travelSetup(){
 const t=setup();for(const f of ['schemaMigrationCommit','rulesMigrationCommit','playoffMigrationCommit','updateReducedExtras','travelMigrationCommit'])t.run(f+'()');
 const invoke=b=>t.run('handle_('+JSON.stringify(b)+')');
 const call=(action,body={})=>invoke({action,expectedRevision:invoke({action:'list'}).revision,...body});
 const p=invoke({action:'list'});const courses=p.courses.concat([{...p.courses[0],id:'other',name:'Other'}]);
 call('updateCourses',{adminPassword:'test-password-only',courses,defaultCourseId:'re-18'});
 const trip={id:'trip',season:'2027',players:[{playerId:'p1',hcpi:10},{playerId:'p2',hcpi:15}],rounds:[{id:'r1',courseId:'re-18',date:'2027-05-01'},{id:'r2',courseId:'other',date:'2027-05-02'}]};
 const day=(i)=>({id:'trip-day'+i,tripId:'trip',tripRoundId:trip.rounds[i].id,courseId:trip.rounds[i].courseId,date:trip.rounds[i].date,mode:'netto',players:[{playerId:'p1',brutto:80,vorgabe:0,hcpi:10,manualHandicap:false,zehner:0},{playerId:'p2',brutto:90,vorgabe:0,hcpi:15,manualHandicap:false,zehner:0}],specials:[],playoffWinnerId:null});
 return {t,invoke,call,trip,day};
}
test('v5 migration preserves existing records and active scoring; repeat is harmless',()=>{
 const t=setup();for(const f of ['schemaMigrationCommit','rulesMigrationCommit','playoffMigrationCommit','updateReducedExtras'])t.run(f+'()');
 const old=t.run('read_(db_(config_()))');t.run('travelMigrationCommit()');const next=t.run('read_(db_(config_()))');
 assert.deepEqual(next.Spieltage.map(r=>r.slice(0,13)),old.Spieltage);assert.deepEqual(next.Ergebnisse,old.Ergebnisse);assert.deepEqual(next.Regeln,old.Regeln);assert.deepEqual(next.Reisen,[]);assert.equal(t.run('travelMigrationCommit()').unchanged,true);
});
test('v5 migration atomic failure preserves v4',()=>{const t=setup();for(const f of ['schemaMigrationCommit','rulesMigrationCommit','playoffMigrationCommit'])t.run(f+'()');t.setFail(true);assert.throws(()=>t.run('travelMigrationCommit()'));assert.equal(t.run('handle_({action:"list"})').schemaVersion,4);});
test('travel plan admin guard, fixed rating and HCPI, no duplicate round, no detachment',()=>{
 const {invoke,call,trip,day}=travelSetup();assert.throws(()=>call('saveTrip',{trip}));call('saveTrip',{trip,adminPassword:'test-password-only'});
 const d=day(0);assert.throws(()=>call('saveDay',{day:{...d,mode:'brutto'}}));assert.throws(()=>call('saveDay',{day:{...d,players:d.players.map(p=>({...p,hcpi:1}))}}));
 const p=invoke({action:'list'});call('updateCourses',{adminPassword:'test-password-only',courses:p.courses.map(c=>c.id==='re-18'?{...c,slope:155}:c),defaultCourseId:'re-18'});
 call('saveDay',{day:d});const saved=invoke({action:'list'}).days.find(x=>x.id===d.id);assert.equal(saved.majorFactor,1.5);assert.equal(saved.courseSnapshot.slope,131);assert.equal(saved.players[0].vorgabe,11);
 assert.throws(()=>call('saveDay',{day:{...d,id:'duplicate'}}));assert.throws(()=>call('saveDay',{day:{...d,tripId:null,tripRoundId:null}}));assert.throws(()=>call('saveTrip',{trip:{...trip,players:trip.players.map(p=>({...p,hcpi:5}))},adminPassword:'test-password-only'}));
 call('saveDay',{day:day(1)});const pub=invoke({action:'list'});assert.equal(pub.days.filter(x=>x.tripId==='trip').length,2);
});
test('travel cup playoffs validate ties and reset after round edit',()=>{
 const {t,call,trip,day,invoke}=travelSetup();call('saveTrip',{trip,adminPassword:'test-password-only'});
 const d0=day(0),d1=day(1);d0.players[1].brutto=80;d1.players[1].brutto=80;
 call('saveDay',{day:d0});assert.throws(()=>call('travelPlayoffs',{tripId:'trip',grossPlayoffWinnerId:'p1'}));call('saveDay',{day:d1});
 call('travelPlayoffs',{tripId:'trip',grossPlayoffWinnerId:'p1'});assert.equal(invoke({action:'list'}).trips[0].grossPlayoffWinnerId,'p1');
 assert.throws(()=>call('travelPlayoffs',{tripId:'trip',grossPlayoffWinnerId:'p3'}));
 call('saveDay',{day:d1});assert.equal(invoke({action:'list'}).trips[0].grossPlayoffWinnerId,null);
});

test('v6 migration preserves trip plans, historical results and regular course availability',()=>{
 const {t,call,trip,day,invoke}=travelSetup();call('saveTrip',{trip,adminPassword:'test-password-only'});call('saveDay',{day:day(0)});
 const before=invoke({action:'list'});t.run('courseFlagsMigrationCommit()');const after=invoke({action:'list'});
 assert.equal(after.schemaVersion,6);assert.deepEqual(after.days,before.days);assert.deepEqual(after.trips,before.trips);
 assert.equal(after.courses.find(c=>c.id==='re-18').travel,true);assert.equal(after.courses.find(c=>c.id==='re-9a').travel,false);
 assert.equal(after.courses.find(c=>c.id==='re-18').regular,true);assert.equal(t.run('courseFlagsMigrationCommit()').unchanged,true);
});
test('v6 flags enforce distinct availability and historical edits',()=>{
 const {t,invoke,call,trip,day}=travelSetup();t.run('courseFlagsMigrationCommit()');
 const update=courses=>call('updateCourses',{courses,defaultCourseId:'re-18',adminPassword:'test-password-only'});
 let courses=invoke({action:'list'}).courses;
 assert.throws(()=>update(courses.map(c=>c.id==='re-9a'?{...c,travel:true}:c)));
 assert.throws(()=>update(courses.map(c=>c.id==='re-18'?{...c,regular:false}:c)));
 assert.throws(()=>call('saveTrip',{trip,adminPassword:'test-password-only'}));
 update(courses.map(c=>c.id==='other'?{...c,regular:false,travel:true}:c.id==='re-18'?{...c,travel:true}:c));
 call('saveTrip',{trip,adminPassword:'test-password-only'});
 const d=day(1);const normal={...d,id:'normal',tripId:null,tripRoundId:null};
 assert.throws(()=>call('saveDay',{day:normal}));
 call('saveDay',{day:d});
 courses=invoke({action:'list'}).courses;
 update(courses.map(c=>c.id==='other'?{...c,regular:false,travel:false}:c));
 call('saveDay',{day:d});
 assert.equal(invoke({action:'list'}).days.find(x=>x.id===d.id).courseSnapshot.name,'Other');
 assert.equal(invoke({action:'list'}).courses.find(c=>c.id==='other').active,false);
});
test('v6 atomic migration failure keeps schema 5',()=>{const {t,invoke}=travelSetup();t.setFail(true);assert.throws(()=>t.run('courseFlagsMigrationCommit()'));assert.equal(invoke({action:'list'}).schemaVersion,5);});

test('draft accepts missing HCPI, blocks scores, refreshes ratings at release, preserves played snapshots',()=>{
 const {t,invoke,call,trip,day}=travelSetup();t.run('courseFlagsMigrationCommit()');
 const adminPassword='test-password-only';
 call('updateCourses',{adminPassword,defaultCourseId:'re-18',courses:invoke({action:'list'}).courses.map(c=>c.holes===18?{...c,travel:true}:c)});
 const draft={...trip,ready:false,players:trip.players.map(p=>({...p,hcpi:null}))};
 call('saveTrip',{trip:draft,adminPassword});assert.equal(invoke({action:'list'}).trips[0].ready,false);
 assert.throws(()=>call('saveDay',{day:day(0)}));
 assert.throws(()=>call('saveTrip',{trip:{...draft,ready:true},adminPassword}));
 call('updateCourses',{adminPassword,defaultCourseId:'re-18',courses:invoke({action:'list'}).courses.map(c=>c.id==='re-18'?{...c,slope:140}:c)});
 call('saveTrip',{trip:{...trip,ready:true},adminPassword});
 assert.equal(invoke({action:'list'}).trips[0].rounds[0].courseSnapshot.slope,140);
 call('saveDay',{day:day(0)});
 assert.throws(()=>call('saveTrip',{trip:{...trip,ready:false},adminPassword}));
 call('updateCourses',{adminPassword,defaultCourseId:'re-18',courses:invoke({action:'list'}).courses.map(c=>c.id==='re-18'?{...c,slope:150}:c)});
 call('saveTrip',{trip:{...trip,ready:true,refreshRatings:true},adminPassword});
 assert.equal(invoke({action:'list'}).trips[0].rounds[0].courseSnapshot.slope,140);
});

test('travel name persists and can be changed without affecting rounds',()=>{
 const {t,call,trip,invoke}=travelSetup();t.run('courseFlagsMigrationCommit()');
 const adminPassword='test-password-only';
 call('updateCourses',{adminPassword,defaultCourseId:'re-18',courses:invoke({action:'list'}).courses.map(c=>c.holes===18?{...c,travel:true}:c)});
 call('saveTrip',{trip:{...trip,name:'Dänemark',ready:false},adminPassword});
 const before=invoke({action:'list'}).trips[0];assert.equal(before.name,'Dänemark');
 call('saveTrip',{trip:{...trip,name:'Neue Reise',ready:false},adminPassword});
 const after=invoke({action:'list'}).trips[0];assert.equal(after.name,'Neue Reise');assert.deepEqual(after.rounds,before.rounds);
 assert.throws(()=>call('saveTrip',{trip:{...trip,name:'',ready:false},adminPassword}));
});

test('unused course deletion is explicit, protected by admin and revision; referenced and default courses cannot be deleted',()=>{
 const {t,call,trip,invoke,day}=travelSetup();t.run('courseFlagsMigrationCommit()');
 const adminPassword='test-password-only';
 const courses=()=>invoke({action:'list'}).courses;
 const update=(cs,ids)=>call('updateCourses',{adminPassword,defaultCourseId:'re-18',courses:cs,deleteCourseIds:ids});
 update(courses().map(c=>c.holes===18?{...c,travel:true}:c).concat([{...courses()[0],id:'unused',name:'Unused'}]),[]);
 assert.throws(()=>update(courses().filter(c=>c.id!=='unused'),[]));
 assert.throws(()=>call('updateCourses',{courses:courses().filter(c=>c.id!=='unused'),defaultCourseId:'re-18',deleteCourseIds:['unused']}));
 update(courses().filter(c=>c.id!=='unused'),['unused']);
 assert.ok(!courses().some(c=>c.id==='unused'));
 call('saveTrip',{trip:{...trip,ready:false},adminPassword});
 assert.throws(()=>update(courses().filter(c=>c.id!=='other'),['other']));
 assert.throws(()=>update(courses().filter(c=>c.id!=='re-18'),['re-18']));
 call('saveTrip',{trip:{...trip,ready:true},adminPassword});
 call('saveDay',{day:day(1)});
 assert.throws(()=>update(courses().filter(c=>c.id!=='other'),['other']));
});
