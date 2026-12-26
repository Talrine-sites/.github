# Contributing to Talrine-sites

## 分支与 PR 规范

1. 所有变更一律通过分支与 Pull Request 合并至 `main`，禁止直接推送 `main`。
2. 分支命名须符合 `<type>/<slug>` 或 `<type>/<issue>-<slug>`，允许类型：`feat`、`fix`、`ops`、`docs`、`chore`、`refactor`、`ci`、`test`（全小写短横线），例如 `feat/12-mini-cart` 或 `ops/export-manifest`。
3. 仓库统一启用 **Squash Merge** 并在合并后自动删除源分支。
4. 合并前必须确保 `verify` CI 检查全部通过。

## 工单与验收

PR 用 `Refs #123` 关联同仓工单，跨仓用 `Refs owner/repo#123`。分支、PR 正文与合并提交均避免使用自动关单关键字。

合并后在原 Issue 和 Project #1 记录提交、检查、目标环境、剩余步骤和负责人，状态进入 `Ready for verification`。仅交付代码时标注 `Code only` 并对照验收项复核。涉及站点时分别记录版本安装、部署验证和业务验收，冻结项继续保留。满足约定范围后再关闭原 Issue 并回读看板状态。

新站安装 Deployer 后，在私有 `sites-config` 的 `sites/<siteId>/` 创建配置，经分支评审后合入。Hostinger 托管期使用主机自带备份。任何生产文件或数据库变更前，须核实最新备份与回滚步骤并取得明确授权。

## 独立站开发红线

- 绝不直接修改 WordPress Core、父主题或第三方插件源码；所有定制落在子主题、自研插件或 `mu-plugins`。
- 绝不提交密钥、`wp-config.php`、`.env`、`wp-content/uploads/`、数据库 `.sql`、缓存或 `node_modules/` / `vendor/`。
- 如涉及前端工程构建，统一使用 `pnpm` + TypeScript + React + Tailwind CSS + Biome。
