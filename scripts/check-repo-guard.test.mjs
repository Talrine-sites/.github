import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { checkBranchName } from './check-branch-name.mjs';
import { checkTrackedPath, scanFileContent } from './check-repo-guard.mjs';

test('checkBranchName accepts valid branches and rejects invalid ones', () => {
  assert.doesNotThrow(() => checkBranchName('feat/12-mini-cart'));
  assert.doesNotThrow(() => checkBranchName('ops/export-manifest'));
  assert.doesNotThrow(() => checkBranchName('dependabot/npm_and_yarn/vite-7'));
  assert.throws(() => checkBranchName('zakyu/test'));
  assert.throws(() => checkBranchName('Feature/Upper'));
  assert.throws(() => checkBranchName('main'));
});

test('checkTrackedPath blocks forbidden WP/secret/lockfile paths and allows safe paths', () => {
  assert.ok(checkTrackedPath('wp-config.php').length > 0);
  assert.ok(checkTrackedPath('.env').length > 0);
  assert.ok(checkTrackedPath('.env.production').length > 0);
  assert.ok(checkTrackedPath('wp-content/uploads/2026/a.jpg').length > 0);
  assert.ok(checkTrackedPath('backups/prod.sql').length > 0);
  assert.ok(checkTrackedPath('wp-admin/index.php').length > 0);
  assert.ok(checkTrackedPath('package-lock.json').length > 0);
  assert.ok(checkTrackedPath('eslint.config.mjs').length > 0);

  assert.equal(checkTrackedPath('.env.example').length, 0);
  assert.equal(checkTrackedPath('wp-content/themes/child/style.css').length, 0);
  assert.equal(checkTrackedPath('manifest/plugins.json').length, 0);
  assert.equal(checkTrackedPath('pnpm-lock.yaml').length, 0);
});

test('scanFileContent flags leaked secrets and disallowed frontend dependencies', () => {
  const dir = mkdtempSync(join(tmpdir(), 'talrine-sites-guard-'));
  try {
    const secretFile = join(dir, 'leak.txt');
    writeFileSync(secretFile, `token = ${'ghp_' + 'a'.repeat(36)}\n`, 'utf8');
    assert.ok(scanFileContent(secretFile, 'leak.txt').length > 0);

    const pkgFile = join(dir, 'package.json');
    writeFileSync(pkgFile, JSON.stringify({ dependencies: { vue: '^3.5.0' } }), 'utf8');
    assert.ok(scanFileContent(pkgFile, 'package.json').length > 0);

    const okPkg = join(dir, 'ok-package.json');
    writeFileSync(okPkg, JSON.stringify({ dependencies: { react: '^19.0.0' } }), 'utf8');
    assert.equal(scanFileContent(okPkg, 'packages/ui/package.json').length, 0);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
