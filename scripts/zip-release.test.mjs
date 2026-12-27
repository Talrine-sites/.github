import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';

const workflow = readFileSync(new URL('../.github/workflows/reusable-wp-zip-release.yml', import.meta.url), 'utf8');
const step = name => workflow.split('- name: ' + name)[1].split('run: |\n')[1].split('\n      - name:')[0].replace(/^          /gm, '');
const pack = step('Create clean installable ZIP');
const attach = step('Attach ZIP to GitHub Release');

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'zip-release-'));
  t.after(() => rmSync(root, { recursive: true }));
  const cwd = join(root, 'checkout');
  const dir = join(cwd, 'sample');
  mkdirSync(dir, { recursive: true });
  const env = {
    TMPDIR: root, PATH: process.env.PATH, ASSET_PATH: 'sample', ASSET_SLUG: 'sample',
    RELEASE_TAG: 'v1.2.3', GITHUB_OUTPUT: join(root, 'output'), STORE: join(root, 'published'),
  };
  mkdirSync(env.STORE);
  const run = (script, values) => spawnSync('bash', ['-c', script], { cwd, env: { ...env, ...values }, encoding: 'utf8' });
  const put = (file, content) => writeFileSync(join(dir, file), content);
  function build(values = {}) {
    const result = run(pack, values);
    assert.equal(result.status, 0, result.stderr);
    const outputs = Object.fromEntries(readFileSync(env.GITHUB_OUTPUT, 'utf8').trim().split('\n').map(line => line.split('=')));
    assert.equal(outputs.zip, 'sample-v1.2.3.zip');
    const zip = join(outputs.dir, outputs.zip);
    const sha = createHash('sha256').update(readFileSync(zip)).digest('hex');
    assert.equal(readFileSync(join(outputs.dir, 'SHA256SUMS.txt'), 'utf8'), sha + '  ' + outputs.zip + '\n');
    return { OUT: outputs.dir, ZIP_FILE: outputs.zip, zip };
  }
  return { run, put, build, dir, output: env.GITHUB_OUTPUT, store: env.STORE };
}

test('frontend setup honors a pinned package manager and refuses incomplete Vite output', t => {
  const { run, put, build, dir, output } = fixture(t);
  put('package.json', JSON.stringify({ version: '1.2.3', packageManager: 'pnpm@12.29.0', scripts: { build: 'vite build' } }));
  const resolve = step('Resolve frontend package manager');
  assert.notEqual(run(resolve, { ASSET_PATH: '..' }).status, 0);
  assert.equal(run(resolve).status, 0);
  assert.equal(readFileSync(output, 'utf8'), 'package=sample/package.json\nversion=\n');
  put('style.css', '/*\nTheme Name: Sample\nVersion: 1.2.3\n*/');
  put('index.php', '<?php');
  put('functions.php', '<?php');
  mkdirSync(join(dir, 'src'));
  put('src/theme.ts', 'export {};');
  mkdirSync(join(dir, 'dist/.vite'), { recursive: true });
  assert.notEqual(run(pack).status, 0);
  const entry = { isEntry: true, file: 'app.js', css: ['app.css'] };
  put('dist/.vite/manifest.json', JSON.stringify({ 'src/theme.ts': entry }));
  put('dist/app.js', 'app');
  assert.notEqual(run(pack).status, 0);
  put('dist/.vite/manifest.json', JSON.stringify({ 'src/theme.ts': { ...entry, css: ['app.js'] } }));
  assert.notEqual(run(pack).status, 0, 'JavaScript accepted as a stylesheet');
  put('dist/.vite/manifest.json', JSON.stringify({ 'src/theme.ts': entry }));
  put('dist/app.css', 'body {}');
  build();
});

test('contract templates, theme kit and runtime version agree before packaging', t => {
  const { run, put, build, dir } = fixture(t);
  put('style.css', '/*\nTheme Name: Test\nVersion: 1.2.3\n*/');
  put('index.php', '<?php');
  put('functions.php', "<?php define( 'TALRINE_DEMO_VERSION', '1.2.3' );");
  const declare = templates => put('theme-contract.json', JSON.stringify({
    version: '1.2.3', slug: 'sample', contract_version: 2, templates,
  }));
  declare(['front-page.php']);
  mkdirSync(join(dir, 'inc/_kit'), { recursive: true });
  mkdirSync(join(dir, 'woocommerce'));
  for (const page of ['front-page', 'page', 'search', '404', 'woocommerce/archive-product', 'woocommerce/single-product']) {
    put(page + '.php', '<?php');
  }
  assert.notEqual(run(pack).status, 0, 'Missing Kit accepted');
  put('inc/_kit/class-talrine-theme-kit.php', '<?php');
  assert.notEqual(run(pack).status, 0, 'Missing Kit UI accepted');
  put('inc/_kit/ui-arbiter.js', 'void 0');
  build();
  for (const invalid of [null, false, ['missing.php']]) {
    declare(invalid);
    assert.notEqual(run(pack).status, 0);
  }
  declare(['front-page.php']);
  for (const runtime of ["define( 'TALRINE_DEMO_VERSION', '1.2.2' );", "'version' => '1.2.2',"]) {
    put('functions.php', '<?php\n' + runtime);
    assert.notEqual(run(pack).status, 0, 'Stale runtime constant accepted');
  }
});

