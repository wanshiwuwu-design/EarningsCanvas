// The TWSE table reports cumulative consolidated results in NT$ thousands.
// Keep integer thousands until deriving the standalone quarter. The UI uses
// billions of NT$, with net income attributable to owners of the parent.
export const TWSE_URL = 'https://openapi.twse.com.tw/v1/opendata/t187ap06_L_ci';
const FIELDS = ['營業收入', '營業毛利（毛損）淨額', '營業利益（損失）',
  '稅前淨利（淨損）', '所得稅費用（利益）', '淨利（淨損）歸屬於母公司業主'];
const billion = n => n / 1_000_000;
const end = (year, q) => year + ['','-03-31','-06-30','-09-30','-12-31'][q];
const quarterNo = r => r.fiscalYear * 4 + r.quarter;
const reportUrl = (year, q) => 'https://investor.tsmc.com/english/quarterly-results/' + year + '/q' + q;
function checkCompany(a, q) {
  for (const c of [a,q]) {
    if (c.id !== 'tsm' || c.currency !== 'TWD' || Number(c.cik) !== 1046179 || !Array.isArray(c.records))
      throw new Error('Expected the TSM consolidated NT$ series');
  }
}
function makeRecord(y, q, values, source) {
  const [rev, gross, op, pretax, tax, parent] = values;
  if (!values.every(Number.isSafeInteger) || rev <= 0 || rev < gross)
    throw new Error('Invalid TSMC period amounts');
  const opex = billion(gross-op);
  return {
    fiscalYear:y, endDate:end(y, q || 4), filingCik:'1046179', ...source,
    revenue:billion(rev), costRevenue:billion(rev-gross), grossProfit:billion(gross),
    operatingExpenses:opex, expenses:[{name:'营业费用净额',value:opex}],
    operatingIncome:billion(op), pretaxIncome:billion(pretax), incomeTax:billion(tax),
    noncontrollingIncome:billion(pretax-tax-parent), netIncome:billion(parent),
    // Net non-operating income less the portion belonging to minority holders.
    otherIncome:billion(parent+tax-op),
    ...(q ? {id:y+'-q'+q, quarter:q, startDate:y+['','-01-01','-04-01','-07-01','-10-01'][q],
      dataStatus:q===4?'derived-q4':'reported'} : {})
  };
}

// Official standalone financial statements, pages 5–6, lines 4000, 5950,
// 6900, 7900, 7950 and 8610. Dates and accession numbers are for disclosures.
// https://investor.tsmc.com/sites/ir/financial-report/2026/TSMC%202026Q1%20Consolidated%20Financial%20Statements_E.pdf
// https://investor.tsmc.com/sites/ir/financial-report/2026/TSMC%202026Q2%20Consolidated%20Financial%20Statements_C.pdf
// https://investor.tsmc.com/sites/ir/financial-report/2026/TSMC%202026Q3%20Consolidated%20Financial%20Statements_C.pdf
const reported = [
  ['2026-04-16','0001046179-26-000199',[1134103440,751295421,658966142,687799687,114998383,572479752]],
  ['2026-07-16','0001046179-26-000451',[1270380250,860310695,766602651,862430086,155649163,706561938]],
  ['2026-10-15','0001046179-26-000726',[1494243284,992378650,876445164,911038770,147697943,763064422]]
];

export function seedTaiwan(annualCompany, quarterlyCompany) {
  checkCompany(annualCompany, quarterlyCompany);
  const quarters = new Map(quarterlyCompany.records.map(r => [r.id, r]));
  const ytd = FIELDS.map(() => 0);
  for (const [index, [filedDate, accession, values]] of reported.entries()) {
    const q = index + 1;
    values.forEach((v, i) => { ytd[i] += v; });
    const r = makeRecord(2026, q, values, {filedDate,accession,sourceUrl:reportUrl(2026,q),
      sourceType:'tsmc-ir', twseYTD:[...ytd]});
    const existing = quarters.get(r.id);
    if (!existing || (!existing.accession && !existing.sourceType && existing.filedDate === existing.endDate))
      quarters.set(r.id, r);
  }
  const records = [...quarters.values()].sort((a,b) => quarterNo(a) - quarterNo(b)).slice(-20);
  return {annual:annualCompany, quarterly:{...quarterlyCompany, records}};
}

