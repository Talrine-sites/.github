import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const read = (file) => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
test('link work without automatically closing acceptance issues', () => {
  for (const path of ['.github/pull_request_template.md', 'CONTRIBUTING.md']) {
    const text = read(path);
    assert.ok(text.includes('Refs #'));
    assert.doesNotMatch(text, /\b(?:close[sd]?|fix(?:es|ed)?|resolve[sd]?)\s*:?\s*(?:\S+\/\S+)?#/i);
    assert.match(text, /Ready for verification/);
    assert.match(text, /验收/);
  }
});

test('first onboarding requires no external backup or production approval at filing time', () => {
  const text = read('.github/ISSUE_TEMPLATE/site-ops.yml');
  assert.doesNotMatch(text, /建仓|R2 备份|最新.*外部备份/);
  for (const term of ['Deployer', 'sites-config', '主机自带备份', '不涉及生产', '最新备份', '明确授权', '回滚']) {
    assert.ok(text.includes(term), term);
  }
});

test('checkout scope and change risk are separate required questions', () => {
  const text = read('.github/ISSUE_TEMPLATE/feature.yml');
  const part = id => text.split('id: ' + id)[1]?.split('\n  - type:')[0] || '';
  assert.doesNotMatch(part('checkout_impact'), /低风险/);
  for (const id of ['checkout_impact', 'change_risk']) assert.match(part(id), /required: true/);
  for (const label of ['Low', 'Medium', 'High', 'Critical']) {
    assert.ok(part('change_risk').includes(label));
  }
  for (const signal of ['结账或支付', '插件大升级', '生产数据库', 'DNS', '主机迁移', 'High 或 Critical', '纯文案']) {
    assert.ok(part('change_risk').includes(signal), signal);
  }
});
