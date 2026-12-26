# CLAUDE.md - kpktrinex-website

The website of **KPK Trinex Technologies**, the company behind KPK Schools and KPK Solars: https://kpktrinextechnologies.in. Plain
static pages built with Astro and published by GitHub Pages from `main` (`.github/workflows/deploy.yml`). Read the
workspace rules in `..\CLAUDE.md` too; the README has the domain and DNS.

## Run, build, test

```bash
npm ci
npm run dev        # http://localhost:4321, changes show as you save
npm run build      # the site in dist/
npm run preview    # serve dist/
npm test           # build, then the Playwright tests against the built site (chromium, port 4331)
npm run test:ci    # the tests only, against the dist/ already built (what the deploy runs)
```

First time on a machine: `npx playwright install chromium`. A failed run leaves `playwright-report/` (open with
`npx playwright show-report`) and `test-results/` (screenshots, traces) - both ignored by git.

## The tests (`tests/`)

They read the page list from **dist/** (every `.html` the build wrote) and the sitemap from `dist/sitemap-index.xml`,
so a new page or product is covered without touching the tests. Contact details come from `src/data/company.ts`.

- `pages.spec.ts` - per page: answers 200; `lang`, one `<h1>`, a title, a meta description, a canonical on
  kpktrinextechnologies.in (the 404 page: noindex instead); every `<img>` has alt and loads (lazy ones scrolled into
  view), every `src`/`srcset` file answers 200; every link within the site answers 200 and its `#anchor` exists;
  new-tab links have `rel="noopener"`; `tel:` = +91 + 10 digits, `wa.me` = 91 + 10 digits, `mailto:` valid, all equal
  to company.ts. Titles unique across pages.
- `sitemap.spec.ts` - robots.txt names the sitemap; every sitemap address is a built, indexable page and every
  indexable page is in the sitemap.
- `layout.spec.ts` - every page at 375 / 768 / 1366 px: no sideways scroll, nothing past the right edge.
- `behaviour.spec.ts` - the phone menu (opens, Escape / tap outside / a link close it), the laptop menu, the skip
  link, the 404 page, every product / project file reaching its page, the lists, the sitemap and llms.txt, the footer's
  registered name, address and Udyam number on every page, KPK Solars' demo and sign-in links, every share card's file.
- `support/test.ts` watches every page a test opens: a console error, a script error or a file of the site answering
  4xx/5xx fails the test. **Any request to another site fails too** - the site promises no third-party scripts, fonts,
  analytics or cookies (`THIRD_PARTY = 'forbidden'` in `support/site.ts`).

A failing test means something broke: find the cause. Never loosen or skip a check to get green; if a check finds a
real defect in what the site says, ask the user before changing the words.

## Where things are

| What | Where |
|---|---|
| Company name, Udyam number, address, phone, email, WhatsApp, menu | `src/data/company.ts` - name and number word for word as on the Udyam certificate |
| A product (its page, the lists, the sitemap, llms.txt) | `src/content/products/<name>.md`, screenshots in `src/assets/products/<name>/`; `linkKind: signin` when its address is only a sign-in page (KPK Solars), then a demo is asked for on WhatsApp |
| A client project (Work) | `src/content/projects/<name>.md` - see `src/content/projects/HOW-TO-ADD-A-PROJECT.txt` |
| Pages | `src/pages/` (home, products, work, about, contact, privacy-policy, terms, 404, llms.txt) |
| Every page's head, header, footer, phone menu | `src/layouts/Base.astro` |
| Look | `src/styles/global.css`; fonts served from `public/fonts` |

## Rules

- Only what is true today: no invented clients, testimonials, numbers or certifications; no prices. A client's work is
  shown only with the client's agreement.
- Screenshots of a product show its demo company only, and never a phone number.
- The legal name and Udyam number stay exactly as registered - Meta and Google compare them. The address is the town,
  district, state and PIN only: the house and village are left out on purpose, never put them back.
- No third-party scripts, fonts, analytics or cookies (the privacy policy says so; the tests enforce it).
- `main` is the live site. Work on `feature/<kebab>` or `fix/<kebab>` and open a PR into `main`; never push to `main`.
  Commit, push or open a PR only when the user asks. `gh` is not installed - give the compare link
  `https://github.com/prakashdhayal/kpktrinex-website/compare/main...<branch>?expand=1`.
- Check a change live at 375 / 768 / 1366 px with screenshots that are looked at, and **run `npm test` before a PR**.
  The deploy runs the tests too: a pull request into main runs build + tests, and a push to main publishes only when
  they pass (the report is attached to the failed run).
- Scratch files go in the session scratchpad, never in the repo.
