import { llms, loader } from 'fumadocs-core/source';
import { metaSchema, pageSchema } from 'fumadocs-core/source/schema';
import { defineDocs } from 'fumadocs-mdx/macro';
import { z } from 'zod';

import { docsRoute } from './shared';

const docs = defineDocs({
  dir: 'content/docs',
  docs: {
    // Load pages eagerly: the site reads `toc` from page data during render.
    async: false,
    postprocess: {
      includeProcessedMarkdown: true,
    },
    schema: pageSchema.extend({
      sourceUrl: z.string().optional(),
    }),
  },
  meta: {
    schema: metaSchema,
  },
});

// See https://fumadocs.dev/docs/headless/source-api for more info
export const source = loader({
  baseUrl: docsRoute,
  plugins: [],
  source: docs.toFumadocsSource(),
});

export const docsLlms = llms(source, {
  renderPage: async (page) => `# ${page.data.title} (${page.url})

${await page.data.getText('processed')}`,
});
