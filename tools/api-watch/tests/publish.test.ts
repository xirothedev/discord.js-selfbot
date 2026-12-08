import { afterEach, beforeEach, describe, expect, spyOn, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { FakeGitHub } from './fake-github';
import { save, statePath, work } from '../src/io';
import { issueBody } from '../src/issues';
import { issue, outcome, publishScan, retry } from '../src/publish';
import { after, before, fixture } from './fixtures';

describe('publication against a deterministic GitHub API', () => {
  const root = process.cwd();
  const original = {
    output: process.env.GITHUB_OUTPUT,
    repo: process.env.GITHUB_REPOSITORY,
    run: process.env.GITHUB_RUN_ID,
    summary: process.env.GITHUB_STEP_SUMMARY,
  };
  let directory = '';
  let github: FakeGitHub;
  let restore: (() => unknown) | undefined;

  beforeEach(async () => {
    directory = await mkdtemp(path.join(tmpdir(), 'discord-api-watch-'));
    process.chdir(directory);
    process.env.GITHUB_REPOSITORY = 'owner/repo';
    process.env.GITHUB_RUN_ID = '1234';
    delete process.env.GITHUB_OUTPUT;
    delete process.env.GITHUB_STEP_SUMMARY;
    const { input, report } = fixture();
    github = new FakeGitHub(input.previous);
    await save(`${work}/snapshot.json`, input);
    await save(`${work}/report.json`, report);
    await save(statePath, input.previous);
    const spy = spyOn(globalThis, 'fetch').mockImplementation(
      Object.assign(github.fetch, { preconnect: () => {} })
    );
    restore = () => spy.mockRestore();
  });

  afterEach(async () => {
    restore?.();
    process.chdir(root);
    for (const [name, value] of Object.entries({
      GITHUB_OUTPUT: original.output,
      GITHUB_REPOSITORY: original.repo,
      GITHUB_RUN_ID: original.run,
      GITHUB_STEP_SUMMARY: original.summary,
    })) {
      if (value === undefined) {
        Reflect.deleteProperty(process.env, name);
      } else {
        process.env[name] = value;
      }
    }
    await rm(directory, { force: true, recursive: true });
  });

  test('dry-run reads existing issues and writes no GitHub state', async () => {
    await publishScan(true);
    expect(github.events.every((event) => event.method === 'GET')).toBe(true);
    const planned = await Bun.file(`${work}/planned-issues.json`).json();
    expect(planned[0].body).toContain('MESSAGE_CREATE');
    expect(planned[0].automatic).toBe(true);
    expect(github.issues).toEqual([]);
  });

  test('checkpoint is committed only after every issue is published', async () => {
    const { input, item } = fixture();
    await save(`${work}/report.json`, {
      changes: [
        item,
        { ...item, identity: 'gateway:message-create:poll-added' },
      ],
      ignored: [],
    });
    github.failIssue = 2;
    await expect(publishScan(false)).rejects.toThrow('HTTP 500');
    expect(github.issues).toHaveLength(1);
    expect(github.checkpoint).toEqual(input.previous);
    expect(github.events.some((event) => event.method === 'PUT')).toBe(false);
    github.failIssue = 0;
    await publishScan(false);
    expect(github.issues).toHaveLength(2);
    expect(github.checkpoint).toEqual(input.next);
    const writes = github.events.filter((event) => event.method !== 'GET');
    expect(writes.at(-1)?.method).toBe('PUT');
  });

  test('checkpoint conflict is visible and replay does not duplicate an issue', async () => {
    github.failCheckpoint = true;
    await expect(publishScan(false)).rejects.toThrow('HTTP 409');
    expect(github.issues).toHaveLength(1);
    github.failCheckpoint = false;
    await publishScan(false);
    expect(github.issues).toHaveLength(1);
    expect(
      github.events.filter(
        (event) => event.path === 'issues' && event.method === 'POST'
      )
    ).toHaveLength(1);
  });

  test('closed issue beyond the first API page still prevents a duplicate', async () => {
    const { input, item } = fixture();
    github.extra = Array.from({ length: 101 }, (unused, index) => ({
      body: index === 100 ? issueBody(item, input) : '',
      number: index + 1,
      state: 'closed',
      user: { login: 'github-actions[bot]' },
    }));
    await publishScan(false);
    expect(github.issues).toEqual([]);
    expect(
      github.events.filter(
        (event) => event.path === 'issues' && event.method === 'GET'
      ).length
    ).toBeGreaterThan(2);
  });

  test('empty scan advances the checkpoint without opening issues', async () => {
    const { input } = fixture();
    await save(`${work}/snapshot.json`, { ...input, evidence: [] });
    await save(`${work}/report.json`, { changes: [], ignored: [] });
    await publishScan(false);
    expect(github.issues).toEqual([]);
    expect(github.checkpoint).toEqual(input.next);
  });

  test('failed gates update one result comment, retain the issue, and never open a PR', async () => {
    await publishScan(false);
    await outcome(101, false);
    await outcome(101, false);
    expect(github.pulls).toEqual([]);
    expect(github.comments).toHaveLength(1);
    expect(github.comments[0]?.body).toContain('Full gate logs');
    expect(github.issues[0]?.labels).toContainEqual({
      name: 'ready-for-human',
    });
    expect(github.issues[0]?.state).toBe('open');
  });

  test('passed gates publish a ready PR linked to exactly one issue', async () => {
    await publishScan(false);
    await outcome(101, true, after);
    await outcome(101, true, after);
    expect(github.pulls).toHaveLength(1);
    expect(github.pulls[0]?.body).toContain('Closes #101');
    expect(github.pulls[0]?.draft).toBe(false);
    expect(github.pulls[0]?.head).toBe('agent/issue-101-discord-api');
    expect(github.comments).toHaveLength(1);
    await retry(101, false);
    expect(github.pulls).toHaveLength(1);
  });

  test('a moved candidate branch cannot pass off another commit as verified', async () => {
    await publishScan(false);
    await expect(outcome(101, true, before)).rejects.toThrow('moved');
    expect(github.pulls).toEqual([]);
  });

  test('a user-authored imitation of a scan issue cannot start an agent', async () => {
    await publishScan(false);
    if (github.issues[0]) {
      github.issues[0].user = { login: 'untrusted-user' };
    }
    await expect(issue(101)).rejects.toThrow('GitHub Actions');
    expect(github.pulls).toEqual([]);
  });
});
