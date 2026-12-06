import { describe, expect, test } from 'bun:test';
import { array, object, text } from '../../tools/api-watch/src/io';

const read = async (name: string) =>
  object(
    Bun.YAML.parse(
      await Bun.file(new URL(`../workflows/${name}`, import.meta.url)).text()
    )
  );
const watch = await read('discord-api-watch.yml');
const worker = await read('_discord-api-implement.yml');
const ci = await read('_ci-reusable.yml');
const jobs = object(worker.jobs);
const dollar = '$';
const expression = (value: string) => `${dollar}{{ ${value} }}`;

describe('Discord API watch delivery boundaries', () => {
  test('weekly schedule, read-only manual default, and bounded independent workers', () => {
    const triggers = object(watch.on);
    expect(object(array(triggers.schedule)[0]).cron).toBe('0 2 * * 1');
    expect(
      object(object(object(triggers.workflow_dispatch).inputs).dry_run).default
    ).toBe(true);
    const matrix = object(object(object(watch.jobs).implement).strategy);
    expect(matrix['max-parallel']).toBe(3);
    expect(matrix['fail-fast']).toBe(false);
    expect(text(object(worker.concurrency).group)).toContain('inputs.issue');
    expect(object(worker.concurrency)['cancel-in-progress']).toBe(false);
  });

  test('model jobs cannot publish branches or PRs and receive no GitHub write credential', () => {
    for (const job of [
      object(object(watch.jobs).scan),
      object(jobs.generate),
    ]) {
      expect(object(job.permissions).contents).toBe('read');
      expect(object(job.permissions)['pull-requests']).not.toBe('write');
      const model = array(job.steps)
        .map(object)
        .find(
          (step) =>
            typeof step.uses === 'string' &&
            step.uses.startsWith('dceoy/opencode-action@')
        );
      expect(model).toBeDefined();
      expect(Object.keys(object(model?.env))).toEqual(['OPENCODE_API_KEY']);
      expect(object(model?.with)['use-github-token']).toBe(true);
      expect(object(model?.with).runtime).toBe('v2');
    }
  });

  test('the candidate commit goes through every reusable CI gate before PR publication', () => {
    const verify = object(jobs.verify);
    expect(verify.uses).toBe('./.github/workflows/_ci-reusable.yml');
    expect(object(verify.with).checkout_ref).toBe(
      expression('needs.stage.outputs.commit')
    );
    expect(object(verify.with).force).toBe(true);
    expect(array(object(jobs.publish).needs)).toContain('verify');
    const publish = array(object(jobs.publish).steps)
      .map(object)
      .find(
        (step) => step.name === 'Publish verified PR or update failure comment'
      );
    expect(object(publish?.env).VERIFY_RESULT).toBe(
      expression('needs.verify.result')
    );
    expect(object(publish?.env).CANDIDATE_COMMIT).toBe(
      expression('needs.stage.outputs.commit')
    );
    const inputs = object(object(object(ci.on).workflow_call).inputs);
    for (const gate of [
      'run_check',
      'run_lint',
      'run_test',
      'run_docs',
      'run_node',
    ]) {
      expect(object(inputs[gate]).default).toBe(true);
    }
    for (const job of Object.values(object(ci.jobs)).map(object)) {
      const checkout = array(job.steps)
        .map(object)
        .find((step) => step.name === 'Checkout repository');
      expect(object(checkout?.with).ref).toBe(
        expression('inputs.checkout_ref || github.sha')
      );
      expect(object(checkout?.with)['persist-credentials']).toBe(false);
    }
  });

  test('new workflows pin actions and never expose credentials through checkout', () => {
    for (const workflow of [watch, worker]) {
      expect(workflow.permissions).toEqual({});
      for (const job of Object.values(object(workflow.jobs)).map(object)) {
        if (!job.steps) {
          continue;
        }
        expect(job['timeout-minutes']).toBeGreaterThan(0);
        for (const step of array(job.steps).map(object)) {
          if (typeof step.uses !== 'string') {
            continue;
          }
          expect(step.uses).toMatch(/^[\w.-]+\/[\w./-]+@[a-f0-9]{40}$/u);
          if (step.uses.startsWith('actions/checkout@')) {
            expect(object(step.with)['persist-credentials']).toBe(false);
          }
        }
      }
    }
  });
});
