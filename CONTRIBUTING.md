# Contributing to Talrine-sites

## 分支与 PR 规范

1. 所有变更一律通过分支与 Pull Request 合并至 `main`，禁止直接推送 `main`。
2. 分支命名须符合 `<type>/<slug>` 或 `<type>/<issue>-<slug>`，允许类型：`feat`、`fix`、`ops`、`docs`、`chore`、`refactor`、`ci`、`test`（全小写短横线），例如 `feat/12-mini-cart` 或 `ops/export-manifest`。
3. 仓库统一启用 **Squash Merge** 并在合并后自动删除源分支。
4. 合并前必须确保 `verify` CI 检查全部通过。

## 独立站开发红线

- 绝不直接修改 WordPress Core、父主题或第三方插件源码；所有定制落在子主题、自研插件或 `mu-plugins`。
- 绝不提交密钥、`wp-config.php`、`.env`、`wp-content/uploads/`、数据库 `.sql`、缓存或 `node_modules/` / `vendor/`。
- 如涉及前端工程构建，统一使用 `pnpm` + TypeScript + React + Tailwind CSS + Biome。
