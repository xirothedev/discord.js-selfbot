import {
  mkdirSync,
  readFileSync,
  readdirSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';

const docsDir = path.resolve(import.meta.dir, '..');
const contentDir = process.env.DOCS_CONTENT_DIR
  ? path.resolve(process.env.DOCS_CONTENT_DIR)
  : path.join(docsDir, 'content/docs');
const publicDir = path.join(docsDir, 'public');
const urlsFile = path.join(docsDir, 'urls.txt');
const redirectsFile = path.join(docsDir, 'redirects.json');

function walk(root: string): string[] {
  if (!statSync(root, { throwIfNoEntry: false })) {
    return [];
  }
  const files: string[] = [];
  for (const entry of readdirSync(root, { withFileTypes: true })) {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) {
      files.push(...walk(full));
    } else {
      files.push(full);
    }
  }
  return files;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replaceAll('`', '')
    .replaceAll(/[^\p{L}\p{N}\p{M}\s_-]/gu, '')
    .trim()
    .replaceAll(/\s+/gu, '-');
}

function pageUrl(file: string): string {
  const relative = path.relative(contentDir, file).split(path.sep).join('/');
  return `/docs/${relative.replace(/\.mdx$/u, '')}`.replace(/\/index$/u, '');
}

interface PageInfo {
  anchors: Set<string>;
  file: string;
}

function collectPages(): Map<string, PageInfo> {
  const pages = new Map<string, PageInfo>();
  for (const file of walk(contentDir).filter((entry) =>
    entry.endsWith('.mdx')
  )) {
    const anchors = new Set<string>();
    const seen = new Map<string, number>();
    let inFence = false;
    for (const line of readFileSync(file, 'utf-8').split('\n')) {
      if (/^\s*```/u.test(line)) {
        inFence = !inFence;
        continue;
      }
      if (inFence) {
        continue;
      }
      const heading = line.match(/^#{1,6}\s+(?<text>.+?)\s*$/u);
      if (heading?.groups?.text) {
        const base = slugify(heading.groups.text);
        if (base) {
          const count = seen.get(base) ?? 0;
          anchors.add(count ? `${base}-${count}` : base);
          seen.set(base, count + 1);
        }
      }
      for (const match of line.matchAll(/<a\s+id=["'](?<id>[^"']+)["']/gu)) {
        if (match.groups?.id) {
          anchors.add(match.groups.id);
        }
      }
    }
    pages.set(pageUrl(file), { anchors, file });
  }
  return pages;
}

function resolveTarget(
  page: string,
  target: string
): { hash?: string; path: string } | undefined {
  if (/^[a-z][a-z0-9+.-]*:/iu.test(target) || target.startsWith('//')) {
    return;
  }
  if (target.includes('{') || target.startsWith('<')) {
    return;
  }
  const [rawPath, hash] = target.split('#');
  let pathname = rawPath;
  if (!pathname) {
    pathname = page;
  } else if (!pathname.startsWith('/')) {
    const base = page.endsWith('/') ? page : path.posix.dirname(page);
    pathname = path.posix.resolve(base === '/' ? '/docs' : base, pathname);
  }
  pathname = pathname.replace(/\/+$/u, '') || '/';
  return { hash: hash ? decodeURIComponent(hash) : undefined, path: pathname };
}

function checkLinks(pages: Map<string, PageInfo>): string[] {
  const problems: string[] = [];
  for (const [page, info] of pages) {
    let inFence = false;
    const lines = readFileSync(info.file, 'utf-8').split('\n');
    for (const [index, line] of lines.entries()) {
      if (/^\s*```/u.test(line)) {
        inFence = !inFence;
        continue;
      }
      if (inFence) {
        continue;
      }
      const targets: string[] = [];
      for (const match of line.matchAll(
        /\[[^\]]*\]\((?<target>[^)\s]+)(?:\s+"[^"]*")?\)/gu
      )) {
        if (match.groups?.target) {
          targets.push(match.groups.target);
        }
      }
      for (const match of line.matchAll(
        /href=\{?\s*["'](?<target>[^"']+)["']\s*\}?/gu
      )) {
        if (match.groups?.target) {
          targets.push(match.groups.target);
        }
      }
      for (const target of targets) {
        const resolved = resolveTarget(page, target);
        if (!resolved) {
          continue;
        }
        const destination = pages.get(resolved.path);
        const where = `${path.relative(docsDir, info.file)}:${index + 1}`;
        if (!destination) {
          problems.push(
            `${where}: missing page ${resolved.path} (from ${target})`
          );
        } else if (resolved.hash && !destination.anchors.has(resolved.hash)) {
          problems.push(
            `${where}: missing anchor #${resolved.hash} on ${resolved.path}`
          );
        }
      }
    }
  }
  return problems;
}

