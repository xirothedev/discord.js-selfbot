import { appendFile, mkdir } from 'node:fs/promises';

export const work = '.api-watch';
export const statePath = '.github/discord-api-watch/state.json';

export function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error('Expected an object');
  }
  return value as Record<string, unknown>;
}

export function text(value: unknown): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('Expected a nonempty string');
  }
  return value;
}

export function array(value: unknown): unknown[] {
  if (!Array.isArray(value)) {
    throw new TypeError('Expected an array');
  }
  return value;
}

export const strings = (value: unknown) => array(value).map(text);
export const hash = (value: string) =>
  new Bun.CryptoHasher('sha256').update(value).digest('hex');
export const token = () => process.env.GH_TOKEN || process.env.GITHUB_TOKEN;

export async function run(args: string[], cwd?: string, raw = false) {
  const proc = Bun.spawn(args, {
    cwd,
    env: {
      CI: process.env.CI,
      GH_TOKEN: token(),
      HOME: process.env.HOME,
      PATH: process.env.PATH,
    },
    stderr: 'pipe',
    stdout: 'pipe',
  });
  const [stdout, stderr, code] = await Promise.all([
    new Response(proc.stdout).text(),
    new Response(proc.stderr).text(),
    proc.exited,
  ]);
  if (code !== 0) {
    throw new Error(`${args[0]} failed (${code}): ${stderr.slice(-2000)}`);
  }
  return raw ? stdout : stdout.trimEnd();
}

export async function save(path: string, value: unknown) {
  await Bun.write(path, `${JSON.stringify(value, null, 2)}\n`);
}

export async function load(path: string): Promise<unknown> {
  return await Bun.file(path).json();
}

export async function output(name: string, value: unknown) {
  const serialized = typeof value === 'string' ? value : JSON.stringify(value);
  if (serialized.includes('\n')) {
    throw new Error('Multiline workflow output');
  }
  if (process.env.GITHUB_OUTPUT) {
    await appendFile(process.env.GITHUB_OUTPUT, `${name}=${serialized}\n`);
  }
  console.log(`${name}=${serialized}`);
}

export async function summary(message: string) {
  if (process.env.GITHUB_STEP_SUMMARY) {
    await appendFile(process.env.GITHUB_STEP_SUMMARY, `${message}\n`);
  }
  console.log(message);
}

export async function request(
  url: string,
  method = 'GET',
  body?: unknown
): Promise<unknown> {
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'discord-api-watch',
  };
  if (new URL(url).origin === 'https://api.github.com' && token()) {
    headers.Authorization = `Bearer ${token()}`;
  }
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  const options: RequestInit = {
    headers,
    method,
    signal: AbortSignal.timeout(60_000),
  };
  if (body !== undefined) {
    options.body = JSON.stringify(body);
  }
  const response = await fetch(url, options);
  if (!response.ok) {
    throw new Error(
      `${method} ${new URL(url).pathname}: HTTP ${response.status}`
    );
  }
  return response.status === 204 ? null : await response.json();
}

export function repository() {
  const repo = text(process.env.GITHUB_REPOSITORY);
  if (!/^[\w.-]+\/[\w.-]+$/u.test(repo)) {
    throw new Error('Invalid repository');
  }
  return repo;
}

export const api = (path: string, method = 'GET', body?: unknown) =>
  request(`https://api.github.com/repos/${repository()}/${path}`, method, body);

export async function pages(
  path: string,
  page = 1
): Promise<Record<string, unknown>[]> {
  const batch = array(
    await api(
      `${path}${path.includes('?') ? '&' : '?'}per_page=100&page=${page}`
    )
  ).map(object);
  return batch.length < 100
    ? batch
    : [...batch, ...(await pages(path, page + 1))];
}

export async function mapLimit<Item, Result>(
  items: Item[],
  limit: number,
  runItem: (item: Item) => Promise<Result>
): Promise<Result[]> {
  const results: Result[] = [];
  results.length = items.length;
  let nextIndex = 0;
  const drain = async (): Promise<void> => {
    const index = nextIndex++;
    if (index >= items.length) {
      return;
    }
    results[index] = await runItem(items[index]);
    await drain();
  };
  const workers = Math.min(Math.max(limit, 1), items.length);
  await Promise.all(Array.from({ length: workers }, () => drain()));
  return results;
}
export async function initialize() {
  await mkdir(work, { recursive: true });
}
