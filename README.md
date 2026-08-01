# EarningsCanvas 财报视觉工作台

EarningsCanvas 是一个将公司财报数据转换为可编辑、可发布图片的网页工具。

[在线预览 EarningsCanvas](https://fincanvas-earnings-studio.garfield-wu.chatgpt.site/)

选择公司、年度或季度区间后，页面会自动生成：

- 最近 15 年年度核心财务趋势
- 最近 5 年、最多 20 个季度的财务趋势
- 鼠标悬停查看每个年度或季度的具体财务数据
- 含成本和费用明细的利润流向图
- 1920 × 1080 高清 PNG

目前内置微软、苹果、英伟达、Alphabet、亚马逊、Meta、特斯拉、台积电、博通、英特尔、AMD 与伯克希尔。多数公司覆盖最近 15 个年度和 20 个季度；台积电采用 IFRS 与新台币口径，伯克希尔使用适合综合企业的合同营收和税前利润口径。所有样本均明确标注财期、会计准则、币种、数据截止日与来源；图中文字、标识和主要节点支持拖动编辑。

数据为历史快照，不是实时行情，也不构成投资建议。

## 本地运行

需要 Node.js 22.13 或更高版本与 pnpm。

```bash
pnpm install
pnpm dev
```

## 验证

```bash
pnpm build
node --test tests/rendered-html.test.mjs
```

主要页面代码位于 `app/page.tsx`，视觉样式位于 `app/globals.css`。
