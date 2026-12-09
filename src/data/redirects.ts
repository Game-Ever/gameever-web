// Old WordPress addresses and where they go now. Used by src/pages/[htaccess].ts (the GreenGeeks hosting, Apache /
// LiteSpeed) and src/pages/[redirects].ts (`_redirects`, for hosts like Cloudflare Pages).
import { getCollection } from 'astro:content';

export type Redirect = { from: string; to: string; status: 301 | 302 };

export async function getRedirects(): Promise<Redirect[]> {
  const list: Redirect[] = [
    { from: '/', to: '/en/', status: 302 },
    { from: '/portfolio/', to: '/en/work/', status: 301 },
    { from: '/about-us/', to: '/en/#about', status: 301 },
    { from: '/contact/', to: '/en/#contact', status: 301 },
    { from: '/contacto/', to: '/es/#contact', status: 301 },
  ];
  for (const p of await getCollection('projects')) {
    const to = p.data.hidden ? '/en/work/' : `/en/work/${p.id}/`;
    for (const old of p.data.legacySlugs) list.push({ from: `/portfolio/${old}/`, to, status: 301 });
  }
  return list;
}
