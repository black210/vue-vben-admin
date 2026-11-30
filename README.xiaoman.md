# 小满业务平台 · Vben 初版

基于 [Vben Admin](https://github.com/vbenjs/vue-vben-admin) 的独立业务应用。保留原生侧栏、页签、全局搜索、主题和偏好设置，第一张业务页为采购制单。

- Fork：https://github.com/black210/vue-vben-admin
- 工作分支：`codex/xiaoman-initial-ui`
- 上游基点：`a15f3bc`（5.7.0）；`upstream` 指向官方仓库。
- 代码：`apps/web-xiaoman/`，保留上游演示应用和 MIT 许可证。

## 运行

使用 Node.js 24 LTS（至少 24.12）和仓库指定的 pnpm 版本。

```sh
pnpm install
pnpm dev:xiaoman
```

预览：http://127.0.0.1:5196/#/purchase/order

```sh
pnpm typecheck:xiaoman
pnpm test:xiaoman
pnpm build:xiaoman
```

构建文件位于 `apps/web-xiaoman/dist/`。需要 HTTP 静态服务器，不能直接双击 HTML。

## 本版内容

- 平台导航骨架；仅“采购管理 → 采购制单”可用，其他业务入口置灰。
- 左上操作区、紧凑居中的单据标题、独立备注行、完整采购明细列。
- 产品、供应商支持名称、编号和助记码检索；配送方式支持键盘选择。
- 方向键换格，Enter 选择或进入下一格，F2 新增行，Cmd/Ctrl+S 保存。
- 保存校验、逐行审核与撤审、审核信息、复制和删除确认。已审核行不可编辑、删除，有审核行时单头锁定。
- 数量按单位分别合计，不推导总金额或总重量。
- 本机草稿自动暂存与显式保存区分；刷新可恢复，存储失败会提示，损坏暂存需要备份后重建。
- 桌面固定表头与左侧产品列，明细内部横向滚动；窄屏取消左侧固定列，主要操作保持可达。

数据全部为虚构示例。单号、保存、审核均在浏览器本机演示，不是服务端业务操作；未接数据库、权限、库存、财务或真实采购接口。当前只保留一张本机单据，继续新增会替换当前暂存。正式接入前需确认后端单号、价格、计量和审核规则，并实现历史单据查询。

## 设计与验证

用户选择的视觉参照：[Vben 分析页](https://www.vben.pro/#/dashboard/analytics)。采购页沿用 Vben 的蓝白、浅灰背景、轻边框和紧凑控件，以采购员连续录入为主。

验证记录和截图见 [交付记录](docs/xiaoman/README.md)。
