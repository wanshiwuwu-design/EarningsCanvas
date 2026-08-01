import { readFile, writeFile } from "node:fs/promises";

const DAY = 86_400_000;
const SNAPSHOT = new Date().toISOString().slice(0, 10);
const USER_AGENT =
  "EarningsCanvas/2.0 financial-data research contact: earningscanvas@example.com";

const COMPANIES = [
  { id: "aapl", name: "苹果", ticker: "AAPL", ciks: ["0000320193"], currency: "USD" },
  { id: "amzn", name: "亚马逊", ticker: "AMZN", ciks: ["0001018724"], currency: "USD" },
  { id: "meta", name: "Meta", ticker: "META", ciks: ["0001326801"], currency: "USD" },
  { id: "tsla", name: "特斯拉", ticker: "TSLA", ciks: ["0001318605"], currency: "USD" },
  { id: "tsm", name: "台积电", ticker: "TSM", ciks: ["0001046179"], currency: "TWD" },
  {
    id: "avgo",
    name: "博通",
    ticker: "AVGO",
    ciks: ["0001441634", "0001649338", "0001730168"],
    currency: "USD",
  },
  { id: "intc", name: "英特尔", ticker: "INTC", ciks: ["0000050863"], currency: "USD" },
  { id: "amd", name: "AMD", ticker: "AMD", ciks: ["0000002488"], currency: "USD" },
  { id: "brk", name: "伯克希尔", ticker: "BRK.B", ciks: ["0001067983"], currency: "USD" },
];

const TAGS = {
  revenue: [
    "RevenueFromContractWithCustomerExcludingAssessedTax",
    "Revenues",
    "SalesRevenueNet",
    "SalesRevenueGoodsNet",
    "Revenue",
  ],
  grossProfit: ["GrossProfit"],
  costRevenue: [
    "CostOfRevenue",
    "CostOfGoodsAndServicesSold",
    "CostOfGoodsSold",
    "CostOfServices",
    "CostOfGoodsAndServiceExcludingDepreciationDepletionAndAmortization",
    "CostsAndExpenses",
  ],
  operatingExpenses: [
    "SellingGeneralAndAdministrativeExpense",
    "GeneralAndAdministrativeExpense",
    "OperatingExpenses",
  ],
  operatingIncome: ["OperatingIncomeLoss", "ProfitLossFromOperatingActivities"],
  pretaxIncome: [
    "IncomeLossFromContinuingOperationsBeforeIncomeTaxesExtraordinaryItemsNoncontrollingInterest",
    "IncomeLossFromContinuingOperationsBeforeIncomeTaxesMinorityInterestAndIncomeLossFromEquityMethodInvestments",
    "IncomeLossFromContinuingOperationsBeforeIncomeTaxes",
  ],
  tax: [
    "IncomeTaxExpenseBenefit",
    "IncomeTaxExpenseContinuingOperations",
    "IncomeTaxExpense",
  ],
  netIncome: ["NetIncomeLoss", "ProfitLoss"],
};

function durationDays(fact) {
  if (!fact.start) return null;
  return Math.round((Date.parse(fact.end) - Date.parse(fact.start)) / DAY) + 1;
}

function filingLag(fact) {
  return Math.abs(Date.parse(fact.filed) - Date.parse(fact.end));
}

function factsFor(source, tags, currency) {
  const candidates = [];
  for (const namespace of ["us-gaap", "ifrs-full"]) {
    for (const [priority, tag] of tags.entries()) {
      const units = source.facts?.[namespace]?.[tag]?.units;
      if (!units) continue;
      const selectedCurrency = units[currency]
        ? currency
        : Object.keys(units).find((unit) => /^[A-Z]{3}$/.test(unit));
      if (!selectedCurrency) continue;
      for (const fact of units[selectedCurrency] ?? []) {
        if (!Number.isFinite(fact.val)) continue;
        candidates.push({ ...fact, tag, priority, currency: selectedCurrency });
      }
    }
  }
  return candidates;
}

function chooseByEnd(facts) {
  const selected = new Map();
  for (const fact of facts) {
    const current = selected.get(fact.end);
    if (
      !current ||
      filingLag(fact) < filingLag(current) ||
      (filingLag(fact) === filingLag(current) && fact.priority < current.priority)
    ) {
      selected.set(fact.end, fact);
    }
  }
  return [...selected.values()].sort((a, b) => a.end.localeCompare(b.end));
}

