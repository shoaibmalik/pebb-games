/** name → url for every file matching a Vite glob, keyed by file name without extension */
export function byName(glob: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(glob).map(([p, u]) => [p.split('/').pop()!.replace(/\.\w+$/, ''), u]));
}
