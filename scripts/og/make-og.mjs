// Renders the home share images (1200×630, one per language) from scripts/og/template.html with headless Edge or
// Chrome, into public/og/game-ever-<lang>.jpg. Run `node scripts/og/make-og.mjs` after changing the template.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
const out = resolve(here, '../../public/og');
mkdirSync(out, { recursive: true });
const browser = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find(existsSync);
if (!browser) throw new Error('No Edge or Chrome found to render the share images.');

for (const lang of ['es', 'en']) {
  const png = join(out, `tmp-${lang}.png`);
  const page = `${pathToFileURL(join(here, 'template.html')).href}?lang=${lang}`;
  // Own profile folder, so it does not hand the job to a browser that is already open.
  const profile = mkdtempSync(join(tmpdir(), 'og-'));
  // Edge sometimes exits before writing the file on a second run: try a few times.
  for (let i = 0; i < 4 && !existsSync(png); i++) {
    try {
      execFileSync(browser, ['--headless=new', `--user-data-dir=${profile}-${i}`, '--no-first-run', '--disable-gpu', '--hide-scrollbars',
        '--force-device-scale-factor=1', '--window-size=1200,630', '--virtual-time-budget=8000', `--screenshot=${png}`, page], { stdio: 'ignore' });
    } catch { /* retried below */ }
    if (!existsSync(png)) await new Promise((r) => setTimeout(r, 1500));
  }
  await sharp(png).resize(1200, 630).jpeg({ quality: 88, mozjpeg: true }).toFile(join(out, `game-ever-${lang}.jpg`));
  rmSync(png);
  try { rmSync(profile, { recursive: true, force: true }); } catch { /* the browser may still hold it; it is in the temp folder */ }
  console.log(`public/og/game-ever-${lang}.jpg`);
}