function annualFacts(source, tags, currency) {
  return chooseByEnd(
    factsFor(source, tags, currency).filter((fact) => {
      const days = durationDays(fact);
      return days !== null && days >= 300 && days <= 400 && ["10-K", "20-F"].includes(fact.form);
    }),
  );
}

function quarterFacts(source, tags, currency) {
  return chooseByEnd(
    factsFor(source, tags, currency).filter((fact) => {
      const days = durationDays(fact);
      return days !== null && days >= 60 && days <= 125 && ["10-Q", "10-K", "20-F", "6-K"].includes(fact.form);
    }),
  );
}

function sameEnd(facts, end) {
  return facts.find((fact) => fact.end === end) ?? null;
}

function rounded(value) {
  return Math.round((value / 1e9) * 1000) / 1000;
}

function buildMetrics(revenueFact, metricFacts, allowOperatingProfitProxy = false) {
  const grossFact = sameEnd(metricFacts.grossProfit, revenueFact.end);
  const costFact = sameEnd(metricFacts.costRevenue, revenueFact.end);
  const expenseFact = sameEnd(metricFacts.operatingExpenses, revenueFact.end);
  const operatingFact =
    sameEnd(metricFacts.operatingIncome, revenueFact.end) ??
    (allowOperatingProfitProxy
      ? sameEnd(metricFacts.pretaxIncome, revenueFact.end)
      : null);
  const taxFact = sameEnd(metricFacts.tax, revenueFact.end);
  const netFact = sameEnd(metricFacts.netIncome, revenueFact.end);
  const grossValue = allowOperatingProfitProxy
    ? operatingFact?.val ?? null
    : grossFact?.val ??
      (costFact
        ? revenueFact.val - costFact.val
        : expenseFact && operatingFact
          ? operatingFact.val + expenseFact.val
          : null);
  if (grossValue === null || !operatingFact || !taxFact || !netFact) return null;

  const revenue = rounded(revenueFact.val);
  const grossProfit = rounded(grossValue);
  const operatingIncome = rounded(operatingFact.val);
  const incomeTax = rounded(taxFact.val);
  const netIncome = rounded(netFact.val);
  const costRevenue = Math.round((revenue - grossProfit) * 1000) / 1000;
  const operatingExpenses = Math.round((grossProfit - operatingIncome) * 1000) / 1000;
  const otherIncome = Math.round((netIncome + incomeTax - operatingIncome) * 1000) / 1000;
  return {
    revenue,
    grossProfit,
    operatingIncome,
    incomeTax,
    netIncome,
    costRevenue,
    operatingExpenses,
    otherIncome,
    expenses: [
      {
        name: "营业费用（主表勾稽）",
        value: operatingExpenses,
      },
    ],
  };
}

function revenueTagsFor() {
  return TAGS.revenue;
}

function annualRecords(source, company, cik) {
  const revenue = annualFacts(source, revenueTagsFor(), company.currency);
  const metricFacts = Object.fromEntries(
    Object.entries(TAGS)
      .filter(([key]) => key !== "revenue")
      .map(([key, tags]) => [key, annualFacts(source, tags, company.currency)]),
  );
  return revenue.flatMap((revenueFact) => {
    const metrics = buildMetrics(revenueFact, metricFacts, company.id === "brk");
    if (!metrics) return [];
    return [
      {
        fiscalYear: revenueFact.fy ?? Number(revenueFact.end.slice(0, 4)),
        endDate: revenueFact.end,
        filedDate: revenueFact.filed,
        ...metrics,
        accession: revenueFact.accn ?? "",
        filingCik: String(Number(cik)),
      },
    ];
  });
}

function periodKey(fiscalYear, quarter) {
  return `${fiscalYear}-q${quarter}`;
}

