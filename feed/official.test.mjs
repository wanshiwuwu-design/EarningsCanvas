import test from 'node:test';
import assert from 'node:assert/strict';
import {applyReleases} from './official.mjs';
import {readFileSync} from 'node:fs';
const row=['msft',2027,1,'2026-07-01','2026-09-30','2026-10-28','0001193125-26-436133',92279,29720,45915,9324,36629,{'研发':9047,'销售及营销':5716,'一般及行政':1881},'https://www.sec.gov/Archives/edgar/data/789019/000119312526436133/msft-20260930.htm','10-Q'];
const q=JSON.parse(readFileSync(new URL('../app/quarterly-financials.json',import.meta.url))).companies.msft;
const seed={...q,records:[{...q.records[0],id:'2026-q4',fiscalYear:2026,quarter:4,startDate:'2026-04-01',endDate:'2026-06-30'}]};
const run=r=>applyReleases('msft',seed,seed,[r,r],new Date('2026-12-20'));
test('verified SEC quarter from release queue is appended once',()=>{
 const r=run(row);
 assert.equal(r.quarterly.records.length,2);assert.equal(r.quarterly.records.at(-1).netIncome,36.629);
 assert.equal(r.quarterly.records.at(-1).revenue,92.279);assert.equal(seed.records.length,1);
});
test('a gap, non-SEC link and broken amounts fail before writing',()=>{
 for(const [i,v] of [[2,2],[3,'2026-06-01'],[7,100],[13,'https://example.org/']]){
  const bad=[...row];bad[i]=v;assert.throws(()=>run(bad));
 }
});
