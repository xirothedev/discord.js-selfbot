import { api, array, load, object, output, run, save, text, work } from './io';
import { allowedPath, sha } from './model';
import { issue, openPr } from './publish';

export async function prepare(number: number) {
  const details = await issue(number);
  const existing = await openPr(number);
  const branch = `agent/issue-${number}-discord-api`;
  const refs = array(await api(`git/matching-refs/heads/${branch}`)).map(
    object
  );
  const remote = refs.find((item) => item.ref === `refs/heads/${branch}`);
  await save(`${work}/issue.json`, { number, ...details });
  await output(
    'base',
    remote
      ? sha(object(remote.object).sha)
      : sha(await run(['git', 'rev-parse', 'HEAD']))
  );
  await output('should_run', existing ? 'false' : 'true');
}

export function scope(paths: string[], changesBehavior = true) {
  if (!paths.length) {
    throw new Error('No implementation changes; report this issue for triage');
  }
  if (paths.some((path) => !allowedPath(path))) {
    throw new Error('Candidate changes a protected or out-of-scope path');
  }
  if (
    changesBehavior &&
    paths.some((path) =>
      /^packages\/discord-ts-selfbot\/src\/.+\.ts$/u.test(path)
    ) &&
    !paths.some((path) => /\/(?:tests|__tests__)\/.+\.test\.ts$/u.test(path))
  ) {
    throw new Error('Behavior change requires a focused regression test');
  }
}

async function manifests(paths: string[], base: string) {
  await Promise.all(
    paths
      .filter((path) => path.endsWith('package.json'))
      .map(async (path) => {
        const before = object(
          JSON.parse(await run(['git', 'show', `${base}:${path}`]))
        );
        const after = object(await load(path));
        for (const key of new Set([
          ...Object.keys(before),
          ...Object.keys(after),
        ])) {
          if (
            ![
              'dependencies',
              'devDependencies',
              'peerDependencies',
              'optionalDependencies',
            ].includes(key) &&
            JSON.stringify(before[key]) !== JSON.stringify(after[key])
          ) {
            throw new Error(
              `Manifest scripts/metadata changed: ${path}:${key}`
            );
          }
        }
      })
  );
}

export async function exportPatch(number: number) {
  const base = sha(await run(['git', 'rev-parse', 'HEAD']));
  const changedNames = await run(['git', 'diff', '--name-only', 'HEAD']);
  const untrackedNames = await run([
    'git',
    'ls-files',
    '--others',
    '--exclude-standard',
  ]);
  const changed = changedNames.split('\n').filter(Boolean);
  const untracked = untrackedNames.split('\n').filter(Boolean);
  const paths = [...new Set([...changed, ...untracked])];
  scope(paths);
  await manifests(paths, base);
  if (untracked.length) {
    await run(['git', 'add', '--intent-to-add', '--', ...untracked]);
  }
  const patch = await run(['git', 'diff', '--binary', 'HEAD'], undefined, true);
  await Bun.write(`${work}/change.patch`, `${patch}\n`);
  await save(`${work}/candidate.json`, { base, number, paths });
  await output('base', base);
}

export async function stage(number: number, expectedBase: string) {
  await issue(number);
  if (await openPr(number)) {
    throw new Error('A PR already exists for this issue');
  }
  const base = sha(expectedBase);
  if ((await run(['git', 'rev-parse', 'HEAD'])) !== base) {
    throw new Error('Wrong candidate base');
  }
  const envelope = object(await load(`${work}/candidate.json`));
  if (envelope.number !== number || envelope.base !== base) {
    throw new Error('Candidate belongs to another issue or commit');
  }
  const patchPath = `${work}/change.patch`;
  const stats = await run(['git', 'apply', '--numstat', patchPath]);
  const paths = stats
    .split('\n')
    .filter(Boolean)
    .map((line) => text(line.split('\t')[2]));
  scope(paths);
  if (
    JSON.stringify([...paths].toSorted()) !==
    JSON.stringify(array(envelope.paths).map(text).toSorted())
  ) {
    throw new Error('Candidate file inventory does not match patch');
  }
  await run(['git', 'apply', '--check', '--index', patchPath]);
  await run(['git', 'apply', '--index', patchPath]);
  const modes = await run(['git', 'diff', '--cached', '--raw']);
  if (modes.includes('120000') || modes.includes('160000')) {
    throw new Error('Symlinks and submodules are outside implementation scope');
  }
  await manifests(paths, base);
  const branch = `agent/issue-${number}-discord-api`;
  await run(['git', 'config', 'user.name', 'github-actions[bot]']);
  await run([
    'git',
    'config',
    'user.email',
    '41898282+github-actions[bot]@users.noreply.github.com',
  ]);
  await run([
    'git',
    '-c',
    'core.hooksPath=/dev/null',
    'commit',
    '-m',
    `fix(api): implement Discord API change #${number}`,
  ]);
  const candidate = sha(await run(['git', 'rev-parse', 'HEAD']));
  await run([
    'git',
    '-c',
    'credential.helper=',
    '-c',
    'credential.helper=!gh auth git-credential',
    'push',
    'origin',
    `HEAD:refs/heads/${branch}`,
  ]);
  await output('commit', candidate);
}
