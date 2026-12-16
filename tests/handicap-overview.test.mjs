import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {test} from 'node:test';
const source=readFileSync(new URL('../frontend/utils.js',import.meta.url),'utf8');
const ctx=vm.createContext({});vm.runInContext(source,ctx);
const calc=(h,c)=>vm.runInContext('coursePlayingHandicap('+JSON.stringify(h)+','+JSON.stringify(c)+')',ctx);
test('Spielvorgabe: bestehende 18- und 9-Loch-Berechnung',()=>{
 for(const h of [-2.1,0,12.7,16.1,16.7,19.2,54])for(const holes of [9,18]){
  const c={holes,slope:127,cr:holes===9?35.6:71.2,par:holes===9?36:72};
  assert.equal(calc(h,c),Math.round((holes===9?Math.round(h*5)/10:h)*c.slope/113+c.cr-c.par+1e-10));
 }
});
test('Spielvorgabe: fehlende Daten ergeben keine fiktive Null',()=>{
 assert.equal(calc(null,{holes:18,slope:113,cr:72,par:72}),null);
 assert.equal(calc(12.7,null),null);
 assert.equal(calc(12.7,{holes:9,slope:null,cr:36,par:36}),null);
});
