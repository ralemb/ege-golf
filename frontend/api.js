// Set only to our own deployed /exec URL after integration tests.
// Empty means explicit local demo; network errors never fall back to demo.
const API_URL = "https://script.google.com/macros/s/AKfycbyMSBkQ4UG8jITePu0nhW25q4vq3lXsGZ9uyZ7c6BbOzin2aoraOuwDcK4IeUI4B-Ha/exec";
let remoteRevision = null;
let remotePlayoffEnabled=false;
let remoteTravelEnabled=false, remoteTrips=[], remoteCourseFlagsEnabled=false;
let remotePlayers = [];
let remoteCourses = [], remoteDefaultCourseId = null, remoteSchemaVersion = 1, remoteRoundMetadata = false;
const isRemote = () => true;
async function requestApi(body) {
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(API_URL)) throw new Error('Backend-Adresse ungültig.');
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),30000);
  try {
  const response = await fetch(API_URL, body ? {signal:controller.signal,method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(body),credentials:'omit',redirect:'follow'} : {signal:controller.signal,method:'GET',cache:'no-store',credentials:'omit',redirect:'follow'});
  if(!response.ok) throw new Error('Backend nicht erreichbar.');
  const data=await response.json();
  if(!data.ok) throw new Error(data.error||'Backend-Fehler');
  return data;
  } catch(e) { if(e.name==='AbortError')throw new Error('Zeitüberschreitung – bitte Daten aktualisieren und Speicherung prüfen.'); throw e; } finally {clearTimeout(timer);}
}
function playerId(name) {
  const p=remotePlayers.find(x=>x.name===name);
  if(!p)throw new Error('Spieler nicht gefunden: '+name);
  return p.id;
}
function playerName(id) {
  const p=remotePlayers.find(x=>x.id===id);
  if(!p)throw new Error('Spieler-ID nicht gefunden.');
  return p.name;
}
const SNAPSHOT_KEY='ege-shared-readonly-v1';
let snapshotInfo=null;
let lastLoadMs=null;
function decodeSnapshot(data) {
    if(data?.ok!==true||!Number.isSafeInteger(data.revision)||!Array.isArray(data.players)||!Array.isArray(data.days))throw new Error('Datenformat ungültig.');
    // This first integration supports the existing v1 rules only.
    if(data.activeRuleVersion!=='v1'||data.days.some(d=>d.ruleVersion!=='v1'))throw new Error('Regelversion noch nicht unterstützt.');
    remotePlayers=data.players;
    remoteSchemaVersion=Number(data.schemaVersion||1);
    remoteRoundMetadata=data.roundMetadata===true;
    remotePlayoffEnabled=data.playoffEnabled===true;
    remoteTravelEnabled=data.travelEnabled===true;
    remoteCourseFlagsEnabled=data.courseFlagsEnabled===true;
    remoteTrips=remoteTravelEnabled&&Array.isArray(data.trips)?data.trips.map(t=>({...t,players:t.players.map(p=>({...p,name:playerName(p.playerId)}))})):[];
    remoteCourses=Array.isArray(data.courses)?data.courses:[];
    remoteDefaultCourseId=data.defaultCourseId||null;
    const r=data.rules.v1;
    CONFIG.BEST_N=r.best_n; CONFIG.PLACE_POINTS=r.place_points; CONFIG.SPECIAL_POINTS=r.special_points; CONFIG.SPECIAL_COUNT=r.special_count; CONFIG.SPECIALS_ALWAYS_COUNT=r.specials_always_count; CONFIG.EXTRAS=CONFIG.EXTRAS.filter(x=>x.key!=='zehner');
    if(data.tennerEnabled===true&&typeof r.extras.zehner==='number')CONFIG.EXTRAS.splice(CONFIG.EXTRAS.findIndex(x=>x.key==='strafe'),0,{key:'zehner',label:'10er',short:'10er',pts:r.extras.zehner});
    CONFIG.EXTRAS.forEach(x=>x.pts=r.extras[x.key]);
    CONFIG.PLAYERS=remotePlayers.filter(p=>p.active).map(p=>p.name);
    const days=data.days.map(d=>({...d,playoffWinner:d.playoffWinnerId?playerName(d.playoffWinnerId):'',players:d.players.map(p=>({...p,name:playerName(p.playerId)})),specials:d.specials.map(s=>({...s,winner:s.winner?playerName(s.winner):''}))}));

    return days;
}
function readCachedSnapshot(){
    snapshotInfo=null;
    try {
      const c=JSON.parse(localStorage.getItem(SNAPSHOT_KEY)||'null');
      if(!c||!Number.isFinite(c.at)||Date.now()-c.at>86400000||c.at>Date.now())return null;
      const days=decodeSnapshot(c.data);
      snapshotInfo={revision:c.data.revision,at:c.at};
      return days;
    } catch {return null;}
}
const store = {
  async list() {
    remoteRevision=null;
    const start=performance.now();
    let data;try { data=await requestApi(); } finally {lastLoadMs=Math.round(performance.now()-start);}
    const days=decodeSnapshot(data);
    remoteRevision=data.revision;
    snapshotInfo={revision:data.revision,at:Date.now()};
    try { localStorage.setItem(SNAPSHOT_KEY,JSON.stringify({data,at:snapshotInfo.at})); } catch {}
    return days;
  },
  async save(day) {
    if(remoteRevision===null)throw new Error('Bitte Daten neu laden.');
    const d={id:day.id,date:day.date,course:day.course||'',mode:day.mode,players:day.players.map(p=>({playerId:playerId(p.name),brutto:num(p.brutto),vorgabe:num(p.vorgabe),...Object.fromEntries(CONFIG.EXTRAS.map(x=>[x.key,num(p[x.key])]))})),specials:day.players.length<3?[]:(day.specials||[]).map(s=>({name:s.name,winner:s.winner?playerId(s.winner):''}))};
    if(remoteRoundMetadata&&day.courseId){d.courseId=day.courseId;d.players.forEach((p,i)=>{p.hcpi=day.players[i].hcpi??null;p.manualHandicap=day.players[i].manualHandicap===true;});}
    if(day.tripId){if(!remoteTravelEnabled)throw Error('EGE-Reise noch nicht freigeschaltet.');d.tripId=day.tripId;d.tripRoundId=day.tripRoundId;}
    if(remotePlayoffEnabled)d.playoffWinnerId=day.playoffWinner?playerId(day.playoffWinner):null;
    const revision=remoteRevision;remoteRevision=null;
    const result=await requestApi({action:'saveDay',expectedRevision:revision,day:d});
    remoteRevision=result.revision;
    if(result.warning)alert(result.warning);
  },
  async remove(id) {
    if(remoteRevision===null)throw new Error('Bitte Daten neu laden.');
    const revision=remoteRevision;remoteRevision=null;
    const result=await requestApi({action:'deleteDay',expectedRevision:revision,id});
    remoteRevision=result.revision;
    if(result.warning)alert(result.warning);
  }
};

function regularCourse(c){return remoteCourseFlagsEnabled?c.regular===true:c.active===true;}
function travelCourse(c){return c.holes===18&&(remoteCourseFlagsEnabled?c.travel===true:c.active===true);}
