import { collect } from './collect';
import { initialize, load, output, save, summary, work } from './io';
import { report, snapshot } from './model';
import { outcome, publishScan, retry } from './publish';
import { exportPatch, prepare, stage } from './worker';

const [command, argument] = process.argv.slice(2);
const number = Number(process.env.ISSUE_NUMBER || argument);
const dryRun = process.env.DRY_RUN !== 'false';
await initialize();
if (
  !dryRun &&
  ['publish-scan', 'retry'].includes(command ?? '') &&
  process.env.GITHUB_REF !== 'refs/heads/main'
) {
  throw new Error(
    'Publishing is restricted to the main workflow; use dry-run on other refs'
  );
}

switch (command) {
  case 'collect': {
    await collect();
    break;
  }
  case 'validate': {
    const input = snapshot(await load(`${work}/snapshot.json`));
    const parsed = report(await load(`${work}/report.json`), input);
    await save(`${work}/report.json`, parsed);
    await summary(
      `Validated complete coverage of ${input.evidence.length} evidence fragments.`
    );
    break;
  }
  case 'publish-scan': {
    await publishScan(dryRun);
    break;
  }
  case 'retry': {
    await retry(number, dryRun);
    break;
  }
  case 'prepare': {
    await prepare(number);
    break;
  }
  case 'patch': {
    await exportPatch(number);
    break;
  }
  case 'stage': {
    await stage(number, process.env.CANDIDATE_BASE || '');
    break;
  }
  case 'outcome': {
    await outcome(
      number,
      process.env.VERIFY_RESULT === 'success',
      process.env.CANDIDATE_COMMIT
    );
    break;
  }
  case 'empty': {
    await output('issues', []);
    break;
  }
  default: {
    throw new Error(
      'Usage: bun tools/api-watch/src/cli.ts collect|validate|publish-scan|retry|prepare|patch|stage|outcome'
    );
  }
}
