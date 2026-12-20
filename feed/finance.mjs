// Pure parser for https://data.sec.gov/api/xbrl/companyfacts/CIK##########.json.
// Inputs and outputs are EarningsCanvas companies, not whole snapshot files.
const CIK = {
  msft: 789019, aapl: 320193, nvda: 1045810, goog: 1652044,
  amzn: 1018724, meta: 1326801, tsla: 1318605, tsm: 1046179,
  avgo: 1730168, intc: 50863, amd: 2488, brk: 1067983,
};
const contract = 'RevenueFromContractWithCustomerExcludingAssessedTax';
const pretax = 'IncomeLossFromContinuingOperationsBeforeIncomeTaxesExtraordinaryItemsNoncontrollingInterest';
const us = {
  revenue: [contract, 'Revenues', 'SalesRevenueNet'],
  grossProfit: ['GrossProfit'],
  cost: ['CostOfRevenue', 'CostOfGoodsAndServicesSold'],
  operatingIncome: ['OperatingIncomeLoss'],
  netIncome: ['NetIncomeLoss'],
  incomeTax: ['IncomeTaxExpenseBenefit'],
  rd: ['ResearchAndDevelopmentExpense'],
  marketing: ['SellingAndMarketingExpense'],
  administration: ['GeneralAndAdministrativeExpense'],
  sga: ['SellingGeneralAndAdministrativeExpense'],
};
const tw = {
  revenue: ['RevenueFromContractsWithCustomers', 'Revenue'],
  grossProfit: ['GrossProfit'],
  cost: ['CostOfSales'],
  operatingIncome: ['ProfitLossFromOperatingActivities'],
  netIncome: ['ProfitLossAttributableToOwnersOfParent'],
  incomeTax: ['IncomeTaxExpenseContinuingOperations'],
};
function concepts(id) {
  if (id === 'tsm') return tw;
  // The existing BRK series uses ASC 606 customer contracts, not all insurance
  // premiums + investments. Preserve this definition across periods.
  if (id === 'brk') return {
    revenue: [contract], cost: ['CostsAndExpenses'], operatingIncome: [pretax],
    netIncome: ['NetIncomeLoss'], incomeTax: ['IncomeTaxExpenseBenefit'],
  };
  if (id === 'avgo') return { ...us, netIncome: ['NetIncomeLoss', 'ProfitLoss'] };
  if (id === 'nvda' || id === 'goog') return { ...us, revenue: ['Revenues', contract] };
  return us;
}

const DAY = 86400000;
function day(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  const n = Date.parse(date);
  return Number.isFinite(n) && new Date(n).toISOString().slice(0, 10) === date ? n / DAY : NaN;
}
function nextDay(date) {
  return new Date((day(date) + 1) * DAY).toISOString().slice(0, 10);
}
const round = n => Math.round(n * 1e6) / 1e6; // billions, accurate to 1,000
const seriesKey = r => r.fiscalYear * 4 + r.quarter;
const primary = ['revenue', 'grossProfit', 'operatingIncome', 'incomeTax', 'netIncome'];

