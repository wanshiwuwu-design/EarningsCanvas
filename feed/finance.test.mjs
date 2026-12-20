import assert from 'node:assert/strict';
import test from 'node:test';
import { mergeFacts } from './finance.mjs';

const contract = 'RevenueFromContractWithCustomerExcludingAssessedTax';
const pretax = 'IncomeLossFromContinuingOperationsBeforeIncomeTaxesExtraordinaryItemsNoncontrollingInterest';
const ciks = { msft: 789019, aapl: 320193, nvda: 1045810, goog: 1652044, amzn: 1018724,
  meta: 1326801, tsla: 1318605, tsm: 1046179, avgo: 1730168, intc: 50863, amd: 2488, brk: 1067983 };
function company(id, records = []) {
  return { id, cik: String(ciks[id]).padStart(10, '0'), records, currency: id === 'tsm' ? 'TWD' : 'USD' };
}
function fixture(id, ...rows) {
  const taxonomy = {};
  for (const { numbers, unit = id === 'tsm' ? 'TWD' : 'USD', ...context } of rows) {
    for (const [tag, millions] of Object.entries(numbers)) {
      const concept = taxonomy[tag] ??= { units: {} };
      (concept.units[unit] ??= []).push({ ...context, val: Math.round(millions * 1e6) });
    }
  }
  return { cik: ciks[id], facts: { [id === 'tsm' ? 'ifrs-full' : 'us-gaap']: taxonomy } };
}
function reconciles(r) {
  assert.ok(Math.abs(r.revenue - r.costRevenue - r.grossProfit) < 1e-6);
  assert.ok(Math.abs(r.grossProfit - r.operatingExpenses - r.operatingIncome) < 1e-6);
  assert.ok(Math.abs(r.operatingIncome + r.otherIncome - r.incomeTax - r.netIncome) < 1e-6);
  assert.ok(Math.abs(r.expenses.reduce((sum, e) => sum + e.value, 0) - r.operatingExpenses) < 1e-6);
}

// SEC consolidated statements, $ millions. The accession links the fiscal period to EDGAR.
const q2 = {
  accn: '0001045810-26-000075', fy: 2027, fp: 'Q2', form: '10-Q',
  start: '2026-04-27', end: '2026-07-26', filed: '2026-08-26',
  numbers: { Revenues: 96221, CostOfRevenue: 24079, GrossProfit: 72142, OperatingIncomeLoss: 63734,
    IncomeTaxExpenseBenefit: 11819, NetIncomeLoss: 59688, ResearchAndDevelopmentExpense: 7054,
    SellingGeneralAndAdministrativeExpense: 1354 },
};
const q3 = {
  accn: '0001045810-26-000101', fy: 2027, fp: 'Q3', form: '10-Q',
  start: '2026-07-27', end: '2026-10-25', filed: '2026-12-09',
  numbers: { Revenues: 115844, CostOfRevenue: 29168, GrossProfit: 86676, OperatingIncomeLoss: 77520,
    IncomeTaxExpenseBenefit: 13730, NetIncomeLoss: 65287, ResearchAndDevelopmentExpense: 7454,
    SellingGeneralAndAdministrativeExpense: 1702 },
};
const nvBase = company('nvda', [{ id: '2027-q1', fiscalYear: 2027, quarter: 1,
  startDate: '2026-01-26', endDate: '2026-04-26' }]);
const nv = (...rows) => mergeFacts('nvda', company('nvda'), nvBase, fixture('nvda', ...rows));
test('NVDA fiscal Q2 and delayed Q3: single quarter only, no mutation or duplicate on replay', () => {
  const src = fixture('nvda', q3, q2, q3,
    { ...q3, start: '2026-01-26', numbers: { ...q3.numbers, Revenues: 293681 } },
    { ...q3, start: '2025-07-28', end: '2025-10-26' },
    { ...q3, unit: 'EUR', numbers: { NetIncomeLoss: 3 } });
  const before = JSON.stringify([src, nvBase]);
  const merged = mergeFacts('nvda', company('nvda'), nvBase, src);
  assert.equal(JSON.stringify([src, nvBase]), before);
  assert.deepEqual(merged.quarterly.records.map(r => r.id), ['2027-q1', '2027-q2', '2027-q3']);
  const r = merged.quarterly.records.at(-1);
  assert.equal(r.revenue, 115.844);
  assert.equal(r.netIncome, 65.287);
  assert.equal(r.expenses.length, 2);
  assert.equal(r.filingCik, '1045810');
  assert.equal(r.accession, q3.accn);
  reconciles(r);
  assert.deepEqual(mergeFacts('nvda', merged.annual, merged.quarterly, src), merged);
});