function flatten(pages: Map<string, PageInfo>): string[] {
  const urls: string[] = [];
  for (const [page, info] of pages) {
    urls.push(page);
    for (const anchor of info.anchors) {
      urls.push(`${page}#${anchor}`);
    }
  }
  return urls.toSorted();
}

function checkUrls(pages: Map<string, PageInfo>): string[] {
  if (!statSync(urlsFile, { throwIfNoEntry: false })) {
    return [
      `Missing ${path.relative(docsDir, urlsFile)}. Run with --urls --write.`,
    ];
  }
  const previous = new Set(readFileSync(urlsFile, 'utf-8').trim().split('\n'));
  const current = new Set(flatten(pages));
  const problems: string[] = [];
  for (const url of current) {
    if (!previous.has(url)) {
      problems.push(`new url (commit it): ${url}`);
    }
  }
  for (const url of previous) {
    if (!current.has(url)) {
      problems.push(`removed url (add a redirect or alias): ${url}`);
    }
  }
  return problems;
}

function readRedirects(): Record<string, string> {
  if (!statSync(redirectsFile, { throwIfNoEntry: false })) {
    return {};
  }
  return JSON.parse(readFileSync(redirectsFile, 'utf-8')) as Record<
    string,
    string
  >;
}

function checkRedirects(pages: Map<string, PageInfo>): string[] {
  const problems: string[] = [];
  for (const [from, to] of Object.entries(readRedirects())) {
    const [fromPage] = from.split('#');
    if (!from.includes('#') && pages.has(fromPage)) {
      problems.push(`stale redirect: ${from} still exists`);
    }
    const [toPage, toHash] = to.split('#');
    const destination = pages.get(toPage);
    if (!destination) {
      problems.push(`missing redirect target page: ${from} -> ${to}`);
    } else if (toHash && !destination.anchors.has(toHash)) {
      problems.push(`missing redirect target anchor: ${from} -> ${to}`);
    }
  }
  return problems;
}

function writeRedirects(): void {
  for (const [from, to] of Object.entries(readRedirects())) {
    if (from.includes('#')) {
      continue;
    }
    const fromPath = from.replace(/\/+$/u, '');
    const [toPage, toHash] = to.replace(/\/+$/u, '').split('#');
    const relative = path.posix.relative(fromPath, toPage) || '.';
    const href = `${relative}/${toHash ? `#${toHash}` : ''}`;
    const dir = path.join(publicDir, fromPath.replace(/^\//u, ''));
    mkdirSync(dir, { recursive: true });
    writeFileSync(
      path.join(dir, 'index.html'),
      `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <link rel="canonical" href="${toPage}" />
    <title>Moved</title>
  </head>
  <body>
    <p>This page moved to <a href="${href}">${toPage}${toHash ? `#${toHash}` : ''}</a>.</p>
    <script>location.replace(${JSON.stringify(href)} + (location.hash && !${JSON.stringify(href)}.includes('#') ? location.hash : ''));</script>
  </body>
</html>
`
    );
  }
}

const args = new Set(process.argv.slice(2));
const pages = collectPages();
let problems: string[] = [];

if (args.has('--links')) {
  problems = checkLinks(pages);
} else if (args.has('--urls')) {
  if (args.has('--write')) {
    const urls = flatten(pages);
    writeFileSync(urlsFile, `${urls.join('\n')}\n`);
    console.log(
      `Wrote ${urls.length} urls to ${path.relative(docsDir, urlsFile)}.`
    );
  } else {
    problems = checkUrls(pages);
  }
} else if (args.has('--redirects')) {
  if (args.has('--write')) {
    writeRedirects();
    console.log(`Wrote ${Object.keys(readRedirects()).length} redirects.`);
  } else {
    problems = checkRedirects(pages);
  }
} else {
  console.error(
    'Usage: check-docs.ts --links | --urls [--write] | --redirects [--write]'
  );
  process.exitCode = 1;
}

if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\n${problems.length} problem(s).`);
  process.exitCode = 1;
} else if (!args.has('--write')) {
  console.log('OK');
}
