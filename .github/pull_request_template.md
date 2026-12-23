## 变更说明

- **关联 Issue**：Closes #
- **影响范围**：`site-*` / `wp-assets` / 治理配置

### 本次改动摘要
- 

---

## 独立站必检清单

- [ ] 未直接修改 WordPress Core、父主题或第三方插件源码（定制均在子主题 / 自研插件 / `mu-plugins`）
- [ ] 未提交 `wp-config.php`、`.env`、密钥/Token、`wp-content/uploads/`、数据库 `.sql` 或未授权插件
- [ ] 若涉及前端工程，仅使用 `pnpm` + TypeScript + Tailwind CSS + Biome（无 `npm`/`yarn`/`bun` 或新写 jQuery）
- [ ] 若涉及线上生产、数据库或 WooCommerce 结账/支付链路，已确认最新外部备份与回滚方案

## 验证方式

- 本地或 CI 检查结果：
