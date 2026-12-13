const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return isNaN(n) ? 0 : n; };
const fmt = n => { const r = Math.round(n * 10) / 10; return (Number.isInteger(r) ? r : r.toFixed(1)).toString().replace('.', ','); };
const signed = n => n > 0 ? '+' + fmt(n) : n < 0 ? '−' + fmt(-n) : '0';
const fmtDate = iso => { if (!iso) return ''; const [y, m, d] = iso.split('-'); return `${d}.${m}.${y}`; };
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
