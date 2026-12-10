import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { SERVICE_KEYS, PLATFORM_KEYS } from './data/taxonomy';

const localized = z.object({ en: z.string().min(1), es: z.string().min(1) });
const text = z.union([z.string(), localized]);

const projects = defineCollection({
  loader: glob({ pattern: ['**/*.md', '!_*.md'], base: './src/content/projects' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    /** Series or franchise part of the title (e.g. "Canciones del Zoo"), at its start or end. The project page
     *  shows it as a smaller line above the rest of the title; everywhere else the full title is used. */
    series: z.string().optional(),
    client: z.string(),
    /** Client's website; turns the client name in the fact sheet into a link. */
    clientUrl: z.url().optional(),
    // Agency that brought us the project (fact sheet, under the client). Link only a page that works.
    agency: z.object({ name: z.string(), url: z.url().optional() }).optional(),
    // Production company that hired us or produced the piece (shown under the agency in the fact sheet).
    producer: z.object({ name: z.string(), url: z.url().optional() }).optional(),
    /** Year used for sorting and the era filter (last year for multi-year projects). */
    year: z.number().int().min(2010).max(2100),
    /** Optional label for multi-year projects, e.g. "2013–2022". */
    years: z.string().optional(),
    services: z.array(z.enum(SERVICE_KEYS)).min(1),
    platforms: z.array(z.enum(PLATFORM_KEYS)).default([]),
    genre: localized.optional(),
    /** Position in the "Featured" order; projects without it follow, newest first. */
    featured: z.number().int().positive().optional(),
    /** Kept in the repo but not published (no page, not in the wall). */
    hidden: z.boolean().default(false),
    /** Square key art, relative to the Markdown file (../../assets/projects/<slug>/...). */
    cover: image(),
    summary: localized,
    description: localized,
    role: localized.optional(),
    /** Extra rows for the project's fact sheet (e.g. Canales, Formato, Público), shown before "Nuestro rol". */
    facts: z.array(z.object({ label: localized, value: text, url: z.url().optional() })).default([]),
    /** Highlighted videos (new media layout): shown big, one under the other, each with a title and a short text. */
    highlights: z.array(z.object({ id: z.string(), title: localized.optional(), text: localized.optional() })).default([]),
    // Title over the smaller videos under the featured ones (e.g. "Promocionales").
    moreVideosTitle: localized.optional(),
    videos: z.array(z.string()).default([]),
    /** Landscape image behind the title (and under the heroVideo while it loads); defaults to a landscape gallery image or the cover. */
    heroImage: image().optional(),
    /** Square image for the phone hero (e.g. the center of the header art); defaults to the cover. */
    heroMobile: image().optional(),
    /** Muted YouTube loop behind the project title (start / end in seconds). */
    heroVideo: z.object({ id: z.string(), start: z.number().default(0), end: z.number().optional() }).optional(),
    /** Key figures shown in a band under the title, e.g. { value: "12", label: { en: "music videos", es: "videoclips" } }. */
    stats: z.array(z.object({ value: z.string(), label: localized })).default([]),
    /** Heading over `entries` (default: "Temporadas y campañas"). */
    entriesTitle: localized.optional(),
    // "years": clips grouped by year (newest first), year as the separator, no most-viewed block and no views.
    entriesLayout: z.enum(['views', 'years']).default('views'),
    // false: the clips after the top three are not grouped by year (one grid, three per row; the year is under each clip).
    entriesByYear: z.boolean().default(true),
    /** Optional series inside `entries` (shown as tabs); each entry names its series in `group`. */
    entryGroups: z.array(z.object({ key: z.string(), title: localized })).default([]),
    entries: z
      .array(z.object({
        title: text, year: z.string(), videos: z.array(z.string()).default([]), note: text.optional(),
        group: z.string().optional(),
        /** YouTube views, shown under the clip (checked by hand; leave out when unknown). */
        views: z.number().optional(),
      }))
      .default([]),
    /** "Behind the scenes" blocks; a block without image shows a placeholder. */
    process: z.array(z.object({ title: localized, text: localized.optional(), image: image().optional(), video: z.string().optional() })).default([]),
    /** Credits as role → names. Use instead of `credits`; `creditsPending` marks them as provisional. */
    /** `group` (e.g. "Game Ever" / "El Reino Infantil") starts a sub-block of credits under its own heading. */
    creditList: z.array(z.object({ group: text.optional(), role: localized, names: z.string() })).default([]),
    creditsPending: z.boolean().default(false),
    /** Store links become logo buttons (src/components/StoreButton.astro). `webGame: true` marks a game played in the browser on any site. */
    links: z.array(z.object({ label: z.string(), url: z.url(), webGame: z.boolean().default(false) })).default([]),
    /** Press coverage: articles, reviews, interviews, awards. Shown as "En la prensa". */
    /** With `video` (a YouTube id: TV news, streams, interviews) the item shows as a playable card; without it, as a link. */
    press: z.array(z.object({ outlet: z.string(), title: z.string(), year: z.string().optional(), url: z.url().optional(), video: z.string().optional(),
      /** Review score shown big on the card, e.g. "7/10" or "4/5". */
      score: z.string().optional(), author: z.string().optional() })
      .refine((p) => p.url || p.video, { message: 'press items need a url or a video' })).default([]),
    gallery: z.array(image()).default([]),
    credits: z.string().optional(),
    /** Old WordPress slugs (/portfolio/<slug>/) that redirect to this project. */
    legacySlugs: z.array(z.string()).default([]),
  }),
});

// Privacy policies and terms of use of our games (src/content/legal/<slug>.md), served at /portfolio-items/<slug>/,
// the same addresses as on the old site, because the app stores link to them. English only, like the originals.
const legal = defineCollection({
  loader: glob({ pattern: ['**/*.md', '!_*.md'], base: './src/content/legal' }),
  schema: z.object({
    title: z.string(),
    /** The game or app it covers ("Game Ever" for the studio-wide policy). */
    product: z.string(),
    /** As written in the document, e.g. "November 1, 2019". */
    effective: z.string().optional(),
    /** What the date is called in the document ("Effective date" or "Last updated"). */
    dateLabel: z.string().default('Effective date'),
    /** The text comes in English and Spanish (<h2 class="lang" id="english|espanol">): links to jump between them. */
    languages: z.boolean().default(false),
  }),
});

export const collections = { projects, legal };
