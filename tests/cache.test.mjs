import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
const source=['config','utils','api'].map(n=>readFileSync(new URL('../frontend/'+n+'.js',import.meta.url),'utf8')).join('\n');
const data={ok:true,revision:10,activeRuleVersion:'v1',rules:{v1:{best_n:8,place_points:{2:[6,2]},special_points:{2:0},special_count:2,specials_always_count:false,extras:{birdie:2,eagle:6,ass:20,lady:-2,vierputt:-2,strafe:-2}}},players:[{id:'p1',name:'Marc',active:true}],days:[{id:'d1',ruleVersion:'v1',players:[{playerId:'p1'}],specials:[]}]};
function setup(cached,reply=data){let value=cached===undefined?null:JSON.stringify(cached),calls=0;const ctx=vm.createContext({localStorage:{getItem:()=>value,setItem:(_,v)=>{value=v}},fetch:async()=>{calls++;if(reply instanceof Error)throw reply;return {ok:true,json:async()=>reply}},AbortController,setTimeout,clearTimeout,performance,alert:()=>{}});vm.runInContext(source,ctx);return {run:s=>vm.runInContext(s,ctx),calls:()=>calls,value:()=>value}}
test('Cache zeigt Daten, berechtigt aber nicht zum Schreiben',async()=>{const c=setup({at:Date.now(),data});assert.equal(c.run('readCachedSnapshot()[0].players[0].name'),'Marc');assert.equal(c.run('remoteRevision'),null);await assert.rejects(c.run('store.remove("d1")'),/neu laden/);await assert.rejects(c.run('store.save({})'),/neu laden/);assert.equal(c.calls(),0)});
test('Veralteter Cache wird verworfen',()=>{const c=setup({at:Date.now()-86400001,data});assert.equal(c.run('readCachedSnapshot()'),null);assert.equal(c.run('snapshotInfo'),null)});
test('Ungültiger Cache wird verworfen',()=>{const c=setup({at:Date.now(),data:{...data,revision:"10"}});assert.equal(c.run('readCachedSnapshot()'),null)});
test('Erfolgreiches Laden bestätigt Revision und aktualisiert Cache',async()=>{const c=setup();await c.run('store.list()');assert.equal(c.run('remoteRevision'),10);assert.equal(JSON.parse(c.value()).data.revision,10)});
test('Netzwerkfehler lässt Schreibsperre aktiv',async()=>{const c=setup({at:Date.now(),data},new Error('offline'));await assert.rejects(c.run('store.list()'),/offline/);assert.equal(c.run('remoteRevision'),null);assert.equal(c.run('readCachedSnapshot()[0].id'),'d1');await assert.rejects(c.run('store.remove("d1")'),/neu laden/);assert.equal(c.calls(),1)});
test('Abgelaufener Cache löscht auch alte Statusinformation',()=>{const c=setup({at:Date.now()-86400001,data});c.run('snapshotInfo={revision:10,at:0}');assert.equal(c.run('readCachedSnapshot()'),null);assert.equal(c.run('snapshotInfo'),null)});
