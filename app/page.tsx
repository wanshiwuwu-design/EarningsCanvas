"use client";

import {
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {Icon,Mark,Spark} from "./visuals";
import {useFeed} from "./use-feed";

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
  sourceUrl?: string; form?: string; sourceType?: string; sourceDate?: string; pretaxIncome?: number; ytdDerived?: boolean;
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

const COMPANY_PROFILES: CompanyProfile[] = [
  { companyId:"msft", name:"微软", ticker:"MSFT", unit:"十亿美元", accent:"#097568", logo: "/logos/microsoft.svg" },
  { companyId: "aapl", name: "苹果", ticker: "AAPL", unit: "十亿美元", accent: "#1d252c" },
  { companyId:"nvda", name:"英伟达", ticker:"NVDA", unit:"十亿美元", accent:"#4f810e", logo: "/logos/nvidia.png" },
  { companyId:"goog", name:"Alphabet", ticker:"GOOGL", unit:"十亿美元", accent:"#3465d9", logo: "/logos/google-g.svg" },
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
  { name: "营收", color: "#087f73" },
  { name: "毛利润", color: "#4676d6" },
  { name: "营业利润", color: "#9461ce" },
  { name: "净利润", color: "#de902a" },
];

const BERKSHIRE_METRICS: Segment[] = [
  { name: "合同营收", color: "#087f73" },
  { name: "税前利润", color: "#4676d6" },
  { name: "所得税", color: "#9461ce" },
  { name: "净利润", color: "#de902a" },
];

function metricsForCompany(companyId: CompanyId) {
  return companyId === "brk" ? BERKSHIRE_METRICS : ANNUAL_METRICS;
}

function trendValues(companyId: CompanyId, record: AnnualRecord) {
  return companyId === "brk"
    ? [
        record.revenue,
        record.pretaxIncome ?? record.operatingIncome,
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
    record.pretaxIncome ?? record.operatingIncome;
  return {
    ...record,
    costRevenue:
      Math.round((record.revenue - pretaxIncome) * 1000) / 1000,
    grossProfit: pretaxIncome,
    operatingExpenses: 0,
    expenses: [],
    operatingIncome: pretaxIncome,
    otherIncome: record.otherIncome,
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
  data: QuarterlyFinancials,
  count = 8,
) {
  const records = data.companies[companyId].records;
  return {
    startId: records[Math.max(0, records.length - count)].id,
    endId: records.at(-1)!.id,
  };
}

function buildQuarterlyReport(
  companyId: CompanyReport["companyId"],
  startId: string,
  endId: string,
  QUARTERLY_FINANCIALS: QuarterlyFinancials,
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
    cutoff: chineseDate(selected.filedDate || selected.sourceDate || selected.endDate),
    trendKind: "lines",
    trendTitle: `${selectedRecords.length}季核心财务趋势`,
    selectedTrendIndex: selectedRecords.length - 1,
    segments: metricsForCompany(companyId),
    trend: selectedRecords.map((record) => ({
      label: quarterLabel(record),
      values: trendValues(companyId, record),
    })),
    flowSegments: [{ name: companyId==="brk"?"合同营收":"季度营收", color: base.accent }],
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
            primary: selected.sourceType==="twse-ytd"?"台湾证交所 · 单季换算":"台积电 · 季度财报",
            primaryUrl: selected.sourceUrl || `https://investor.tsmc.com/english/quarterly-results/${selected.fiscalYear}/q${selected.quarter}`,
            secondary: "TSMC Investor Relations",
            secondaryUrl: "https://investor.tsmc.com/english/quarterly-results",
          }
        : {
            primary: `SEC EDGAR · ${lastLabel} ${
              selected.dataStatus === "derived-q4"
                ? "10-K 推导单季"
                : selected.form==="8-K"?"8-K 业绩公告":selected.quarter===4?"10-K 单季数据":"10-Q 单季数据"
            }`,
            primaryUrl: selected.sourceUrl || `https://www.sec.gov/Archives/edgar/data/${filingCik}/${filingDirectory}/`,
            secondary: "StockAnalysis · Quarterly Financials",
            secondaryUrl: `${STOCK_ANALYSIS_URLS[companyId]}?p=quarterly`,
          },
    note:
      companyId === "tsm"
        ? "台湾 IFRS 合并报表，金额为十亿新台币。净利润取归母值，交易所累计值扣除上期累计数后计入单季。"
        : companyId === "brk"
          ? "伯克希尔为综合企业，不使用缺乏可比性的标准毛利或营业利润；趋势改列 SEC 客户合同营收、税前利润、所得税与净利润，覆盖最近 20 个季度。合同营收不等同于含保险及投资项目的媒体汇总总营收。"
          : "采用美国通用会计准则。第四季度优先采用单季披露，缺少单季值时用全年减去前三季。营业外及归属调整包含权益法、少数股东等项目。",
  };
}

function buildAnnualReport(
  companyId: CompanyReport["companyId"],
  fiscalYear: number,
  ANNUAL_FINANCIALS: AnnualFinancials,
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
    cutoff: chineseDate(selected.filedDate || selected.sourceDate || selected.endDate),
    trendKind: "lines",
    trendTitle: `${annualCompany.records.length}年核心财务趋势`,
    selectedTrendIndex: selectedIndex,
    segments: metricsForCompany(companyId),
    trend: annualCompany.records.map((record) => ({
      label: `FY${String(record.fiscalYear).slice(-2)}`,
      values: trendValues(companyId, record),
    })),
    flowSegments: [{ name: companyId==="brk"?"合同营收":"年度营收", color: base.accent }],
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
            primary: selected.sourceType==="twse-ytd"?"台湾证交所 · 年度报表":"台积电 · 年度财报",
            primaryUrl: selected.sourceUrl || "https://investor.tsmc.com/english/annual-reports",
            secondary: "台湾证交所",
            secondaryUrl: "https://mops.twse.com.tw/",
          }
        : {
            primary: `SEC EDGAR · ${selected.fiscalYear} 年度 ${selected.form || "10-K"} 数据`,
            primaryUrl: selected.sourceUrl || `https://www.sec.gov/Archives/edgar/data/${filingCik}/${filingDirectory}/`,
            secondary: "StockAnalysis · Annual Financials",
            secondaryUrl: STOCK_ANALYSIS_URLS[companyId],
          },
    note:
      companyId === "tsm"
        ? "台积电采用台湾本地合并口径，金额为十亿新台币。净利润取归母值。"
        : companyId === "brk"
          ? "伯克希尔为综合企业，不使用缺乏可比性的标准毛利或营业利润；趋势改列 SEC 客户合同营收、税前利润、所得税与净利润，按完整年度展示。合同营收不等同于含保险及投资项目的媒体汇总总营收。"
          : "取自美国通用会计准则年度报表，成本和费用可由主表差额推导。营业外及归属调整包含权益法、少数股东等项目。",
  };
}

