import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
const source=['config','utils','scoring','travel-scoring','historical-travel'].map(n=>readFileSync(new URL('../frontend/'+n+'.js',import.meta.url),'utf8')).join('\n');
function run(code){return JSON.parse(vm.runInNewContext(source+'\nconst state={days:[]};\nJSON.stringify((()=>{'+code+'})())'))}
const fixture=`const trip={id:'t',players:['a','b','c','d'].map(playerId=>({playerId,name:playerId})),rounds:[{id:'r1'},{id:'r2'}]};const days=['r1','r2'].map(tripRoundId=>({tripId:'t',tripRoundId,players:[{playerId:'a',brutto:80,vorgabe:12},{playerId:'b',brutto:84,vorgabe:15},{playerId:'c',brutto:90,vorgabe:20},{playerId:'d',brutto:95,vorgabe:20}]}));`;
test('Pokalvorrang: Bruttosieger bleibt Netto-Erster, Netto-Pokal geht an nächsten',()=>{assert.deepEqual(run(fixture+'const r=travelStandings(trip,days);return [r.brutto[0].brutto,r.netto[0].netto,r.grossWinner,r.netWinner,r.finished]'),[160,136,'a','b',true])});
test('Unvollständige Reise und fehlende Runde',()=>{assert.deepEqual(run(fixture+'const a=travelStandings(trip,days.slice(0,1));days[1].players=days[1].players.filter(p=>p.playerId!=="a");const b=travelStandings(trip,days);return [a.grossWinner,a.finished,b.grossWinner,b.netWinner,b.brutto.find(p=>p.playerId==="a").eligible]'),[null,false,'b','c',false])});
test('Stechen: Brutto zuerst, ungültige Gewinner werden ignoriert',()=>{assert.deepEqual(run(fixture+'days.forEach(d=>{d.players[1].brutto=80;d.players[1].vorgabe=12;d.players[2].vorgabe=22;});const a=travelStandings(trip,days);trip.grossPlayoffWinnerId="d";const b=travelStandings(trip,days);trip.grossPlayoffWinnerId="a";trip.netPlayoffWinnerId="c";const c=travelStandings(trip,days);return [a.grossPlayoffRequired,b.grossWinner,c.grossWinner,c.netCandidates,c.netWinner]'),[true,null,'a',['b','c'],'c'])});
test('Major multipliziert nur Platzierung, auch beim Stechen',()=>{assert.deepEqual(run('const d={mode:"netto",tripId:"t",majorFactor:1.5,playoffWinner:"Marc",players:[{name:"Marc",brutto:80,vorgabe:8,birdie:1},{name:"Ralf",brutto:82,vorgabe:10},{name:"Ramon",brutto:85,vorgabe:10},{name:"Claus",brutto:90,vorgabe:10}],specials:[{winner:"Marc"}]};return computeDay(d).map(p=>[p.placePts,p.specialPts,p.bonus,p.dayPts])'),[[9,2,2,11],[6,0,0,6],[3,0,0,3],[0,0,0,0]])});
test('Major bleibt Teil der Best-8-Auswahl',()=>{assert.deepEqual(run('for(let i=0;i<9;i++)state.days.push({id:String(i),date:"2026-06-01",mode:"netto",...(i===8?{tripId:"t",majorFactor:1.5}:{}),players:[{name:"Marc",brutto:80,vorgabe:0},{name:"Ralf",brutto:90,vorgabe:0},{name:"Claus",brutto:95,vorgabe:0},{name:"Ramon",brutto:100,vorgabe:0}]});const r=standings("2026").find(p=>p.name==="Marc");return [r.games,r.struck,r.dayPts,r.counted.has("8")]'),[9,1,51,true])});

test('historical archive totals, cups and records',()=>{
 const a=run('return lifetimeTravelStats(HISTORICAL_TRIPS,[],[],[])');
 assert.equal(a.rounds,64);assert.equal(a.birdies,13);assert.equal(a.stations,20);assert.equal(a.completedTrips,5);
 assert.equal(a.cups.length,10);assert.equal(a.bestGross[0].gross,85);assert.equal(a.bestStableford[0].stableford,39);assert.deepEqual(a.bestNet,[]);
});
test('lifetime includes official saved travel rounds, excludes test and ordinary rounds',()=>{
 const a=run(`const trip={id:'official',season:'2027',rounds:[{id:'r',courseSnapshot:{name:'Example'}}],players:[{playerId:'p2',name:'Ramon'},{playerId:'p3',name:'Ralf'}]};
 const d={tripId:'official',tripRoundId:'r',players:[{playerId:'p2',name:'Ramon',brutto:80,vorgabe:10,birdie:1},{playerId:'p3',name:'Ralf',brutto:82,vorgabe:15,birdie:2}]};
 return lifetimeTravelStats(HISTORICAL_TRIPS,[trip,{...trip,id:'test',season:'2026'}],[d,{...d,tripId:'test'},{...d,tripId:null}],[{id:'p2',name:'Ramon'},{id:'p3',name:'Ralf'}])`);
 assert.equal(a.rounds,66);assert.equal(a.birdies,16);assert.equal(a.stations,21);assert.equal(a.completedTrips,6);assert.equal(a.cups.length,12);
 assert.equal(a.bestGross[0].gross,80);assert.equal(a.bestNet[0].netto,67);assert.equal(a.bestStableford[0].stableford,39);
 assert.equal(a.players.find(p=>p.id==='p2').grossCups,5);
 assert.equal(a.players.find(p=>p.id==='p3').netCups,2);
});
