// Private, browser-local test season. Never uses the production API.
const TEST_SEASON='testmodus';
const TEST_STORAGE_KEY='ege-private-test-days-v1';
function readTestDays(){
 try{const x=JSON.parse(localStorage.getItem(TEST_STORAGE_KEY)||'[]');if(!Array.isArray(x)||x.some(d=>!d||d.testOnly!==true||typeof d.id!=='string'||!d.id.startsWith('test-')||!Array.isArray(d.players)))throw Error('Ungültige Testdaten.');return x;}catch(e){throw Error('Testdaten konnten nicht gelesen werden: '+e.message);}
}
function writeTestDays(days){if(!Array.isArray(days)||days.some(d=>d.testOnly!==true||!d.id.startsWith('test-')))throw Error('Nur Testdaten zulässig.');localStorage.setItem(TEST_STORAGE_KEY,JSON.stringify(days));}
function saveTestDay(day){
 if(day.testOnly!==true||!day.id.startsWith('test-'))throw Error('Kein Testspieltag.');
 const next=JSON.parse(JSON.stringify(day));
 next.players.forEach(p=>{p.brutto=Number(p.brutto);p.vorgabe=Number(p.vorgabe||0);});
 const days=readTestDays();writeTestDays(days.filter(d=>d.id!==next.id).concat(next));
}
function deleteTestDay(id){if(!id.startsWith('test-'))throw Error('Kein Testspieltag.');writeTestDays(readTestDays().filter(d=>d.id!==id));}
