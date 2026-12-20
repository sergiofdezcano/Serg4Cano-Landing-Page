import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readFileSync } from 'node:fs';

const readData = (name) => JSON.parse(readFileSync(new URL(`../../src/data/${name}`, import.meta.url), 'utf8'));
const sections = ['#inicio', '#horario', '#video', '#clips', '#sobre-mi', '#setup', '#contacto', 'footer'];

// Lazy images and the deferred visor scripts only run once their section is on screen.
async function visitWholePage(page) {
  await page.evaluate(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += innerHeight) {
      scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
    }
    scrollTo(0, 0);
  });
}

test('se ven todas las secciones de la v3', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveTitle('Serg4Cano · Directos, vídeos y setup');
  for (const id of sections) await expect(page.locator(id).first()).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Serg4Cano');
  await expect(page.locator('#setup .visor .punto')).not.toHaveCount(0);
  await expect(page.locator('#setup .inventory article')).toHaveCount(7);
  // The footer gets a copy of the social links
  await expect(page.locator('footer .networks a')).toHaveCount(6);
});

test('los metadatos ya no hablan de Battlefield 6', async ({ page }) => {
  await page.goto('./');
  const description = await page.locator('meta[name="description"]').getAttribute('content');
  expect(description).not.toMatch(/Battlefield/i);
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://serg4cano.com/');
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /img\/og\.jpg$/);
});

test('redes y directos simultáneos salen de profile.json', async ({ page }) => {
  const profile = readData('profile.json');
  const url = (id) => profile.socials.find((s) => s.id === id).url;
  await page.goto('./');
  const links = page.locator('.mast .networks a');
  const expected = [
    ['Twitch', url('twitch')],
    ['YouTube', url('youtube')],
    ['Kick', url('kick')],
    ['TikTok', url('tiktok')],
    ['Discord', url('discord')],
    ['X (Twitter)', url('x')],
  ];
  await expect(links).toHaveCount(expected.length);
  for (const [i, [name, href]] of expected.entries()) {
    await expect(links.nth(i)).toHaveAccessibleName(name);
    await expect(links.nth(i)).toHaveAttribute('href', href);
  }
  await expect(page.locator('#twitch')).toHaveAttribute('href', url('twitch'));
  await expect(page.locator('#horario .other p')).toContainText('Lunes, miércoles y viernes a las 20:00');
  await expect(page.locator('.simulcast a')).toHaveCount(3);
  await expect(page.locator('.simulcast a').first()).toHaveAttribute('href', `${url('youtube')}/live`);
});

test('el horario muestra el próximo directo o el estado en directo con ?live=1', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('#next')).toHaveText(/^(Hoy|Mañana|El (lunes|miércoles|viernes))$/);
  await expect(page.locator('.time small')).toHaveText(/^CES?T$/);
  await page.goto('./?live=1');
  await expect(page.locator('.time')).toHaveText('En directo');
});