// SEC fy/fp identify the filing's focus, including on its comparative rows.
// Never combine data from separate accessions, periods or currencies. Ignore
// YTD rows and old comparatives even when fy/fp match the new quarter.
function collect(id, raw, sinceYear, currency) {
  const profile = concepts(id);
  const tags = new Set(Object.values(profile).flat());
  const groups = new Map();
  for (const tag of tags) {
    const values = raw[tag]?.units?.[currency];
    if (!Array.isArray(values)) continue;
    for (const f of values) {
      if (!f || !Number.isFinite(f.val) || !Number.isInteger(f.fy) || f.fy < sinceYear) continue;
      const form = String(f.form).replace(/\/A$/, '');
      const full = form === (id === 'tsm' ? '20-F' : '10-K') && f.fp === 'FY';
      const interim = form === '10-Q' && id !== 'tsm' && /^Q[123]$/.test(f.fp);
      if (!full && !interim) continue;
      if (!/^\d{10}-\d{2}-\d{6}$/.test(f.accn)) continue;
      const end = day(f.end), span = end - day(f.start) + 1, lag = day(f.filed) - end;
      if (!(lag >= 0 && lag <= (full ? 190 : 90))) continue;
      const annual = full && span >= 350 && span <= 380;
      if (!annual && (id === 'tsm' || !(span >= 77 && span <= 105))) continue;
      if (id === 'tsm' && f.end !== f.fy + '-12-31') continue;
      const quarter = annual ? 0 : full ? 4 : Number(f.fp[1]);
      const key = [f.accn, f.form, f.filed, f.fy, f.start, f.end, quarter].join(':');
      if (!groups.has(key)) groups.set(key, {
        fiscalYear: f.fy, quarter, startDate: f.start, endDate: f.end,
        filedDate: f.filed, accession: f.accn, filingCik: String(CIK[id]),
        amended: f.form.endsWith('/A'), values: new Map(),
      });
      const m = groups.get(key).values;
      // Ambiguous duplicate facts cannot be selected by array ordering.
      m.set(tag, m.has(tag) && m.get(tag) !== f.val ? NaN : f.val);
    }
  }
  const result = [];
  for (const { values, ...period } of groups.values()) {
    const fields = {};
    for (const [name, keys] of Object.entries(profile)) {
      const key = keys.find(k => values.has(k));
      if (key && Number.isFinite(values.get(key))) fields[name] = round(values.get(key) / 1e9);
    }
    if (fields.grossProfit == null && fields.cost != null) {
      fields.grossProfit = round(fields.revenue - fields.cost);
    }
    if (fields.cost != null && Math.abs(fields.revenue - fields.cost - fields.grossProfit) > 0.002) continue;
    const split = [];
    if (fields.rd != null) {
      split.push({ name: '研发', value: fields.rd });
      if (fields.marketing != null && fields.administration != null) {
        split.push({ name: '销售与市场', value: fields.marketing },
                   { name: '一般及行政', value: fields.administration });
      } else if (fields.sga != null) split.push({ name: '销售、一般及行政', value: fields.sga });
    }
    const r = record(id, period, fields, split);
    if (r) result.push({ r, period });
  }
  return result.sort((a, b) => a.r.filedDate.localeCompare(b.r.filedDate)
    || a.r.accession.localeCompare(b.r.accession));
}

function record(id, period, fields, split) {
  if (!primary.every(key => Number.isFinite(fields[key]))) return null;
  const { fiscalYear, endDate, filedDate, accession, filingCik, quarter, startDate } = period;
  const { revenue, grossProfit, operatingIncome, incomeTax, netIncome } = fields;
  if (!(revenue > 0) || grossProfit > revenue + 0.002) return null;
  const costRevenue = round(revenue - grossProfit);
  const operatingExpenses = round(grossProfit - operatingIncome);
  // This residual includes non-controlling interests and any below-tax items,
  // so the diagram reconciles to net income attributable to the parent.
  const otherIncome = round(netIncome + incomeTax - operatingIncome);
  const total = round(split.reduce((sum, e) => sum + e.value, 0));
  const expenses = split.length > 1 && Math.abs(total - operatingExpenses) < 0.000001
    ? split : [{ name: '营业费用（主表勾稽）', value: operatingExpenses }];
  return {
    fiscalYear, endDate, filedDate, accession, filingCik,
    revenue, grossProfit, operatingIncome, incomeTax, netIncome,
    costRevenue, operatingExpenses, otherIncome, expenses,
    ...(id === 'brk' ? { pretaxIncome: operatingIncome } : {}),
    ...(id === 'tsm' ? { basis: 'ifrs-iasb' } : {}),
    ...(quarter ? { id: fiscalYear + '-q' + quarter, quarter, startDate,
      dataStatus: period.derived ? 'derived-q4' : 'reported' } : {}),
  };
}

function fourthQuarter(id, annual, quarters, startDate) {
  const fy = annual.fiscalYear;
  const prior = [1, 2, 3].map(q => quarters.get(fy * 4 + q));
  if (prior.some((r, i) => !r || r.quarter !== i + 1 || r.fiscalYear !== fy
    || r.startDate !== (i ? nextDay(prior[i-1].endDate) : startDate))) return null;
  const duration = day(annual.endDate) - day(prior[2].endDate);
  if (!(duration >= 77 && duration <= 105)) return null;
  const diff = key => round(annual[key] - prior.reduce((sum, r) => sum + r[key], 0));
  const fields = Object.fromEntries(primary.map(k => [k, diff(k)]));
  const split = [];
  for (const e of annual.expenses) {
    const parts = prior.map(r => r.expenses?.find(v => v.name === e.name)?.value);
    if (parts.some(v => !Number.isFinite(v))) { split.length = 0; break; }
    split.push({ name: e.name, value: round(e.value - parts.reduce((s, v) => s + v, 0)) });
  }
  return record(id, { ...annual, quarter: 4, startDate: nextDay(prior[2].endDate),
    derived: true }, fields, split);
}

