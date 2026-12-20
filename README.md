# EarningsCanvas 财报视觉工作台

[原站入口](https://fincanvas-earnings-studio.garfield-wu.chatgpt.site/) · [自动更新记录](https://github.com/wanshiwuwu-design/EarningsCanvas/actions/workflows/financials.yml)

支持微软、苹果、英伟达、Alphabet、亚马逊、Meta、特斯拉、台积电、博通、英特尔、AMD 和伯克希尔。默认展示近 8 季，支持 20 季区间、最长 15 年的年度趋势、同比、利润流向、明细表、图层编辑和 1920 × 1080 PNG 导出。

## 财报更新

GitHub Actions 在北京时间每日 08:23 与 20:23 计划运行，支持手动启动。它以 10-Q/10-K 和台湾证交所为来源，首选 SEC Companyfacts，必要时读取官方夜间归档。SEC_USER_AGENT 可配置为带组织名和联系地址的仓库变量。当 SEC 无法连接时，Stock Analysis 用于比对财期与关键金额。若检测到更新季度，会先将营收、净利润按标准化口径列为业绩快报。正式序列仅采纳原始申报或已核实的公告。feed/official.json 可按列追加正式披露，提交时触发自动合并与校验。任务延迟、报表未完成结构化申报、被数据源限流、年报晚于业绩公告等均可能延后入库。

- 数据分别保存在 app/annual-financials.json 和 app/quarterly-financials.json，金额单位为报告货币的十亿。feed/manifest.json 为数据校验值和上次检查状态。只有校验通过的同版本数据会显示，失败会保留已有值。
- 台湾采用当地 IFRS 合并口径和归母净利润。累计数按同一会计年度差分。伯克希尔展示客户合同营收、合并税前利润、所得税和归母净利润。
- 页面首次加载、回到前台和可见时每 15 分钟读取清单，按需取数。可点同步立即读取。原站需发布含此读取逻辑的版本一次，以后数据更新不需要重新部署。
- 数据已于 2026 年 12 月 20 日按原始披露回填。后续更新以各公司的实际申报和核验状态为准。

## 核验和运行

Node.js 22.13+。财报同步与解析测试只依赖 Node 标准库和 Python 3。网页使用 pnpm 安装依赖。

```sh
node --test feed/*.test.mjs
node feed/sync.mjs --check
node feed/sync.mjs
pnpm install --frozen-lockfile
pnpm dev
pnpm test
```

数据仅供研究。业绩报告期按各公司财年标注。跨公司比较前请核对截止日、币种与会计口径。
