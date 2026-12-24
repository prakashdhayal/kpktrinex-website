/**
 * What the tests check against, read from the built site (dist/) and from the site's own data file - never typed in
 * here. A new page is covered as soon as it is built; a changed phone number is checked as soon as company.ts has it.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { COMPANY, CONTACT } from '../../src/data/company';

export const DIST = fileURLToPath(new URL('../../dist/', import.meta.url));

if (!fs.existsSync(path.join(DIST, 'index.html'))) {
  throw new Error('dist/ has no built site - run `npm test` (it builds first) or `npm run build` before `npm run test:ci`.');
}

/** The site's live address and how to reach the company, as the data file says. */
export const FACTS = {
  site: new URL(COMPANY.site).origin,
  phoneHref: CONTACT.phoneHref,
  whatsappDigits: new URL(CONTACT.whatsapp).pathname.slice(1),
  email: CONTACT.email,
};

export interface BuiltPage {
  /** The address it is served at: '/', '/about/', '/404.html'. */
  path: string;
  html: string;
  /** Kept out of search results (robots noindex). */
  noindex: boolean;
  /** The 404 page, served for any address that has no page. */
  notFound: boolean;
}

function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
}

const htmlFiles = walk(DIST).filter((f) => f.endsWith('.html')).sort();

function urlPathOf(file: string) {
  const rel = path.relative(DIST, file).split(path.sep).join('/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  return `/${rel}`;
}

/** Every page the build produced, read from dist/. */
export const PAGES: BuiltPage[] = htmlFiles.map((file) => {
  const html = fs.readFileSync(file, 'utf8');
  const p = urlPathOf(file);
  return {
    path: p,
    html,
    noindex: /<meta name="robots" content="[^"]*noindex/i.test(html),
    notFound: p === '/404.html',
  };
});

/** Pages that should be in search results: everything but the 404 page and pages marked noindex. */
export const INDEXABLE = PAGES.filter((p) => !p.notFound && !p.noindex);

const locs = (xml: string) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());

/** The sitemap index the build wrote (sitemap-index.xml) and the sitemaps it names. */
export function sitemap() {
  const indexFile = path.join(DIST, 'sitemap-index.xml');
  const index = fs.existsSync(indexFile) ? fs.readFileSync(indexFile, 'utf8') : '';
  const maps = locs(index);
  const urls = maps.flatMap((loc) => {
    const file = path.join(DIST, new URL(loc).pathname);
    return fs.existsSync(file) ? locs(fs.readFileSync(file, 'utf8')) : [];
  });
  return { exists: index !== '', maps, urls };
}

export function readDist(rel: string) {
  const file = path.join(DIST, rel);
  return fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : null;
}

/**
 * Requests to other sites: 'forbidden' where the site promises to contact no other company (README, privacy policy:
 * no third-party scripts, fonts, analytics or cookies) - any such request fails the test.
 */
export const THIRD_PARTY: 'forbidden' | 'stubbed' = 'forbidden';
