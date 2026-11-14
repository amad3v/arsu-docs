import { defineCollection } from 'astro:content';

import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * The manual: one Markdown (or MDX) file per page, under a folder per
 * language (`en/install.md` has the id `en/install`).
 */
const docs = defineCollection({
  loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/docs' }),
  schema: z.object({
    /** The page's heading and, followed by the site's name, its <title>. */
    title: z.string(),
    /** The search-result snippet and link preview: one or two sentences, under 160 characters. */
    description: z.string().max(160),
    /** Which sidebar group the page sits in. */
    section: z.enum(['start', 'use', 'reference']),
    /** Its place in the group, ascending. */
    order: z.number(),
    /** Left out of the build. */
    draft: z.boolean().default(false),
  }),
});

export const collections = { docs };
