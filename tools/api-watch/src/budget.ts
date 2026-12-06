import type { Change, Report, Snapshot } from './model';

// A fragment may span several topics, so cross-change citation is allowed.
// Citing it twice inside one entry is meaningless duplication.
export function assertEvidenceBudget(
  changes: Change[],
  ignored: Report['ignored'],
  input: Snapshot
) {
  for (const entry of [...changes, ...ignored]) {
    if (new Set(entry.evidence).size !== entry.evidence.length) {
      throw new Error('Evidence cited twice inside one entry');
    }
  }
  const sizes = new Map(
    input.evidence.map((item) => [item.id, item.content.length])
  );
  for (const changeItem of changes) {
    const total = changeItem.evidence.reduce(
      (sum, id) => sum + (sizes.get(id) ?? 0),
      0
    );
    if (total > 48_000) {
      throw new Error(
        'Evidence exceeds the 48000-character issue cap; move corroborating fragments to ignored with a reason naming this identity'
      );
    }
  }
}
