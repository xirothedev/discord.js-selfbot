# Docs follow the perfect-docs structure, with a generated reference

The docs site had task recipes, a generated API reference, and an agent corpus generated from the same MDX, but no tutorial path. We restructured it into quick starts per mode, Learn, Guides, Reference, Examples, and Project, and kept one MDX source that generates the agent corpus. We kept the API reference generated from the typings instead of hand-writing it.

## Considered options

- **Keep the old Getting Started / Guides / API layout and add a tutorial.** Rejected: two structures would coexist, and facts would keep duplicating between guides and a tutorial.
- **Hand-write the API reference, as perfect-docs prescribes.** Rejected for this pass: the reference covers every runtime export from `typings/index.d.ts`, and hand-written entries would drift from the typings the moment an export changes. The generated reference is the only version that cannot go stale.
- **Write separate human and agent docs.** Rejected: two sources drift. The agent corpus is generated from the human MDX, so both audiences read the same tutorial.

## Consequences

- `apps/docs/urls.txt` is committed and lists every page and heading anchor. `apps/docs/redirects.json` plus anchor aliases keep old URLs alive, and the redirect pages are static HTML so they work on GitHub Pages.
- `apps/docs/scripts/check-docs.ts` checks internal links and anchors, the URL list, and redirect targets. The docs build runs it before `next build`.
- The generated reference does not link back to Learn, which the perfect-docs target asks for. That is a known gap until the generator can add the links.
- The agent corpus keeps its own index, generated from the same pages, so an agent sees the same structure as a human reader.