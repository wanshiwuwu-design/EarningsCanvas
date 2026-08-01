"use client";

import {
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import annualFinancialsJson from "./annual-financials.json";
import quarterlyFinancialsJson from "./quarterly-financials.json";

type Segment = {
  name: string;
  color: string;
};

type TrendPoint = {
  label: string;
  values: number[];
};

type Expense = {
  name: string;
  value: number;
};

const COMPANY_IDS = [
  "msft",
  "aapl",
  "nvda",
  "goog",
  "amzn",
  "meta",
  "tsla",
  "tsm",
  "avgo",
  "intc",
  "amd",
  "brk",
] as const;

type CompanyId = (typeof COMPANY_IDS)[number];

type CompanyProfile = {
  companyId: CompanyId;
  name: string;
  ticker: string;
  logo?: string;
  unit: string;
  accent: string;
};

type CompanyReport = CompanyProfile & {
  id: string;
  mode: "quarterly" | "annual";
  period: string;
  endDate: string;
  cutoff: string;
  trendKind: "stacked" | "lines";
  trendTitle: string;
  selectedTrendIndex?: number;
  rangeLabel?: string;
  selectedQuarterCount?: number;
  segments: Segment[];
  trend: TrendPoint[];
  flowSegments?: Segment[];
  flowInputs?: number[];
  flow: {
    revenue: number;
    costRevenue: number;
    grossProfit: number;
    expenses: Expense[];
    operatingExpenses?: number;
    operatingIncome: number;
    otherIncome: number;
    tax: number;
    netIncome: number;
    previous?: {
      revenue: number;
      grossProfit: number;
      operatingIncome: number;
      netIncome: number;
    };
    previousQuarter?: {
      revenue: number;
      grossProfit: number;
      operatingIncome: number;
      netIncome: number;
    };
  };
  source: {
    primary: string;
    primaryUrl: string;
    secondary: string;
    secondaryUrl: string;
  };
  note: string;
};

type AnnualRecord = {
  fiscalYear: number;
  endDate: string;
  filedDate: string;
  revenue: number;
  grossProfit: number;
  operatingIncome: number;
  incomeTax: number;
  netIncome: number;
  accession: string;
  filingCik: string;
  costRevenue: number;
  operatingExpenses: number;
  otherIncome: number;
  expenses: Expense[];
};

type AnnualCompany = {
  id: CompanyId;
  name: string;
  ticker: string;
  cik: string;
  currency?: "USD" | "TWD";
  records: AnnualRecord[];
};

type AnnualFinancials = {
  snapshot: string;
  methodology: string;
  companies: Record<CompanyId, AnnualCompany>;
};

const ANNUAL_FINANCIALS = annualFinancialsJson as AnnualFinancials;

type QuarterlyRecord = AnnualRecord & {
  id: string;
  quarter: number;
  startDate: string;
  dataStatus: "reported" | "derived-q4";
};

type QuarterlyCompany = {
  id: CompanyId;
  name: string;
  ticker: string;
  cik: string;
  currency?: "USD" | "TWD";
  records: QuarterlyRecord[];
};

type QuarterlyFinancials = {
  snapshot: string;
  methodology: string;
  companies: Record<CompanyId, QuarterlyCompany>;
};

const QUARTERLY_FINANCIALS =
  quarterlyFinancialsJson as QuarterlyFinancials;

const REPORTS: CompanyReport[] = [
  {
    id: "msft-fy24-q4",
    companyId: "msft",
    mode: "quarterly",
    name: "微软",
    ticker: "MSFT",
    logo: "/logos/microsoft.svg",
    period: "Q4 FY24",
    endDate: "2024年6月30日",
    cutoff: "2024年7月30日",
    unit: "十亿美元",
    accent: "#0876b9",
    trendKind: "stacked",
    trendTitle: "分部营收趋势",
    segments: [
      { name: "智能云", color: "#16a6df" },
      { name: "生产力与业务流程", color: "#78b900" },
      { name: "更多个人计算", color: "#f4b312" },
    ],
    trend: [
      { label: "Q1 FY23", values: [20.3, 16.5, 13.3] },
      { label: "Q2 FY23", values: [21.5, 17.0, 14.2] },
      { label: "Q3 FY23", values: [22.1, 17.5, 13.3] },
      { label: "Q4 FY23", values: [24.0, 18.3, 13.9] },
      { label: "Q1 FY24", values: [24.3, 18.6, 13.7] },
      { label: "Q2 FY24", values: [25.9, 19.2, 16.9] },
      { label: "Q3 FY24", values: [26.7, 19.6, 15.6] },
      { label: "Q4 FY24", values: [28.5, 20.3, 15.9] },
    ],
    flow: {
      revenue: 64.727,
      costRevenue: 19.684,
      grossProfit: 45.043,
      expenses: [
        { name: "研发", value: 8.056 },
        { name: "销售与市场", value: 6.816 },
        { name: "一般及行政", value: 2.246 },
      ],
      operatingIncome: 27.925,
      otherIncome: -0.675,
      tax: 5.214,
      netIncome: 22.036,
    },
    source: {
      primary: "Microsoft Investor Relations",
      primaryUrl:
        "https://www.microsoft.com/en-us/investor/earnings/fy-2024-q4/press-release-webcast",
      secondary: "SEC EDGAR · Microsoft 10-K",
      secondaryUrl:
        "https://www.sec.gov/edgar/browse/?CIK=789019&owner=exclude",
    },
    note: "GAAP 口径；分部营收按公司披露口径整理，四舍五入后合计可能存在尾差。",
  },
  {
    id: "nvda-fy25-q4",
    companyId: "nvda",
    mode: "quarterly",
    name: "英伟达",
    ticker: "NVDA",
    logo: "/logos/nvidia.png",
    period: "Q4 FY25",
    endDate: "2025年1月26日",
    cutoff: "2025年2月26日",
    unit: "十亿美元",
    accent: "#4f7d20",
    trendKind: "stacked",
    trendTitle: "分部营收趋势",
    segments: [
      { name: "数据中心", color: "#76b900" },
      { name: "游戏", color: "#2a7f62" },
      { name: "专业可视化", color: "#41a7c6" },
      { name: "汽车", color: "#f0a44a" },
      { name: "OEM 与其他", color: "#9aa4ad" },
    ],
    trend: [
      { label: "Q1 FY24", values: [4.284, 2.24, 0.295, 0.296, 0.077] },
      { label: "Q2 FY24", values: [10.323, 2.486, 0.379, 0.253, 0.066] },
      { label: "Q3 FY24", values: [14.514, 2.856, 0.416, 0.261, 0.073] },
      { label: "Q4 FY24", values: [18.404, 2.865, 0.463, 0.281, 0.078] },
      { label: "Q1 FY25", values: [22.563, 2.647, 0.427, 0.329, 0.078] },
      { label: "Q2 FY25", values: [26.272, 2.88, 0.454, 0.346, 0.088] },
      { label: "Q3 FY25", values: [30.771, 3.279, 0.486, 0.449, 0.097] },
      { label: "Q4 FY25", values: [35.58, 2.544, 0.511, 0.57, 0.126] },
    ],
    flow: {
      revenue: 39.331,
      costRevenue: 10.608,
      grossProfit: 28.723,
      expenses: [
        { name: "研发", value: 3.714 },
        { name: "销售、一般及行政", value: 0.975 },
      ],
      operatingIncome: 24.034,
      otherIncome: 0.566,
      tax: 2.509,
      netIncome: 22.091,
    },
    source: {
      primary: "NVIDIA Investor Relations",
      primaryUrl:
        "https://investor.nvidia.com/news/press-release-details/2025/NVIDIA-Announces-Financial-Results-for-Fourth-Quarter-and-Fiscal-2025/default.aspx",
      secondary: "SEC EDGAR · NVIDIA 10-K",
      secondaryUrl:
        "https://www.sec.gov/edgar/browse/?CIK=1045810&owner=exclude",
    },
    note: "GAAP 口径；市场平台营收来自公司季度营收趋势表。",
  },
  {
    id: "goog-2024-q4",
    companyId: "goog",
    mode: "quarterly",
    name: "Alphabet",
    ticker: "GOOGL",
    logo: "/logos/google-g.svg",
    period: "Q4 2024",
    endDate: "2024年12月31日",
    cutoff: "2025年2月4日",
    unit: "十亿美元",
    accent: "#2f6c57",
    trendKind: "stacked",
    trendTitle: "分部营收趋势",
    segments: [
      { name: "Google 服务", color: "#4285f4" },
      { name: "Google Cloud", color: "#34a853" },
      { name: "Other Bets", color: "#fbbc04" },
    ],
    trend: [
      { label: "Q1 2023", values: [61.47, 7.454, 0.288] },
      { label: "Q2 2023", values: [66.285, 8.031, 0.285] },
      { label: "Q3 2023", values: [67.986, 8.411, 0.297] },
      { label: "Q4 2023", values: [76.311, 9.192, 0.657] },
      { label: "Q1 2024", values: [70.398, 9.574, 0.495] },
      { label: "Q2 2024", values: [73.928, 10.347, 0.365] },
      { label: "Q3 2024", values: [76.51, 11.353, 0.388] },
      { label: "Q4 2024", values: [84.09, 11.955, 0.4] },
    ],
    flow: {
      revenue: 96.469,
      costRevenue: 40.586,
      grossProfit: 55.883,
      expenses: [
        { name: "研发", value: 13.551 },
        { name: "销售与市场", value: 6.468 },
        { name: "一般及行政", value: 4.892 },
      ],
      operatingIncome: 30.972,
      otherIncome: 3.038,
      tax: 7.474,
      netIncome: 26.536,
    },
    source: {
      primary: "Alphabet Investor Relations",
      primaryUrl:
        "https://abc.xyz/investor/news/news-details/2025/Alphabet-Announces-Fourth-Quarter-2024-and-Fiscal-Year-Results-02-04-2025/default.aspx",
      secondary: "SEC EDGAR · Alphabet 10-K",
      secondaryUrl:
        "https://www.sec.gov/edgar/browse/?CIK=1652044&owner=exclude",
    },
    note: "GAAP 口径；分部合计与总营收的微小差额来自套期保值收益等未分配项目。",
  },
];

const COMPANY_PROFILES: CompanyProfile[] = [
  REPORTS[0],
  { companyId: "aapl", name: "苹果", ticker: "AAPL", unit: "十亿美元", accent: "#1d252c" },
  REPORTS[1],
  REPORTS[2],
  { companyId: "amzn", name: "亚马逊", ticker: "AMZN", unit: "十亿美元", accent: "#c46a14" },
  { companyId: "meta", name: "Meta", ticker: "META", unit: "十亿美元", accent: "#1c6fb8" },
  { companyId: "tsla", name: "特斯拉", ticker: "TSLA", unit: "十亿美元", accent: "#b62f33" },
  { companyId: "tsm", name: "台积电", ticker: "TSM", unit: "十亿新台币", accent: "#8e2230" },
  { companyId: "avgo", name: "博通", ticker: "AVGO", unit: "十亿美元", accent: "#7d3155" },
  { companyId: "intc", name: "英特尔", ticker: "INTC", unit: "十亿美元", accent: "#176b9a" },
  { companyId: "amd", name: "AMD", ticker: "AMD", unit: "十亿美元", accent: "#8d2c37" },
  { companyId: "brk", name: "伯克希尔", ticker: "BRK.B", unit: "十亿美元", accent: "#47644d" },
];

const ANNUAL_METRICS: Segment[] = [
  { name: "营收", color: "#1677aa" },
  { name: "毛利润", color: "#63a83d" },
  { name: "营业利润", color: "#15956a" },
  { name: "净利润", color: "#d49121" },
];

const BERKSHIRE_METRICS: Segment[] = [
  { name: "合同营收", color: "#1677aa" },
  { name: "税前利润", color: "#63a83d" },
  { name: "所得税", color: "#15956a" },
  { name: "净利润", color: "#d49121" },
];

function metricsForCompany(companyId: CompanyId) {
  return companyId === "brk" ? BERKSHIRE_METRICS : ANNUAL_METRICS;
}

function trendValues(companyId: CompanyId, record: AnnualRecord) {
  return companyId === "brk"
    ? [
        record.revenue,
        record.operatingIncome + record.otherIncome,
        record.incomeTax,
        record.netIncome,
      ]
    : [
        record.revenue,
        record.grossProfit,
        record.operatingIncome,
        record.netIncome,
      ];
}

function flowRecord(companyId: CompanyId, record: AnnualRecord) {
  if (companyId !== "brk") return record;
  const pretaxIncome =
    Math.round((record.operatingIncome + record.otherIncome) * 1000) / 1000;
  return {
    ...record,
    costRevenue:
      Math.round((record.revenue - pretaxIncome) * 1000) / 1000,
    grossProfit: pretaxIncome,
    operatingExpenses: 0,
    expenses: [],
    operatingIncome: pretaxIncome,
    otherIncome: 0,
  };
}

const STOCK_ANALYSIS_URLS: Record<CompanyId, string> = {
  msft: "https://stockanalysis.com/stocks/msft/financials/",
  aapl: "https://stockanalysis.com/stocks/aapl/financials/",
  nvda: "https://stockanalysis.com/stocks/nvda/financials/",
  goog: "https://stockanalysis.com/stocks/googl/financials/",
  amzn: "https://stockanalysis.com/stocks/amzn/financials/",
  meta: "https://stockanalysis.com/stocks/meta/financials/",
  tsla: "https://stockanalysis.com/stocks/tsla/financials/",
  tsm: "https://stockanalysis.com/stocks/tsm/financials/",
  avgo: "https://stockanalysis.com/stocks/avgo/financials/",
  intc: "https://stockanalysis.com/stocks/intc/financials/",
  amd: "https://stockanalysis.com/stocks/amd/financials/",
  brk: "https://stockanalysis.com/stocks/brk.b/financials/",
};

function chineseDate(isoDate: string) {
  const [year, month, day] = isoDate.split("-");
  return `${year}年${Number(month)}月${Number(day)}日`;
}

function quarterLabel(record: QuarterlyRecord) {
  return `Q${record.quarter} FY${String(record.fiscalYear).slice(-2)}`;
}

function initialQuarterRange(
  companyId: CompanyReport["companyId"],
  count = 8,
) {
  const records = QUARTERLY_FINANCIALS.companies[companyId].records;
  return {
    startId: records[Math.max(0, records.length - count)].id,
    endId: records.at(-1)!.id,
  };
}

function buildQuarterlyReport(
  companyId: CompanyReport["companyId"],
  startId: string,
  endId: string,
): CompanyReport {
  const base =
    COMPANY_PROFILES.find((item) => item.companyId === companyId) ??
    COMPANY_PROFILES[0];
  const quarterlyCompany = QUARTERLY_FINANCIALS.companies[companyId];
  const requestedStartIndex = quarterlyCompany.records.findIndex(
    (record) => record.id === startId,
  );
  const requestedEndIndex = quarterlyCompany.records.findIndex(
    (record) => record.id === endId,
  );
  const startIndex = Math.max(
    0,
    Math.min(
      requestedStartIndex < 0
        ? quarterlyCompany.records.length - 8
        : requestedStartIndex,
      requestedEndIndex < 0
        ? quarterlyCompany.records.length - 1
        : requestedEndIndex,
    ),
  );
  const endIndex = Math.max(
    startIndex,
    requestedEndIndex < 0
      ? quarterlyCompany.records.length - 1
      : requestedEndIndex,
  );
  const selectedRecords = quarterlyCompany.records.slice(
    startIndex,
    endIndex + 1,
  );
  const selected = selectedRecords.at(-1)!;
  const previousQuarter = quarterlyCompany.records[endIndex - 1];
  const previousYear = quarterlyCompany.records[endIndex - 4];
  const selectedForFlow = flowRecord(companyId, selected);
  const previousQuarterForFlow = previousQuarter
    ? flowRecord(companyId, previousQuarter)
    : undefined;
  const previousYearForFlow = previousYear
    ? flowRecord(companyId, previousYear)
    : undefined;
  const filingDirectory = selected.accession.replaceAll("-", "");
  const filingCik = selected.filingCik.replace(/^0+/, "");
  const firstLabel = quarterLabel(selectedRecords[0]);
  const lastLabel = quarterLabel(selected);

  return {
    ...base,
    id: `${companyId}-quarterly`,
    mode: "quarterly",
    period: lastLabel,
    rangeLabel:
      firstLabel === lastLabel ? firstLabel : `${firstLabel}—${lastLabel}`,
    selectedQuarterCount: selectedRecords.length,
    endDate: chineseDate(selected.endDate),
    cutoff: chineseDate(QUARTERLY_FINANCIALS.snapshot),
    trendKind: "lines",
    trendTitle: `${selectedRecords.length}季核心财务趋势`,
    selectedTrendIndex: selectedRecords.length - 1,
    segments: metricsForCompany(companyId),
    trend: selectedRecords.map((record) => ({
      label: quarterLabel(record),
      values: trendValues(companyId, record),
    })),
    flowSegments: [{ name: "季度营收", color: base.accent }],
    flowInputs: [selectedForFlow.revenue],
    flow: {
      revenue: selectedForFlow.revenue,
      costRevenue: selectedForFlow.costRevenue,
      grossProfit: selectedForFlow.grossProfit,
      expenses: selectedForFlow.expenses,
      operatingExpenses: selectedForFlow.operatingExpenses,
      operatingIncome: selectedForFlow.operatingIncome,
      otherIncome: selectedForFlow.otherIncome,
      tax: selectedForFlow.incomeTax,
      netIncome: selectedForFlow.netIncome,
      previous: previousYearForFlow
        ? {
            revenue: previousYearForFlow.revenue,
            grossProfit: previousYearForFlow.grossProfit,
            operatingIncome: previousYearForFlow.operatingIncome,
            netIncome: previousYearForFlow.netIncome,
          }
        : undefined,
      previousQuarter: previousQuarterForFlow
        ? {
            revenue: previousQuarterForFlow.revenue,
            grossProfit: previousQuarterForFlow.grossProfit,
            operatingIncome: previousQuarterForFlow.operatingIncome,
            netIncome: previousQuarterForFlow.netIncome,
          }
        : undefined,
    },
    source:
      companyId === "tsm"
        ? {
            primary: "FinMind · 台积电单季财务",
            primaryUrl: "https://finmindtrade.com/analysis/#/data/api",
            secondary: "TSMC Investor Relations",
            secondaryUrl: "https://investor.tsmc.com/english/quarterly-results",
          }
        : {
            primary: `SEC EDGAR · ${lastLabel} ${
              selected.dataStatus === "derived-q4"
                ? "10-K 推导单季"
                : "10-Q 单季数据"
            }`,
            primaryUrl: `https://www.sec.gov/Archives/edgar/data/${filingCik}/${filingDirectory}/`,
            secondary: "StockAnalysis · Quarterly Financials",
            secondaryUrl: `${STOCK_ANALYSIS_URLS[companyId]}?p=quarterly`,
          },
    note:
      companyId === "tsm"
        ? "台积电采用 IFRS、单位为十亿新台币；单季值来自台湾公开财务数据并与公司季报核对，利润流向展示所选区间末季。"
        : companyId === "brk"
          ? "伯克希尔为综合企业，不使用缺乏可比性的标准毛利或营业利润；趋势改列 SEC 客户合同营收、税前利润、所得税与净利润，覆盖最近 20 个季度。合同营收不等同于含保险及投资项目的媒体汇总总营收。"
          : "季度 GAAP 主表口径；最近 20 个完整季度可连续拉选。Q1–Q3 采用 10-Q 单季值，Q4 由 10-K 全年值减前三季度累计值推导；利润流向展示所选区间末季。",
  };
}

function buildAnnualReport(
  companyId: CompanyReport["companyId"],
  fiscalYear: number,
): CompanyReport {
  const base =
    COMPANY_PROFILES.find((item) => item.companyId === companyId) ??
    COMPANY_PROFILES[0];
  const annualCompany = ANNUAL_FINANCIALS.companies[companyId];
  const selectedIndex = Math.max(
    0,
    annualCompany.records.findIndex(
      (record) => record.fiscalYear === fiscalYear,
    ),
  );
  const selected = annualCompany.records[selectedIndex];
  const previous = annualCompany.records[selectedIndex - 1];
  const selectedForFlow = flowRecord(companyId, selected);
  const previousForFlow = previous
    ? flowRecord(companyId, previous)
    : undefined;
  const filingDirectory = selected.accession.replaceAll("-", "");
  const filingCik = selected.filingCik.replace(/^0+/, "");

  return {
    ...base,
    id: `${companyId}-annual`,
    mode: "annual",
    period: `FY${selected.fiscalYear} 年度`,
    endDate: chineseDate(selected.endDate),
    cutoff: chineseDate(ANNUAL_FINANCIALS.snapshot),
    trendKind: "lines",
    trendTitle: `${annualCompany.records.length}年核心财务趋势`,
    selectedTrendIndex: selectedIndex,
    segments: metricsForCompany(companyId),
    trend: annualCompany.records.map((record) => ({
      label: `FY${String(record.fiscalYear).slice(-2)}`,
      values: trendValues(companyId, record),
    })),
    flowSegments: [{ name: "年度营收", color: base.accent }],
    flowInputs: [selectedForFlow.revenue],
    flow: {
      revenue: selectedForFlow.revenue,
      costRevenue: selectedForFlow.costRevenue,
      grossProfit: selectedForFlow.grossProfit,
      expenses: selectedForFlow.expenses,
      operatingExpenses: selectedForFlow.operatingExpenses,
      operatingIncome: selectedForFlow.operatingIncome,
      otherIncome: selectedForFlow.otherIncome,
      tax: selectedForFlow.incomeTax,
      netIncome: selectedForFlow.netIncome,
      previous: previousForFlow
        ? {
            revenue: previousForFlow.revenue,
            grossProfit: previousForFlow.grossProfit,
            operatingIncome: previousForFlow.operatingIncome,
            netIncome: previousForFlow.netIncome,
          }
        : undefined,
    },
    source:
      companyId === "tsm"
        ? {
            primary: "FinMind · 台积电年度财务",
            primaryUrl: "https://finmindtrade.com/analysis/#/data/api",
            secondary: "TSMC Annual Reports",
            secondaryUrl: "https://investor.tsmc.com/english/annual-reports",
          }
        : {
            primary: `SEC EDGAR · ${selected.fiscalYear} 年度 10-K 数据`,
            primaryUrl: `https://www.sec.gov/Archives/edgar/data/${filingCik}/${filingDirectory}/`,
            secondary: "StockAnalysis · Annual Financials",
            secondaryUrl: STOCK_ANALYSIS_URLS[companyId],
          },
    note:
      companyId === "tsm"
        ? "年度 IFRS 主表口径；当前公开单季序列可汇总 13 个完整年度，金额单位为十亿新台币，并与公司年报核对。"
        : companyId === "brk"
          ? "伯克希尔为综合企业，不使用缺乏可比性的标准毛利或营业利润；趋势改列 SEC 客户合同营收、税前利润、所得税与净利润，覆盖最近 15 个年度。合同营收不等同于含保险及投资项目的媒体汇总总营收。"
          : "年度 GAAP 主表口径；历史数采用 SEC 最新 10-K 比较数。成本、营业费用与营业外项目按主表勾稽推导；分部定义变化较大，不做跨 15 年硬拼接。",
  };
}

const BG = "#f7f6f2";
const MUTED = "#6c7780";
const GRID = "#dce3e7";
const GREEN = "#21a83b";
const RED = "#dc3b3b";
const FONT =
  '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC","Helvetica Neue",Arial,sans-serif';

type LayoutOffset = {
  x: number;
  y: number;
};

type ElementStyle = LayoutOffset & {
  scale?: number;
  opacity?: number;
  hidden?: boolean;
  text?: string;
  color?: string;
};

type ParentTransform = LayoutOffset & {
  scale?: number;
  originX?: number;
  originY?: number;
};

type ChartLayout = Record<string, ElementStyle>;

type HitRegion = {
  key: string;
  label: string;
  x: number;
  y: number;
  width: number;
  height: number;
  kind?: "text" | "image" | "chart" | "shape";
  textValue?: string;
  defaultColor?: string;
  canEditText?: boolean;
};

type LayoutStore = Record<string, ChartLayout>;

const EMPTY_OFFSET: ElementStyle = { x: 0, y: 0 };
const LAYOUT_STORAGE_KEY = "earningscanvas-layouts-v2";
const LEGACY_LAYOUT_STORAGE_KEY = "fincanvas-layouts-v1";
const COMPANY_LOGO_CACHE = new Map<string, HTMLImageElement>();
const COMPANY_LOGO_PROMISES = new Map<
  string,
  Promise<HTMLImageElement | undefined>
>();

function loadCompanyLogo(src?: string) {
  if (!src) return Promise.resolve(undefined);
  const cached = COMPANY_LOGO_CACHE.get(src);
  if (cached) return Promise.resolve(cached);
  const pending = COMPANY_LOGO_PROMISES.get(src);
  if (pending) return pending;
  if (typeof window === "undefined") {
    return Promise.resolve(undefined);
  }

  const promise = new Promise<HTMLImageElement | undefined>((resolve) => {
    const image = new window.Image();
    image.decoding = "async";
    image.onload = () => {
      COMPANY_LOGO_CACHE.set(src, image);
      resolve(image);
    };
    image.onerror = () => resolve(undefined);
    image.src = src;
  });
  COMPANY_LOGO_PROMISES.set(src, promise);
  return promise;
}

function getLayoutOffset(layout: ChartLayout, key: string) {
  return layout[key] ?? EMPTY_OFFSET;
}

function elementText(layout: ChartLayout, key: string, fallback: string) {
  return layout[key]?.text ?? fallback;
}

function elementColor(layout: ChartLayout, key: string, fallback: string) {
  return layout[key]?.color ?? fallback;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function drawMovable(
  ctx: CanvasRenderingContext2D,
  layout: ChartLayout,
  key: string,
  label: string,
  region: Omit<HitRegion, "key" | "label">,
  hitRegions: HitRegion[] | undefined,
  draw: () => void,
  parentOffset: ParentTransform = EMPTY_OFFSET,
  metadata: Partial<HitRegion> = {},
) {
  const style = getLayoutOffset(layout, key);
  const scale = clamp(style.scale ?? 1, 0.4, 2.5);
  const centerX = region.x + region.width / 2;
  const centerY = region.y + region.height / 2;
  const parentScale = clamp(parentOffset.scale ?? 1, 0.4, 2.5);
  const parentOriginX = parentOffset.originX ?? 0;
  const parentOriginY = parentOffset.originY ?? 0;
  const resolvedCenterX =
    parentOriginX +
    (centerX + style.x - parentOriginX) * parentScale +
    parentOffset.x;
  const resolvedCenterY =
    parentOriginY +
    (centerY + style.y - parentOriginY) * parentScale +
    parentOffset.y;
  ctx.save();
  ctx.globalAlpha *= clamp(style.opacity ?? 1, 0.08, 1);
  ctx.translate(style.x, style.y);
  ctx.translate(centerX, centerY);
  ctx.scale(scale, scale);
  ctx.translate(-centerX, -centerY);
  if (!style.hidden) draw();
  ctx.restore();
  hitRegions?.push({
    key,
    label,
    x: resolvedCenterX - (region.width * scale * parentScale) / 2,
    y: resolvedCenterY - (region.height * scale * parentScale) / 2,
    width: region.width * scale * parentScale,
    height: region.height * scale * parentScale,
    ...metadata,
  });
}

function drawSelectedRegion(
  ctx: CanvasRenderingContext2D,
  hitRegions: HitRegion[] | undefined,
  selectedKey?: string,
) {
  if (!hitRegions || !selectedKey) return;
  const region = hitRegions.find((item) => item.key === selectedKey);
  if (!region) return;

  ctx.save();
  ctx.strokeStyle = "#1677aa";
  ctx.fillStyle = "#1677aa12";
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 5]);
  ctx.beginPath();
  ctx.roundRect(
    region.x - 6,
    region.y - 6,
    region.width + 12,
    region.height + 12,
    6,
  );
  ctx.fill();
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = "#1677aa";
  [
    [region.x - 6, region.y - 6],
    [region.x + region.width + 6, region.y - 6],
    [region.x - 6, region.y + region.height + 6],
    [region.x + region.width + 6, region.y + region.height + 6],
  ].forEach(([x, y]) => {
    ctx.beginPath();
    ctx.arc(x, y, 4, 0, Math.PI * 2);
    ctx.fill();
  });
  ctx.restore();
}

