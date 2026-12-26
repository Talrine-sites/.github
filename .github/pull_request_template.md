## 变更说明

- 关联原工单（同仓填编号，跨仓填写完整仓库路径和编号）
  Refs #
- 影响范围（站点配置、共享资产、部署器、工具或治理）

### 本次改动摘要
- 改动内容与原因

---

## 独立站必检清单

- [ ] 未直接修改 WordPress Core、父主题或第三方插件源码（定制均在子主题 / 自研插件 / `mu-plugins`）
- [ ] 未提交 `wp-config.php`、`.env`、密钥/Token、`wp-content/uploads/`、数据库 `.sql` 或未授权插件
- [ ] 若涉及前端工程，仅使用 `pnpm` + TypeScript + Tailwind CSS + Biome（无 `npm`/`yarn`/`bun` 或新写 jQuery）
- [ ] 若涉及生产文件或数据库变更，执行前核实最新备份、回滚方案及明确授权。Hostinger 托管期可用主机自带备份

## 验证方式

- 本地测试与 CI 结果、提交号或可复核记录
- 目标环境、部署状态与尚未验收的内容
- 验收负责人及下一步

合并后原工单进入 `Ready for verification`。按工单范围核对证据和项目卡，验收完成后再关闭。仅交付代码的任务标记 `Code only`。
