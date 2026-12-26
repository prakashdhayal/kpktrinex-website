/** What the site does beyond showing pages: the phone menu, the 404 page, llms.txt and the products from the content files. */
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { ADDRESS, COMPANY, CONTACT, NAV } from '../src/data/company';
import { FACTS, PAGES, readDist, sitemap } from './support/site';
import { expect, fetchOnce, open, test } from './support/test';

test.describe('the phone menu (375px)', () => {
  test.use({ viewport: { width: 375, height: 740 } });

  test('opens with every page and the phone number, closes on Escape, a tap outside and a link', async ({ page }) => {
    await open(page, '/about/');
    const menu = page.locator('details.menu');
    const summary = menu.locator('summary');
    await expect(page.getByRole('navigation', { name: 'Main' }), 'the wide menu is hidden on a phone').toBeHidden();
    await expect(summary).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Contact' })).toBeHidden();

    await summary.click();
    await expect(menu).toHaveAttribute('open', '');
    const panel = page.getByRole('navigation', { name: 'Menu' });
    await expect(panel.getByRole('link', { name: 'Home' })).toBeVisible();
    for (const item of NAV) await expect(panel.getByRole('link', { name: item.label, exact: true })).toBeVisible();
    await expect(panel.locator('a.menu-call')).toBeVisible();
    await expect(panel.locator('a.menu-call')).toHaveAttribute('href', FACTS.phoneHref);
    await expect(panel.getByRole('link', { name: 'About' }), 'the page open is marked').toHaveAttribute('aria-current', 'page');

    await page.keyboard.press('Escape');
    await expect(menu).not.toHaveAttribute('open');
    await expect(summary).toBeFocused();

    await summary.click();
    await page.mouse.click(30, 680); // below and beside the open panel
    await expect(menu, 'a tap outside closes it').not.toHaveAttribute('open');

    await summary.click();
    await panel.getByRole('link', { name: 'Contact', exact: true }).click();
    await expect(page).toHaveURL(/\/contact\/$/);
    await expect(page.locator('details.menu')).not.toHaveAttribute('open');
  });
});

test('on a laptop the menu is the header\'s links, the page open marked', async ({ page }) => {
  await open(page, '/products/kpk-schools/');
  await expect(page.locator('details.menu summary')).toBeHidden();
  const main = page.getByRole('navigation', { name: 'Main' });
  for (const item of NAV) await expect(main.getByRole('link', { name: item.label, exact: true })).toBeVisible();
  await expect(main.getByRole('link', { name: 'Products', exact: true })).toHaveAttribute('aria-current', 'page');
});

test('the skip link is the first thing a keyboard reaches and goes to the content', async ({ page }) => {
  await open(page, '/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to the content' });
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport();
  await expect(page.locator('main#main')).toHaveCount(1);
});

test('an address with no page answers 404 with the site\'s own 404 page', async ({ page, watch }) => {
  watch.allowMissing('/no-such-page/');
  const response = await page.goto('/no-such-page/');
  expect(response?.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText("This page isn't here");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await expect(page.getByRole('link', { name: 'Go to the home page' })).toHaveAttribute('href', '/');
});

test('every product and project file has its page, on the home page, the lists, the sitemap and llms.txt', async ({ page, request }) => {
  const ids = (dir: string) => {
    const folder = fileURLToPath(new URL(`../src/content/${dir}/`, import.meta.url));
    return fs.readdirSync(folder).filter((f) => f.endsWith('.md')).map((f) => f.slice(0, -3));
  };
  const listed = new Set(sitemap().urls);
  const llms = (await fetchOnce(request, '/llms.txt'));
  expect(llms.status).toBe(200);
  expect(llms.type).toMatch(/^text\/plain/);
  expect(llms.body).toContain(COMPANY.udyam);

  for (const [dir, base] of [['products', '/products/'], ['projects', '/work/']] as const) {
    for (const id of ids(dir)) {
      const path = `${base}${id}/`;
      expect(readDist(`${path}index.html`), `${path} is built`).not.toBeNull();
      expect(listed.has(`${FACTS.site}${path}`), `${path} is in the sitemap`).toBe(true);
      expect(llms.body, `${path} is in llms.txt`).toContain(`${FACTS.site}${path}`);
      await open(page, base);
      await expect(page.locator(`main a[href="${path}"]`).first(), `${base} links to ${path}`).toBeVisible();
      if (dir === 'products') {
        await open(page, '/');
        await expect(page.locator(`main a[href="${path}"]`).first(), `the home page links to ${path}`).toBeVisible();
      }
    }
  }
});

test('KPK Solars: its website is one tap away, a demo is asked for on WhatsApp, and search engines get its website', async ({ page }) => {
  await open(page, '/products/kpk-solars/');
  const hero = page.locator('main .hero');
  const demo = await hero.getByRole('link', { name: 'Ask for a demo' }).getAttribute('href');
  expect(demo).toContain(`${CONTACT.whatsapp}?text=`);
  expect(decodeURIComponent(demo!), 'the message names the product').toContain('KPK Solars');
  await expect(hero.getByRole('link', { name: /^Visit KPK Solars/ })).toHaveAttribute('href', 'https://solars.kpktrinextechnologies.in/');
  const data = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((t) => JSON.parse(t));
  expect(data.find((d) => d['@type'] === 'SoftwareApplication')?.url).toBe('https://solars.kpktrinextechnologies.in/');
});

test('every page\'s share card is a file of the site', async () => {
  for (const built of PAGES) {
    const image = built.html.match(/<meta property="og:image" content="([^"]+)"/)?.[1];
    expect(image, `${built.path} names a share card`).toBeTruthy();
    expect(readDist(new URL(image!).pathname), `${built.path}: ${image}`).not.toBeNull();
  }
});

test('the footer carries the registered name, address and Udyam number on every page', async ({ page }) => {
  for (const built of PAGES) {
    await open(page, built.path);
    const footer = page.locator('footer');
    await expect(footer).toContainText(COMPANY.name);
    for (const line of ADDRESS.lines) await expect(footer).toContainText(line);
    await expect(footer).toContainText(`Udyam Registration No. ${COMPANY.udyam}`);
  }
});
