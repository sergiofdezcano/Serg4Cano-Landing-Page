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
  await expect(page).toHaveTitle('Directos, vídeos y setup de Serg4Cano');
  for (const id of sections) await expect(page.locator(id).first()).toBeVisible();
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Serg4Cano');
  await expect(page.locator('#setup .visor .punto')).not.toHaveCount(0);
  await expect(page.locator('#setup .inventory details')).toHaveCount(7);
  await expect(page.locator('.inventory a[id^="item-"]')).toHaveCount(30);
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
  await expect(page.locator('#horario .other p')).toContainText('Lunes, miércoles y viernes');
  expect((await page.locator('#horario').innerText()).match(/20:00/g)).toHaveLength(1);
  await expect(page.locator('.simulcast a')).toHaveCount(3);
  await expect(page.locator('.simulcast a').first()).toHaveAttribute('href', `${url('youtube')}/live`);
});

test('el horario muestra el próximo directo o el estado en directo con ?live=1', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('.time')).toHaveText(/^((Hoy|Mañana|El (lunes|miércoles|viernes)|Vuelvo el \d+ de [a-z]+) 20:00 CES?T|En directo)$/);
  await page.goto('./?live=1');
  await expect(page.locator('.time')).toHaveText('En directo');
});

// Reloj fijado: el estado depende de la hora de Madrid, no de la del navegador ni la del servidor.
// 2026-11-09 es lunes (CET, UTC+1); 2026-03-29 es el cambio a CEST, así que el lunes 30 es UTC+2.
for (const [label, instant, expected] of [
  ['lunes 19:59 CET: hoy', '2026-11-09T18:59:00Z', 'Hoy 20:00 CET'],
  ['lunes 20:01 CET: en directo', '2026-11-09T19:01:00Z', 'En directo'],
  ['lunes 22:59 CET: sigue en directo', '2026-11-09T21:59:00Z', 'En directo'],
  ['lunes 23:01 CET: el miércoles', '2026-11-09T22:01:00Z', 'El miércoles 20:00 CET'],
  ['martes 20:01 CET: mañana', '2026-11-10T19:01:00Z', 'Mañana 20:00 CET'],
  ['vacaciones, día anterior: sin cambios', '2026-12-21T17:00:00Z', 'Hoy 20:00 CET'],
  ['vacaciones, lunes 20:01: no dice en directo', '2026-12-28T19:01:00Z', 'Vuelvo el 15 de enero 20:00 CET'],
  ['vacaciones, la víspera de volver', '2027-01-14T22:59:00Z', 'Vuelvo el 15 de enero 20:00 CET'],
  ['día de la vuelta: hoy', '2027-01-15T10:00:00Z', 'Hoy 20:00 CET'],
  ['día de la vuelta, 20:01: en directo', '2027-01-15T19:01:00Z', 'En directo'],
  ['tras la vuelta: el lunes', '2027-01-16T10:00:00Z', 'El lunes 20:00 CET'],
  ['lunes tras el cambio de hora, 19:30 CEST: hoy', '2026-03-30T17:30:00Z', 'Hoy 20:00 CEST'],
  ['lunes tras el cambio de hora, 20:01 CEST: en directo', '2026-03-30T18:01:00Z', 'En directo'],
  ['lunes tras el cambio de hora, 23:01 CEST: el miércoles', '2026-03-30T21:01:00Z', 'El miércoles 20:00 CEST'],
]) {
  test(`horario con reloj fijado: ${label}`, async ({ browser }) => {
    // A visitor outside Spain must see the same state
    const context = await browser.newContext({ timezoneId: 'America/Mexico_City' });
    const page = await context.newPage();
    await page.clock.setFixedTime(new Date(instant));
    await page.goto('./');
    await expect(page.locator('.time')).toHaveText(expected);
    await expect(page.locator('#pause')).toBeVisible({ visible: expected.startsWith('Vuelvo') });
    await expect(page.locator('#twitch')).toHaveText('Ver en Twitch');
    await context.close();
  });
}

test('el estado en directo vuelve al próximo directo cuando acaba el bloque', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-09T21:58:00Z') }); // lunes 22:58 Madrid
  await page.goto('./');
  await expect(page.locator('.time')).toHaveText('En directo');
  await page.clock.runFor(3 * 60 * 1000); // 23:01, the page re-checks every minute
  await expect(page.locator('.time')).toHaveText('El miércoles 20:00 CET');
  await expect(page.locator('#next')).toHaveText('El miércoles');
});