function money(value: number, digits = 1) {
  const abs = Math.abs(value);
  const formatted = abs.toFixed(digits).replace(/\.0$/, "");
  return `${value < 0 ? "−" : ""}$${formatted}B`;
}

function valueLabel(value: number) {
  if (value >= 10) return value.toFixed(0);
  if (value >= 1) return value.toFixed(1).replace(/\.0$/, "");
  return value.toFixed(2).replace(/0$/, "");
}

function percent(value: number, digits = 1) {
  return `${value.toFixed(digits).replace(/\.0$/, "")}%`;
}

function signedPercentChange(value: number, previous?: number) {
  if (previous === undefined || Math.abs(previous) < 0.0001) return undefined;
  const change = ((value - previous) / Math.abs(previous)) * 100;
  return `${change >= 0 ? "+" : "−"}${percent(Math.abs(change))}`;
}

function percentagePoints(value: number, previous?: number) {
  if (previous === undefined) return undefined;
  const change = value - previous;
  return `${change >= 0 ? "+" : "−"}${Math.abs(change).toFixed(1)}个百分点`;
}

function setupCanvas(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
) {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is unavailable");
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, width, height);
  ctx.textBaseline = "alphabetic";
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  return ctx;
}

function drawBrand(
  ctx: CanvasRenderingContext2D,
  report: CompanyReport,
  x: number,
  y: number,
  scale = 1,
  logoImage?: HTMLImageElement,
) {
  const size = 48 * scale;
  ctx.save();
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#d4ddda";
  ctx.lineWidth = Math.max(1, scale);
  ctx.beginPath();
  ctx.roundRect(x, y, size, size, 11 * scale);
  ctx.fill();
  ctx.stroke();

  if (logoImage?.complete && logoImage.naturalWidth > 0) {
    const maxSize = size * 0.72;
    const ratio = Math.min(
      maxSize / logoImage.naturalWidth,
      maxSize / logoImage.naturalHeight,
    );
    const logoWidth = logoImage.naturalWidth * ratio;
    const logoHeight = logoImage.naturalHeight * ratio;
    ctx.drawImage(
      logoImage,
      x + (size - logoWidth) / 2,
      y + (size - logoHeight) / 2,
      logoWidth,
      logoHeight,
    );
  } else {
    ctx.fillStyle = report.accent;
    ctx.beginPath();
    ctx.roundRect(x + 4 * scale, y + 4 * scale, size - 8 * scale, size - 8 * scale, 8 * scale);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.font = `700 ${15 * scale}px ${FONT}`;
    ctx.textAlign = "center";
    ctx.fillText(report.ticker.slice(0, 4), x + size / 2, y + size / 2 + 1);
  }
  ctx.textAlign = "left";
  ctx.fillStyle = "#29343d";
  ctx.font = `700 ${28 * scale}px ${FONT}`;
  ctx.fillText(report.name, x + size + 15 * scale, y + size / 2 + 1);
  ctx.restore();
}

