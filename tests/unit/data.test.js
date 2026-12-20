// Every editable data file must match its schema. This is the check that
// catches a typo before it reaches the live site.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as s from '../../src/lib/schemas.js';

const read = (name) => JSON.parse(readFileSync(new URL(`../../src/data/${name}`, import.meta.url), 'utf8'));

const files = {
  'profile.json': s.profileSchema,
  'setup.json': s.setupSchema,
  'recommendations.json': s.recommendationsSchema,
  'deals.json': s.dealsSchema,
  'tweets.json': s.tweetsSchema,
  'videos.json': s.videosSchema,
  'tweet-cache.json': s.tweetCacheSchema,
  'steam-offers.json': s.steamOffersSchema,
  'clips.json': s.clipsSchema,
};

describe('data files', () => {
  for (const [name, schema] of Object.entries(files)) {
    it(`${name} is valid`, () => {
      const result = schema.safeParse(read(name));
      expect(result.error?.issues ?? []).toEqual([]);
    });
  }

  it('every stream platform has a social link', () => {
    const profile = read('profile.json');
    const ids = profile.socials.map((x) => x.id);
    expect(profile.streamPlatforms.filter((p) => !ids.includes(p))).toEqual([]);
  });

  it('affiliate links to Instant Gaming carry the referral tag', () => {
    const bad = read('recommendations.json').filter((r) => r.url.includes('instant-gaming') && !r.url.includes('igr=serg4Cano'));
    expect(bad).toEqual([]);
  });

  it('rejects a deal without a URL', () => {
    expect(s.dealsSchema.safeParse([{ brand: 'X', discount: '10%', description: 'd' }]).success).toBe(false);
  });

  const clip = {
    id: 'ztu012Q68qQ',
    title: 'Un clip',
    url: 'https://www.youtube.com/shorts/ztu012Q68qQ',
    image: 'img/clips/ztu012Q68qQ.jpg',
  };
  const clipOk = (list) => s.clipsSchema.safeParse(list).success;

  it('accepts a valid clip', () => {
    expect(clipOk([clip])).toBe(true);
    expect(clipOk([{ ...clip, image: 'img/clips/ztu012Q68qQ.webp' }])).toBe(true);
  });

  it('rejects a clip with an empty or blank title', () => {
    expect(clipOk([{ ...clip, title: '' }])).toBe(false);
    expect(clipOk([{ ...clip, title: '   ' }])).toBe(false);
  });

  it('rejects a clip whose url is not a Short with a valid id', () => {
    expect(clipOk([{ ...clip, url: 'https://www.youtube.com/watch?v=ztu012Q68qQ' }])).toBe(false);
    expect(clipOk([{ ...clip, url: 'https://www.youtube.com/shorts/' }])).toBe(false);
    expect(clipOk([{ ...clip, url: 'https://www.youtube.com/shorts/abc' }])).toBe(false);
    expect(clipOk([{ ...clip, url: 'https://www.youtube.com/shorts/R3FM4PqVBag' }])).toBe(false);
  });

  it('rejects a clip whose image does not match its id', () => {
    expect(clipOk([{ ...clip, image: 'img/clips/R3FM4PqVBag.jpg' }])).toBe(false);
    expect(clipOk([{ ...clip, image: 'img/ztu012Q68qQ.jpg' }])).toBe(false);
    expect(clipOk([{ ...clip, image: 'img/clips/ztu012Q68qQ.png' }])).toBe(false);
  });

  it('rejects duplicated clip ids', () => {
    expect(clipOk([clip, { ...clip, title: 'Otro' }])).toBe(false);
  });

  it('rejects an empty clip list', () => {
    expect(clipOk([])).toBe(false);
  });

  const offer = {
    id: 1,
    name: 'Juego',
    discountPercent: 50,
    originalPrice: 19.99,
    finalPrice: 9.99,
    image: 'https://shared.akamai.steamstatic.com/x.jpg',
    url: 'https://store.steampowered.com/app/1/',
    endsAt: null,
  };
  const offersFile = (o) => ({ updatedAt: '2026-11-08T12:00:00.000Z', offers: [o] });

  it('accepts a valid steam offer', () => {
    expect(s.steamOffersSchema.safeParse(offersFile(offer)).success).toBe(true);
  });

  it('rejects a steam offer without url', () => {
    const { url, ...noUrl } = offer;
    expect(s.steamOffersSchema.safeParse(offersFile(noUrl)).success).toBe(false);
  });

  it('rejects a steam offer with a non-numeric discount', () => {
    expect(s.steamOffersSchema.safeParse(offersFile({ ...offer, discountPercent: '50%' })).success).toBe(false);
  });
});
