# Security Policy

## Reporting a Vulnerability

如发现任何与 `Talrine-sites` 仓库、主题、插件或依赖相关的安全漏洞，请**勿**通过公开 Issue 披露，请直接联系组织维护者处理。

## Basic Security Baseline

- 严禁向任何仓库提交真实密钥、Token、`wp-config.php`、`.env`、私钥文件、数据库备份（`.sql`）或 `wp-content/uploads/` 媒体文件。
- 所有 WordPress PHP 定制代码必须遵守 Nonce 校验、权限校验（`current_user_can`）、输出转义（`esc_*` / `wp_kses_post`）与 `$wpdb->prepare()` 参数化查询。
- 严禁引入未授权、破解或来源不明的第三方插件/主题。
