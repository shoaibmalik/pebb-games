import { getCollection, type CollectionEntry } from 'astro:content';
import type { ImageMetadata } from 'astro';
import categories from '../data/categories.json';

/** standalone: games/<slug>/game.html, one self-contained file served as supplied (see scripts/static-games.mjs).
    Otherwise the game is built from games/<slug>/index.html and uses the shared code (shell or kit). */
/** thumb: games/<slug>/thumb.webp, a 4:3 screenshot (960x720); without one the box shows its drawn label */
export type Game = CollectionEntry<'games'>['data'] & { standalone: boolean; camera: boolean; thumb?: ImageMetadata };
export type Shelf = (typeof categories)[number];

const thumbs = import.meta.glob<{ default: ImageMetadata }>('/games/*/thumb.webp', { eager: true });
const standalone = new Set(Object.keys(import.meta.glob('/games/*/game.html')).map((p) => p.split('/')[2]));

/** Every game with status "live", in shelf order (their numbers on the boxes). */
export async function getLiveGames(): Promise<Game[]> {
  const entries = await getCollection('games', ({ data }) => data.status === 'live');
  const games = entries
    .map(({ data }) => ({ ...data, standalone: standalone.has(data.slug), camera: data.controls.includes('camera'), thumb: thumbs[`/games/${data.slug}/thumb.webp`]?.default }))
    .sort((a, b) => a.no - b.no);
  const seen = new Map<number, string>();
  for (const g of games) {
    if (seen.has(g.no)) throw new Error(`games/${g.slug}/game.json: "no" ${g.no} is already used by ${seen.get(g.no)}. Give it the next free number.`);
    seen.set(g.no, g.slug);
  }
  return games;
}

export const shelfOf = (slug: string): Shelf => categories.find((c) => c.slug === slug)!;
/** Shelves that have at least one live game, in order. */
export const activeShelves = (games: Game[]) =>
  categories.map((c) => ({ ...c, count: games.filter((g) => g.category === c.slug).length })).filter((c) => c.count > 0);

export const boxNo = (g: Game) => `No. ${String(g.no).padStart(2, '0')}`;
export const device = (g: Game) => (g.camera ? (g.phone ? 'Camera or touch' : 'Camera') : g.phone ? 'Phone + desktop' : 'Desktop only');
/** a 12+ page may carry an ad; a page with games for little ones never does */
export const forOlder = (g: Game) => g.ages.min >= 12;
