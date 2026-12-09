// Generates a Cloudflare Pages / Netlify `_redirects` file so every old WordPress URL keeps working on those hosts.
// The live site (GreenGeeks) uses `.htaccess` instead: src/pages/[htaccess].ts, from the same list.
// (Files starting with "_" are ignored by Astro's router, hence the dynamic route.)
import type { APIRoute } from 'astro';
import { getRedirects } from '../data/redirects';

export function getStaticPaths() {
  return [{ params: { redirects: '_redirects' } }];
}

export const GET: APIRoute = async () => {
  const lines: string[] = [];
  for (const r of await getRedirects()) {
    lines.push(`${r.from} ${r.to} ${r.status}`);
    if (r.from !== '/' && r.from.endsWith('/')) lines.push(`${r.from.slice(0, -1)} ${r.to} ${r.status}`);
  }
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain' } });
};
