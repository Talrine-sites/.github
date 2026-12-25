# Talrine-sites/.github

`Talrine-sites`（基于 WordPress + WooCommerce 的「网站主题 · 功能插件 · 站点配置」三层解耦独立站组织）的公开工程底座，为组织内所有仓库（含全部私有仓）提供：

- **默认社区健康文件与模板**（GitHub 自动继承）：`SECURITY.md`、`CONTRIBUTING.md`、`.github/ISSUE_TEMPLATE/*`、`.github/pull_request_template.md`
- **确定性红线守卫脚本**（`scripts/`）：拦截误提交 `wp-config.php`、`.env`、`uploads/`、`.sql`、WordPress Core、未授权包管理器锁文件与高置信密钥
- **可复用 CI 工作流（`@v1`）**：
  - `reusable-repo-guard.yml`：分支命名 + 禁忌文件 + 密钥扫描 + 前端栈守卫
  - `reusable-wp-php-quality.yml`：自动检测 `.php` 文件并执行 PHP 8.3 语法检查
  - `reusable-frontend-quality.yml`：自动检测 `package.json` 并执行 `pnpm` + Biome / TypeScript / Build 验证
  - `reusable-wp-zip-release.yml`：将主题或插件打包为标准可安装 `.zip` 制品
- **Starter Workflow 模板**（`workflow-templates/`）：新仓可在 Actions 页面一键接入标准 `verify` 门禁。

> 组织内部架构规范、运维 SOP 与 AI 规则存放在私有仓 `Talrine-sites/.github-private`，本公开仓不包含任何站点域名、主机信息或内部业务数据。
