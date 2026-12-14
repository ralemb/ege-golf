// Pure schema migration. No production I/O.
const V1_HEADERS={Spieltage:'id datum golfplatz modus sonderwertungen_json regelversion revision erstellt_utc geaendert_utc geloescht_utc',Ergebnisse:'spieltag_id spieler_id brutto vorgabe birdie eagle ass lady vierputt strafe',Spieler:'id anzeigename aktiv',Regeln:'version schluessel wert_json',Einstellungen:'schluessel wert','Änderungsprotokoll':'revision zeit_utc aktion spieltag_id backup_vorher backup_nachher status'};
const V2_HEADERS={...V1_HEADERS,Spieltage:V1_HEADERS.Spieltage+' platz_id platz_snapshot_json',Ergebnisse:V1_HEADERS.Ergebnisse+' hcpi_snapshot vorgabe_berechnet vorgabe_manuell',Spieler:V1_HEADERS.Spieler+' hcpi',Golfplätze:'id anlage variante lochzahl par cr slope aktiv'};
const HOME_ROWS=[['re-18','GC Recklinghausen','1–18',18,72,71.7,131,true],['re-9a','GC Recklinghausen','1–9',9,35,35.5,130,true],['re-9b','GC Recklinghausen','10–18',9,37,36.1,134,true]];
function validateShape(s,headers){
 if(!s||typeof s!=='object')throw Error('Missing state');
 for(const [name,h] of Object.entries(headers)){
  if(!Array.isArray(s[name])||s[name].some(r=>!Array.isArray(r)||r.length!==h.split(' ').length||r.some(v=>!['string','number','boolean'].includes(typeof v)||(typeof v==='number'&&!Number.isFinite(v)))))throw Error('Invalid '+name);
 }
}
function migrateState(s){
 const version=s?.Einstellungen?.filter(r=>r[0]==='schema_version');
 if(version?.length!==1)throw Error('Missing or duplicate schema version');
 const v=String(version[0][1]);
 if(v==='2'){validateShape(s,V2_HEADERS);return JSON.parse(JSON.stringify(s));}
 if(v!=='1')throw Error('Unsupported schema');
 validateShape(s,V1_HEADERS);
 const n=JSON.parse(JSON.stringify(s));
 if(Object.hasOwn(n,'Golfplätze')||n.Einstellungen.some(r=>r[0]==='standard_platz_id'))throw Error('Unexpected partial migration');
 n.Spieler.forEach(r=>r.push(''));
 n.Spieltage.forEach(r=>r.push('',''));
 n.Ergebnisse.forEach(r=>r.push('','',''));
 n.Golfplätze=HOME_ROWS.map(r=>[...r]);
 n.Einstellungen.find(r=>r[0]==='schema_version')[1]='2';
 n.Einstellungen.push(['standard_platz_id','re-18']);
 validateShape(n,V2_HEADERS);
 return n;
}
if(typeof module!=='undefined')module.exports={V1_HEADERS,V2_HEADERS,migrateState};
