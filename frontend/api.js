const demoKey = 'ege-original-look-demo-v1';
function demoDays() {
  const year = new Date().getFullYear();
  return Array.from({length:10}, (_,i)=>({
    id:'demo-'+i, date:year+'-'+String(3+Math.floor(i/2)).padStart(2,'0')+'-'+(i%2?'21':'07'),
    course:'Demo Golfclub', mode:i%3===0?'netto':'brutto',
    players:CONFIG.PLAYERS.slice(0,i===2?2:i===4?3:4).map((name,j)=>({
      name,brutto:80+(i*7+j*11)%24,vorgabe:10+j*3,birdie:(i+j)%3===0?1:0,eagle:0,ass:0,lady:0,vierputt:(i+j)%5===0?1:0,strafe:0
    })),
    specials:i===2?[]:[{name:'Nearest to the Pin',winner:CONFIG.PLAYERS[i%3]},{name:'Longest Drive',winner:CONFIG.PLAYERS[(i+1)%3]}]
  }));
}
const localStore = {
  async list() { const raw=localStorage.getItem(demoKey); return raw===null?demoDays():JSON.parse(raw); },
  async save(day) { const days=(await this.list()).filter(d=>d.id!==day.id);days.push(day);localStorage.setItem(demoKey,JSON.stringify(days)); },
  async remove(id) { localStorage.setItem(demoKey,JSON.stringify((await this.list()).filter(d=>d.id!==id))); }
};


// Set only to our own deployed /exec URL after integration tests.
// Empty means explicit local demo; network errors never fall back to demo.
const API_URL = '';
let remoteRevision = null;
let remotePlayers = [];
const isRemote = () => API_URL !== '';
async function requestApi(body) {
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(API_URL)) throw new Error('Backend-Adresse ungültig.');
  const response = await fetch(API_URL, body ? {method:'POST',headers:{'Content-Type':'text/plain;charset=UTF-8'},body:JSON.stringify(body),credentials:'omit',redirect:'follow'} : {method:'GET',cache:'no-store',credentials:'omit',redirect:'follow'});
  if(!response.ok) throw new Error('Backend nicht erreichbar.');
  const data=await response.json();
  if(!data.ok) throw new Error(data.error||'Backend-Fehler');
  return data;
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
const store = {
  async list() {
    if(!isRemote())return localStore.list();
    remoteRevision=null;
    const data=await requestApi();
    // This first integration supports the existing v1 rules only.
    if(data.activeRuleVersion!=='v1'||data.days.some(d=>d.ruleVersion!=='v1'))throw new Error('Regelversion noch nicht unterstützt.');
    remotePlayers=data.players;
    CONFIG.PLAYERS=remotePlayers.filter(p=>p.active).map(p=>p.name);
    const days=data.days.map(d=>({...d,players:d.players.map(p=>({...p,name:playerName(p.playerId)})),specials:d.specials.map(s=>({...s,winner:s.winner?playerName(s.winner):''}))}));
    remoteRevision=data.revision;
    return days;
  },
  async save(day) {
    if(!isRemote())return localStore.save(day);
    if(remoteRevision===null)throw new Error('Bitte Daten neu laden.');
    const d={id:day.id,date:day.date,course:day.course||'',mode:day.mode,players:day.players.map(p=>({playerId:playerId(p.name),brutto:num(p.brutto),vorgabe:num(p.vorgabe),...Object.fromEntries(CONFIG.EXTRAS.map(x=>[x.key,num(p[x.key])]))})),specials:day.players.length<3?[]:(day.specials||[]).map(s=>({name:s.name,winner:s.winner?playerId(s.winner):''}))};
    const revision=remoteRevision;remoteRevision=null;
    const result=await requestApi({action:'saveDay',expectedRevision:revision,day:d});
    remoteRevision=result.revision;
    if(result.warning)alert(result.warning);
  },
  async remove(id) {
    if(!isRemote())return localStore.remove(id);
    if(remoteRevision===null)throw new Error('Bitte Daten neu laden.');
    const revision=remoteRevision;remoteRevision=null;
    const result=await requestApi({action:'deleteDay',expectedRevision:revision,id});
    remoteRevision=result.revision;
    if(result.warning)alert(result.warning);
  }
};
