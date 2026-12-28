import { getCollection, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';
import categories from '../data/categories.json';
import popular from '../data/popular.json';

export type Game = CollectionEntry<'games'>['data'] & { thumb: ImageMetadata; preview?: string };
export type Category = (typeof categories)[number];

const thumbs = import.meta.glob<{ default: ImageMetadata }>('/games/*/thumb.webp', { eager: true });
const previews = import.meta.glob('/games/*/preview.webm', { eager: true, query: '?url', import: 'default' });

/** Every game with status "live", newest first. Fails the build if a live game has no thumbnail. */
export async function getLiveGames(): Promise<Game[]> {
  const entries = await getCollection('games', ({ data }) => data.status === 'live');
  return entries
    .map(({ data }) => {
      const thumb = thumbs[`/games/${data.slug}/thumb.webp`]?.default;
      if (!thumb) throw new Error(`games/${data.slug}/thumb.webp is missing. Add a 4:3 image at least 640x480.`);
      const preview = previews[`/games/${data.slug}/preview.webm`] as string | undefined;
      return { ...data, thumb, preview };
    })
    .sort((a, b) => b.dateAdded.localeCompare(a.dateAdded) || a.title.localeCompare(b.title));
}

export function popularOrder(games: Game[]): Game[] {
  const rank = (slug: string) => {
    const i = popular.order.indexOf(slug);
    return i === -1 ? Infinity : i;
  };
  return [...games].sort((a, b) => rank(a.slug) - rank(b.slug));
}

export function categoryOf(slug: string): Category {
  return categories.find((c) => c.slug === slug)!;
}

/** Categories that have at least one live game. */
export function activeCategories(games: Game[]): (Category & { count: number })[] {
  return categories
    .map((c) => ({ ...c, count: games.filter((g) => g.category === c.slug).length }))
    .filter((c) => c.count > 0);
}

export const controlLabel: Record<string, string> = {
  camera: 'Camera',
  mouse: 'Mouse',
  touch: 'Touch',
  keyboard: 'Keyboard',
};

export const agesLabel = (g: Game) => (g.ages.max >= 18 ? `Ages ${g.ages.min}+` : `Ages ${g.ages.min}–${g.ages.max}`);
