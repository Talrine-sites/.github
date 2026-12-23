#!/usr/bin/env node
import { pathToFileURL } from 'node:url';

const validBranch = /^(?:feat|fix|ops|docs|chore|refactor|ci|test)\/(?:[1-9]\d*-)?[a-z0-9]+(?:-[a-z0-9]+)*$/u;
const exemptBranch = /^(?:dependabot\/|revert-)\S+$/u;

export function checkBranchName(name) {
  if (typeof name !== 'string' || !(validBranch.test(name) || exemptBranch.test(name))) {
    throw new Error(
      'PR 分支名须符合 <type>/<slug> 或 <type>/<issue>-<slug>（全小写短横线），例如 feat/12-mini-cart 或 ops/export-manifest。' +
        '允许类型：feat、fix、ops、docs、chore、refactor、ci、test。',
    );
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    checkBranchName(process.env.GITHUB_HEAD_REF);
    console.log(`Branch name OK: ${process.env.GITHUB_HEAD_REF}`);
  } catch (error) {
    console.error(`::error::${error.message}`);
    process.exitCode = 1;
  }
}
