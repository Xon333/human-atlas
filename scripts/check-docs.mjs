import {execFileSync} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import {posix, resolve} from 'node:path';
import MarkdownIt from 'markdown-it';

const root = resolve(import.meta.dirname, '..');
const files = execFileSync('git', ['ls-files', '-z', '--cached'], {cwd: root, encoding: 'utf8'})
  .split('\0')
  .filter((file) => file && existsSync(resolve(root, file)));
const tree = new Set(files);
for (const file of files) {
  let directory = posix.dirname(file);
  while (directory !== '.' && !tree.has(directory)) {
    tree.add(directory);
    directory = posix.dirname(directory);
  }
}
tree.add('.');

const budget = 1536;
const banned = /Xon333\/(?:t3\/|human-atlas)|\/Users\/|\/home\/t3code/iu;
const markdown = new MarkdownIt();
const errors = [];
let relativeLinks = 0;

if (!tree.has('AGENTS.md')) errors.push('AGENTS.md must be tracked');

for (const file of files.filter((path) => /\.md$/iu.test(path))) {
  const contents = readFileSync(resolve(root, file));
  if (file === 'AGENTS.md' && contents.length > budget) {
    errors.push(`AGENTS.md is ${contents.length} bytes (limit ${budget})`);
  }

  const source = contents.toString('utf8');
  for (const [index, line] of source.split('\n').entries()) {
    if (banned.test(line))
      errors.push(`${file}:${index + 1}: stale repository reference or host path`);
  }

  for (const block of markdown.parse(source, {})) {
    for (const token of block.children ?? []) {
      const url = token.type === 'image' ? token.attrGet('src') : token.attrGet('href');
      const pathname = url?.split(/[?#]/u, 1)[0];
      if (!pathname || /^(?:[a-z][a-z0-9+.-]*:|\/\/)/iu.test(pathname)) continue;

      relativeLinks++;
      const location = `${file}:${(block.map?.[0] ?? 0) + 1}`;
      let path;
      try {
        path = decodeURIComponent(pathname);
      } catch {
        errors.push(`${location}: invalid URL encoding in ${url}`);
        continue;
      }

      const target = posix
        .join(path.startsWith('/') ? '.' : posix.dirname(file), path)
        .replace(/\/$/u, '');
      if (!tree.has(target)) errors.push(`${location}: link target is missing from Git: ${url}`);
    }
  }
}

if (errors.length) {
  for (const error of errors) console.error(error);
  process.exitCode = 1;
} else {
  console.log(`Docs check passed (${relativeLinks} local links, AGENTS.md within ${budget} bytes)`);
}
