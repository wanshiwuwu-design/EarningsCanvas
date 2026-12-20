import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeTaiwan, seedTaiwan} from './taiwan.mjs';

const company = {id:'tsm', currency:'TWD', cik:'0001046179', records:[]};
const old = {...company, records:[{
  fiscalYear:2026, quarter:1, id:'2026-q1', revenue:1134.103,
  endDate:'2026-03-31', filedDate:'2026-03-31', accession:''
}]};
// TWSE company 2330 as of 2026-12-20. Same YTD values as the TSMC consolidated
// statements on 2026-09-30 and SEC accession 0001046179-26-000797.
const row = {
  '出表日期':'1151220','年度':'115','季別':'3','公司代號':'2330','公司名稱':'台積電',
  '營業收入':'3898726974.00','營業成本':'1294742208.00','營業毛利（毛損）淨額':'2603984766.00',
  '營業利益（損失）':'2302013957.00','營業外收入及支出':'159254586.00',
  '稅前淨利（淨損）':'2461268543.00','所得稅費用（利益）':'418345489.00',
  '本期淨利（淨損）':'2042923054.00','淨利（淨損）歸屬於母公司業主':'2042106112.00',
  '淨利（淨損）歸屬於非控制權益':'816942.00'
};

test('TWSE YTD matches Q1–Q3 standalone IR figures, never overwrite reported quarters', () => {
  const result = mergeTaiwan(company,old,[{'公司代號':'1101'},row]);
  assert.equal(old.records.length,1);
  const [q1,q2,q3] = result.quarterly.records;
  assert.equal(q1.revenue,1134.103440);
  assert.equal(q2.revenue,1270.380250);
  assert.equal(q3.revenue,1494.243284);
  assert.equal(q3.netIncome,763.064422);
  assert.equal(q3.noncontrollingIncome,0.276405);
  assert.equal(q3.filedDate,'2026-10-15');
  for (const r of result.quarterly.records) {
    assert.ok(Math.abs(r.operatingIncome+r.otherIncome-r.incomeTax-r.netIncome)<1e-8);
    assert.ok(Math.abs(r.revenue-r.costRevenue-r.grossProfit)<1e-8);
  }
  assert.deepEqual(mergeTaiwan(result.annual,result.quarterly,[row]),result);
});

test('synthetic quarterly arithmetic, fiscal year reset, rolling window, retry safety', () => {
  // Add deliberately artificial amounts to the known nine-month values.
  const full = {...row,'季別':'4','出表日期':'1160202','營業收入':'4898726974.00',
    '營業成本':'1694742208.00','營業毛利（毛損）淨額':'3203984766.00',
    '營業利益（損失）':'2802013957.00','稅前淨利（淨損）':'2961268543.00',
    '所得稅費用（利益）':'518345489.00','本期淨利（淨損）':'2442923054.00',
    '淨利（淨損）歸屬於母公司業主':'2442106112.00'};
  const {annual,quarterly} = mergeTaiwan(company,old,[full]);
  const q4 = quarterly.records.at(-1);
  assert.equal(q4.dataStatus,'derived-q4');
  assert.equal(q4.revenue,1000);
  assert.equal(q4.operatingIncome,500);
  assert.equal(q4.netIncome,400);
  assert.equal(q4.filedDate,'');
  assert.equal(q4.sourceDate,'2027-02-02');
  assert.equal(annual.records.at(-1).revenue,4898.726974);
  assert.deepEqual(mergeTaiwan(annual,quarterly,[{...full,'出表日期':'1160203'}]),{annual,quarterly});
  const q1 = {...row,'年度':'116','季別':'1','出表日期':'1160402'};
  const q2 = {...full,'年度':'116','季別':'2','出表日期':'1160702'};
  const result = mergeTaiwan(annual,quarterly,[q2,q1]).quarterly.records;
  assert.equal(result.at(-2).revenue,3898.726974);
  assert.equal(result.at(-1).revenue,1000);
  assert.equal(result.at(-1).ytdDerived,true);
  const archive = {...company,records:Array.from({length:20},(_,i) => ({
    id:'archive'+i,fiscalYear:2021+Math.floor(i/4),quarter:i%4+1}))};
  assert.equal(seedTaiwan(company,archive).quarterly.records.length,20);
});

test('reject missing periods, invalid numerics, unreconciled totals and unrelated companies', () => {
  for (const diff of [
    {'年度':'116','季別':'2','出表日期':'1160702'}, {'營業收入':''}, {'本期淨利（淨損）':'1'},
    {'公司代號':'1234'}, {'出表日期':'1150930'}, {'所得稅費用（利益）':'-'},
    {'營業收入':'3898726975','營業成本':'1294742209'}
  ]) assert.throws(()=>mergeTaiwan(company,old,[{...row,...diff}]));
  assert.throws(()=>seedTaiwan({...company,currency:'USD'},old));
});