function drawUnitBadge(
  ctx: CanvasRenderingContext2D,
  report: CompanyReport,
  x: number,
  y: number,
) {
  const width = 158;
  const height = 34;
  ctx.save();
  ctx.fillStyle = "#edf2f0";
  ctx.strokeStyle = "#d4ddda";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, 9);
  ctx.fill();
  ctx.stroke();

  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = report.accent;
  ctx.font = `700 11px ${FONT}`;
  ctx.fillText("单位", x + 13, y + height / 2 + 0.5);

  ctx.strokeStyle = "#cbd7d3";
  ctx.beginPath();
  ctx.moveTo(x + 48, y + 8);
  ctx.lineTo(x + 48, y + height - 8);
  ctx.stroke();

  ctx.fillStyle = "#45555f";
  ctx.font = `600 12px ${FONT}`;
  ctx.fillText(report.unit, x + 60, y + height / 2 + 0.5);
  ctx.restore();
}

function drawHeaderDivider(
  ctx: CanvasRenderingContext2D,
  color = "#dde3e3",
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(58, 230);
  ctx.lineTo(1542, 230);
  ctx.stroke();
  ctx.restore();
}

function drawTitle(
  ctx: CanvasRenderingContext2D,
  report: CompanyReport,
  title: string,
  width: number,
  prefix: "trend" | "flow",
  layout: ChartLayout,
  hitRegions?: HitRegion[],
) {
  const titleKey = `${prefix}.title`;
  const titleText = elementText(layout, titleKey, `${report.name} ${title}`);
  ctx.font = `700 50px ${FONT}`;
  const titleWidth = Math.max(260, ctx.measureText(titleText).width);
  drawMovable(
    ctx,
    layout,
    titleKey,
    "主标题",
    { x: width / 2 - titleWidth / 2, y: 36, width: titleWidth, height: 58 },
    hitRegions,
    () => {
      ctx.fillStyle = elementColor(layout, titleKey, report.accent);
      ctx.font = `700 50px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillText(titleText, width / 2, 82);
    },
    EMPTY_OFFSET,
    {
      kind: "text",
      textValue: titleText,
      defaultColor: report.accent,
      canEditText: true,
    },
  );

  const periodKey = `${prefix}.period`;
  drawMovable(
    ctx,
    layout,
    periodKey,
    "财期",
    {
      x: width - 365,
      y: 36,
      width: 300,
      height: 38,
    },
    hitRegions,
    () => {
      ctx.textAlign = "right";
      ctx.fillStyle = elementColor(layout, periodKey, "#49545c");
      ctx.font = `700 28px ${FONT}`;
      ctx.fillText(
        elementText(layout, periodKey, report.period),
        width - 66,
        68,
      );
    },
    EMPTY_OFFSET,
    {
      kind: "text",
      textValue: elementText(layout, periodKey, report.period),
      defaultColor: "#49545c",
      canEditText: true,
    },
  );

  if (report.rangeLabel) {
    const rangeKey = `${prefix}.range`;
    const rangeText = `${report.rangeLabel} · ${report.selectedQuarterCount}季`;
    drawMovable(
      ctx,
      layout,
      rangeKey,
      "财报区间",
      { x: width - 415, y: 76, width: 350, height: 24 },
      hitRegions,
      () => {
        ctx.textAlign = "right";
        ctx.fillStyle = elementColor(layout, rangeKey, MUTED);
        ctx.font = `500 17px ${FONT}`;
        ctx.fillText(elementText(layout, rangeKey, rangeText), width - 66, 94);
      },
      EMPTY_OFFSET,
      {
        kind: "text",
        textValue: elementText(layout, rangeKey, rangeText),
        defaultColor: MUTED,
        canEditText: true,
      },
    );
  }

  const dateKey = `${prefix}.date`;
  const dateText = report.rangeLabel
    ? `末季截至 ${report.endDate}`
    : `截至 ${report.endDate}`;
  drawMovable(
    ctx,
    layout,
    dateKey,
    "截止日期",
    {
      x: width - 365,
      y: report.rangeLabel ? 101 : 76,
      width: 300,
      height: 22,
    },
    hitRegions,
    () => {
      ctx.textAlign = "right";
      ctx.fillStyle = elementColor(layout, dateKey, MUTED);
      ctx.font = `500 ${report.rangeLabel ? 14 : 17}px ${FONT}`;
      ctx.fillText(
        elementText(layout, dateKey, dateText),
        width - 66,
        report.rangeLabel ? 116 : 94,
      );
    },
    EMPTY_OFFSET,
    {
      kind: "text",
      textValue: elementText(layout, dateKey, dateText),
      defaultColor: MUTED,
      canEditText: true,
    },
  );
  ctx.textAlign = "left";
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  report: CompanyReport,
  width: number,
  height: number,
  prefix: "trend" | "flow",
  layout: ChartLayout,
  hitRegions?: HitRegion[],
) {
  const sourceKey = `${prefix}.footer-source`;
  const sourceText = `来源：${report.source.primary} / ${report.source.secondary} · GAAP · 数据快照 ${report.cutoff}`;
  drawMovable(
    ctx,
    layout,
    sourceKey,
    "数据来源",
    { x: 52, y: height - 52, width: width - 470, height: 30 },
    hitRegions,
    () => {
      ctx.fillStyle = elementColor(layout, sourceKey, "#83909a");
      ctx.font = `500 14px ${FONT}`;
      ctx.textAlign = "left";
      ctx.fillText(elementText(layout, sourceKey, sourceText), 58, height - 30);
    },
    EMPTY_OFFSET,
    {
      kind: "text",
      textValue: elementText(layout, sourceKey, sourceText),
      defaultColor: "#83909a",
      canEditText: true,
    },
  );
  const signatureKey = `${prefix}.footer-signature`;
  drawMovable(
    ctx,
    layout,
    signatureKey,
    "页脚署名",
    { x: width - 390, y: height - 52, width: 338, height: 30 },
    hitRegions,
    () => {
      ctx.fillStyle = elementColor(layout, signatureKey, "#83909a");
      ctx.font = `500 14px ${FONT}`;
      ctx.textAlign = "right";
      ctx.fillText(
        elementText(layout, signatureKey, "EarningsCanvas · 财报视觉工作台"),
        width - 58,
        height - 30,
      );
    },
    EMPTY_OFFSET,
    {
      kind: "text",
      textValue: elementText(
        layout,
        signatureKey,
        "EarningsCanvas · 财报视觉工作台",
      ),
      defaultColor: "#83909a",
      canEditText: true,
    },
  );
  ctx.textAlign = "left";
}

function niceAxisStep(maxValue: number) {
  const rough = Math.max(1, maxValue / 5);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const normalized = rough / magnitude;
  const nice =
    normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10;
  return nice * magnitude;
}

function renderTrend(
  canvas: HTMLCanvasElement,
  report: CompanyReport,
  width = 1600,
  height = 900,
  layout: ChartLayout = {},
  hitRegions?: HitRegion[],
  selectedKey?: string,
  logoImage?: HTMLImageElement,
  hoveredIndex?: number,
) {
  if (hitRegions) hitRegions.length = 0;
  const ctx = setupCanvas(canvas, width, height);
  const sx = width / 1600;
  const sy = height / 900;
  ctx.save();
  ctx.scale(sx, sy);
  drawTitle(
    ctx,
    report,
    report.trendTitle,
    1600,
    "trend",
    layout,
    hitRegions,
  );
  drawMovable(
    ctx,
    layout,
    "trend.brand",
    "公司标识",
    { x: 60, y: 126, width: 270, height: 42 },
    hitRegions,
    () =>
      drawBrand(
        ctx,
        { ...report, name: elementText(layout, "trend.brand", report.name) },
        60,
        126,
        0.82,
        logoImage,
      ),
    EMPTY_OFFSET,
    {
      kind: "image",
      textValue: elementText(layout, "trend.brand", report.name),
      canEditText: true,
    },
  );
  drawMovable(
    ctx,
    layout,
    "trend.unit",
    "单位",
    { x: 60, y: 185, width: 158, height: 34 },
    hitRegions,
    () =>
      drawUnitBadge(
        ctx,
        {
          ...report,
          unit: elementText(layout, "trend.unit", report.unit),
          accent: elementColor(layout, "trend.unit", report.accent),
        },
        60,
        185,
      ),
    EMPTY_OFFSET,
    {
      kind: "text",
      textValue: elementText(layout, "trend.unit", report.unit),
      defaultColor: report.accent,
      canEditText: true,
    },
  );
  drawMovable(
    ctx,
    layout,
    "trend.divider",
    "标题分隔线",
    { x: 58, y: 227, width: 1484, height: 6 },
    hitRegions,
    () =>
      drawHeaderDivider(
        ctx,
        elementColor(layout, "trend.divider", "#dde3e3"),
      ),
    EMPTY_OFFSET,
    { kind: "shape", defaultColor: "#dde3e3" },
  );

  const legendWidth = report.segments.reduce(
    (sum, segment) => sum + 92 + segment.name.length * 17,
    0,
  );
  const legendStartX = Math.max(360, (1600 - legendWidth) / 2);
  let legendX = legendStartX;
  report.segments.forEach((segment, index) => {
    const key = `trend.legend.${index}`;
    const itemWidth = 92 + segment.name.length * 17;
    drawMovable(
      ctx,
      layout,
      key,
      `${report.trendKind === "lines" ? "财务指标" : "分部"}：${segment.name}`,
      { x: legendX, y: 126, width: itemWidth - 12, height: 30 },
      hitRegions,
      () => {
        const color = elementColor(layout, key, segment.color);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.roundRect(legendX, 132, 18, 18, 5);
        ctx.fill();
        ctx.font = `700 17px ${FONT}`;
        ctx.fillText(
          elementText(layout, key, segment.name),
          legendX + 27,
          147,
        );
      },
      EMPTY_OFFSET,
      {
        kind: "text",
        textValue: elementText(layout, key, segment.name),
        defaultColor: segment.color,
        canEditText: true,
      },
    );
    legendX += itemWidth;
  });

  const plot = { x: 92, y: 258, w: 1442, h: 512 };
  const chartOffset = getLayoutOffset(layout, "trend.chart");
  const chartScale = clamp(chartOffset.scale ?? 1, 0.4, 2.5);
  const chartCenterX = plot.x + plot.w / 2;
  const chartCenterY = plot.y + (plot.h + 60) / 2;
  hitRegions?.push({
    key: "trend.chart",
    label: report.trendKind === "lines" ? report.trendTitle : "柱状图",
    x: chartCenterX - (plot.w * chartScale) / 2 + chartOffset.x,
    y:
      chartCenterY - ((plot.h + 60) * chartScale) / 2 + chartOffset.y,
    width: plot.w * chartScale,
    height: (plot.h + 60) * chartScale,
    kind: "chart",
  });
  ctx.save();
  ctx.globalAlpha *= chartOffset.hidden
    ? 0
    : clamp(chartOffset.opacity ?? 1, 0.08, 1);
  ctx.translate(chartOffset.x, chartOffset.y);
  ctx.translate(chartCenterX, chartCenterY);
  ctx.scale(chartScale, chartScale);
  ctx.translate(-chartCenterX, -chartCenterY);
  const totals = report.trend.map((point) =>
    point.values.reduce((sum, value) => sum + value, 0),
  );
  const maxValue =
    report.trendKind === "stacked"
      ? Math.max(...totals)
      : Math.max(...report.trend.flatMap((point) => point.values));
  const step = niceAxisStep(maxValue);
  const axisMax = Math.ceil(maxValue / step) * step;

  ctx.strokeStyle = GRID;
  ctx.lineWidth = 1;
  ctx.font = `500 13px ${FONT}`;
  ctx.fillStyle = "#88949d";
  ctx.textAlign = "right";
  for (let value = 0; value <= axisMax; value += step) {
    const y = plot.y + plot.h - (value / axisMax) * plot.h;
    ctx.beginPath();
    ctx.moveTo(plot.x, y);
    ctx.lineTo(plot.x + plot.w, y);
    ctx.stroke();
    if (value > 0) ctx.fillText(String(value), plot.x - 12, y + 5);
  }
  ctx.strokeStyle = "#bfc9cf";
  ctx.beginPath();
  ctx.moveTo(plot.x, plot.y);
  ctx.lineTo(plot.x, plot.y + plot.h);
  ctx.lineTo(plot.x + plot.w, plot.y + plot.h);
  ctx.stroke();

  if (report.trendKind === "stacked") {
    const groupWidth = plot.w / report.trend.length;
    const barWidth = Math.min(98, groupWidth * 0.62);
    report.trend.forEach((point, pointIndex) => {
      const x =
        plot.x + groupWidth * pointIndex + (groupWidth - barWidth) / 2;
      let cumulative = 0;
      point.values.forEach((value, segmentIndex) => {
        const h = (value / axisMax) * plot.h;
        const y =
          plot.y + plot.h - ((cumulative + value) / axisMax) * plot.h;
        const segment = report.segments[segmentIndex];
        ctx.fillStyle = segment.color;
        ctx.beginPath();
        const isTop = segmentIndex === point.values.length - 1;
        ctx.roundRect(x, y, barWidth, h + 1, isTop ? [9, 9, 0, 0] : 0);
        ctx.fill();
        if (h > 28 && value >= 0.35) {
          ctx.fillStyle = "#fff";
          ctx.font = `700 ${h < 40 ? 12 : 15}px ${FONT}`;
          ctx.textAlign = "center";
          ctx.fillText(valueLabel(value), x + barWidth / 2, y + h / 2 + 5);
        }
        cumulative += value;
      });
      ctx.fillStyle = "#26343d";
      ctx.font = `700 13px ${FONT}`;
      ctx.textAlign = "center";
      ctx.save();
      ctx.translate(x + barWidth / 2, plot.y + plot.h + 27);
      ctx.rotate(Math.PI / 10);
      ctx.fillText(point.label, 0, 0);
      ctx.restore();
      ctx.fillStyle = report.accent;
      ctx.font = `700 13px ${FONT}`;
      ctx.fillText(
        money(totals[pointIndex], 1),
        x + barWidth / 2,
        plot.y + plot.h - (totals[pointIndex] / axisMax) * plot.h - 10,
      );
    });
  } else {
    const pointGap = plot.w / Math.max(1, report.trend.length - 1);
    const selectedIndex = Math.min(
      report.trend.length - 1,
      Math.max(0, report.selectedTrendIndex ?? report.trend.length - 1),
    );
    const focusIndex = Math.min(
      report.trend.length - 1,
      Math.max(0, hoveredIndex ?? selectedIndex),
    );
    const selectedX = plot.x + focusIndex * pointGap;

    ctx.fillStyle = "#1677aa0c";
    ctx.fillRect(selectedX - 27, plot.y, 54, plot.h);
    ctx.strokeStyle = "#1677aa55";
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(selectedX, plot.y);
    ctx.lineTo(selectedX, plot.y + plot.h);
    ctx.stroke();
    ctx.setLineDash([]);

    report.segments.forEach((segment, segmentIndex) => {
      ctx.strokeStyle = segment.color;
      ctx.lineWidth = 4;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      report.trend.forEach((point, pointIndex) => {
        const x = plot.x + pointIndex * pointGap;
        const y =
          plot.y + plot.h - (point.values[segmentIndex] / axisMax) * plot.h;
        if (pointIndex === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();

      report.trend.forEach((point, pointIndex) => {
        const x = plot.x + pointIndex * pointGap;
        const y =
          plot.y + plot.h - (point.values[segmentIndex] / axisMax) * plot.h;
        ctx.fillStyle =
          pointIndex === focusIndex ? "#ffffff" : segment.color;
        ctx.strokeStyle = segment.color;
        ctx.lineWidth = pointIndex === focusIndex ? 4 : 2;
        ctx.beginPath();
        ctx.arc(x, y, pointIndex === focusIndex ? 6 : 3.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    });

    const labelStep = report.trend.length > 16 ? 2 : 1;
    report.trend.forEach((point, pointIndex) => {
      if (
        pointIndex !== focusIndex &&
        pointIndex !== 0 &&
        pointIndex % labelStep !== 0
      ) {
        return;
      }
      const x = plot.x + pointIndex * pointGap;
      ctx.fillStyle = pointIndex === focusIndex ? report.accent : "#59656d";
      ctx.font = `${pointIndex === focusIndex ? 800 : 650} ${
        report.trend.length > 12 ? 10 : 12
      }px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillText(point.label, x, plot.y + plot.h + 26);
    });

    const selectedPoint = report.trend[focusIndex];
    const card = { x: 1138, y: 278, w: 370, h: 150 };
    ctx.fillStyle = "#f7f6f2eb";
    ctx.strokeStyle = "#d6ddda";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(card.x, card.y, card.w, card.h, 12);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#26343d";
    ctx.font = `800 15px ${FONT}`;
    ctx.textAlign = "left";
    ctx.fillText(
      report.rangeLabel
        ? `${hoveredIndex === undefined ? "末季" : "悬停"} ${selectedPoint.label} · 已选 ${report.selectedQuarterCount} 季`
        : `${hoveredIndex === undefined ? "已选" : "悬停"} ${selectedPoint.label} · ${report.companyId === "tsm" ? "IFRS" : "GAAP"} 主表`,
      card.x + 18,
      card.y + 27,
    );
    report.segments.forEach((segment, index) => {
      const column = index % 2;
      const row = Math.floor(index / 2);
      const itemX = card.x + 18 + column * 176;
      const itemY = card.y + 62 + row * 48;
      ctx.fillStyle = segment.color;
      ctx.font = `700 12px ${FONT}`;
      ctx.fillText(segment.name, itemX, itemY);
      ctx.font = `800 17px ${FONT}`;
      ctx.fillText(money(selectedPoint.values[index], 1), itemX, itemY + 22);
    });
  }
  ctx.restore();

  drawFooter(ctx, report, 1600, 900, "trend", layout, hitRegions);
  drawSelectedRegion(ctx, hitRegions, selectedKey);
  ctx.restore();
}