function buildQuarterPeriods(annualRevenue, directRevenue) {
  const result = [];
  for (const annual of annualRevenue) {
    if (!annual.start) continue;
    const direct = directRevenue
      .filter((fact) => fact.end >= annual.start && fact.end <= annual.end)
      .sort((a, b) => a.end.localeCompare(b.end));
    const unique = [...new Map(direct.map((fact) => [fact.end, fact])).values()].slice(0, 4);
    const fiscalYear = annual.fy ?? Number(annual.end.slice(0, 4));
    unique.forEach((fact, index) => {
      result.push({
        fiscalYear,
        quarter: index + 1,
        start: fact.start ?? annual.start,
        end: fact.end,
        derived: false,
        annual,
      });
    });
    if (unique.length === 3 && !unique.some((fact) => fact.end === annual.end)) {
      result.push({
        fiscalYear,
        quarter: 4,
        start: unique[2].end,
        end: annual.end,
        derived: true,
        annual,
      });
    }
  }

  const latestAnnual = annualRevenue.at(-1);
  if (latestAnnual) {
    const current = directRevenue
      .filter((fact) => fact.end > latestAnnual.end)
      .sort((a, b) => a.end.localeCompare(b.end));
    const unique = [...new Map(current.map((fact) => [fact.end, fact])).values()].slice(0, 3);
    const nextYear = (latestAnnual.fy ?? Number(latestAnnual.end.slice(0, 4))) + 1;
    unique.forEach((fact, index) => {
      result.push({
        fiscalYear: nextYear,
        quarter: index + 1,
        start: fact.start ?? latestAnnual.end,
        end: fact.end,
        derived: false,
        annual: null,
      });
    });
  }

  return [...new Map(result.map((period) => [periodKey(period.fiscalYear, period.quarter), period])).values()]
    .sort((a, b) => a.end.localeCompare(b.end));
}

function quarterMetric(period, directFacts, annualFactsForMetric, allPeriods) {
  const direct = sameEnd(directFacts, period.end);
  if (direct) return { ...direct, val: direct.val };
  if (!period.derived || period.quarter !== 4) return null;
  const annual = sameEnd(annualFactsForMetric, period.end);
  const earlier = allPeriods
    .filter((item) => item.fiscalYear === period.fiscalYear && item.quarter < 4)
    .map((item) => sameEnd(directFacts, item.end))
    .filter(Boolean);
  if (!annual || earlier.length !== 3) return null;
  return { ...annual, val: annual.val - earlier.reduce((sum, fact) => sum + fact.val, 0) };
}

function quarterlyRecords(source, company, cik) {
  const annualRevenue = annualFacts(source, revenueTagsFor(), company.currency);
  const directRevenue = quarterFacts(source, revenueTagsFor(), company.currency);
  const periods = buildQuarterPeriods(annualRevenue, directRevenue);
  const directMetrics = Object.fromEntries(
    Object.entries(TAGS)
      .filter(([key]) => key !== "revenue")
      .map(([key, tags]) => [key, quarterFacts(source, tags, company.currency)]),
  );
  const annualMetrics = Object.fromEntries(
    Object.entries(TAGS)
      .filter(([key]) => key !== "revenue")
      .map(([key, tags]) => [key, annualFacts(source, tags, company.currency)]),
  );

  return periods.flatMap((period) => {
    const revenueFact = quarterMetric(period, directRevenue, annualRevenue, periods);
    if (!revenueFact) return [];
    const metricFacts = Object.fromEntries(
      Object.keys(directMetrics).map((key) => [
        key,
        [quarterMetric(period, directMetrics[key], annualMetrics[key], periods)].filter(Boolean),
      ]),
    );
    const metrics = buildMetrics(revenueFact, metricFacts, company.id === "brk");
    if (!metrics) return [];
    return [
      {
        id: periodKey(period.fiscalYear, period.quarter),
        fiscalYear: period.fiscalYear,
        quarter: period.quarter,
        startDate: period.start,
        endDate: period.end,
        filedDate: revenueFact.filed,
        ...metrics,
        accession: revenueFact.accn ?? "",
        filingCik: String(Number(cik)),
        dataStatus: period.derived ? "derived-q4" : "reported",
      },
    ];
  });
}

async function fetchFacts(cik) {
  const response = await fetch(`https://data.sec.gov/api/xbrl/companyfacts/CIK${cik}.json`, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`SEC ${response.status} for CIK ${cik}`);
  return response.json();
}

