import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
const source=['config','utils','scoring'].map(n=>readFileSync(new URL('../frontend/'+n+'.js',import.meta.url),'utf8')).join('\n');
function run(code){return JSON.parse(vm.runInNewContext(source+'\nconst state={days:[]};\nJSON.stringify((()=>{'+code+'})())'))}
test('Brutto 2–5 Spieler: Platzierung und Punkte',()=>{
 for(const [n,expected] of [[2,[6,2]],[3,[6,2,0]],[4,[6,4,2,0]],[5,[6,5,3,2,0]]]){
 assert.deepEqual(run('return computeDay({mode:"brutto",players:Array.from({length:'+n+'},(_,i)=>({name:String(i),brutto:80+i,vorgabe:100-i}))}).map(r=>r.placePts)'),expected);
 }
});
test('Netto: Vorgabe verändert Rang; Gleichstand teilt Punkte',()=>{
 assert.deepEqual(run('return computeDay({mode:"netto",players:[{name:"A",brutto:90,vorgabe:15},{name:"B",brutto:80,vorgabe:5},{name:"C",brutto:85,vorgabe:4},{name:"D",brutto:88,vorgabe:3}]}).map(r=>[r.place,r.placePts,r.net])'),[[1,5,75],[1,5,75],[3,2,81],[4,0,85]]);
});
test('Zwei Spieler: keine Sonderwertung',()=>{
 assert.equal(run('return computeDay({mode:"brutto",players:[{name:"A",brutto:80},{name:"B",brutto:90}],specials:[{winner:"A"}]})[0].specialPts'),0);
});
test('Alle Bonus- und Maluspunkte sowie Sonderwertung',()=>{
 assert.deepEqual(run('return computeDay({mode:"brutto",players:[{name:"A",brutto:80,birdie:1,eagle:1,ass:1,lady:1,vierputt:1,strafe:1},{name:"B",brutto:90},{name:"C",brutto:95}],specials:[{winner:"A"},{winner:"A"}]}).map(r=>[r.dayPts,r.bonus,r.malus,r.total])'),[[10,28,-6,32],[2,0,0,2],[0,0,0,0]]);
});
test('Beste acht; Extras zählen auch am gestrichenen Spieltag; Saison getrennt',()=>{
 assert.deepEqual(run('for(let i=0;i<9;i++)state.days.push({id:String(i),date:"2026-05-01",mode:"brutto",players:[{name:"Marc",brutto:i===8?99:80,birdie:i===8?1:0},{name:"Ralf",brutto:90}]});state.days.push({id:"old",date:"2025-05-01",mode:"brutto",players:[{name:"Marc",brutto:70},{name:"Ralf",brutto:80}]});const r=standings("2026").find(x=>x.name==="Marc");return [r.games,r.dayPts,r.bonus,r.struck,r.total,r.counted.has("8")]'),[9,48,2,1,50,false]);
});
test('Option Sonderwertungen zählen immer',()=>{
 assert.deepEqual(run('CONFIG.SPECIALS_ALWAYS_COUNT=true;return computeDay({mode:"brutto",players:[{name:"A",brutto:80},{name:"B",brutto:90},{name:"C",brutto:95}],specials:[{winner:"A"}]}).map(r=>[r.dayPts,r.alwaysPts])'),[[6,2],[2,0],[0,0]]);
});

test('Historische Spieltagsregeln unabhängig von aktuellen Einstellungen',()=>{
 assert.deepEqual(run('const day={mode:"brutto",players:[{name:"A",brutto:80,birdie:1},{name:"B",brutto:90}]};const old=JSON.parse(JSON.stringify(CONFIG));CONFIG.EXTRAS.find(x=>x.key==="birdie").pts=3;CONFIG.PLACE_POINTS[2]=[8,1];return [computeDay(day,old)[0].total,computeDay(day)[0].total,computeDay(day,old)[0].total]'),[8,11,8]);
});

test('Highlights: nur Birdie, Eagle und Ass, Punkte und Ereignisse je Saison',()=>{
 assert.deepEqual(run('state.days=[{date:"2026-07-01",course:"GC A",players:[{name:"Marc",birdie:2,eagle:1,lady:5},{name:"Ralf",ass:1}]},{date:"2026-07-02",course:"GC B",players:[{name:"Marc",birdie:1}]},{date:"2027-01-01",players:[{name:"Marc",ass:10}]}];return highlights("2026").slice(0,2).map(r=>[r.name,r.total,r.counts.birdie,r.events.birdie.map(e=>[e.date,e.course,e.count,e.points])])'),[['Ralf',20,0,[]],['Marc',12,3,[['2026-07-02','GC B',1,2],['2026-07-01','GC A',2,4]]]]);
});
test('Highlights: leere Saison, aktive Spieler mit null Punkten',()=>{
 assert.equal(run('return highlights("2027").length'),4);
 assert.equal(run('return highlights("2027").every(r=>r.total===0)'),true);
});