const BG = "#ffffff";
const MUTED = "#6c7780";
const GRID = "#dce3e7";
const GREEN = "#0c957a";
const RED = "#d45d57";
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
  ctx.strokeStyle = "#087f73";
  ctx.fillStyle = "#087f7312";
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
  ctx.fillStyle = "#087f73";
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
  return `${value < 0 ? "−" : ""}${formatted}`;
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
  ctx.font = `700 14px ${FONT}`;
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
  const sourceText = `来源：${report.source.primary} / ${report.source.secondary} · ${report.companyId==="tsm"?"IFRS":"US GAAP"} · ${report.cutoff}`;
  drawMovable(
    ctx,
    layout,
    sourceKey,
    "数据来源",
    { x: 52, y: height - 52, width: width - 470, height: 30 },
    hitRegions,
    () => {
      ctx.fillStyle = elementColor(layout, sourceKey, "#83909a");
      ctx.font = `500 16px ${FONT}`;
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
      ctx.font = `500 16px ${FONT}`;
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
        ctx.font = `700 20px ${FONT}`;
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
  const minValue=Math.min(0,...report.trend.flatMap(p=>p.values));
  const step = niceAxisStep(maxValue-minValue);
  const axisMin=Math.floor(minValue/step)*step;
  const axisMax = Math.max(step,Math.ceil(maxValue / step) * step);
  const scaleY=(v:number)=>(v-axisMin)/(axisMax-axisMin)*plot.h;

  ctx.strokeStyle = GRID;
  ctx.lineWidth = 1;
  ctx.font = `500 18px ${FONT}`;
  ctx.fillStyle = "#88949d";
  ctx.textAlign = "right";
  for (let value = axisMin; value <= axisMax+1e-7; value += step) {
    const y = plot.y + plot.h - scaleY(value);
    ctx.beginPath();
    ctx.moveTo(plot.x, y);
    ctx.lineTo(plot.x + plot.w, y);
    ctx.stroke();
    ctx.fillText(String(Number(value.toFixed(2))), plot.x - 12, y + 5);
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

    ctx.fillStyle = "#087f730c";
    ctx.fillRect(selectedX - 27, plot.y, 54, plot.h);
    ctx.strokeStyle = "#087f7355";
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(selectedX, plot.y);
    ctx.lineTo(selectedX, plot.y + plot.h);
    ctx.stroke();
    ctx.setLineDash([]);

    report.segments.forEach((segment, segmentIndex) => {
      ctx.strokeStyle = segment.color;
      ctx.lineWidth = 5;
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      ctx.beginPath();
      report.trend.forEach((point, pointIndex) => {
        const x = plot.x + pointIndex * pointGap;
        const y =
          plot.y + plot.h - scaleY(point.values[segmentIndex]);
        if (pointIndex === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.stroke();
      if(segmentIndex===0 && report.trend.length>1){
        ctx.lineTo(plot.x+plot.w,plot.y+plot.h);ctx.lineTo(plot.x,plot.y+plot.h);ctx.closePath();
        const grad=ctx.createLinearGradient(0,plot.y,0,plot.y+plot.h);
        grad.addColorStop(0,segment.color+"24");grad.addColorStop(1,segment.color+"01");ctx.fillStyle=grad;ctx.fill();
      }

      report.trend.forEach((point, pointIndex) => {
        const x = plot.x + pointIndex * pointGap;
        const y =
          plot.y + plot.h - scaleY(point.values[segmentIndex]);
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
        report.trend.length > 12 ? 14 : 17
      }px ${FONT}`;
      ctx.textAlign = "center";
      ctx.fillText(point.label, x, plot.y + plot.h + 26);
    });

    const selectedPoint = report.trend[focusIndex];
    if(hoveredIndex!==undefined){
    const card = { x: selectedX>840?128:1090, y: 278, w: 410, h: 166 };
    ctx.fillStyle = "#ffffffeb";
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
      ctx.font = `700 16px ${FONT}`;
      ctx.fillText(segment.name, itemX, itemY);
      ctx.font = `800 20px ${FONT}`;
      ctx.fillText(money(selectedPoint.values[index], 1), itemX, itemY + 22);
    });
    }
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
    label: report.companyId==="brk"?"合同营收":"营收",
    value: report.flow.revenue,
    details: [
      ...revenueComparisonDetails,
      report.companyId==="tsm"?"IFRS 主表":report.mode==="annual"?"年度 GAAP 主表":"季度 GAAP 主表",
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
    label: report.companyId==="brk"?"归属调整":"其他及归属调整",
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
  const {feed,state,sync}=useFeed();
  const ANNUAL_FINANCIALS=feed.annual as AnnualFinancials;
  const QUARTERLY_FINANCIALS=feed.quarterly as QuarterlyFinancials;
  const [query,setQuery]=useState("");
  const [showData,setShowData]=useState(false);
  const [companyId, setCompanyId] =
    useState<CompanyReport["companyId"]>("msft");
  const [reportMode, setReportMode] =
    useState<CompanyReport["mode"]>("quarterly");
  const [annualYear, setAnnualYear] = useState(
    ANNUAL_FINANCIALS.companies.msft.records.at(-1)!.fiscalYear,
  );
  const [quarterRange, setQuarterRange] = useState(() =>
    initialQuarterRange("msft",QUARTERLY_FINANCIALS),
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
        ? buildAnnualReport(companyId, annualYear,ANNUAL_FINANCIALS)
        : buildQuarterlyReport(
            companyId,
            quarterRange.startId,
            quarterRange.endId,QUARTERLY_FINANCIALS,
          ),
    [
      ANNUAL_FINANCIALS,QUARTERLY_FINANCIALS,annualYear,
      companyId,
      quarterRange.endId,
      quarterRange.startId,
      reportMode,
    ],
  );
  const old=useRef({annualCompany,quarterlyCompany,companyId});
  useEffect(()=>{
    const prev=old.current;
    old.current={annualCompany,quarterlyCompany,companyId};
    if(prev.companyId!==companyId)return;
    if(prev.annualCompany!==annualCompany){
      setAnnualYear(y=>y===prev.annualCompany.records.at(-1)?.fiscalYear||!annualCompany.records.some(r=>r.fiscalYear===y)?annualCompany.records.at(-1)!.fiscalYear:y);
    }
    if(prev.quarterlyCompany!==quarterlyCompany){
      setQuarterRange(range=>{
        const before=prev.quarterlyCompany.records;
        const matches=quarterlyCompany.records.some(r=>r.id===range.endId);
        if(!matches||range.endId===before.at(-1)!.id)return initialQuarterRange(companyId,QUARTERLY_FINANCIALS,Math.max(1,before.length-Math.max(0,before.findIndex(r=>r.id===range.startId))));
        return quarterlyCompany.records.some(r=>r.id===range.startId)?range:{...range,startId:quarterlyCompany.records[0].id};
      });
    }
  },[companyId,quarterlyCompany,annualCompany,QUARTERLY_FINANCIALS]);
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
    try{window.localStorage.setItem(
      LAYOUT_STORAGE_KEY,
      JSON.stringify(layoutStore),
    );}catch{}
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

  function resetSelection(){
    setSelectedKey("");setSelectedLabel("");setHoveredTrendIndex(undefined);setExportStatus("");
  }
  function choose(id:CompanyId){
    setCompanyId(id);setAnnualYear(ANNUAL_FINANCIALS.companies[id].records.at(-1)!.fiscalYear);
    setQuarterRange(initialQuarterRange(id,QUARTERLY_FINANCIALS));resetSelection();
  }
  const quarterly=reportMode==="quarterly";
  const rows=quarterly?quarterlyCompany.records:annualCompany.records;
  const selectedIndex=quarterly?quarterlyCompany.records.findIndex(r=>r.id===quarterRange.endId):annualCompany.records.findIndex(r=>r.fiscalYear===annualYear);
  const index=selectedIndex<0?rows.length-1:selectedIndex;
  const selected=rows[index], previous=rows[index-(quarterly?4:1)];
  const inView=quarterly?rows.slice(Math.max(0,index+1-report.trend.length),index+1):rows;
  const figures=trendValues(companyId,selected), prior=previous?trendValues(companyId,previous):[];
  const moneyFormat=(n:number)=>n.toLocaleString("zh-CN",{minimumFractionDigits:2,maximumFractionDigits:2});
  const matches=COMPANY_PROFILES.filter(p=>(p.name+" "+p.ticker+" "+p.companyId+(p.companyId==="goog"?" 谷歌":"")).toLowerCase().includes(query.trim().toLowerCase()));
  const entry=feed.manifest.companies[companyId];
  const latest=quarterlyCompany.records.at(-1)!;
  const early=entry.preview;
  const preview=early&&[1,2,3,4].includes(early.quarter)&&Number.isInteger(early.fiscalYear)&&early.fiscalYear*4+early.quarter>latest.fiscalYear*4+latest.quarter&&Number.isFinite(early.netIncome)&&Number.isFinite(early.revenue)?early:null;
  const check=entry.lastSuccess;
  const stamp=check?new Date(check).toLocaleString("zh-CN",{month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hour12:false,timeZone:"Asia/Shanghai"}):feed.manifest.snapshot;
  const expired=check&&Date.now()-Date.parse(check)>36*3600000;
  const unavailable=state==="offline"||entry.state==="retained"||!!expired;
  const message=state==="sync"?"正在同步…":state==="offline"?"暂时离线 · 已保留数据":entry.state==="retained"?"数据源异常 · 保留上次结果":expired?"同步延迟 · "+stamp:check?(entry.state==="crosscheck"?"季报交叉核对 ":"数据检查 ")+stamp:"数据版本 "+stamp;
  const accounting=companyId==="tsm"?"IFRS":"US GAAP";
  const isSourceDate=selected.sourceDate&&!selected.filedDate;
  const filingDate=selected.filedDate===selected.endDate&&companyId==="tsm"?"":selected.filedDate||selected.sourceDate;
  const dateLabel=isSourceDate?"出表":"申报";
  const label=(r:AnnualRecord)=>"quarter" in r?quarterLabel(r as QuarterlyRecord):"FY"+r.fiscalYear;
  const selectEnd=(value:string)=>{
    if(quarterly){
      const end=quarterlyCompany.records.findIndex(r=>r.id===value);
      const start=quarterlyCompany.records.findIndex(r=>r.id===quarterRange.startId);
      setQuarterRange({startId:quarterlyCompany.records[Math.max(0,Math.min(start,end))].id,endId:value});
    }else setAnnualYear(Number(value));
    resetSelection();
  };
  async function saveChart(){
    setExportStatus("正在生成高清图片…");
    try{const filename=await downloadCanvas(report,activeView,activeLayout);setExportStatus("已生成 "+filename);}
    catch{setExportStatus("导出失败，请检查浏览器下载权限后重试。");}
  }
  return (
    <main className="shell">
      <aside className="rail">
        <div className="brand">
          <svg viewBox="0 0 36 36" width="35" height="35" aria-hidden="true"><path fill="#74e6bf" d="M3 6l27-4v7L3 13zM3 17l21-3v7L3 24zM3 28l27-4v7L3 35z"/></svg>
          <div>EarningsCanvas<small>财报视觉工作台</small></div>
        </div>
        <label className="search"><Icon name="search"/><input aria-label="搜索公司或股票代码" type="search" placeholder="搜索公司或代码" value={query} onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==="Enter"&&matches[0])choose(matches[0].companyId);if(e.key==="Escape")setQuery("");}}/></label>
        <div className="rail-heading"><span>公司列表</span><span>{matches.length}</span></div>
        <nav aria-label="公司列表">
          {matches.map(p=><button className="company" key={p.companyId} aria-current={companyId===p.companyId?"true":undefined} onClick={()=>choose(p.companyId)}>
            <Mark id={p.companyId} code={p.ticker} logo={p.logo}/><strong>{p.name}</strong><small>{p.ticker}</small>
          </button>)}
          {!matches.length&&<p className="empty">未找到公司。<button onClick={()=>setQuery("")}>清空搜索</button></p>}
        </nav>
        <div className="rail-foot">SEC EDGAR · TWSE<br/>公开财报数据　仅供研究</div>
      </aside>
      <section className="desk">
        <div className="utility">
          <label className="mobile-company select-wrap"><select aria-label="公司" value={companyId} data-testid="company-select" onChange={e=>choose(e.target.value as CompanyId)}>
            {COMPANY_PROFILES.map(p=><option value={p.companyId} key={p.companyId}>{p.name} · {p.ticker}</option>)}
          </select></label>
          <div className="crumb"><span>财报工作台</span><span>/</span><b>{report.ticker}</b></div>
          <div className="syncbox"><span role="status" className={unavailable?"warning":""}>{message}</span><button title="从数据仓库读取最新版本" disabled={state==="sync"} onClick={()=>void sync()} aria-label="同步财报" className="sync"><Icon name="sync"/><span>同步</span></button></div>
        </div>
        <div className="content">
          <header className="company-title">
            <Mark id={companyId} code={report.ticker} logo={report.logo}/>
            <div><h1>{report.name}<small>{report.ticker}</small></h1>
            <p><b>{report.period}</b><span>截至 {selected.endDate}</span>{filingDate&&<span>{dateLabel} {filingDate}</span>}</p></div>
            <div className="hero-actions">
              <a target="_blank" rel="noreferrer" href={report.source.primaryUrl} className="btn"><Icon name="file"/>财报原文</a>
              <button className="btn primary" onClick={saveChart} data-testid="export-button"><Icon name="photo"/>{showData?(activeView==="flow"?"导出流向图":"导出趋势图"):"导出高清 PNG"}</button>
            </div>
          </header>
          {preview&&<section className="advance">
            <strong>FY{preview.fiscalYear} Q{preview.quarter} 业绩快报</strong>
            <p>{companyId==="brk"?"合并营收":"营收"} {moneyFormat(preview.revenue)}　净利润 {moneyFormat(preview.netIncome)} <span>（十亿美元）</span></p>
            <small><a href={STOCK_ANALYSIS_URLS[companyId]+"income-statement/?p=quarterly"} target="_blank" rel="noreferrer">Stock Analysis</a>　标准化口径，待原始报表核实。下方图表保留至已核实的正式财报。</small>
          </section>}
          <div className="report-filters">
            <div className="seg" aria-label="财报类型">{(["quarterly","annual"] as const).map(m=><button key={m} aria-pressed={reportMode===m} onClick={()=>{setReportMode(m);resetSelection()}} data-testid={"mode-"+m}>{m==="quarterly"?"季度":"年度"}</button>)}</div>
            {quarterly?<div data-testid="quarter-range-panel" className="ranges">
              <div className="presets">{[4,8,12,20].map(count=><button key={count} aria-pressed={report.selectedQuarterCount===count} onClick={()=>{setQuarterSpan(count);resetSelection();}}>近 {count} 季</button>)}</div>
              <div className="range-selects">
                <div className="select-wrap"><select aria-label="开始季度" data-testid="quarter-start-select" value={quarterRange.startId} onChange={e=>{const start=e.target.value;const i=quarterlyCompany.records.findIndex(r=>r.id===start);setQuarterRange({startId:start,endId:i>index?start:quarterRange.endId});resetSelection()}}>
                  {quarterlyCompany.records.map(r=><option value={r.id} key={r.id}>{label(r)}</option>)}
                </select></div>
                <span>至</span>
                <div className="select-wrap"><select aria-label="结束季度" data-testid="quarter-end-select" value={quarterRange.endId} onChange={e=>selectEnd(e.target.value)}>
                  {[...quarterlyCompany.records].reverse().map(r=><option value={r.id} key={r.id}>{label(r)}</option>)}
                </select></div>
              </div>
            </div>:<div className="select-wrap"><select aria-label="年度财报" data-testid="annual-report-select" value={annualYear} onChange={e=>selectEnd(e.target.value)}>{[...annualCompany.records].reverse().map(r=><option value={r.fiscalYear} key={r.fiscalYear}>FY{r.fiscalYear} · {r.endDate}</option>)}</select></div>}
            <span className="unit">{accounting} · {report.unit}</span>
          </div>
          <div className="metrics">
            {report.segments.map((s,i)=>{
              const diff=figures[i]-prior[i];
              const change=!previous?"暂无同期":prior[i]<0?(figures[i]>=0?"扭亏为盈":diff>0?"亏损收窄":diff<0?"亏损扩大":"持平"):prior[i]===0?"基期为零":signedPercentChange(figures[i],prior[i]);
              return <section className="metric" key={s.name}>
                <div><i style={{background:s.color}}/>{s.name}</div>
                <strong>{moneyFormat(figures[i])}</strong>
                <footer>同比 <b className={!change||!prior[i]||!diff?"":diff>0?"up":"down"}>{change}</b></footer>
                {index>0&&<Spark data={rows.slice(Math.max(0,index-7),index+1).map(r=>trendValues(companyId,r)[i])} color={s.color}/>}
              </section>
            })}
          </div>
          <section className="visual">
            <div className="toolbar">
              <div className="tabs">
                {(["trend","flow","detail"] as const).map(v=><button key={v} aria-pressed={showData?v==="detail":activeView===v} onClick={()=>{setShowData(v==="detail");if(v!=="detail")setActiveView(v);resetSelection();}}>
                  <Icon name={v==="trend"?"line":v==="flow"?"flow":"table"}/>{v==="trend"?"财务趋势":v==="flow"?"利润流向":"数据明细"}
                </button>)}
              </div>
              {!showData&&<div className="tools">{editMode&&<button onClick={resetActiveLayout}>恢复排版</button>}<button data-testid="edit-layout-button" aria-pressed={editMode} onClick={()=>{setEditMode(!editMode);resetSelection()}}><Icon name="edit"/>{editMode?"完成编辑":"编辑布局"}</button></div>}
            </div>
            {showData&&<div className="sheet"><table><thead><tr><th>报告期</th><th>财期截止日</th>{report.segments.map(s=><th key={s.name}>{s.name}</th>)}</tr></thead>
            <tbody>{[...inView].reverse().map(r=><tr key={r.endDate} className={r.endDate===selected.endDate?"current":""}><th>{label(r)}</th><td>{r.endDate}</td>{trendValues(companyId,r).map((v,i)=><td key={i}>{moneyFormat(v)}</td>)}</tr>)}</tbody></table></div>}
          <div hidden={showData} className={`editor-workarea ${editMode ? "with-inspector" : ""}`}>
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

          <div className="statusbar"><span aria-live="polite">{exportStatus||(showData?"按财期从近到远排列":editMode?"拖动元素调整位置，方向键微调":activeView==="trend"?"悬停或轻触折线，查看各期数值":"以所选报告期的末期数据绘制")}</span><span>{showData?report.unit:"PNG  ·  1920 × 1080"}</span></div>
          </section>
          <details className="sources">
            <summary>数据来源与统计口径 <span>{report.source.primary}</span></summary>
            <p>{report.note}</p>
            <p>每天北京时间 08:23 和 20:23 计划检查更新。页面同步读取已保存的版本。业绩快报与正式财报分开展示。交叉核对仅比对最新季报的财期和关键金额，原始申报以公司公告为准。{companyId==="brk"?"合同营收不包含全部保险和投资项目。":""}</p>
            <div><a href={report.source.primaryUrl} target="_blank" rel="noreferrer">{report.source.primary}</a><a href={report.source.secondaryUrl} target="_blank" rel="noreferrer">{report.source.secondary}</a><a href="https://github.com/wanshiwuwu-design/EarningsCanvas/actions/workflows/financials.yml" target="_blank" rel="noreferrer">更新记录</a></div>
          </details>
        </div>
      </section>
    </main>
  );
}