type FlowNode = {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  label: string;
  value: number;
  details?: string[];
};

function drawNode(ctx: CanvasRenderingContext2D, node: FlowNode) {
  ctx.fillStyle = node.color;
  ctx.beginPath();
  ctx.roundRect(node.x, node.y, node.width, node.height, 3);
  ctx.fill();
}

function drawRibbon(
  ctx: CanvasRenderingContext2D,
  fromX: number,
  fromY: number,
  toX: number,
  toY: number,
  thickness: number,
  color: string,
) {
  const control = (toX - fromX) * 0.48;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(fromX, fromY - thickness / 2);
  ctx.bezierCurveTo(
    fromX + control,
    fromY - thickness / 2,
    toX - control,
    toY - thickness / 2,
    toX,
    toY - thickness / 2,
  );
  ctx.lineTo(toX, toY + thickness / 2);
  ctx.bezierCurveTo(
    toX - control,
    toY + thickness / 2,
    fromX + control,
    fromY + thickness / 2,
    fromX,
    fromY + thickness / 2,
  );
  ctx.closePath();
  ctx.fill();
}

function drawNodeLabel(
  ctx: CanvasRenderingContext2D,
  node: FlowNode,
  options: { side?: "left" | "right" | "top" | "bottom"; compact?: boolean } = {},
) {
  const side = options.side ?? "top";
  const hasDetails = Boolean(node.details?.length);
  const x =
    side === "left"
      ? node.x - 14
      : side === "right"
        ? node.x + node.width + 14
        : node.x + node.width / 2;
  const y =
    side === "top"
      ? node.y - (hasDetails ? 82 : 60)
      : side === "bottom"
        ? node.y + node.height + 26
        : node.y + node.height / 2 - (hasDetails ? 22 : 2);
  ctx.textAlign =
    side === "left" ? "right" : side === "right" ? "left" : "center";
  ctx.fillStyle = node.color;
  ctx.font = `700 ${options.compact ? 16 : 20}px ${FONT}`;
  ctx.fillText(node.label, x, y);
  ctx.font = `700 ${options.compact ? 17 : 24}px ${FONT}`;
  const valueY = y + (options.compact ? 21 : 28);
  ctx.fillText(
    node.value < 0
      ? `(${money(Math.abs(node.value))})`
      : money(node.value),
    x,
    valueY,
  );
  if (node.details?.length) {
    ctx.fillStyle = "#68747c";
    ctx.font = `600 ${options.compact ? 10 : 11}px ${FONT}`;
    node.details.forEach((detail, index) => {
      ctx.fillText(detail, x, valueY + 17 + index * 15);
    });
  }
  ctx.textAlign = "left";
}

