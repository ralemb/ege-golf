const {test}=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const {V1_HEADERS,V2_HEADERS}=require('./schema-v2.js');
const source=fs.readFileSync(__dirname+'/Code-v2.gs','utf8');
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
 const ctx=vm.createContext({Logger:{log(){}},MimeType:{PLAIN_TEXT:'text'},PropertiesService:{getScriptProperties:()=>({getProperty:k=>({SPREADSHEET_ID:'db',BACKUP_FOLDER_ID:'folder',ADMIN_PASSWORD:'test-password-only'})[k]||'',setProperty(){}})},LockService:{getScriptLock:()=>({tryLock:()=>true,releaseLock(){}})},SpreadsheetApp:{openById:()=>db},DriveApp:{getFolderById:()=>folder,getFileById:file},Utilities:{getUuid:()=>String(++seq)},Sheets:{Spreadsheets:{Values:{get:(id,range)=>({values:values(range)}),batchGet:(id,opt)=>({valueRanges:opt.ranges.map(r=>({values:values(r)}))})},get:()=>({sheets:sheets.map(x=>({properties:clone(x.properties)}))}),batchUpdate:({requests})=>{if(fail)throw Error('simulated atomic failure');const next=clone(sheets);for(const q of requests){if(q.addSheet)next.push({properties:q.addSheet.properties,rows:[]});if(q.appendDimension){const a=q.appendDimension;next.find(x=>x.properties.sheetId===a.sheetId).properties.gridProperties[a.dimension==='ROWS'?'rowCount':'columnCount']+=a.length}if(q.updateCells){const u=q.updateCells;const sh=next.find(x=>x.properties.sheetId===u.range.sheetId);sh.rows=u.rows.map(r=>r.values.map(c=>Object.values(c.userEnteredValue)[0]));}}sheets=next;writes++;}}}});
 vm.runInContext(source,ctx);
 const run=(expr)=>clone(vm.runInContext(expr,ctx));
 return {state,run,files,setFail:v=>fail=v,writes:()=>writes};
}
test('preview, atomic migration, old backup, repeated migration',()=>{const t=setup();assert.equal(t.run('schemaMigrationPreview()').courses,3);assert.equal(t.writes(),0);assert.equal(t.run('schemaMigrationCommit()').revision,14);assert.equal(t.writes(),1);const s=t.run('read_(db_(config_()))');assert.equal(s.Golfplätze.length,3);assert.deepEqual(s.Ergebnisse[0].slice(0,10),t.state.Ergebnisse[0]);assert.equal(s.Spieler[0][3],'');assert.equal(t.run('schemaMigrationCommit()').unchanged,true);assert.equal(t.writes(),1);const before=[...t.files].find(([id,f])=>f.name.includes('-before-'))[0];assert.equal(t.run('restoreState_(DriveApp.getFolderById("folder"),'+JSON.stringify(before)+')').Einstellungen[0][1],'1');const pub=t.run('handle_({action:"list"})');assert.equal(pub.days[0].players[0].vorgabe,17);});
test('failed atomic write keeps schema and revision',()=>{const t=setup();t.setFail(true);assert.throws(()=>t.run('schemaMigrationCommit()'));assert.equal(t.run('read_(db_(config_()))').Einstellungen[0][1],'1');assert.equal(t.writes(),0);assert.equal(t.files.size,2);});
test('old client can save legacy round after migration',()=>{const t=setup();t.run('schemaMigrationCommit()');t.run('handle_({action:"saveDay",expectedRevision:14,day:{id:"d1",date:"2026-07-21",course:"Demo",mode:"netto",players:[{playerId:"p1",brutto:89,vorgabe:17},{playerId:"p2",brutto:91,vorgabe:18}],specials:[]}})');assert.equal(t.run('handle_({action:"list"})').days[0].players[0].brutto,89);});
