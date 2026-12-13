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
const store = {
  async list() { const raw=localStorage.getItem(demoKey); return raw===null?demoDays():JSON.parse(raw); },
  async save(day) { const days=(await this.list()).filter(d=>d.id!==day.id);days.push(day);localStorage.setItem(demoKey,JSON.stringify(days)); },
  async remove(id) { localStorage.setItem(demoKey,JSON.stringify((await this.list()).filter(d=>d.id!==id))); }
};