function nodeLabelRegion(
  node: FlowNode,
  side: "left" | "right" | "top" | "bottom",
  compact = false,
) {
  const detailCount = node.details?.length ?? 0;
  const width = compact ? 185 : 210;
  const height = (compact ? 50 : 62) + detailCount * 16;
  const centerX =
    side === "left"
      ? node.x - 14 - width / 2
      : side === "right"
        ? node.x + node.width + 14 + width / 2
        : node.x + node.width / 2;
  const top =
    side === "top"
      ? node.y - (detailCount > 0 ? 92 : 68)
      : side === "bottom"
        ? node.y + node.height + 8
        : node.y + node.height / 2 - height / 2;
  return {
    x: centerX - width / 2,
    y: top,
    width,
    height,
  };
}

function drawMovableNodeLabel(
  ctx: CanvasRenderingContext2D,
  node: FlowNode,
  key: string,
  layout: ChartLayout,
  hitRegions: HitRegion[] | undefined,
  parentOffset: LayoutOffset,
  options: { side?: "left" | "right" | "top" | "bottom"; compact?: boolean } = {},
) {
  const side = options.side ?? "top";
  const defaultLabelColor =
    node.color === RED
      ? "#a5251b"
      : node.color === GREEN
        ? "#087d4d"
        : node.color;
  const styledNode = {
    ...node,
    label: elementText(layout, key, node.label),
    color: elementColor(layout, key, defaultLabelColor),
  };
  drawMovable(
    ctx,
    layout,
    key,
    `${node.label} ${node.value < 0 ? `(${money(Math.abs(node.value))})` : money(node.value)}`,
    nodeLabelRegion(node, side, options.compact),
    hitRegions,
    () => drawNodeLabel(ctx, styledNode, options),
    parentOffset,
    {
      kind: "text",
      textValue: styledNode.label,
      defaultColor: defaultLabelColor,
      canEditText: true,
    },
  );
}

function flowInputComparisonDetails(
  report: CompanyReport,
  inputIndex: number,
) {
  const currentIndex =
    report.mode === "annual"
      ? (report.selectedTrendIndex ?? report.trend.length - 1)
      : report.trend.length - 1;
  const current = report.trend[currentIndex]?.values[inputIndex];
  if (current === undefined) return [];

  if (report.mode === "annual") {
    const previous = report.trend[currentIndex - 1]?.values[inputIndex];
    const yearChange = signedPercentChange(current, previous);
    return yearChange ? [`同比 ${yearChange}`] : [];
  }

  if (report.flowInputs?.length === 1) {
    const quarterChange = signedPercentChange(
      report.flow.revenue,
      report.flow.previousQuarter?.revenue,
    );
    const yearChange = signedPercentChange(
      report.flow.revenue,
      report.flow.previous?.revenue,
    );
    return [
      quarterChange ? `环比 ${quarterChange}` : undefined,
      yearChange ? `同比 ${yearChange}` : undefined,
    ].filter((detail): detail is string => Boolean(detail));
  }

  const previousQuarter = report.trend[currentIndex - 1]?.values[inputIndex];
  const previousYear = report.trend[currentIndex - 4]?.values[inputIndex];
  const quarterChange = signedPercentChange(current, previousQuarter);
  const yearChange = signedPercentChange(current, previousYear);
  return [
    quarterChange ? `环比 ${quarterChange}` : undefined,
    yearChange ? `同比 ${yearChange}` : undefined,
  ].filter((detail): detail is string => Boolean(detail));
}

