import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the EarningsCanvas product shell", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>EarningsCanvas｜财报视觉工作台<\/title>/i);
  assert.match(html, /财报视觉工作台/);
  assert.match(html, /选一家公司/);
  assert.match(html, /分部营收趋势/);
  assert.match(html, /15年核心财务趋势/);
  assert.match(html, /利润流向/);
  assert.match(html, /非实时/);
  assert.doesNotMatch(html, /codex-preview|Your site is taking shape/);
});

test("keeps source provenance and export behavior in the client", async () => {
  const page = await readFile(
    new URL("../app/page.tsx", import.meta.url),
    "utf8",
  );
  const layout = await readFile(
    new URL("../app/layout.tsx", import.meta.url),
    "utf8",
  );
  const packageJson = await readFile(
    new URL("../package.json", import.meta.url),
    "utf8",
  );

  assert.match(page, /Microsoft Investor Relations/);
  assert.match(page, /NVIDIA Investor Relations/);
  assert.match(page, /Alphabet Investor Relations/);
  assert.match(page, /SEC EDGAR/);
  assert.match(page, /data-testid="company-select"/);
  assert.match(page, /data-testid="report-mode-select"/);
  assert.match(page, /data-testid="annual-report-select"/);
  assert.match(page, /data-testid="quarter-range-panel"/);
  assert.match(page, /data-testid="quarter-start-select"/);
  assert.match(page, /data-testid="quarter-end-select"/);
  assert.match(page, /buildAnnualReport/);
  assert.match(page, /buildQuarterlyReport/);
  assert.match(page, /initialQuarterRange/);
  assert.match(page, /季度财报 · 最多 20 季/);
  for (const ticker of [
    "AAPL",
    "AMZN",
    "META",
    "TSLA",
    "TSM",
    "AVGO",
    "INTC",
    "AMD",
    "BRK.B",
  ]) {
    assert.match(page, new RegExp(`ticker: "${ticker.replace(".", "\\.")}"`));
  }
  assert.match(page, /hoveredTrendIndex/);
  assert.match(page, /setHoveredTrendIndex\(nextIndex\)/);
  assert.match(page, /onPointerLeave=\{\(\) => setHoveredTrendIndex\(undefined\)\}/);
  assert.match(page, /悬停/);
  assert.match(page, /近 \{count\} 季/);
  assert.match(page, /trendKind: "lines"/);
  assert.match(page, /canvas\.toDataURL/);
  assert.match(page, /1920,\s+1080/);
  assert.match(page, /function drawUnitBadge/);
  assert.match(page, /drawHeaderDivider/);
  assert.match(page, /minimumLabelGap = 68/);
  assert.match(page, /inputLabelCenters/);
  assert.match(page, /node\.details\?\.length/);
  assert.match(page, /function flowInputComparisonDetails/);
  assert.match(page, /percentagePoints/);
  assert.match(page, /flow\.expense\.\$\{index\}/);
  assert.match(page, /由主表差额推导/);
  assert.match(page, /flow\.diagram-logo/);
  assert.match(page, /LAYOUT_STORAGE_KEY = "earningscanvas-layouts-v2"/);
  assert.match(page, /LEGACY_LAYOUT_STORAGE_KEY = "fincanvas-layouts-v1"/);
  assert.match(page, /logo: "\/logos\/microsoft\.svg"/);
  assert.match(page, /logo: "\/logos\/nvidia\.png"/);
  assert.match(page, /logo: "\/logos\/google-g\.svg"/);
  assert.match(page, /function loadCompanyLogo/);
  assert.match(page, /ctx\.drawImage/);
  assert.match(page, /function drawMovable/);
  assert.match(page, /function handlePointerDown/);
  assert.match(page, /function handlePointerMove/);
  assert.match(page, /function resetActiveLayout/);
  assert.match(page, /data-testid="edit-layout-button"/);
  assert.match(page, /data-testid="element-inspector"/);
  assert.match(page, /data-testid="element-layer-select"/);
  assert.match(page, /data-testid="element-text-input"/);
  assert.match(page, /type="range"/);
  assert.match(page, /type="color"/);
  assert.match(page, /function updateElementStyle/);
  assert.match(page, /hidden: !selectedStyle\.hidden/);
  assert.match(page, /scale\?: number/);
  assert.match(page, /opacity\?: number/);
  assert.match(page, /canEditText\?: boolean/);
  assert.match(page, /await downloadCanvas\(/);
  assert.match(layout, /lang="zh-CN"/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
});

test("bundles audited quarterly history for all twelve companies", async () => {
  const quarterly = JSON.parse(
    await readFile(
      new URL("../app/quarterly-financials.json", import.meta.url),
      "utf8",
    ),
  );

  assert.equal(quarterly.snapshot, "2026-08-01");
  const expectedCounts = {
    msft: 20,
    aapl: 20,
    nvda: 20,
    goog: 20,
    amzn: 20,
    meta: 20,
    tsla: 20,
    tsm: 20,
    avgo: 20,
    intc: 20,
    amd: 20,
    brk: 20,
  };
  for (const [companyId, expectedCount] of Object.entries(expectedCounts)) {
    const records = quarterly.companies[companyId].records;
    assert.equal(records.length, expectedCount);
    assert.equal(new Set(records.map((record) => record.id)).size, expectedCount);
    for (const record of records) {
      assert.match(record.id, /^\d{4}-q[1-4]$/);
      assert.ok(["reported", "derived-q4"].includes(record.dataStatus));
      assert.ok(
        Math.abs(
          record.revenue -
            record.costRevenue -
            record.grossProfit,
        ) < 0.002,
      );
      const expenseTotal = record.expenses.reduce(
        (sum, expense) => sum + expense.value,
        0,
      );
      assert.ok(
        Math.abs(expenseTotal - record.operatingExpenses) < 0.002,
      );
      assert.ok(
        Math.abs(
          record.grossProfit -
            record.operatingExpenses -
            record.operatingIncome,
        ) < 0.002,
      );
      assert.ok(
        Math.abs(
          record.operatingIncome +
            record.otherIncome -
            record.incomeTax -
            record.netIncome,
        ) < 0.002,
      );
    }
  }
});

test("bundles audited annual history for all twelve companies", async () => {
  const annual = JSON.parse(
    await readFile(
      new URL("../app/annual-financials.json", import.meta.url),
      "utf8",
    ),
  );

  assert.equal(annual.snapshot, "2026-08-01");
  const expectedCounts = {
    msft: 15,
    aapl: 15,
    nvda: 15,
    goog: 15,
    amzn: 15,
    meta: 15,
    tsla: 15,
    tsm: 13,
    avgo: 15,
    intc: 15,
    amd: 15,
    brk: 15,
  };
  for (const [companyId, expectedCount] of Object.entries(expectedCounts)) {
    const records = annual.companies[companyId].records;
    assert.equal(records.length, expectedCount);
    for (const record of records) {
      assert.ok(
        Math.abs(
          record.revenue -
            record.costRevenue -
            record.grossProfit,
        ) < 0.002,
      );
      const expenseTotal = record.expenses.reduce(
        (sum, expense) => sum + expense.value,
        0,
      );
      assert.ok(
        Math.abs(expenseTotal - record.operatingExpenses) < 0.002,
      );
      assert.ok(
        Math.abs(
          record.grossProfit -
            record.operatingExpenses -
            record.operatingIncome,
        ) < 0.002,
      );
      assert.ok(
        Math.abs(
          record.operatingIncome +
            record.otherIncome -
            record.incomeTax -
            record.netIncome,
        ) < 0.002,
      );
    }
  }
});
