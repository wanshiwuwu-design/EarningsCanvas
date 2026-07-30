# EarningsCanvas 财报视觉工作台

EarningsCanvas 是一个将公司财报数据转换为可编辑、可发布图片的网页工具。

[在线预览 EarningsCanvas](https://fincanvas-earnings-studio.garfield-wu.chatgpt.site/)

选择公司、年度或季度区间后，页面会自动生成：

- 最近 15 年年度核心财务趋势
- 最近 5 年、最多 20 个季度的财务趋势
- 含成本和费用明细的利润流向图
- 1920 × 1080 高清 PNG

目前内置微软、英伟达与 Alphabet 的 SEC 和公司官方财报数据。所有样本均明确标注财期、GAAP 口径、数据截止日与来源；图中文字、标识和主要节点支持拖动编辑。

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