function amount(row, field) {
  const raw = String(row[field] ?? '').trim();
  const n = Number(raw);
  if (!/^-?\d+(?:\.0+)?$/.test(raw) || !Number.isSafeInteger(n))
    throw new Error('Missing or invalid TWSE field ' + field);
  return n;
}
function parseRow(row) {
  const y = amount(row,'年度') + 1911;
  const q = amount(row,'季別');
  const stamp = /^(\d{3})(\d\d)(\d\d)$/.exec(String(row['出表日期']));
  if (!stamp || y < 2000 || y > 2100 || q < 1 || q > 4) throw new Error('Invalid TWSE period');
  const date = (Number(stamp[1])+1911)+'-'+stamp[2]+'-'+stamp[3];
  if (!(Date.parse(date) > Date.parse(end(y,q))) || new Date(date).toISOString().slice(0,10) !== date)
    throw new Error('Invalid TWSE table date');
  const ytd = FIELDS.map(k => amount(row,k));
  const [rev,gross,op,pretax,tax,parent] = ytd;
  if (rev < gross || rev <= 0 || rev-gross !== amount(row,'營業成本') ||
      pretax-op !== amount(row,'營業外收入及支出') ||
      pretax-tax !== amount(row,'本期淨利（淨損）') ||
      pretax-tax-parent !== amount(row,'淨利（淨損）歸屬於非控制權益'))
    throw new Error('TSMC cumulative statement does not reconcile');
  return {y,q,ytd,date};
}

export function mergeTaiwan(annualCompany, quarterlyCompany, rows) {
  let {annual,quarterly} = seedTaiwan(annualCompany, quarterlyCompany);
  if (!Array.isArray(rows)) throw new Error('Expected a TWSE array');
  const matches = rows.filter(r => String(r?.['公司代號']) === '2330');
  if (!matches.length) throw new Error('Missing TWSE 2330 data');
  const parsed = matches.map(parseRow).sort((a,b) => a.y-b.y || a.q-b.q);
  for (const {y,q,ytd,date} of parsed) {
    // 出表日期 is the date of this table, not the filing date. Preserve the
    // original observation on retries, and never overwrite an SEC filing.
    const source = {accession:'', filedDate:'', sourceDate:date, sourceUrl:TWSE_URL, sourceType:'twse-ytd'};
    if (q === 4 && y > (annual.records.at(-1)?.fiscalYear || 0)) {
      const full = makeRecord(y,0,ytd,source);
      annual = {...annual, records:[...annual.records,full].slice(-15)};
    }
    const last = quarterly.records.at(-1);
    if (last && y*4+q <= quarterNo(last)) {
      const old = quarterly.records.find(r => r.fiscalYear === y && r.quarter === q);
      if (old?.twseYTD && ytd.some((v,i) => v !== old.twseYTD[i]))
        throw new Error('TSMC cumulative values changed: verify restatement before replacing history');
      continue;
    }
    const prior = q === 1 ? FIELDS.map(() => 0) : last?.twseYTD;
    if ((last && y*4+q !== quarterNo(last)+1) || !Array.isArray(prior) ||
        prior.length !== FIELDS.length || !prior.every(Number.isSafeInteger))
      throw new Error('TSMC ' + y + ' Q' + q + ': missing prior verified YTD, cannot derive a quarter');
    const values = ytd.map((v,i) => v-prior[i]);
    const r = makeRecord(y,q,values,{...source, twseYTD:ytd, ytdDerived:q>1});
    quarterly = {...quarterly, records:[...quarterly.records, r].slice(-20)};
  }
  return {annual,quarterly};
}
