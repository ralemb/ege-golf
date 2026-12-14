import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
const source=['config','utils','scoring','simulation'].map(n=>readFileSync(new URL('../frontend/'+n+'.js',import.meta.url),'utf8')).join('\n');
function run(code){return JSON.parse(vm.runInNewContext(source+'\nJSON.stringify((()=>{'+code+'})())'))}
test('reproducible seasons, exact match sizes, unique participants and valid playoffs',()=>{
 const r=run('const a=simGenerate({seed:17,scenario:"unequal"}),b=simGenerate({seed:17,scenario:"unequal"});return {same:JSON.stringify(a)===JSON.stringify(b),counts:[4,3,2].map(n=>a.filter(d=>d.players.length===n).length),valid:a.every(d=>new Set(d.players.map(p=>p.name)).size===d.players.length&&(!playoffCandidates(d).length||playoffCandidates(d).includes(d.playoffWinner)))}');
 assert.deepEqual(r,{same:true,counts:[8,6,12],valid:true});
});
test('same simulated rounds for each rule, counted rounds and extras conservation',()=>{
 const r=run('const d=simGenerate({seed:2027,scenario:"frequent"}),a=simStandings(d,simRules(8)),b=simStandings(d,simRules(12));return a.every(p=>{const q=b.find(x=>x.name===p.name);return p.always===q.always&&p.games===q.games&&p.dayPts<=q.dayPts&&p.struck===Math.max(0,p.games-8)&&p.counted.size===Math.min(p.games,8)})');
 assert.equal(r,true);
});
test('batch probabilities sum to one, identical participation between rules, deterministic',()=>{
 const r=run('const o={seed:4,scenario:"unequal"},rules=[8,10,12,14].map(n=>simRules(n)),a=simBatch(o,rules,40),b=simBatch(o,rules,40);return {same:JSON.stringify(a)===JSON.stringify(b),valid:a.every(r=>Math.abs(r.wins.reduce((x,y)=>x+y,0)-1)<1e-8),games:a.every(r=>JSON.stringify(r.games)===JSON.stringify(a[0].games))}');
 assert.deepEqual(r,{same:true,valid:true,games:true});
});
test('simulation does not mutate live configuration or state',()=>{
 assert.equal(run('const before=JSON.stringify(CONFIG);const d=simGenerate();const r=simRules();r.PLACE_POINTS[2][0]=9;simStandings(d,r);return JSON.stringify(CONFIG)===before'),true);
});
