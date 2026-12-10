# Documentation

The docs site is `apps/docs`, built with Fumadocs. Its content is `apps/docs/content/docs` (MDX), and the shipped agent corpus is generated from that MDX into `packages/discord-ts-selfbot/docs/`.

## Structure

The site follows the perfect-docs model. Sections own different kinds of facts:

| Section | Owns | Lives in |
| --- | --- | --- |
| Quick start | The shortest path from install to working code for one mode | `content/docs/quick-start/` |
| Learn | What each concept is, why it exists, and the order to learn it | `content/docs/learn/` |
| Guides | The steps and choices of one task | `content/docs/guides/` |
| Reference | What each public export does | `content/docs/api/` (generated) |
| Examples | Complete runnable programs | `content/docs/examples/` |

Modes are the ways to use the library: gateway client, REST-only, and webhook. Each mode has a quick start, first in navigation.

## One home per fact

A fact lives in exactly one place. Every other page links there, with at most a one-line gloss. Do not restate a table or a rule in a guide that Learn already owns.

- Learn teaches concepts; a Guide explains no concept, it links to the concept's home in Learn.
- Every inline-code mention of a public export links to its entry in the reference, e.g. [Client](/docs/api/client/client). Use prose instead of repeating an unlinked name.
- Reference entries link to Learn when the concept behind the export matters.

## Writing

- Short, declarative English. One idea per sentence.
- Use the terms in `GLOSSARY.md`, spelled and cased exactly as defined.
- Selling belongs to the first Learn section only.
- Code examples are concise. Mark a complete, compilable snippet with a `ts check` fence so `docs:snippets` checks it.

## Generated files

- `content/docs/api/**` is generated. Never edit it by hand; run `bun run docs:api`.
- `packages/discord-ts-selfbot/docs/**` is generated. Never edit it by hand; run `bun run docs:agent`.
- `apps/docs/urls.txt` is generated from the content tree with `bun run --cwd apps/docs scripts/check-docs.ts --urls --write`.

## Checks

Run these after any docs change:

- `bun run docs:checks` (in `apps/docs`): internal links and anchors, the URL list, and redirect targets.
- `bun run docs:agent`: regenerate the agent corpus. `bun run docs:agent:check` fails when it is stale.
- `bun run docs:snippets`: type-check the marked snippets.
- `bun run docs`: the full site build. It runs the checks first.

## Moving a page

A URL that leaves the list needs a redirect; an anchor that leaves needs an alias.

1. Move or rename the MDX.
2. Add the old page to `apps/docs/redirects.json`. Run `bun run --cwd apps/docs redirects` to write the static redirect pages under `apps/docs/public/`.
3. Add `<a id="old-anchor" />` before the new heading for a moved anchor.
4. Regenerate `urls.txt` and run `bun run docs:checks`.
5. Redirects and aliases stay for good.

## Agent audience

The agent corpus mirrors the same structure: quick starts, Learn, Guides, examples, an event catalog, and the generated reference. `apps/docs/scripts/agent/mdx.ts` converts the MDX; if you use a new MDX component, teach the converter or the agent corpus will contain raw JSX. The corpus index is `packages/discord-ts-selfbot/docs/llms.txt`.