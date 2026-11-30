# 小满 Vben 前端

- 默认用中文，以简单直白的方式沟通。
- 用户已选择 Vben Admin 原生界面风格；沿用现有布局、主题和组件，不自动重做视觉。
- 本轮范围为 `apps/web-xiaoman` 平台外壳与采购制单；其他业务页仅是禁用入口。
- 业务数据为本机虚构样例，不自动接入真实数据库、服务端或部署。
- 保留上游应用、MIT 许可证；官方更新从 `upstream` 合并。
- 本轮使用说明见 `README.xiaoman.md`，验证和截图见 `docs/xiaoman/README.md`。
- 严禁在任何代码中使用 `strategy = FieldStrategy.IGNORED`。显式更新 NULL 必须使用有精确条件的 Wrapper.set 或 Mapper SQL。
- 修改后运行相关类型检查、单据模型测试与构建，并检查实际页面。
