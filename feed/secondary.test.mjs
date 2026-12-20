import {inspectStatement} from './secondary.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
const prev={records:[{quarter:2,fiscalYear:2027,revenue:96.221,netIncome:59.688}]};
const table=(n='65,287',rev='115,844',period='Q3 2027')=>'Millions USD<table>'+[['Fiscal Quarter',period],['Revenue',rev],['Net Income',n]].map(([k,v])=>'<tr><th>'+k+'</th><td>'+v+'</td></tr>').join('')+'</table>';
test('a new quarter is visible immediately as a separate release, never as an SEC filing',()=>{
 const {state,preview}=inspectStatement('nvda',prev,table());
 assert.equal(state,'preview');assert.equal(preview.revenue,115.844);assert.equal(preview.netIncome,65.287);
 assert.equal(prev.records.length,1);assert.equal(preview.filedDate,undefined);
 assert.equal(inspectStatement('nvda',{records:[preview]},table()).state,'crosscheck');
});
test('unknown units, inconsistent amounts and stale quarters fail closed',()=>{
 for(const html of [table('NA'),table(undefined,undefined,'Q2 2027'),table().replace('USD','CAD'),table('59000','96000','Q1 2027')])
   assert.throws(()=>inspectStatement('nvda',prev,html));
});