/**
 * Append validated filings and allow same-period, later filed amendments.
 * Never mutate inputs. No network or clock. Returns rolling 15Y / 20Q unless
 * options.keepAll is true. A malformed source throws; incomplete periods skip.
 * Non-iXBRL Taiwan interim data needs a separate provider.
 */
export function mergeFacts(id, annualCompany, quarterlyCompany, companyFacts, options = {}) {
  const currency = id === 'tsm' ? 'TWD' : 'USD';
  if (!Object.hasOwn(CIK, id) || Number(companyFacts?.cik) !== CIK[id]
    || [annualCompany, quarterlyCompany].some(c => !c || c.id !== id
      || Number(c.cik) !== CIK[id] || (c.currency || 'USD') !== currency || !Array.isArray(c.records))) {
    throw new TypeError('Company, currency or CIK mismatch: ' + id);
  }
  const raw = companyFacts.facts?.[id === 'tsm' ? 'ifrs-full' : 'us-gaap'];
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) throw new TypeError('Missing SEC taxonomy: ' + id);
  const annual = new Map(annualCompany.records.map(r => [r.fiscalYear, r]));
  const quarters = new Map(quarterlyCompany.records.map(r => [seriesKey(r), r]));
  let year = Math.max(0, ...annual.keys());
  const quarter = Math.max(0, ...quarters.keys());
  const candidates = collect(id, raw, Math.min(year, quarter ? Math.floor((quarter - 1) / 4) + 1 : 0), currency);
  const starts = new Map();
  function newer(r, prev, amended) {
    return amended && r.endDate === prev.endDate && r.filedDate > prev.filedDate;
  }
  for (const { r, period } of candidates) {
    if (r.quarter) continue;
    const y = r.fiscalYear;
    const prev = annual.get(y);
    if (!prev && year && (y !== year + 1 || period.startDate !== nextDay(annual.get(year).endDate))) continue;
    if (!prev || newer(r, prev, period.amended)) {
      annual.set(y, r);
      year = Math.max(year, y);
    }
    if (annual.get(y).accession === r.accession) starts.set(y, period.startDate);
  }

  const pending = new Map();
  for (const { r, period } of candidates) {
    if (!r.quarter) continue;
    const key = seriesKey(r);
    const prev = quarters.get(key) || pending.get(key);
    if (prev && !newer(r, prev, period.amended)) continue;
    if (r.quarter === 4 && annual.get(r.fiscalYear)?.accession !== r.accession) continue;
    if (prev && prev.startDate !== r.startDate) continue;
    if (quarters.has(key)) quarters.set(key, r);
    else if (key > quarter) pending.set(key, r);
  }
  // Consecutive periods matter: the chart computes YoY via index-4 and QoQ
  // via index-1. Do not append across a missing or malformed quarter.
  // Reconcile previously derived Q4 when a 10-K/A, or any of Q1-Q3,
  // was amended. Never replace a directly reported fourth quarter.
  if (id !== 'tsm') for (const [fy, start] of starts) {
    const previous = quarters.get(fy * 4 + 4);
    if (previous?.dataStatus !== 'derived-q4') continue;
    const full = annual.get(fy);
    const revised = full.accession !== previous.accession ||
      [1, 2, 3].some(q => quarters.get(fy * 4 + q)?.filedDate > previous.filedDate);
    if (!revised) continue;
    const corrected = fourthQuarter(id, full, quarters, start);
    if (corrected) quarters.set(fy * 4 + 4, corrected);
  }
  const last = Math.max(quarter, year * 4 + 4, ...pending.keys());
  let key = quarter ? quarter + 1 : Math.min(...pending.keys());
  for (; key <= last; key++) {
    const prev = quarters.get(key - 1);
    let r = pending.get(key);
    if (!r && id !== 'tsm' && key % 4 === 0) {
      const y = key / 4 - 1;
      if (starts.has(y)) r = fourthQuarter(id, annual.get(y), quarters, starts.get(y));
    }
    if (!r || (prev && r.startDate !== nextDay(prev.endDate))) break;
    quarters.set(key, r);
  }
  const out = (company, rows, count) => {
    const records = [...rows.values()].sort((a, b) => a.endDate.localeCompare(b.endDate));
    return { ...company, records: options.keepAll ? records : records.slice(-count) };
  };
  return { annual: out(annualCompany, annual, 15), quarterly: out(quarterlyCompany, quarters, 20) };
}
