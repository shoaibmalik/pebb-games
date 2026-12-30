import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import categories from './data/categories.json';
import { motifNames, backdropNames, colourNames } from './lib/art';

const categorySlugs = categories.map((c) => c.slug) as [string, ...string[]];

/**
 * games/<slug>/game.json — one folder per game. A wrong file fails the build with the
 * file name and the field that is wrong.
 */
export const gameSchema = z
  .object({
    title: z.string().min(2).max(40),
    slug: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'use lowercase letters, numbers and dashes'),
    description: z.string().min(10).max(160, 'keep the one-line description under 160 characters'),
    // the shelf it sits on (see src/data/categories.json)
    category: z.enum(categorySlugs, { message: `category must be one of: ${categorySlugs.join(', ')} (see src/data/categories.json)` }),
    // its number on the shelves ("No. 07"); new games take the next free number
    no: z.number().int().min(1),
    // one short line on the box, and a few sentences for the back of the box
    line: z.string().min(5).max(90),
    how: z.string().min(10),
    // the controls table: [key, what it does]
    keys: z.array(z.tuple([z.string(), z.string()])).min(1),
    // the drawn box label: [motif, backdrop, colour] from src/lib/art.ts
    art: z.tuple([z.enum(motifNames as [string, ...string[]]), z.enum(backdropNames as [string, ...string[]]), z.enum(colourNames as [string, ...string[]])]),
    // false: needs a keyboard and mouse (shown as "Desktop only")
    phone: z.boolean().default(true),
    tags: z.array(z.string()).default([]),
    ages: z.object({ min: z.number().int().min(0), max: z.number().int().max(18) }),
    controls: z.array(z.enum(['camera', 'mouse', 'touch', 'keyboard'])).min(1),
    orientation: z.enum(['landscape', 'portrait', 'any']),
    status: z.enum(['live', 'hidden', 'soon']),
    featured: z.boolean().default(false),
    dateAdded: z.iso.date({ message: 'dateAdded must be YYYY-MM-DD' }),
    colour: z.string().regex(/^#[0-9a-fA-F]{6}$/, 'colour must be a hex colour like #3a86ff'),
    // the body move pictured on the game page (camera games only)
    gesture: z.enum(['touch', 'wave', 'step', 'wings', 'reach', 'jump']).optional(),
    howToPlay: z.array(z.string()).min(1).max(4),
    credits: z
      .array(z.object({ what: z.string(), who: z.string(), source: z.string(), licence: z.string() }))
      .min(1, 'record the source and licence of every asset in credits'),
  })
  .strict();

const games = defineCollection({
  loader: glob({
    pattern: '[!_]*/game.json',
    base: './games',
    generateId: ({ entry, data }) => {
      const folder = entry.split('/')[0];
      if (data.slug !== folder) {
        throw new Error(`games/${entry}: "slug" is "${data.slug}" but the folder is "${folder}". They must match.`);
      }
      return folder;
    },
  }),
  schema: gameSchema,
});

export const collections = { games };
