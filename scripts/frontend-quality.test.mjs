import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import test from 'node:test';

const workflow = readFileSync(new URL('../.github/workflows/reusable-frontend-quality.yml', import.meta.url), 'utf8');
// Execute the real reusable step. Its checkout contains the caller's files, not this repo's scripts.
const script = workflow.split('id: detect')[1].split('run: |\n')[1].split('\n      - name:')[0]
  .replace(/^          /gm, '');

function detect(t, directory, files, expected = 0) {
  const root = mkdtempSync(join(tmpdir(), 'frontend-check-'));
  t.after(() => rmSync(root, { recursive: true }));
  for (const [file, body] of Object.entries(files)) {
    mkdirSync(dirname(join(root, file)), { recursive: true });
    writeFileSync(join(root, file), body);
  }
  const output = join(root, 'output');
  const result = spawnSync('bash', ['-eo', 'pipefail', '-c', script], {
    cwd: root,
    encoding: 'utf8',
    env: { ...process.env, WORKDIR: directory, FALLBACK_NODE: '22', FALLBACK_PNPM: '10', GITHUB_OUTPUT: output },
  });
  assert.equal(result.status, expected, result.stderr);
  if (expected) return result.stderr;
  return Object.fromEntries(readFileSync(output, 'utf8').trim().split('\n').map((line) => line.split('=')));
}

const workspace = {
  'package.json': '{"packageManager":"pnpm@12.29.0"}',
  'pnpm-workspace.yaml': 'packages: ["themes/*"]',
  'pnpm-lock.yaml': 'lockfileVersion: 9.0',
  '.node-version': '26.8.1\n',
  'themes/example/package.json': '{}',
};

for (const directory of ['.', 'themes/example']) {
  test(`resolve workspace metadata for ${directory}`, (t) => {
    const result = detect(t, directory, { ...workspace, 'themes/example/pnpm-lock.yaml': 'stale' });
    assert.equal(result.has_pkg, 'true');
    assert.equal(result.node_version, '26.8.1');
    assert.equal(result.pnpm_version, '');
    assert.equal(result.package_file, 'package.json');
    assert.equal(result.lockfile, 'pnpm-lock.yaml');
    assert.equal(result.install_dir, '.');
  });
}

test('a standalone nested package keeps its own lockfile and uses caller fallbacks', (t) => {
  const result = detect(t, 'ui', { 'ui/package.json': '{}', 'ui/pnpm-lock.yaml': '' });
  assert.equal(result.node_version, '22');
  assert.equal(result.pnpm_version, '10');
  assert.equal(result.package_file, 'ui/package.json');
  assert.equal(result.lockfile, 'ui/pnpm-lock.yaml');
  assert.equal(result.install_dir, 'ui');
});

test('an independent package cannot use an unrelated ancestor lockfile', (t) => {
  const files = { 'package.json': '{"packageManager":"pnpm@12.29.0"}', 'pnpm-lock.yaml': '', 'ui/package.json': '{}' };
  assert.match(detect(t, 'ui', files, 1), /Missing ui\/pnpm-lock.yaml/);
});

test('a nested lockfile cannot replace a missing workspace lockfile', (t) => {
  const files = { ...workspace, 'themes/example/pnpm-lock.yaml': 'stale' };
  delete files['pnpm-lock.yaml'];
  assert.match(detect(t, 'themes/example', files, 1), /pnpm-lock.yaml/);
});

test('a malformed .node-version cannot silently select the fallback', (t) => {
  assert.match(detect(t, '.', { ...workspace, '.node-version': 'wrong-version' }, 1), /\.node-version/);
});

test('root without frontend code still skips, a mistyped explicit package fails', (t) => {
  assert.equal(detect(t, '.', {}).has_pkg, 'false');
  assert.match(detect(t, 'themes/missing', workspace, 1), /package.json/);
});

test('workflow uses the resolved tools and install location, then runs scripts in the requested package', () => {
  for (const [key, output] of Object.entries({
    'node-version': 'node_version',
    version: 'pnpm_version',
    package_json_file: 'package_file',
    'cache-dependency-path': 'lockfile',
    'working-directory': 'install_dir',
  })) {
    assert.ok(workflow.includes(key + ': ${{ steps.detect.outputs.' + output + ' }}'), key);
  }
  assert.ok(workflow.includes('working-directory: ${{ inputs.working_directory }}'));
});
