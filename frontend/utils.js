const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isNaN(n) ? 0 : n; };
const fmt = n => { const r = Math.round(n * 10) / 10; return (Number.isInteger(r) ? r : r.toFixed(1)).toString().replace('.', ','); };
const signed = n => n > 0 ? '+' + fmt(n) : n < 0 ? '−' + fmt(-n) : '0';
const fmtDate = iso => { if (!iso) return ''; const [y, m, d] = iso.split('-'); return `${d}.${m}.${y}`; };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

// Shared course handicap for match entry and the current handicap overview.
function coursePlayingHandicap(h,c){
  if(!c||typeof h!=='number'||!Number.isFinite(h)||![9,18].includes(c.holes)||![c.slope,c.cr,c.par].every(Number.isFinite))return null;
  return Math.round((c.holes===9?Math.round(h*5)/10:h)*c.slope/113+c.cr-c.par+1e-10);
}