test('incomplete, cross-filing, invalid, conflicting or missing data cannot create a false quarter', () => {
  const { NetIncomeLoss, ...rest } = q2.numbers;
  for (const rows of [
    [q3], [{ ...q2, numbers: rest }, q3],
    [{ ...q2, numbers: rest }, { ...q2, numbers: { NetIncomeLoss }, accn: '0001045810-26-000076' }],
    [{ ...q2, numbers: { ...rest, NetIncomeLoss, GrossProfit: 1234 } }],
    [q2, { ...q2, numbers: { NetIncomeLoss: 0 } }],
    [{ ...q2, fp: 'Q3' }], [{ ...q2, form: '8-K' }],
    [{ ...q2, start: '2026-04-28' }], [{ ...q2, end: '2026-07-32' }],
    [{ ...q2, filed: '2026-06-15' }], [{ ...q2, unit: 'TWD' }],
  ]) assert.deepEqual(nv(...rows).quarterly, nvBase);
  assert.throws(() => mergeFacts('nvda', company('nvda'), nvBase, fixture('aapl', q2)), /CIK/);
  assert.throws(() => mergeFacts('nvda', company('nvda'), nvBase, { cik: 1045810 }), /taxonomy/);
});

const fy = {
  accn: '0000320193-26-000026', fy: 2026, fp: 'FY', form: '10-K',
  start: '2025-09-28', end: '2026-09-26', filed: '2026-11-03',
  numbers: { [contract]: 478834, CostOfGoodsAndServicesSold: 245232, GrossProfit: 233602,
    OperatingIncomeLoss: 158063, IncomeTaxExpenseBenefit: 27062, NetIncomeLoss: 132175 },
};
const previous = company('aapl', [{ fiscalYear: 2025, endDate: '2025-09-27' }]);
const firstThree = company('aapl', [
  ['2025-09-28', '2025-12-27', 143.756, 69.231, 50.852, 8.905, 42.097],
  ['2025-12-28', '2026-03-28', 111.184, 54.781, 35.885, 6.255, 29.578],
  ['2026-03-29', '2026-06-27', 109.417, 54.770, 35.695, 6.478, 29.789],
].map(([startDate, endDate, revenue, grossProfit, operatingIncome, incomeTax, netIncome], i) =>
  ({ fiscalYear: 2026, quarter: i + 1, id: '2026-q' + (i + 1), startDate, endDate,
    revenue, grossProfit, operatingIncome, incomeTax, netIncome })));
test('Apple 10-K less the exact contiguous Q1-Q3 agrees with the September earnings release', () => {
  const merged = mergeFacts('aapl', previous, firstThree, fixture('aapl', fy));
  const r = merged.quarterly.records.at(-1);
  assert.equal(merged.annual.records.at(-1).revenue, 478.834);
  assert.equal(r.id, '2026-q4');
  assert.equal(r.dataStatus, 'derived-q4');
  assert.equal(r.startDate, '2026-06-28');
  assert.deepEqual([r.revenue, r.grossProfit, r.operatingIncome, r.netIncome], [114.477, 54.82, 35.631, 30.711]);
  reconciles(r);
  const revised = { ...fy, filed: '2026-11-10', form: '10-K/A', accn: '0000320193-26-999999',
    numbers: { ...fy.numbers, NetIncomeLoss: 132176 } };
  const corrected = mergeFacts('aapl', merged.annual, merged.quarterly, fixture('aapl', revised, fy));
  assert.equal(corrected.quarterly.records.at(-1).netIncome, 30.712);
  assert.equal(corrected.quarterly.records.at(-1).accession, revised.accn);
  const missing = company('aapl', firstThree.records.slice(1));
  assert.deepEqual(mergeFacts('aapl', previous, missing, fixture('aapl', fy)).quarterly, missing);
});