test('el último vídeo y los clips salen de los datos', async ({ page }) => {
  const [latest] = readData('videos.json').videos;
  const clips = readData('clips.json');
  await page.goto('./');
  if (latest) {
    await expect(page.locator('#video .screen')).toHaveAttribute('href', latest.url);
    await expect(page.locator('#video .screen img')).toHaveAttribute('src', new RegExp(`/vi/${latest.id}/`));
  }
  // Trailing hashtags from the feed title are stripped (cleanTitle)
  await expect(page.locator('#video h2')).not.toHaveText(/#[\p{L}\p{N}_]+\s*$/u);
  const reel = page.locator('#clips .reel a');
  await expect(reel).toHaveCount(clips.length);
  for (const [i, clip] of clips.entries()) {
    await expect(reel.nth(i)).toHaveAttribute('href', clip.url);
    await expect(reel.nth(i)).toHaveText(clip.title);
  }
});

for (const width of [320, 390]) {
  test(`sin scroll horizontal a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./');
    await visitWholePage(page);
    await expect(page.locator('#setup .visor .punto')).not.toHaveCount(0);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });
}

for (const [label, viewport] of [
  ['escritorio', { width: 1280, height: 900 }],
  ['móvil', { width: 390, height: 844 }],
]) {
  test(`el visor abre una burbuja y «Ver ficha» lleva a la ficha (${label})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('./');
    const pin = page.locator('#punto-central');
    await pin.scrollIntoViewIfNeeded();
    await pin.click();
    const bubble = page.locator('#detalle-setup');
    await expect(bubble).toBeVisible();
    await expect(pin).toHaveAttribute('aria-expanded', 'true');
    await expect(bubble.locator('strong')).toHaveText(/KTC H27T6/);
    await bubble.getByRole('link', { name: 'Ver ficha' }).click();
    await expect(page).toHaveURL(/#item-principal$/);
    await expect(bubble).toBeHidden();
    const item = page.locator('#item-principal');
    await expect(item).toBeVisible();
    await expect(item).toHaveClass(/destino/);
    await expect(item).toBeFocused();
  });
}

test('la vista «Dentro del PC» carga la imagen y sus marcadores', async ({ page }) => {
  await page.goto('./');
  await page.locator('.vistas button[data-view="pc"]').click();
  await expect(page.locator('.visor')).toHaveAttribute('data-view', 'pc');
  await expect(page.locator('img[data-layer="pc"]')).toBeVisible();
  await expect(page.locator('#punto-cpu')).toBeVisible();
});

test('/privacidad/ responde (Stream Autopilot)', async ({ page }) => {
  await page.goto('./privacidad/');
  await expect(page).toHaveTitle(/Política de privacidad/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/Política de privacidad/);
  await expect(page.locator('main')).toContainText('Stream Autopilot');
  await expect(page.locator('main')).toContainText('YouTube API Services');
  await expect(page.locator('a[href="https://www.youtube.com/t/terms"]')).toHaveCount(1);
  await expect(page.locator('a[href="https://policies.google.com/privacy"]')).toHaveCount(1);
  await expect(page.locator('a[href="https://myaccount.google.com/permissions"]')).toHaveCount(1);
  await expect(page.locator('a[href^="mailto:serg4cano@gmail.com"]')).toHaveCount(1);
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});

test('/directos.ics responde con el calendario semanal', async ({ page, request }) => {
  await page.goto('./');
  const link = page.getByRole('link', { name: 'Añadir al calendario' });
  await expect(link).toHaveAttribute('href', '/directos.ics');
  const res = await request.get(await link.getAttribute('href'));
  expect(res.status()).toBe(200);
  expect(res.headers()['content-type'] ?? '').toMatch(/text\/calendar/);
  const body = await res.text();
  expect(body).toContain('BEGIN:VCALENDAR');
  expect(body).toMatch(/RRULE:FREQ=WEEKLY;BYDAY=/);
});

test('sin errores de consola', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (msg) => {
    if (msg.type() !== 'error') return;
    // A missing YouTube thumbnail is outside our control; our own files are not.
    const source = msg.location().url ?? '';
    if (source && !source.startsWith(new URL(page.url()).origin)) return;
    errors.push(`console: ${msg.text()} ${source}`);
  });
  page.on('requestfailed', (req) => {
    // Lazy images still loading when we navigate away are aborted, not broken
    if (req.url().startsWith('http://localhost') && !/ERR_ABORTED/.test(req.failure()?.errorText ?? '')) {
      errors.push(`requestfailed: ${req.url()}`);
    }
  });
  await page.goto('./');
  await visitWholePage(page);
  await page.locator('.vistas button[data-view="pc"]').click();
  await page.locator('#punto-cpu').click();
  await page.goto('./?live=1');
  expect(errors).toEqual([]);
});

test('todos los recursos internos responden', async ({ page, request }) => {
  await page.goto('./');
  await visitWholePage(page);
  const urls = await page.evaluate(() =>
    [...document.querySelectorAll('img[src], img[data-src], link[href], script[src]')]
      .map((el) => (el.dataset.src ? new URL(el.dataset.src, location.href).href : el.src || el.href))
      .filter((u) => u.startsWith(location.origin)),
  );
  const srcset = await page.locator('img[srcset]').evaluateAll((imgs) =>
    imgs.flatMap((img) => img.srcset.split(',').map((part) => new URL(part.trim().split(' ')[0], location.href).href)),
  );
  for (const url of new Set([...urls, ...srcset])) expect((await request.get(url)).status(), url).toBe(200);
});

for (const width of [1280, 390]) {
  test(`sin infracciones de accesibilidad WCAG A/AA a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('./');
    await visitWholePage(page);
    await expect(page.locator('#setup .visor .punto')).not.toHaveCount(0);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });
}
