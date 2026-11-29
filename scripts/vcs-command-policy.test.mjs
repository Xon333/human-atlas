import {readFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import gitInterceptor from '../.pi/extensions/git-interceptor.js';
import {expect, test} from 'vitest';
import {hookBypassReason} from './vcs-command-policy.js';

test.each([
  'git commit --no-verify',
  'git commit -n',
  'git -C . commit -nm "Add test"',
  'git commit "--no-verify"',
  'git push --no-verify',
  'git status && git commit --no-verify',
  'bash -c "git commit -n"',
  't3-check -- mise exec node@24 -- git commit --no-verify',
  'LEFTHOOK=0 git commit',
  'export LEFTHOOK=false',
  'LEFTHOOK_EXCLUDE=verify git commit',
  'git -c core.hooksPath=/dev/null commit',
  'git config --local core.hooksPath /dev/null',
  'git config unset core.hooksPath',
  'npm exec lefthook uninstall',
  'rm .git/hooks/pre-commit',
])('blocks %s', (command) => {
  expect(hookBypassReason(command)).toMatch(/^Blocked hook bypass/);
});

test.each([
  'git commit -m "Document --no-verify"',
  'git commit -m "--no-verify"',
  'git commit -- docs/--no-verify',
  'git config --get core.hooksPath',
  'git status --short',
  'npm run hooks:install',
  'ls .git/hooks',
  'git commit -m "Document .git/hooks paths"',
  'echo "Review .git/hooks/pre-commit"',
  'echo "git commit --no-verify"',
])('allows %s', (command) => {
  expect(hookBypassReason(command)).toBeNull();
});

const configs = [
  ['Codex', '.codex/hooks.json', false],
  ['Claude Code', '.claude/settings.json', false],
  ['Cursor', '.cursor/hooks.json', true],
];

test.each(configs)('%s shell hook refuses a bypass before execution', (_name, file, cursor) => {
  const config = JSON.parse(readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'));
  const command = cursor
    ? config.hooks.beforeShellExecution[0].command
    : config.hooks.PreToolUse[0].hooks[0].command;
  const input = 'git commit --no-verify';
  const event = cursor ? {command: input} : {tool_name: 'Bash', tool_input: {command: input}};
  const options = {input: JSON.stringify(event), encoding: 'utf8'};
  const script = fileURLToPath(new URL('./vcs-command-policy.js', import.meta.url));
  const run =
    process.platform === 'win32'
      ? spawnSync(process.execPath, cursor ? [script, '--cursor'] : [script], options)
      : spawnSync(command, {...options, shell: true});
  if (cursor) {
    expect(run.status).toBe(0);
    expect(JSON.parse(run.stdout).permission).toBe('deny');
  } else {
    expect(run.status).toBe(2);
    expect(run.stderr).toMatch(/^Blocked hook bypass/);
  }
});

test('Pi registers a shell guard and blocks an attempted hook bypass', () => {
  let shellPolicy;
  gitInterceptor({
    on(name, handler) {
      expect(name).toBe('tool_call');
      shellPolicy = handler;
    },
  });
  expect(shellPolicy({toolName: 'bash', input: {command: 'git commit --no-verify'}})).toMatchObject(
    {
      block: true,
      reason: expect.stringMatching(/^Blocked hook bypass/),
    },
  );
  expect(shellPolicy({toolName: 'bash', input: {command: 'git status'}})).toBeUndefined();
});