test('ASC 606 contract revenue and consolidated pretax earnings remain distinct at Berkshire', () => {
  const src = fixture('brk', {
    accn: '0001193125-26-202243', fy: 2026, fp: 'Q1', form: '10-Q',
    start: '2026-01-01', end: '2026-03-31', filed: '2026-05-04',
    numbers: { [contract]: 63137, Revenues: 93675, CostsAndExpenses: 79927, [pretax]: 12319,
      IncomeTaxExpenseBenefit: 2140, ProfitLoss: 10179, NetIncomeLoss: 10106 },
  });
  const r = mergeFacts('brk', company('brk'), company('brk'), src).quarterly.records[0];
  assert.deepEqual([r.revenue, r.pretaxIncome, r.netIncome], [63.137, 12.319, 10.106]);
  reconciles(r);
});

test('TSM 20-F reads TWD IFRS attributable income, never fills local quarterly data from a different basis', () => {
  const annual = { accn: '0001628280-26-025362', fy: 2025, fp: 'FY', form: '20-F',
    start: '2025-01-01', end: '2025-12-31', filed: '2026-04-16',
    numbers: { RevenueFromContractsWithCustomers: 3809054.3, CostOfSales: 1527760.3,
      GrossProfit: 2281294, ProfitLossFromOperatingActivities: 1936091.7,
      IncomeTaxExpenseContinuingOperations: 346529.8, ProfitLoss: 1695124.9,
      ProfitLossAttributableToOwnersOfParent: 1697604 } };
  const src = fixture('tsm', annual, { ...annual, unit: 'USD', numbers: { RevenueFromContractsWithCustomers: 121423.5 } });
  const merged = mergeFacts('tsm', company('tsm'), company('tsm'), src);
  assert.equal(merged.quarterly.records.length, 0);
  const r = merged.annual.records[0];
  assert.equal(r.basis, 'ifrs-iasb');
  assert.deepEqual([r.revenue, r.netIncome], [3809.0543, 1697.604]);
  reconciles(r);
});

test('normal revenue and cost variants, signed taxes, losses, AVGO ProfitLoss fallback', () => {
  for (const id of ['msft', 'goog', 'amzn', 'meta', 'avgo', 'intc', 'amd', 'tsla']) {
    const sales = id === 'goog' ? 'Revenues' : contract;
    const cost = ['msft', 'amzn', 'intc', 'amd'].includes(id) ? 'CostOfGoodsAndServicesSold' : 'CostOfRevenue';
    const income = id === 'avgo' ? 'ProfitLoss' : 'NetIncomeLoss';
    const numbers = { [sales]: 20000, [cost]: 14500, [income]: -300, OperatingIncomeLoss: -400, IncomeTaxExpenseBenefit: -100 };
    const r = mergeFacts(id, company(id), company(id), fixture(id, { ...q2, numbers })).quarterly.records[0];
    assert.deepEqual([r.revenue, r.grossProfit, r.incomeTax, r.netIncome], [20, 5.5, -0.1, -0.3]);
    reconciles(r);
  }
});

test('rolling windows are bounded by default, full readback can explicitly retain history', () => {
  const a = company('nvda', Array.from({ length: 16 }, (_, i) => ({ fiscalYear: 2011+i, endDate: (2011+i) + '-01-31' })));
  const q = company('nvda', Array.from({ length: 20 }, (_, i) =>
    ({ quarter: i%4+1, fiscalYear: 2022 + Math.floor(i/4), endDate: (2022+Math.floor(i/4)) + '-0' + (i%4+1) + '-01' })));
  q.records.push(nvBase.records[0]);
  const src = fixture('nvda', q2, q3);
  const window = mergeFacts('nvda', a, q, src);
  const all = mergeFacts('nvda', a, q, src, { keepAll: true });
  assert.deepEqual(window.annual.records, all.annual.records.slice(-15));
  assert.deepEqual(window.quarterly.records, all.quarterly.records.slice(-20));
  assert.equal(all.quarterly.records.length, 23);
  assert.equal(all.annual.records.length, 16);
});