function renderFlow(
  canvas: HTMLCanvasElement,
  report: CompanyReport,
  width = 1600,
  height = 900,
  layout: ChartLayout = {},
  hitRegions?: HitRegion[],
  selectedKey?: string,
  logoImage?: HTMLImageElement,
) {
  if (hitRegions) hitRegions.length = 0;
  const ctx = setupCanvas(canvas, width, height);
  const sx = width / 1600;
  const sy = height / 900;
  ctx.save();
  ctx.scale(sx, sy);
  drawTitle(ctx, report, "利润流向", 1600, "flow", layout, hitRegions);
  drawMovable(
    ctx,
    layout,
    "flow.brand",
    "公司标识",
    { x: 60, y: 126, width: 270, height: 42 },
    hitRegions,
    () =>
      drawBrand(
        ctx,
        { ...report, name: elementText(layout, "flow.brand", report.name) },
        60,
        126,
        0.82,
        logoImage,
      ),
    EMPTY_OFFSET,
    {
      kind: "image",
      textValue: elementText(layout, "flow.brand", report.name),
      canEditText: true,
    },
  );
  drawMovable(
    ctx,
    layout,
    "flow.unit",
    "单位",
    { x: 60, y: 185, width: 158, height: 34 },
    hitRegions,
    () =>
      drawUnitBadge(
        ctx,
        {
          ...report,
          unit: elementText(layout, "flow.unit", report.unit),
          accent: elementColor(layout, "flow.unit", report.accent),
        },
        60,
        185,
      ),
    EMPTY_OFFSET,
    {
      kind: "text",
      textValue: elementText(layout, "flow.unit", report.unit),
      defaultColor: report.accent,
      canEditText: true,
    },
  );
  drawMovable(
    ctx,
    layout,
    "flow.divider",
    "标题分隔线",
    { x: 58, y: 227, width: 1484, height: 6 },
    hitRegions,
    () =>
      drawHeaderDivider(
        ctx,
        elementColor(layout, "flow.divider", "#dde3e3"),
      ),
    EMPTY_OFFSET,
    { kind: "shape", defaultColor: "#dde3e3" },
  );

  const diagramOffset = getLayoutOffset(layout, "flow.diagram");
  const diagramScale = clamp(diagramOffset.scale ?? 1, 0.4, 2.5);
  const diagramCenterX = 28 + 1512 / 2;
  const diagramCenterY = 252 + 570 / 2;
  const diagramTransform: ParentTransform = {
    x: diagramOffset.x,
    y: diagramOffset.y,
    scale: diagramScale,
    originX: diagramCenterX,
    originY: diagramCenterY,
  };
  hitRegions?.push({
    key: "flow.diagram",
    label: "利润流向主图",
    x: diagramCenterX - (1512 * diagramScale) / 2 + diagramOffset.x,
    y: diagramCenterY - (570 * diagramScale) / 2 + diagramOffset.y,
    width: 1512 * diagramScale,
    height: 570 * diagramScale,
    kind: "chart",
  });
  ctx.save();
  ctx.globalAlpha *= diagramOffset.hidden
    ? 0
    : clamp(diagramOffset.opacity ?? 1, 0.08, 1);
  ctx.translate(diagramOffset.x, diagramOffset.y);
  ctx.translate(diagramCenterX, diagramCenterY);
  ctx.scale(diagramScale, diagramScale);
  ctx.translate(-diagramCenterX, -diagramCenterY);

  const scale =
    report.mode === "annual"
      ? Math.min(62, 390 / report.flow.revenue)
      : Math.min(5.2, 390 / report.flow.revenue);
  const previousFlow = report.flow.previous;
  const grossMargin = (report.flow.grossProfit / report.flow.revenue) * 100;
  const operatingMargin =
    (report.flow.operatingIncome / report.flow.revenue) * 100;
  const netMargin = (report.flow.netIncome / report.flow.revenue) * 100;
  const previousGrossMargin = previousFlow
    ? (previousFlow.grossProfit / previousFlow.revenue) * 100
    : undefined;
  const previousOperatingMargin = previousFlow
    ? (previousFlow.operatingIncome / previousFlow.revenue) * 100
    : undefined;
  const previousNetMargin = previousFlow
    ? (previousFlow.netIncome / previousFlow.revenue) * 100
    : undefined;
  const revenueComparisonDetails =
    report.mode === "annual"
      ? [
          previousFlow
            ? `同比 ${signedPercentChange(report.flow.revenue, previousFlow.revenue)}`
            : undefined,
        ]
      : [
          report.flow.previousQuarter
            ? `环比 ${signedPercentChange(
                report.flow.revenue,
                report.flow.previousQuarter.revenue,
              )}`
            : undefined,
          previousFlow
            ? `同比 ${signedPercentChange(
                report.flow.revenue,
                previousFlow.revenue,
              )}`
            : undefined,
        ];
  const revenueHeight = report.flow.revenue * scale;
  const revenue: FlowNode = {
    x: 438,
    y: 412 - revenueHeight / 2,
    width: 40,
    height: revenueHeight,
    color: "#626a70",
    label: "营收",
    value: report.flow.revenue,
    details: [
      ...revenueComparisonDetails,
      report.mode === "annual" ? "年度 GAAP 主表" : "季度 GAAP 主表",
    ].filter((detail): detail is string => Boolean(detail)),
  };
  const flowSegments = report.flowSegments ?? report.segments;
  const flowInputs =
    report.flowInputs ?? report.trend.at(-1)?.values ?? [];
  const inputGap = 18;
  const inputHeights = flowInputs.map((value) =>
    Math.max(8, value * scale),
  );
  const inputTotalHeight =
    inputHeights.reduce((sum, value) => sum + value, 0) +
    inputGap * (inputHeights.length - 1);
  let inputY = 412 - inputTotalHeight / 2;
  let revenueCursor = revenue.y;
  const inputNodes: FlowNode[] = [];

  flowSegments.forEach((segment, index) => {
    const value = flowInputs[index];
    const h = inputHeights[index];
    const node: FlowNode = {
      x: 126,
      y: inputY,
      width: 34,
      height: h,
      color: segment.color,
      label: segment.name,
      value,
    };
    inputNodes.push(node);
    drawRibbon(
      ctx,
      node.x + node.width,
      node.y + node.height / 2,
      revenue.x,
      revenueCursor + h / 2,
      h,
      `${segment.color}86`,
    );
    drawNode(ctx, node);
    inputY += h + inputGap;
    revenueCursor += h;
  });

  if (logoImage) {
    drawMovable(
      ctx,
      layout,
      "flow.diagram-logo",
      "主图公司 LOGO",
      { x: 555, y: 250, width: 76, height: 76 },
      hitRegions,
      () => {
        ctx.fillStyle = "#ffffffdd";
        ctx.strokeStyle = "#d8dedb";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(555, 250, 76, 76, 16);
        ctx.fill();
        ctx.stroke();
        ctx.drawImage(logoImage, 568, 263, 50, 50);
      },
      diagramTransform,
      { kind: "image" },
    );
  }

  const minimumLabelGap = 68;
  const labelTop = 258;
  const labelBottom = 710;
  const inputLabelCenters = inputNodes.map(
    (node) => node.y + node.height / 2,
  );

  for (let index = 1; index < inputLabelCenters.length; index += 1) {
    inputLabelCenters[index] = Math.max(
      inputLabelCenters[index],
      inputLabelCenters[index - 1] + minimumLabelGap,
    );
  }

  if (inputLabelCenters.at(-1)! > labelBottom) {
    inputLabelCenters[inputLabelCenters.length - 1] = labelBottom;
    for (let index = inputLabelCenters.length - 2; index >= 0; index -= 1) {
      inputLabelCenters[index] = Math.min(
        inputLabelCenters[index],
        inputLabelCenters[index + 1] - minimumLabelGap,
      );
    }
  }

  if (inputLabelCenters[0] < labelTop) {
    inputLabelCenters[0] = labelTop;
    for (let index = 1; index < inputLabelCenters.length; index += 1) {
      inputLabelCenters[index] = Math.max(
        inputLabelCenters[index],
        inputLabelCenters[index - 1] + minimumLabelGap,
      );
    }
  }

  inputNodes.forEach((node, index) => {
    const segment = flowSegments[index];
    const nodeCenterY = node.y + node.height / 2;
    const key = `flow.segment.${index}`;
    const labelCenterY = inputLabelCenters[index];
    const labelX = node.x - 31;
    const comparisonDetails = flowInputComparisonDetails(report, index);
    drawMovable(
      ctx,
      layout,
      key,
      `${segment.name} ${money(node.value)}`,
      { x: labelX - 150, y: labelCenterY - 25, width: 155, height: 76 },
      hitRegions,
      () => {
        const color = elementColor(layout, key, segment.color);
        ctx.strokeStyle = `${color}aa`;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(node.x - 2, nodeCenterY);
        ctx.lineTo(node.x - 12, nodeCenterY);
        ctx.lineTo(labelX + 10, labelCenterY);
        ctx.lineTo(labelX + 6, labelCenterY);
        ctx.stroke();

        ctx.fillStyle = color;
        ctx.textAlign = "right";
        ctx.font = `700 15px ${FONT}`;
        ctx.fillText(
          elementText(layout, key, segment.name),
          labelX,
          labelCenterY - 4,
        );
        ctx.font = `700 16px ${FONT}`;
        ctx.fillText(money(node.value), labelX, labelCenterY + 17);
        ctx.fillStyle = "#68747c";
        ctx.font = `600 10px ${FONT}`;
        comparisonDetails.forEach((detail, detailIndex) => {
          ctx.fillText(detail, labelX, labelCenterY + 34 + detailIndex * 14);
        });
      },
      diagramTransform,
      {
        kind: "text",
        textValue: elementText(layout, key, segment.name),
        defaultColor: segment.color,
        canEditText: true,
      },
    );
  });
  ctx.textAlign = "left";

  const grossHeight = report.flow.grossProfit * scale;
  const costHeight = report.flow.costRevenue * scale;
  const costY = Math.max(520, Math.min(650, 765 - costHeight));
  const gross: FlowNode = {
    x: 750,
    y: 314,
    width: 40,
    height: grossHeight,
    color: GREEN,
    label: report.companyId === "brk" ? "税前利润" : "毛利润",
    value: report.flow.grossProfit,
    details: [
      `${percent(grossMargin)} ${report.companyId === "brk" ? "税前利润率" : "毛利率"}`,
      previousGrossMargin !== undefined
        ? `同比 ${percentagePoints(grossMargin, previousGrossMargin)}`
        : undefined,
    ].filter((detail): detail is string => Boolean(detail)),
  };
  const cost: FlowNode = {
    x: 750,
    y: costY,
    width: 40,
    height: costHeight,
    color: RED,
    label: report.companyId === "brk" ? "综合成本及其他" : "营收成本",
    value: -report.flow.costRevenue,
    details: [
      `${percent((report.flow.costRevenue / report.flow.revenue) * 100)} 占营收`,
    ],
  };
  drawRibbon(
    ctx,
    revenue.x + revenue.width,
    revenue.y + grossHeight / 2,
    gross.x,
    gross.y + gross.height / 2,
    grossHeight,
    "#8bcf7b99",
  );
  drawRibbon(
    ctx,
    revenue.x + revenue.width,
    revenue.y + grossHeight + costHeight / 2,
    cost.x,
    cost.y + cost.height / 2,
    costHeight,
    "#df6d78c2",
  );
  drawNode(ctx, revenue);
  drawNode(ctx, gross);
  drawNode(ctx, cost);
  drawMovableNodeLabel(
    ctx,
    revenue,
    "flow.revenue-label",
    layout,
    hitRegions,
    diagramTransform,
    { side: "top" },
  );
  drawMovableNodeLabel(
    ctx,
    gross,
    "flow.gross-label",
    layout,
    hitRegions,
    diagramTransform,
    { side: "top" },
  );
  drawMovableNodeLabel(
    ctx,
    cost,
    "flow.cost-label",
    layout,
    hitRegions,
    diagramTransform,
    { side: "bottom" },
  );

  const opexValue =
    report.flow.operatingExpenses ??
    report.flow.expenses.reduce(
      (sum, expense) => sum + expense.value,
      0,
    );
  const opexHeight = opexValue * scale;
  const operatingHeight = report.flow.operatingIncome * scale;
  const opexY = Math.max(520, Math.min(635, 765 - opexHeight));
  const operating: FlowNode = {
    x: 1046,
    y: 320,
    width: 40,
    height: operatingHeight,
    color: GREEN,
    label: report.companyId === "brk" ? "税前利润（勾稽）" : "营业利润",
    value: report.flow.operatingIncome,
    details: [
      `${percent(operatingMargin)} ${report.companyId === "brk" ? "税前利润率" : "营业利润率"}`,
      previousOperatingMargin !== undefined
        ? `同比 ${percentagePoints(operatingMargin, previousOperatingMargin)}`
        : undefined,
    ].filter((detail): detail is string => Boolean(detail)),
  };
  const opex: FlowNode = {
    x: 1046,
    y: opexY,
    width: 40,
    height: opexHeight,
    color: RED,
    label: "营业费用",
    value: -opexValue,
    details: [
      `${percent((opexValue / report.flow.revenue) * 100)} 占营收`,
      `${report.flow.expenses.length} 项费用构成`,
    ],
  };
  drawRibbon(
    ctx,
    gross.x + gross.width,
    gross.y + operatingHeight / 2,
    operating.x,
    operating.y + operating.height / 2,
    operatingHeight,
    "#8bcf7b99",
  );
  drawRibbon(
    ctx,
    gross.x + gross.width,
    gross.y + operatingHeight + opexHeight / 2,
    opex.x,
    opex.y + opex.height / 2,
    opexHeight,
    "#df6d78c2",
  );
  drawNode(ctx, operating);
  drawNode(ctx, opex);
  drawMovableNodeLabel(
    ctx,
    operating,
    "flow.operating-label",
    layout,
    hitRegions,
    diagramTransform,
    { side: "top" },
  );
  drawMovableNodeLabel(
    ctx,
    opex,
    "flow.opex-label",
    layout,
    hitRegions,
    diagramTransform,
    { side: "bottom" },
  );

  const netHeight = report.flow.netIncome * scale;
  const taxIsBenefit = report.flow.tax < 0;
  const taxHeight = Math.max(7, Math.abs(report.flow.tax) * scale);
  const otherHeight = Math.max(7, Math.abs(report.flow.otherIncome) * scale);
  const pretaxIncome = report.flow.operatingIncome + report.flow.otherIncome;
  const net: FlowNode = {
    x: 1364,
    y: 332,
    width: 40,
    height: netHeight,
    color: GREEN,
    label: "净利润",
    value: report.flow.netIncome,
    details: [
      `${percent(netMargin)} 净利率`,
      previousNetMargin !== undefined
        ? `同比 ${percentagePoints(netMargin, previousNetMargin)}`
        : undefined,
    ].filter((detail): detail is string => Boolean(detail)),
  };
  const tax: FlowNode = {
    x: 1364,
    y: taxIsBenefit ? 520 : 600,
    width: 40,
    height: taxHeight,
    color: taxIsBenefit ? GREEN : RED,
    label: taxIsBenefit ? "所得税收益" : "所得税",
    value: taxIsBenefit ? Math.abs(report.flow.tax) : -report.flow.tax,
    details: [
      `${percent((report.flow.tax / Math.max(0.001, pretaxIncome)) * 100)} 有效税率`,
    ],
  };
  const otherPositive = report.flow.otherIncome >= 0;
  const other: FlowNode = {
    x: 1364,
    y: otherPositive ? 190 : 440,
    width: 40,
    height: otherHeight,
    color: otherPositive ? GREEN : RED,
    label: otherPositive ? "营业外收益" : "营业外损失",
    value: report.flow.otherIncome,
    details: [
      `${percent((Math.abs(report.flow.otherIncome) / report.flow.revenue) * 100)} 占营收`,
    ],
  };

  drawRibbon(
    ctx,
    operating.x + operating.width,
    operating.y + netHeight / 2,
    net.x,
    net.y + net.height / 2,
    netHeight,
    "#8bcf7b99",
  );
  drawRibbon(
    ctx,
    operating.x + operating.width,
    operating.y + netHeight + taxHeight / 2,
    tax.x,
    tax.y + tax.height / 2,
    taxHeight,
    taxIsBenefit ? "#8bcf7b99" : "#df6d78c2",
  );
  drawRibbon(
    ctx,
    operating.x + operating.width,
    operating.y + operating.height / 2,
    other.x,
    other.y + other.height / 2,
    otherHeight,
    otherPositive ? "#8bcf7b99" : "#df6d78c2",
  );
  drawNode(ctx, net);
  drawNode(ctx, tax);
  drawNode(ctx, other);
  drawMovableNodeLabel(
    ctx,
    net,
    "flow.net-label",
    layout,
    hitRegions,
    diagramTransform,
    { side: "right" },
  );
  drawMovableNodeLabel(
    ctx,
    tax,
    "flow.tax-label",
    layout,
    hitRegions,
    diagramTransform,
    { side: "right", compact: true },
  );
  drawMovableNodeLabel(
    ctx,
    other,
    "flow.other-label",
    layout,
    hitRegions,
    diagramTransform,
    {
      side: "right",
      compact: true,
    },
  );

  if (report.flow.expenses.length > 0) {
    const expenseGap = 16;
    const expenseYStart = Math.max(660, tax.y + tax.height + 18);
    const availableExpenseHeight = Math.max(
      55,
      820 -
        expenseYStart -
        expenseGap * (report.flow.expenses.length - 1),
    );
    const expenseScale = Math.min(
      scale,
      availableExpenseHeight / Math.max(opexValue, 0.001),
    );
    const baseExpenseHeights = report.flow.expenses.map((expense) =>
      Math.max(7, expense.value * expenseScale),
    );
    const expenseCompression = Math.min(
      1,
      availableExpenseHeight /
        baseExpenseHeights.reduce((sum, value) => sum + value, 0),
    );
    const expenseHeights = baseExpenseHeights.map(
      (value) => value * expenseCompression,
    );
    let expenseY = expenseYStart;
    let opexCursor = opex.y;

    report.flow.expenses.forEach((expense, index) => {
      const h = expenseHeights[index];
      const sourceThickness =
        opex.height * (expense.value / Math.max(opexValue, 0.001));
      const expenseNode: FlowNode = {
        x: 1364,
        y: expenseY,
        width: 34,
        height: h,
        color: RED,
        label: expense.name,
        value: -expense.value,
        details: [
          `${percent((expense.value / report.flow.revenue) * 100)} 占营收`,
          expense.name.includes("勾稽") ? "由主表差额推导" : "公司披露项目",
        ],
      };

      drawRibbon(
        ctx,
        opex.x + opex.width,
        opexCursor + sourceThickness / 2,
        expenseNode.x,
        expenseNode.y + expenseNode.height / 2,
        h,
        "#df6d78c2",
      );
      drawNode(ctx, expenseNode);
      drawMovableNodeLabel(
        ctx,
        expenseNode,
        `flow.expense.${index}`,
        layout,
        hitRegions,
        diagramTransform,
        { side: "right", compact: true },
      );

      opexCursor += sourceThickness;
      expenseY += h + expenseGap;
    });
  }

  ctx.restore();

  drawFooter(ctx, report, 1600, 900, "flow", layout, hitRegions);
  drawSelectedRegion(ctx, hitRegions, selectedKey);
  ctx.restore();
}

async function downloadCanvas(
  report: CompanyReport,
  type: "trend" | "flow",
  layout: ChartLayout,
) {
  const logoImage = await loadCompanyLogo(report.logo);
  const canvas = document.createElement("canvas");
  if (type === "trend") {
    renderTrend(
      canvas,
      report,
      1920,
      1080,
      layout,
      undefined,
      undefined,
      logoImage,
      undefined,
    );
  } else {
    renderFlow(
      canvas,
      report,
      1920,
      1080,
      layout,
      undefined,
      undefined,
      logoImage,
    );
  }
  const anchor = document.createElement("a");
  const filename = `${report.ticker}-${report.period.replaceAll(" ", "-")}-${type === "trend" ? "segment-trend" : "profit-flow"}.png`;
  anchor.href = canvas.toDataURL("image/png", 1);
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  return filename;
}

type CanvasDragState = {
  pointerId: number;
  type: "trend" | "flow";
  key: string;
  chartKey: string;
  startX: number;
  startY: number;
  origin: ElementStyle;
  region: HitRegion;
};