test('child themes can inherit templates and functions while ordinary and contracted themes keep their checks', t => {
  const { put, run, build } = fixture(t);
  const style = '/*\nTheme Name: Sample\nVersion: 1.2.3\nTemplate: parent\n*/';
  put('style.css', style);
  build();
  put('sample.php', '<?php /* helper */');
  build();
  for (const value of ['', 'sample', '../parent']) {
    put('style.css', style.replace('parent', value));
    assert.notEqual(run(pack).status, 0);
  }
  put('style.css', style);
  put('theme-contract.json', '{"slug":"sample","version":"1.2.3","contract_version":2}');
  assert.notEqual(run(pack).status, 0);
});

test('the plugin header chooses one entry regardless of the output slug', t => {
  const { put, build, run } = fixture(t);
  const header = '<?php\n/*\nPlugin Name: Sample\nVersion: 1.2.3\n*/';
  put('plugin.php', header);
  build();
  put('sample.php', '<?php\n/*\nVersion: 9.9.9\n*/');
  build();
  put('sample.php', header);
  assert.notEqual(run(pack).status, 0);
  put('sample.php', '<?php');
  put('style.css', '/*\nTheme Name: Sample\nVersion: 1.2.3\nTemplate: parent\n*/');
  assert.notEqual(run(pack).status, 0);
});

test('a version alone or plugin header past the first 8 KiB is not a plugin', t => {
  const { put, run } = fixture(t);
  put('sample.php', '<?php\n/*\nVersion: 1.2.3\n*/');
  assert.notEqual(run(pack).status, 0);
  put('sample.php', '<?php\n/*\nVersion: 1.2.3\n' + '文'.repeat(3000) + '\nPlugin Name: Sample\n*/');
  assert.notEqual(run(pack).status, 0);
});

test('standalone plugin and theme packages use a versioned filename, fixed slug root and exact SHA-256 line', t => {
  for (const type of ['plugin', 'theme']) {
    const { run, put, build } = fixture(t);
    if (type === 'plugin') {
      put('sample.php', '<?php\n/**\n * Plugin Name: Sample\n * Version: 1.2.3\n */\n');
    } else {
      put('style.css', '/*\nTheme Name: Sample\nVersion: 1.2.3\n*/');
      assert.notEqual(run(pack).status, 0);
      put('index.php', '<?php');
      put('functions.php', '<?php');
    }
    put('.env.example', 'ignored');
    const { zip } = build();
    const names = execFileSync('unzip', ['-Z1', zip], { encoding: 'utf8' }).trim().split('\n');
    assert.ok(names.every(name => name.startsWith('sample/') && !name.includes('.env')));
    assert.ok(names.includes(type === 'plugin' ? 'sample/sample.php' : 'sample/style.css'));
    assert.notEqual(run(pack, { RELEASE_TAG: 'v1.2.4' }).status, 0);
    assert.notEqual(run(pack, { ASSET_SLUG: '../sample' }).status, 0);
    assert.notEqual(run(pack, { ASSET_PATH: '..' }).status, 0);
  }
  assert.ok(workflow.includes('steps.package.outputs.zip'));
  assert.ok(workflow.includes('steps.package.outputs.dir }}/SHA256SUMS.txt'));
});

test('the actual release step uploads both files once and refuses tag, checksum and ZIP differences', t => {
  const { run, put, build, store } = fixture(t);
  put('sample.php', '<?php\n/**\n * Plugin Name: Sample\n * Version: 1.2.3\n */\n');
  const candidate = build();
  const mock = `
    git() {
      if [[ "$1" = ls-remote ]]; then
        echo "annotated refs/tags/$RELEASE_TAG"
        echo "target refs/tags/$RELEASE_TAG^{}"
      elif [[ "$1" = rev-parse ]]; then
        echo "$HEAD"
      else return 1; fi
    }
    gh() {
      case "$2" in
        view) [[ "$FAIL_READ" != listing ]] || return 1; ls "$STORE" ;;
        upload) [[ "$*" != *--clobber* ]] || return 1; echo upload >> "$STORE/count"; cp "$4" "$5" "$STORE/" ;;
        download) [[ "$FAIL_READ" != download ]] || return 1; cp "$STORE/$ZIP_FILE" "$STORE/SHA256SUMS.txt" "$5/" ;;
        *) return 1 ;;
      esac
    }
  `;
  const publish = (extra = {}) => run(mock + attach, { ...candidate, HEAD: 'target', FAIL_READ: '', ...extra });
  assert.notEqual(publish({ HEAD: 'different' }).status, 0);
  assert.notEqual(publish({ FAIL_READ: 'listing' }).status, 0);
  const first = publish();
  assert.equal(first.status, 0, first.stderr);
  assert.equal(publish().status, 0);
  assert.notEqual(publish({ FAIL_READ: 'download' }).status, 0);
  put('changed.php', '<?php');
  assert.notEqual(publish(build()).status, 0);
  assert.deepEqual(readFileSync(join(store, candidate.ZIP_FILE)), readFileSync(candidate.zip));
  writeFileSync(join(store, candidate.ZIP_FILE), 'different');
  assert.notEqual(publish().status, 0);
  writeFileSync(join(store, candidate.ZIP_FILE), readFileSync(candidate.zip));
  writeFileSync(join(store, 'SHA256SUMS.txt'), 'different');
  assert.notEqual(publish().status, 0);
  assert.equal(readFileSync(join(store, 'count'), 'utf8'), 'upload\n');
});