test('el último vídeo y los clips salen de los datos', async ({ page }) => {
  // Same fallback as index.astro when the feed comes back empty
  const fallback = { id: 'R9jcThj1hZU', url: 'https://www.youtube.com/watch?v=R9jcThj1hZU' };
  const latest = readData('videos.json').videos[0] ?? fallback;
  const clips = readData('clips.json');
  await page.goto('./');
  await expect(page.locator('#video .screen')).toHaveAttribute('href', latest.url);
  await expect(page.locator('#video a')).toHaveCount(1);
  await expect(page.locator('#video a h2')).toBeVisible();
  await expect(page.locator('#video .screen img')).toHaveAttribute(
    'src',
    `https://i.ytimg.com/vi/${latest.id}/maxresdefault.jpg`,
  );
  // Trailing hashtags from the feed title are stripped (cleanTitle)
  await expect(page.locator('#video h2')).not.toHaveText(/#[\p{L}\p{N}_]+\s*$/u);
  const reel = page.locator('#clips .reel a');
  await expect(reel).toHaveCount(clips.length);
  for (const [i, clip] of clips.entries()) {
    await expect(reel.nth(i)).toHaveAttribute('href', clip.url);
    await expect(reel.nth(i)).toHaveText(clip.title);
  }
});

for (const width of [360, 412, 1440]) {
  test(`carga estable con red lenta a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const client = await page.context().newCDPSession(page);
    await client.send('Network.enable');
    await client.send('Network.emulateNetworkConditions', {
      offline: false, latency: 180, downloadThroughput: 200000, uploadThroughput: 75000,
    });
    await page.addInitScript(() => {
      window.shifts = [];
      new PerformanceObserver(list => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) window.shifts.push(entry.value);
        }
      }).observe({ type: 'layout-shift', buffered: true });
    });
    await page.goto('./');
    const cls = await page.evaluate(async () => {
      await document.fonts.ready;
      await document.querySelector('.bill img').decode();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      return window.shifts.reduce((sum, shift) => sum + shift, 0);
    });
    console.log(`CLS ${width}: ${cls}`);
    expect(cls).toBeLessThan(0.02);
  });
}

for (const width of [320, 390]) {
  test(`sin scroll horizontal a ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto('./');
    await page.evaluate(() => document.querySelectorAll('.inventory details').forEach((d) => { d.open = true; }));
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
  test(`visor, enlace directo y fila completa (${label})`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto('./');
    const pin = page.locator('#punto-central');
    await pin.scrollIntoViewIfNeeded();
    await pin.click();
    const bubble = page.locator('#detalle-setup');
    await expect(bubble).toBeVisible();
    await expect(pin).toHaveAttribute('aria-expanded', 'true');
    await expect(bubble.locator('strong')).toHaveText(/KTC H27T6/);
    await page.keyboard.press('Escape');
    await expect(bubble).toBeHidden();
    await expect(pin).toBeFocused();
    await page.goto('./#item-principal');
    const item = page.locator('#item-principal');
    await expect(item).toBeVisible();
    await expect(item).toBeFocused();
    await item.click({ position: { x: 2, y: 2 } });
    await expect(bubble).toBeVisible();
    await expect(pin).toHaveAttribute('aria-expanded', 'true');
    await bubble.getByRole('button', { name: 'Cerrar detalle' }).click();
    await expect(item).toBeFocused();
  });
}

test('la vista «Dentro del PC» carga la imagen y sus marcadores', async ({ page }) => {
  await page.goto('./');
  await page.locator('.vistas button[data-view="pc"]').click();
  await expect(page.locator('.visor')).toHaveAttribute('data-view', 'pc');
  await expect(page.locator('img[data-layer="pc"]')).toBeVisible();
  await expect(page.locator('#punto-cpu')).toBeVisible();
  await expect(page).toHaveURL(/#setup-pc$/);
  await page.reload();
  await expect(page.locator('#punto-cpu')).toBeVisible();
  await page.locator('.vistas button[data-view="puesto"]').click();
  await expect(page).toHaveURL(/#setup$/);
  await expect(page.locator('#punto-central')).toBeVisible();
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
  await expect(link).toHaveAttribute('download', 'serg4cano-directos.ics');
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
    await page.evaluate(() => document.querySelectorAll('.inventory details').forEach((d) => { d.open = true; }));
    await visitWholePage(page);
    await expect(page.locator('#setup .visor .punto')).not.toHaveCount(0);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
  });
}

test('las filas de Mi Setup: las que tienen punto lo abren y las demás son texto', async ({ page }) => {
  await page.goto('./');
  await page.evaluate(() => document.querySelectorAll('.inventory details').forEach((d) => { d.open = true; }));
  const bubble = page.locator('#setup .detalle');
  await page.locator('#item-procesador').click();
  await expect(page.locator('.visor')).toHaveAttribute('data-view', 'pc');
  await expect(bubble.locator('strong')).toHaveText(/Ryzen 9 9900X/);
  await page.keyboard.press('Escape');
  const plain = page.locator('.inventory a:not([href])');
  await expect(plain).toHaveCount(7);
  await expect(plain.first().locator('span')).toHaveCSS('text-decoration-line', 'none');
  await expect(page.locator('#item-principal span')).toHaveCSS('text-decoration-line', 'underline');
  const url = page.url();
  await page.locator('#item-silla').click();
  await expect(bubble).toBeHidden();
  expect(page.url()).toBe(url);
});
