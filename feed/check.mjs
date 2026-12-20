// Used at ingestion and in the browser before adopting remote updates.
export function validateCompany(c,id,mode,base){
  function check(ok,why){ if (!ok) throw new Error(id+' '+mode+' '+why); }
  const q=mode==='quarterly';
  check(c?.id===id && /^\d{10}$/.test(c.cik) && (c.currency||'USD')===(id==='tsm'?'TWD':'USD'),'identity');
  check(Array.isArray(c.records) && c.records.length>0 && c.records.length<=(q?20:15),'size');
  if(base) check(c.cik===base.cik && c.records.length>=base.records.length && c.records.at(-1).endDate>=base.records.at(-1).endDate,'regression');
  const key=r=>q?r.fiscalYear*4+r.quarter:r.fiscalYear;
  for(const [i,r] of c.records.entries()){
    check(Number.isInteger(r.fiscalYear)&&/^\d{4}-\d\d-\d\d$/.test(r.endDate)&&Number.isFinite(Date.parse(r.endDate)),'period');
    if(i)check(key(r)===key(c.records[i-1])+1&&r.endDate>c.records[i-1].endDate,'gap');
    if(q)check(r.id===r.fiscalYear+'-q'+r.quarter&&[1,2,3,4].includes(r.quarter)&&['reported','derived-q4'].includes(r.dataStatus),'quarter');
    check(typeof r.accession==='string' && typeof r.filingCik==='string' && /^\d+$/.test(r.filingCik),'accession');
    if(r.sourceUrl)check(/^https:\/\/(www\.sec\.gov\/Archives\/edgar\/data\/|investor\.tsmc\.com\/|openapi\.twse\.com\.tw\/)/.test(r.sourceUrl),'link');
    for(const k of ['revenue','costRevenue','grossProfit','operatingIncome','operatingExpenses','netIncome','otherIncome','incomeTax'])check(Number.isFinite(r[k]),k);
    check(Array.isArray(r.expenses)&&r.expenses.every(e=>typeof e.name==='string'&&Number.isFinite(e.value)),'expense type');
    const eq=n=>Math.abs(n)<0.002;
    check(r.revenue>0&&eq(r.revenue-r.costRevenue-r.grossProfit)&&eq(r.grossProfit-r.operatingExpenses-r.operatingIncome)&&eq(r.operatingIncome+r.otherIncome-r.incomeTax-r.netIncome)&&eq(r.operatingExpenses-r.expenses.reduce((s,e)=>s+e.value,0)),'reconciliation');
  }
}