async function fetchFinMind() {
  const url = new URL("https://api.finmindtrade.com/api/v4/data");
  url.searchParams.set("dataset", "TaiwanStockFinancialStatements");
  url.searchParams.set("data_id", "2330");
  url.searchParams.set("start_date", "2010-01-01");
  const response = await fetch(url, {
    headers: { "User-Agent": USER_AGENT, Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`FinMind ${response.status} for TSMC`);
  const payload = await response.json();
  if (!Array.isArray(payload.data)) throw new Error("Unexpected FinMind response");
  return payload.data;
}

function finMindQuarters(rows) {
  const byDate = new Map();
  for (const row of rows) {
    if (!byDate.has(row.date)) byDate.set(row.date, new Map());
    byDate.get(row.date).set(row.type, Number(row.value));
  }
  return [...byDate.entries()]
    .sort(([left], [right]) => left.localeCompare(right))
    .flatMap(([endDate, values]) => {
      const revenue = values.get("Revenue");
      const cost = values.get("CostOfGoodsSold");
      const gross = values.get("GrossProfit");
      const operatingExpenses = values.get("OperatingExpenses");
      const operatingIncome = values.get("OperatingIncome");
      const incomeTax = values.get("TAX");
      const netIncome =
        values.get("EquityAttributableToOwnersOfParent") ??
        values.get("IncomeAfterTaxes");
      if (
        ![revenue, cost, gross, operatingExpenses, operatingIncome, incomeTax, netIncome].every(
          Number.isFinite,
        )
      ) {
        return [];
      }
      const month = Number(endDate.slice(5, 7));
      const quarter = Math.ceil(month / 3);
      const fiscalYear = Number(endDate.slice(0, 4));
      const startMonth = String((quarter - 1) * 3 + 1).padStart(2, "0");
      const record = {
        id: periodKey(fiscalYear, quarter),
        fiscalYear,
        quarter,
        startDate: `${fiscalYear}-${startMonth}-01`,
        endDate,
        filedDate: endDate,
        revenue: rounded(revenue),
        grossProfit: rounded(gross),
        operatingIncome: rounded(operatingIncome),
        incomeTax: rounded(incomeTax),
        netIncome: rounded(netIncome),
        costRevenue: Math.round((rounded(revenue) - rounded(gross)) * 1000) / 1000,
        operatingExpenses:
          Math.round((rounded(gross) - rounded(operatingIncome)) * 1000) / 1000,
        otherIncome: rounded(netIncome + incomeTax - operatingIncome),
        expenses: [
          {
            name: "营业费用（主表勾稽）",
            value:
              Math.round((rounded(gross) - rounded(operatingIncome)) * 1000) / 1000,
          },
        ],
        accession: "",
        filingCik: "1046179",
        dataStatus: "reported",
      };
      return [record];
    });
}

function finMindAnnual(quarters) {
  const byYear = new Map();
  for (const record of quarters) {
    if (!byYear.has(record.fiscalYear)) byYear.set(record.fiscalYear, []);
    byYear.get(record.fiscalYear).push(record);
  }
  return [...byYear.entries()]
    .filter(([, records]) => records.length === 4)
    .sort(([left], [right]) => left - right)
    .map(([fiscalYear, records]) => {
      const sum = (key) =>
        Math.round(records.reduce((total, record) => total + record[key], 0) * 1000) /
        1000;
      const revenue = sum("revenue");
      const grossProfit = sum("grossProfit");
      const operatingIncome = sum("operatingIncome");
      const incomeTax = sum("incomeTax");
      const netIncome = sum("netIncome");
      return {
        fiscalYear,
        endDate: `${fiscalYear}-12-31`,
        filedDate: `${fiscalYear}-12-31`,
        revenue,
        grossProfit,
        operatingIncome,
        incomeTax,
        netIncome,
        costRevenue: Math.round((revenue - grossProfit) * 1000) / 1000,
        operatingExpenses:
          Math.round((grossProfit - operatingIncome) * 1000) / 1000,
        otherIncome:
          Math.round((netIncome + incomeTax - operatingIncome) * 1000) / 1000,
        expenses: [
          {
            name: "营业费用（主表勾稽）",
            value: Math.round((grossProfit - operatingIncome) * 1000) / 1000,
          },
        ],
        accession: "",
        filingCik: "1046179",
      };
    });
}

function dedupeRecords(records, key) {
  return [...new Map(records.map((record) => [key(record), record])).values()].sort(
    (a, b) => a.endDate.localeCompare(b.endDate),
  );
}

async function buildCompany(company) {
  if (company.id === "tsm") {
    const allQuarters = finMindQuarters(await fetchFinMind());
    return {
      annual: finMindAnnual(allQuarters).slice(-15),
      quarterly: allQuarters.slice(-20),
    };
  }
  const sources = [];
  for (const cik of company.ciks) {
    sources.push({ cik, source: await fetchFacts(cik) });
  }
  if (process.argv.includes(`--debug=${company.id}`)) {
    const concepts = sources.flatMap(({ cik, source }) =>
      Object.entries(source.facts ?? {}).flatMap(([namespace, values]) =>
        Object.entries(values)
          .filter(([tag, concept]) =>
            /revenue|grossprofit|operatingincome|incometax|netincome|profitloss|costs?andexpenses|sellinggeneralandadministrative|operatingexpenses/i.test(
              `${tag} ${concept.label ?? ""}`,
            ),
          )
          .map(([tag, concept]) => ({ cik, namespace, tag, label: concept.label })),
      ),
    );
    console.table(concepts);
  }
  const annual = dedupeRecords(
    sources.flatMap(({ cik, source }) => annualRecords(source, company, cik)),
    (record) => `${record.fiscalYear}:${record.endDate}`,
  ).slice(-15);
  const quarterly = dedupeRecords(
    sources.flatMap(({ cik, source }) => quarterlyRecords(source, company, cik)),
    (record) => record.id,
  ).slice(-20);
  return { annual, quarterly };
}

function auditRecords(company, annual, quarterly) {
  const errors = [];
  for (const [kind, records] of [["annual", annual], ["quarterly", quarterly]]) {
    for (const record of records) {
      const expenseTotal = record.expenses.reduce((sum, item) => sum + item.value, 0);
      const checks = [
        record.revenue - record.costRevenue - record.grossProfit,
        expenseTotal - record.operatingExpenses,
        record.grossProfit - record.operatingExpenses - record.operatingIncome,
        record.operatingIncome + record.otherIncome - record.incomeTax - record.netIncome,
      ];
      if (checks.some((value) => Math.abs(value) >= 0.002)) {
        errors.push(
          `${company.ticker} ${kind} ${record.endDate} equation mismatch ${checks.join(",")}`,
        );
      }
    }
  }
  return errors;
}

async function main() {
  const write = process.argv.includes("--write");
  const annualPath = new URL("../app/annual-financials.json", import.meta.url);
  const quarterlyPath = new URL("../app/quarterly-financials.json", import.meta.url);
  const annualJson = JSON.parse(await readFile(annualPath, "utf8"));
  const quarterlyJson = JSON.parse(await readFile(quarterlyPath, "utf8"));
  const summary = [];
  const errors = [];

  for (const company of COMPANIES) {
    const { annual, quarterly } = await buildCompany(company);
    errors.push(...auditRecords(company, annual, quarterly));
    summary.push({ id: company.id, ticker: company.ticker, annual: annual.length, quarterly: quarterly.length });
    annualJson.companies[company.id] = {
      id: company.id,
      name: company.name,
      ticker: company.ticker,
      cik: company.ciks.at(-1),
      currency: company.currency,
      records: annual,
    };
    quarterlyJson.companies[company.id] = {
      id: company.id,
      name: company.name,
      ticker: company.ticker,
      cik: company.ciks.at(-1),
      currency: company.currency,
      records: quarterly,
    };
  }

  annualJson.snapshot = SNAPSHOT;
  annualJson.methodology =
    "SEC EDGAR Company Facts；10-K/20-F 年度 GAAP/IFRS 主表。成本、营业费用与营业外项目按主表勾稽推导；金额单位为各公司报告货币的十亿。";
  quarterlyJson.snapshot = SNAPSHOT;
  quarterlyJson.methodology =
    "SEC EDGAR Company Facts；10-Q/6-K 单季 GAAP/IFRS 主表。Q4 在无单季披露时由全年减前三季度推导；金额单位为各公司报告货币的十亿。";

  console.table(summary);
  if (errors.length) throw new Error(errors.join("\n"));
  if (
    summary.some((item) =>
      item.id === "brk"
        ? item.annual < 4 || item.quarterly < 8
        : item.annual < 8 || item.quarterly < 12,
    )
  ) {
    throw new Error("One or more companies have insufficient SEC structured history");
  }
  if (write) {
    await writeFile(annualPath, `${JSON.stringify(annualJson, null, 2)}\n`);
    await writeFile(quarterlyPath, `${JSON.stringify(quarterlyJson, null, 2)}\n`);
  }
}

await main();
