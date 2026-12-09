// Local admin panel (dev only): `npm run dev` adds /admin/, where projects are picked for the home's
// "Trabajo seleccionado" and shown or hidden on the site. Each change is written straight into the project's
// Markdown file (`featured` / `hidden`), so publishing works as always. Nothing of this exists in `npm run build`.
import { readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const PROJECTS = fileURLToPath(new URL('../content/projects/', import.meta.url));
const SLUG = /^[a-z0-9][a-z0-9-]*$/;
const fileOf = (slug) => {
  if (!SLUG.test(slug)) throw new Error(`Bad slug: ${slug}`);
  const file = PROJECTS + slug + '.md';
  if (!existsSync(file)) throw new Error(`No project: ${slug}`);
  return file;
};

// Changes one top-level `key: value` line of the frontmatter only. value === undefined removes the line.
// A new line goes before `cover:` (and the comments right above it), where `featured` already sits in most files.
function setKey(md, key, value) {
  const nl = md.includes('\r\n') ? '\r\n' : '\n';
  const m = md.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!m) throw new Error('No frontmatter');
  const lines = m[1].split(/\r?\n/);
  const at = lines.findIndex((l) => l.startsWith(key + ':'));
  if (value === undefined) { if (at >= 0) lines.splice(at, 1); }
  else if (at >= 0) lines[at] = `${key}: ${value}`;
  else {
    let i = lines.findIndex((l) => l.startsWith('cover:'));
    if (i < 0) i = lines.findIndex((l) => l.startsWith('year:')) + 1;
    else while (i > 0 && lines[i - 1].startsWith('#')) i--;
    lines.splice(i, 0, `${key}: ${value}`);
  }
  return md.replace(m[0], `---${nl}${lines.join(nl)}${nl}---`);
}

async function update(slug, key, value) {
  const file = fileOf(slug);
  const md = await readFile(file, 'utf8');
  const next = setKey(md, key, value);
  if (next !== md) await writeFile(file, next);
}

// Saves run one after another, so two requests never read and write the same file at once.
let queue = Promise.resolve();
const inTurn = (job) => (queue = queue.then(job, job));

async function readBody(req) {
  let body = '';
  for await (const chunk of req) body += chunk;
  return JSON.parse(body || '{}');
}

export default function adminPanel() {
  return {
    name: 'game-ever-admin',
    hooks: {
      'astro:config:setup': ({ command, injectRoute, updateConfig }) => {
        if (command !== 'dev') return;
        injectRoute({ pattern: '/admin', entrypoint: new URL('./Admin.astro', import.meta.url) });
        updateConfig({
          vite: {
            plugins: [{
              name: 'game-ever-admin-save',
              configureServer(server) {
                server.middlewares.use('/__admin/save', async (req, res) => {
                  try {
                    if (req.method !== 'POST') throw new Error('POST only');
                    const body = await readBody(req);
                    await inTurn(() => apply(body));
                    res.setHeader('Content-Type', 'application/json');
                    res.end('{"ok":true}');
                  } catch (e) {
                    res.statusCode = 400;
                    res.end(JSON.stringify({ ok: false, error: String(e.message ?? e) }));
                  }
                });
              },
            }],
          },
        });
      },
    },
  };
}

async function apply(body) {
  // { slug, hidden: boolean }: show or hide a project everywhere.
  if (typeof body.hidden === 'boolean') await update(body.slug, 'hidden', body.hidden ? 'true' : undefined);
  // { order: [slugs], all: [slugs] }: the home selection in order (featured 1..n); every other project loses
  // `featured`. All files are written at once (each file once), so the dev server's reload sees them together.
  if (Array.isArray(body.order)) {
    await Promise.all((body.all ?? []).map((slug) => {
      const n = body.order.indexOf(slug);
      return update(slug, 'featured', n >= 0 ? String(n + 1) : undefined);
    }));
  }
}