export default function Home() {
  const [companyId, setCompanyId] =
    useState<CompanyReport["companyId"]>("msft");
  const [reportMode, setReportMode] =
    useState<CompanyReport["mode"]>("annual");
  const [annualYear, setAnnualYear] = useState(
    ANNUAL_FINANCIALS.companies.msft.records.at(-1)!.fiscalYear,
  );
  const [quarterRange, setQuarterRange] = useState(() =>
    initialQuarterRange("msft"),
  );
  const [activeView, setActiveView] = useState<"trend" | "flow">("trend");
  const [exportStatus, setExportStatus] = useState("");
  const [editMode, setEditMode] = useState(false);
  const [selectedKey, setSelectedKey] = useState("");
  const [selectedLabel, setSelectedLabel] = useState("");
  const [layoutStore, setLayoutStore] = useState<LayoutStore>(() => {
    if (typeof window === "undefined") return {};
    try {
      const saved =
        window.localStorage.getItem(LAYOUT_STORAGE_KEY) ??
        window.localStorage.getItem(LEGACY_LAYOUT_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as LayoutStore) : {};
    } catch {
      window.localStorage.removeItem(LAYOUT_STORAGE_KEY);
      return {};
    }
  });
  const [logoRevision, setLogoRevision] = useState(0);
  const [hoveredTrendIndex, setHoveredTrendIndex] = useState<number>();
  const trendRef = useRef<HTMLCanvasElement>(null);
  const flowRef = useRef<HTMLCanvasElement>(null);
  const trendHitRegions = useRef<HitRegion[]>([]);
  const flowHitRegions = useRef<HitRegion[]>([]);
  const dragState = useRef<CanvasDragState | null>(null);
  const [regionsByView, setRegionsByView] = useState<
    Record<"trend" | "flow", HitRegion[]>
  >({ trend: [], flow: [] });
  const annualCompany = ANNUAL_FINANCIALS.companies[companyId];
  const quarterlyCompany = QUARTERLY_FINANCIALS.companies[companyId];
  const report = useMemo(
    () =>
      reportMode === "annual"
        ? buildAnnualReport(companyId, annualYear)
        : buildQuarterlyReport(
            companyId,
            quarterRange.startId,
            quarterRange.endId,
          ),
    [
      annualYear,
      companyId,
      quarterRange.endId,
      quarterRange.startId,
      reportMode,
    ],
  );
  const activeChartKey = `${report.id}:${activeView}`;
  const activeLayout = layoutStore[activeChartKey] ?? {};
  const activeRegions = Array.from(
    new Map(
      regionsByView[activeView].map((region) => [region.key, region]),
    ).values(),
  );
  const selectedRegion = activeRegions.find(
    (region) => region.key === selectedKey,
  );
  const selectedStyle = selectedKey
    ? activeLayout[selectedKey] ?? EMPTY_OFFSET
    : EMPTY_OFFSET;

  useEffect(() => {
    window.localStorage.setItem(
      LAYOUT_STORAGE_KEY,
      JSON.stringify(layoutStore),
    );
  }, [layoutStore]);

  useEffect(() => {
    let active = true;
    void Promise.all(
      COMPANY_PROFILES.map((item) => loadCompanyLogo(item.logo)),
    ).then(
      () => {
        if (active) setLogoRevision((current) => current + 1);
      },
    );
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const trendLayout = layoutStore[`${report.id}:trend`] ?? {};
    const flowLayout = layoutStore[`${report.id}:flow`] ?? {};
    const logoImage = report.logo
      ? COMPANY_LOGO_CACHE.get(report.logo)
      : undefined;
    if (trendRef.current) {
      renderTrend(
        trendRef.current,
        report,
        1600,
        900,
        trendLayout,
        trendHitRegions.current,
        activeView === "trend" ? selectedKey : undefined,
        logoImage,
        hoveredTrendIndex,
      );
    }
    if (flowRef.current) {
      renderFlow(
        flowRef.current,
        report,
        1600,
        900,
        flowLayout,
        flowHitRegions.current,
        activeView === "flow" ? selectedKey : undefined,
        logoImage,
      );
    }
    setRegionsByView({
      trend: [...trendHitRegions.current],
      flow: [...flowHitRegions.current],
    });
  }, [
    activeView,
    hoveredTrendIndex,
    layoutStore,
    logoRevision,
    report,
    selectedKey,
  ]);

  function canvasPoint(
    event: ReactPointerEvent<HTMLCanvasElement>,
  ) {
    const bounds = event.currentTarget.getBoundingClientRect();
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * 1600,
      y: ((event.clientY - bounds.top) / bounds.height) * 900,
    };
  }

  function updateElementOffset(
    chartKey: string,
    key: string,
    nextOffset: LayoutOffset,
  ) {
    setLayoutStore((current) => ({
      ...current,
      [chartKey]: {
        ...(current[chartKey] ?? {}),
        [key]: nextOffset,
      },
    }));
  }

  function updateElementStyle(
    key: string,
    patch: Partial<ElementStyle>,
    chartKey = activeChartKey,
  ) {
    setLayoutStore((current) => ({
      ...current,
      [chartKey]: {
        ...(current[chartKey] ?? {}),
        [key]: {
          ...(current[chartKey]?.[key] ?? EMPTY_OFFSET),
          ...patch,
        },
      },
    }));
  }

  function selectElement(region: HitRegion) {
    setSelectedKey(region.key);
    setSelectedLabel(region.label);
  }

  function handlePointerDown(
    event: ReactPointerEvent<HTMLCanvasElement>,
    type: "trend" | "flow",
  ) {
    if (!editMode) return;
    const point = canvasPoint(event);
    const regions =
      type === "trend" ? trendHitRegions.current : flowHitRegions.current;
    const matches = regions
      .filter(
        (region) =>
          point.x >= region.x &&
          point.x <= region.x + region.width &&
          point.y >= region.y &&
          point.y <= region.y + region.height,
      )
      .sort((a, b) => a.width * a.height - b.width * b.height);
    const region = matches[0];
    if (!region) return;

    const chartKey = `${report.id}:${type}`;
    const origin = layoutStore[chartKey]?.[region.key] ?? EMPTY_OFFSET;
    dragState.current = {
      pointerId: event.pointerId,
      type,
      key: region.key,
      chartKey,
      startX: point.x,
      startY: point.y,
      origin,
      region,
    };
    selectElement(region);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handlePointerMove(
    event: ReactPointerEvent<HTMLCanvasElement>,
    type: "trend" | "flow",
  ) {
    if (!editMode && type === "trend") {
      const point = canvasPoint(event);
      const chartStyle =
        layoutStore[`${report.id}:trend`]?.["trend.chart"] ?? EMPTY_OFFSET;
      const scale = clamp(chartStyle.scale ?? 1, 0.4, 2.5);
      const plot = { x: 92, y: 258, w: 1442, h: 512 };
      const centerX = plot.x + plot.w / 2;
      const centerY = plot.y + (plot.h + 60) / 2;
      const localX = centerX + (point.x - chartStyle.x - centerX) / scale;
      const localY = centerY + (point.y - chartStyle.y - centerY) / scale;
      if (
        localX >= plot.x - 28 &&
        localX <= plot.x + plot.w + 28 &&
        localY >= plot.y &&
        localY <= plot.y + plot.h + 40
      ) {
        const gap = plot.w / Math.max(1, report.trend.length - 1);
        const nextIndex = clamp(
          Math.round((localX - plot.x) / gap),
          0,
          report.trend.length - 1,
        );
        setHoveredTrendIndex(nextIndex);
      } else {
        setHoveredTrendIndex(undefined);
      }
      return;
    }
    const drag = dragState.current;
    if (!editMode || !drag || drag.type !== type) return;
    const point = canvasPoint(event);
    const baseX = drag.region.x - drag.origin.x;
    const baseY = drag.region.y - drag.origin.y;
    const nextX = Math.max(
      20 - baseX,
      Math.min(
        1580 - baseX - drag.region.width,
        drag.origin.x + point.x - drag.startX,
      ),
    );
    const nextY = Math.max(
      20 - baseY,
      Math.min(
        880 - baseY - drag.region.height,
        drag.origin.y + point.y - drag.startY,
      ),
    );
    updateElementOffset(drag.chartKey, drag.key, {
      x: Math.round(nextX),
      y: Math.round(nextY),
    });
  }

  function handlePointerUp(
    event: ReactPointerEvent<HTMLCanvasElement>,
  ) {
    if (dragState.current?.pointerId === event.pointerId) {
      dragState.current = null;
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  function handleCanvasKeyDown(
    event: ReactKeyboardEvent<HTMLCanvasElement>,
    type: "trend" | "flow",
  ) {
    if (!editMode || !selectedKey || !selectedKey.startsWith(`${type}.`)) {
      return;
    }
    const movement: Record<string, LayoutOffset> = {
      ArrowLeft: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 },
      ArrowUp: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 },
    };
    const direction = movement[event.key];
    if (!direction) return;
    event.preventDefault();
    const chartKey = `${report.id}:${type}`;
    const current = layoutStore[chartKey]?.[selectedKey] ?? EMPTY_OFFSET;
    const amount = event.shiftKey ? 10 : 2;
    updateElementOffset(chartKey, selectedKey, {
      x: current.x + direction.x * amount,
      y: current.y + direction.y * amount,
    });
  }

  function resetActiveLayout() {
    setLayoutStore((current) => {
      const next = { ...current };
      delete next[activeChartKey];
      return next;
    });
    setSelectedKey("");
    setSelectedLabel("");
    setExportStatus("已恢复当前图表的自动排版");
  }

  function resetSelectedElement() {
    if (!selectedKey) return;
    setLayoutStore((current) => {
      const nextChart = { ...(current[activeChartKey] ?? {}) };
      delete nextChart[selectedKey];
      return { ...current, [activeChartKey]: nextChart };
    });
    setExportStatus(`已恢复“${selectedLabel}”的默认样式`);
  }

  function setQuarterSpan(count: number) {
    const resolvedEndIndex = quarterlyCompany.records.findIndex(
      (record) => record.id === quarterRange.endId,
    );
    const endIndex =
      resolvedEndIndex < 0
        ? quarterlyCompany.records.length - 1
        : resolvedEndIndex;
    const startIndex = Math.max(0, endIndex - count + 1);
    setQuarterRange({
      startId: quarterlyCompany.records[startIndex].id,
      endId: quarterlyCompany.records[endIndex].id,
    });
    setSelectedKey("");
    setSelectedLabel("");
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#studio" aria-label="EarningsCanvas 首页">
          <span className="brand-mark">E</span>
          <span>
            <strong>EarningsCanvas</strong>
            <small>财报视觉工作台</small>
          </span>
        </a>
        <div className="topbar-meta">
          <span className="status-dot" aria-hidden="true" />
          SEC 10-K + 官方财报 · 非实时
        </div>
      </header>

      <section className="hero" id="studio">
        <div>
          <p className="eyebrow">EARNINGS VISUAL STUDIO</p>
          <h1>
            选一家公司，
            <br />
            把财报变成一张好图。
          </h1>
        </div>
        <p className="hero-copy">
          选择公司、财报类型与报告区间，自动生成最长 15 年年度趋势、最多 20
          季季度趋势和利润流向图。每张图都保留财期、单位、会计准则
          口径、截止日与来源，适合研究笔记和内容发布。
        </p>
      </section>

      <section className="workspace">
        <aside className="control-panel" aria-label="图表生成设置">
          <div className="panel-heading">
            <span>01</span>
            <div>
              <p>选择财报</p>
              <h2>公司与报告期</h2>
            </div>
          </div>

          <label className="field-label" htmlFor="company-select">
            公司
          </label>
          <div className="select-wrap">
            <select
              id="company-select"
              data-testid="company-select"
              value={companyId}
              onChange={(event) => {
                const nextCompany =
                  event.target.value as CompanyReport["companyId"];
                setCompanyId(nextCompany);
                setAnnualYear(
                  ANNUAL_FINANCIALS.companies[
                    nextCompany
                  ].records.at(-1)!.fiscalYear,
                );
                setQuarterRange(initialQuarterRange(nextCompany));
                setSelectedKey("");
                setSelectedLabel("");
              }}
            >
              {COMPANY_PROFILES.filter((item) =>
                COMPANY_IDS.includes(item.companyId),
              ).map((item) => (
                <option value={item.companyId} key={item.companyId}>
                  {item.name} · {item.ticker}
                </option>
              ))}
            </select>
          </div>

          <label className="field-label compact" htmlFor="report-mode-select">
            财报类型
          </label>
          <div className="select-wrap">
            <select
              id="report-mode-select"
              data-testid="report-mode-select"
              value={reportMode}
              onChange={(event) => {
                setReportMode(
                  event.target.value as CompanyReport["mode"],
                );
                setSelectedKey("");
                setSelectedLabel("");
              }}
            >
              <option value="annual">年度财报 · 最长 15 年</option>
              <option value="quarterly">季度财报 · 最多 20 季</option>
            </select>
          </div>

          {reportMode === "annual" && (
            <>
              <label
                className="field-label compact"
                htmlFor="annual-report-select"
              >
                年度财报
              </label>
              <div className="select-wrap">
                <select
                  id="annual-report-select"
                  data-testid="annual-report-select"
                  value={annualYear}
                  onChange={(event) => {
                    setAnnualYear(Number(event.target.value));
                    setSelectedKey("");
                    setSelectedLabel("");
                  }}
                >
                  {[...annualCompany.records].reverse().map((record) => (
                    <option value={record.fiscalYear} key={record.fiscalYear}>
                      FY{record.fiscalYear} · 截至{" "}
                      {chineseDate(record.endDate)}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {reportMode === "quarterly" && (
            <div
              className="quarter-range-panel"
              data-testid="quarter-range-panel"
            >
              <div className="quarter-range-heading">
                <span>季度范围</span>
                <strong>{report.selectedQuarterCount} 季</strong>
              </div>
              <div className="quarter-range-grid">
                <label htmlFor="quarter-start-select">
                  <span>从</span>
                  <div className="select-wrap compact-select">
                    <select
                      id="quarter-start-select"
                      data-testid="quarter-start-select"
                      value={quarterRange.startId}
                      onChange={(event) => {
                        const nextStartId = event.target.value;
                        const nextStartIndex =
                          quarterlyCompany.records.findIndex(
                            (record) => record.id === nextStartId,
                          );
                        const currentEndIndex =
                          quarterlyCompany.records.findIndex(
                            (record) =>
                              record.id === quarterRange.endId,
                          );
                        setQuarterRange({
                          startId: nextStartId,
                          endId:
                            nextStartIndex > currentEndIndex
                              ? nextStartId
                              : quarterRange.endId,
                        });
                        setSelectedKey("");
                        setSelectedLabel("");
                      }}
                    >
                      {quarterlyCompany.records.map((record) => (
                        <option value={record.id} key={record.id}>
                          {quarterLabel(record)}
                        </option>
                      ))}
                    </select>
                  </div>
                </label>
                <label htmlFor="quarter-end-select">
                  <span>至</span>
                  <div className="select-wrap compact-select">
                    <select
                      id="quarter-end-select"
                      data-testid="quarter-end-select"
                      value={quarterRange.endId}
                      onChange={(event) => {
                        const nextEndId = event.target.value;
                        const nextEndIndex =
                          quarterlyCompany.records.findIndex(
                            (record) => record.id === nextEndId,
                          );
                        const currentStartIndex =
                          quarterlyCompany.records.findIndex(
                            (record) =>
                              record.id === quarterRange.startId,
                          );
                        setQuarterRange({
                          startId:
                            nextEndIndex < currentStartIndex
                              ? nextEndId
                              : quarterRange.startId,
                          endId: nextEndId,
                        });
                        setSelectedKey("");
                        setSelectedLabel("");
                      }}
                    >
                      {quarterlyCompany.records.map((record) => (
                        <option value={record.id} key={record.id}>
                          {quarterLabel(record)}
                        </option>
                      ))}
                    </select>
                  </div>
                </label>
              </div>
              <div className="quarter-presets" aria-label="季度快捷范围">
                {[8, 12, 20].map((count) => (
                  <button
                    type="button"
                    key={count}
                    onClick={() => setQuarterSpan(count)}
                  >
                    近 {count} 季
                  </button>
                ))}
              </div>
              <p>
                连续拉选最多 20 个季度；趋势展示全区间，利润流向展示末季。
              </p>
            </div>
          )}

          <div className="report-chip">
            <span className="company-logo">
              {report.logo ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={report.logo} alt={`${report.name} LOGO`} />
              ) : (
                <strong aria-label={`${report.name} 标识`}>
                  {report.ticker.slice(0, 2)}
                </strong>
              )}
            </span>
            <div>
              <strong>
                {report.mode === "quarterly" && report.rangeLabel
                  ? report.rangeLabel
                  : report.period}
              </strong>
              <small>
                {report.mode === "quarterly"
                  ? `${report.selectedQuarterCount} 个季度 · 末季截至 ${report.endDate}`
                  : `截至 ${report.endDate}`}
              </small>
            </div>
          </div>

          <dl className="data-facts">
            <div>
              <dt>数据口径</dt>
              <dd>
                {report.mode === "annual"
                  ? companyId === "tsm" ? "年度 IFRS" : "年度 10-K"
                  : companyId === "tsm" ? "季度 IFRS" : "季度 10-Q / 10-K 推导"}{" "}
                · {companyId === "tsm" ? "IFRS" : "GAAP"} · {report.unit}
              </dd>
            </div>
            <div>
              <dt>样本状态</dt>
              <dd>
                <span className="verified-mark">
                  {report.mode === "annual"
                    ? companyId === "tsm" ? "公开主表勾稽" : "SEC 主表勾稽"
                    : `${report.selectedQuarterCount} 季 · ${companyId === "tsm" ? "公开主表勾稽" : "SEC 主表勾稽"}`}
                </span>
              </dd>
            </div>
            <div>
              <dt>数据快照</dt>
              <dd>{report.cutoff}</dd>
            </div>
          </dl>

          <div className="source-card">
            <p>数据来源</p>
            <a href={report.source.primaryUrl} target="_blank" rel="noreferrer">
              {report.source.primary}
              <span aria-hidden="true">↗</span>
            </a>
            <a href={report.source.secondaryUrl} target="_blank" rel="noreferrer">
              {report.source.secondary}
              <span aria-hidden="true">↗</span>
            </a>
            <small>{report.note}</small>
          </div>

          <div className="next-step">
            <span>口径说明</span>
            <p>
              年度模式最多覆盖 15 个完整财年；季度模式最多覆盖 20
              个完整季度。实际长度取决于可核验的连续披露历史，推导值会在来源中明确标识。
            </p>
          </div>
        </aside>

        <div className="studio-panel">
          <div className="studio-toolbar">
            <div className="view-tabs" role="tablist" aria-label="图表类型">
              <button
                type="button"
                role="tab"
                aria-selected={activeView === "trend"}
                className={activeView === "trend" ? "active" : ""}
                onClick={() => {
                  setActiveView("trend");
                  setSelectedKey("");
                  setSelectedLabel("");
                }}
              >
                {report.trendTitle}
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeView === "flow"}
                className={activeView === "flow" ? "active" : ""}
                onClick={() => {
                  setActiveView("flow");
                  setSelectedKey("");
                  setSelectedLabel("");
                }}
              >
                利润流向
              </button>
            </div>
            <div className="layout-actions">
              {editMode && (
                <button
                  type="button"
                  className="reset-layout-button"
                  onClick={resetActiveLayout}
                >
                  恢复自动排版
                </button>
              )}
              <button
                type="button"
                className={`edit-layout-button ${editMode ? "active" : ""}`}
                aria-pressed={editMode}
                data-testid="edit-layout-button"
                onClick={() => {
                  setEditMode((current) => !current);
                  setSelectedKey("");
                  setSelectedLabel("");
                }}
              >
                {editMode ? "完成编辑" : "编辑布局"}
              </button>
              <button
                type="button"
                className="export-button"
                data-testid="export-button"
                onClick={async () => {
                  setExportStatus("正在生成高清图片…");
                  const filename = await downloadCanvas(
                    report,
                    activeView,
                    activeLayout,
                  );
                  setExportStatus(`已生成 ${filename}`);
                }}
              >
                导出高清 PNG
                <span aria-hidden="true">↓</span>
              </button>
            </div>
          </div>

          <div className={`editor-workarea ${editMode ? "with-inspector" : ""}`}>
          <div className={`canvas-stage ${editMode ? "editing" : ""}`}>
            <div className="canvas-meta">
              <span>16:9</span>
              <span>1920 × 1080</span>
              <span>sRGB</span>
              {editMode && (
                <span className="edit-hint">
                  {selectedLabel
                    ? `正在编辑：${selectedLabel}`
                    : "拖动文字、标识或主图"}
                </span>
              )}
            </div>
            <div
              className={`canvas-frame ${activeView === "trend" ? "visible" : ""}`}
              aria-hidden={activeView !== "trend"}
            >
              <canvas
                ref={trendRef}
                className={editMode ? "editable-canvas" : ""}
                tabIndex={editMode ? 0 : -1}
                onPointerDown={(event) =>
                  handlePointerDown(event, "trend")
                }
                onPointerMove={(event) =>
                  handlePointerMove(event, "trend")
                }
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onPointerLeave={() => setHoveredTrendIndex(undefined)}
                onKeyDown={(event) =>
                  handleCanvasKeyDown(event, "trend")
                }
                aria-label={`${report.name} ${report.period} ${report.trendTitle}图`}
              />
            </div>
            <div
              className={`canvas-frame ${activeView === "flow" ? "visible" : ""}`}
              aria-hidden={activeView !== "flow"}
            >
              <canvas
                ref={flowRef}
                className={editMode ? "editable-canvas" : ""}
                tabIndex={editMode ? 0 : -1}
                onPointerDown={(event) =>
                  handlePointerDown(event, "flow")
                }
                onPointerMove={(event) =>
                  handlePointerMove(event, "flow")
                }
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onKeyDown={(event) =>
                  handleCanvasKeyDown(event, "flow")
                }
                aria-label={`${report.name} ${report.period} 利润流向图`}
              />
            </div>
          </div>

          {editMode && (
            <aside className="element-inspector" data-testid="element-inspector">
              <div className="inspector-heading">
                <div>
                  <span>元素编辑器</span>
                  <strong>{selectedLabel || "选择一个元素"}</strong>
                </div>
                <span className="layer-count">{activeRegions.length} 层</span>
              </div>

              <label className="inspector-field">
                <span>画布元素</span>
                <select
                  data-testid="element-layer-select"
                  value={selectedKey}
                  onChange={(event) => {
                    const region = activeRegions.find(
                      (item) => item.key === event.target.value,
                    );
                    if (region) selectElement(region);
                  }}
                >
                  <option value="">点击画布或从这里选择</option>
                  {activeRegions.map((region) => (
                    <option value={region.key} key={region.key}>
                      {activeLayout[region.key]?.hidden ? "○ " : "● "}
                      {region.label}
                    </option>
                  ))}
                </select>
              </label>

              {selectedRegion ? (
                <>
                  {selectedRegion.canEditText && (
                    <label className="inspector-field">
                      <span>文字内容</span>
                      <textarea
                        data-testid="element-text-input"
                        rows={3}
                        value={
                          selectedStyle.text ??
                          selectedRegion.textValue ??
                          ""
                        }
                        onChange={(event) =>
                          updateElementStyle(selectedKey, {
                            text: event.target.value,
                          })
                        }
                      />
                    </label>
                  )}

                  <div className="inspector-grid">
                    <label className="inspector-field">
                      <span>X 位置</span>
                      <input
                        type="number"
                        value={selectedStyle.x}
                        onChange={(event) =>
                          updateElementStyle(selectedKey, {
                            x: Number(event.target.value),
                          })
                        }
                      />
                    </label>
                    <label className="inspector-field">
                      <span>Y 位置</span>
                      <input
                        type="number"
                        value={selectedStyle.y}
                        onChange={(event) =>
                          updateElementStyle(selectedKey, {
                            y: Number(event.target.value),
                          })
                        }
                      />
                    </label>
                  </div>

                  <label className="inspector-field range-field">
                    <span>
                      尺寸 <strong>{Math.round((selectedStyle.scale ?? 1) * 100)}%</strong>
                    </span>
                    <input
                      type="range"
                      min="40"
                      max="250"
                      value={(selectedStyle.scale ?? 1) * 100}
                      onChange={(event) =>
                        updateElementStyle(selectedKey, {
                          scale: Number(event.target.value) / 100,
                        })
                      }
                    />
                  </label>

                  <label className="inspector-field range-field">
                    <span>
                      透明度 <strong>{Math.round((selectedStyle.opacity ?? 1) * 100)}%</strong>
                    </span>
                    <input
                      type="range"
                      min="8"
                      max="100"
                      value={(selectedStyle.opacity ?? 1) * 100}
                      onChange={(event) =>
                        updateElementStyle(selectedKey, {
                          opacity: Number(event.target.value) / 100,
                        })
                      }
                    />
                  </label>

                  {selectedRegion.defaultColor && (
                    <label className="inspector-field color-field">
                      <span>元素颜色</span>
                      <span>
                        <input
                          type="color"
                          value={
                            selectedStyle.color ??
                            selectedRegion.defaultColor
                          }
                          onChange={(event) =>
                            updateElementStyle(selectedKey, {
                              color: event.target.value,
                            })
                          }
                        />
                        {selectedStyle.color ?? selectedRegion.defaultColor}
                      </span>
                    </label>
                  )}

                  <div className="nudge-control" aria-label="微调元素位置">
                    <span>位置微调</span>
                    <div>
                      {[
                        ["←", -10, 0],
                        ["↑", 0, -10],
                        ["↓", 0, 10],
                        ["→", 10, 0],
                      ].map(([label, x, y]) => (
                        <button
                          type="button"
                          key={String(label)}
                          onClick={() =>
                            updateElementStyle(selectedKey, {
                              x: selectedStyle.x + Number(x),
                              y: selectedStyle.y + Number(y),
                            })
                          }
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="inspector-actions">
                    <button
                      type="button"
                      onClick={() =>
                        updateElementStyle(selectedKey, {
                          hidden: !selectedStyle.hidden,
                        })
                      }
                    >
                      {selectedStyle.hidden ? "显示元素" : "隐藏元素"}
                    </button>
                    <button type="button" onClick={resetSelectedElement}>
                      恢复此元素
                    </button>
                  </div>

                  <p className="inspector-note">
                    财务数值保持锁定；所有文字、标识、图表和形状都可移动、缩放或隐藏。
                  </p>
                </>
              ) : (
                <div className="inspector-empty">
                  <span>↖</span>
                  <p>点击图片中的任意内容，开始编辑。</p>
                </div>
              )}
            </aside>
          )}
          </div>

          <div className="studio-footer">
            <p>
              <span className="live-mark" />
              {exportStatus ||
                (editMode
                  ? "拖动图中元素；方向键微调，Shift + 方向键快速移动"
                  : "选择公司后自动排版并重绘")}
            </p>
            <p>自定义位置按公司保存，高清导出与预览保持一致</p>
          </div>
        </div>
      </section>

      <section className="principles">
        <div className="section-kicker">
          <span>02</span>
          <p>设计原则</p>
        </div>
        <div className="principle-grid">
          <article>
            <strong>01</strong>
            <h3>一眼看懂结构</h3>
            <p>用稳定的色彩与统一比例呈现业务构成、成本去向和利润留存。</p>
          </article>
          <article>
            <strong>02</strong>
            <h3>每个数字可追溯</h3>
            <p>图中保留财期、单位、GAAP 口径、数据截止日与两类来源。</p>
          </article>
          <article>
            <strong>03</strong>
            <h3>预览即是导出</h3>
            <p>图表由同一绘制引擎生成，高清 PNG 与页面预览保持一致。</p>
          </article>
        </div>
      </section>

      <footer className="page-footer">
        <p>EarningsCanvas / 财报视觉工作台</p>
        <p>首版样本仅用于产品演示，不构成投资建议。</p>
      </footer>
    </main>
  );
}
