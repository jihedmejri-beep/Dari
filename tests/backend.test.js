import test, { before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'diar-test-'));
process.env.DIAR_DATA_DIR = path.join(tmpDir, 'data');
process.env.DIAR_UPLOADS_DIR = path.join(tmpDir, 'uploads');
process.env.AUTH_SECRET = 'diar-test-secret';

const { createApp } = await import('../server/app.js');
const { seedDatabase } = await import('../server/seed.js');
const { getDB } = await import('../server/store.js');
const { computeDeal, matchesQuery } = await import('../server/scoring.js');
const { detectProfanity, validatePublicText, inspectImage } = await import('../server/moderation.js');

let server;
let baseUrl;

before(async () => {
  seedDatabase();
  const app = createApp();
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', resolve);
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

beforeEach(() => {
  seedDatabase();
});

after(async () => {
  if (server) {
    await new Promise((resolve) => {
      server.close(resolve);
      server.closeAllConnections?.();
    });
  }
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

async function request(pathname, { method = 'GET', token, body } = {}) {
  const headers = {};
  if (token) headers.authorization = `Bearer ${token}`;
  let payload;
  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    headers['content-type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  const response = await fetch(`${baseUrl}${pathname}`, { method, headers, body: payload });
  const data = await response.json().catch(() => null);
  return { status: response.status, data };
}

async function login(email) {
  const result = await request('/api/auth/login', {
    method: 'POST',
    body: { email, password: 'demo1234' },
  });
  assert.equal(result.status, 200, JSON.stringify(result.data));
  return result.data.token;
}

function fakePng(width = 400, height = 400, extra = '') {
  const buffer = Buffer.alloc(64);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(buffer, 0);
  buffer.writeUInt32BE(13, 8);
  buffer.write('IHDR', 12, 'ascii');
  buffer.writeUInt32BE(width, 16);
  buffer.writeUInt32BE(height, 20);
  return extra ? Buffer.concat([buffer, Buffer.from(extra)]) : buffer;
}

test('deal score exposes the completeness breakdown used by the listing page', () => {
  const db = getDB();
  const listing = db.listings.find((item) => item.id === 'l1');
  const seller = db.users.find((user) => user.id === listing.sellerId);
  const deal = computeDeal(listing, seller);

  assert.deepEqual(
    Object.keys(deal.breakdown).sort(),
    ['completeness', 'condition', 'freshness', 'savings', 'trust'],
  );
  assert.equal(deal.breakdown.content, undefined);
  assert.ok(deal.breakdown.completeness > 0);
});

test('search matches localized specs in addition to title and description', () => {
  const listing = {
    title: { en: 'Rust linen sofa', fr: 'Canapé en lin rouille', ar: 'كنبة كتان' },
    description: { en: 'Comfortable two-seater.', fr: 'Confortable.', ar: 'مريحة.' },
    category: 'sofa',
    condition: 'good',
    city: 'sousse',
    specs: { material: { en: 'Beech wood legs', fr: 'Pieds en hêtre', ar: 'أرجل زان' } },
  };

  assert.equal(matchesQuery(listing, { name: 'Salma' }, 'beech', null), true);
  assert.equal(matchesQuery(listing, { name: 'Salma' }, 'beech', 'tunis'), false);
  assert.equal(matchesQuery(listing, { name: 'Salma' }, 'Salma', 'sousse'), true);
});

test('moderation detects both leet and Arabizi spellings without flagging normal words', () => {
  assert.equal(detectProfanity('3ars').found, true);
  assert.equal(detectProfanity('m3rde').found, true);
  assert.equal(detectProfanity('ears').found, false);

  const contact = validatePublicText({
    title: 'Oak dining chair',
    body: 'Call me on 20 12 34 56 to arrange pickup.',
    kind: 'deal',
    category: 'chair',
  });
  assert.equal(contact.ok, false);
  assert.equal(contact.code, 'CONTACT_INFO');

  const scam = validatePublicText({
    title: 'Oak dining chair',
    body: 'Send deposit first through western union to reserve this chair.',
    kind: 'deal',
    category: 'chair',
  });
  assert.equal(scam.ok, false);
  assert.equal(scam.code, 'SCAM_RISK');
});

test('image inspection accepts real-sized originals and rejects AI signatures and tiny images', () => {
  const accepted = inspectImage(fakePng());
  assert.notEqual(accepted.status, 'rejected');
  assert.equal(accepted.format, 'png');

  const ai = inspectImage(fakePng(400, 400, 'midjourney'));
  assert.equal(ai.status, 'rejected');
  assert.equal(ai.code, 'AI_IMAGE_DETECTED');

  const tiny = inspectImage(fakePng(200, 200));
  assert.equal(tiny.status, 'rejected');
  assert.equal(tiny.code, 'IMAGE_TOO_SMALL');
});

test('uploading a photo and creating a listing returns a populated deal breakdown', async () => {
  const token = await login('salma@diar.tn');
  const form = new FormData();
  form.append('photo', new Blob([fakePng()], { type: 'image/png' }), 'chair.png');

  const uploaded = await request('/api/uploads', { method: 'POST', token, body: form });
  assert.equal(uploaded.status, 201, JSON.stringify(uploaded.data));
  assert.match(uploaded.data.url, /^\/uploads\//);

  const created = await request('/api/listings', {
    method: 'POST',
    token,
    body: {
      category: 'chair',
      title: 'Solid oak dining chair',
      description: 'Solid oak dining chair with a woven seat, barely used and in very good condition.',
      price: 250,
      condition: 'good',
      city: 'tunis',
      images: [uploaded.data.url],
      acceptTerms: true,
    },
  });

  assert.equal(created.status, 201, JSON.stringify(created.data));
  assert.equal(created.data.listing.status, 'active');
  assert.ok(created.data.listing.deal.breakdown.completeness > 0);
});

test('marking a listing sold refuses pending offers, notifies buyers, and blocks new offers', async () => {
  const sellerToken = await login('amina@diar.tn');
  const buyerToken = await login('youssef@diar.tn');

  const offerResult = await request('/api/offers', {
    method: 'POST',
    token: buyerToken,
    body: { listingId: 'l1', amount: 1000, message: 'I can collect this weekend.' },
  });
  assert.ok([200, 201].includes(offerResult.status), JSON.stringify(offerResult.data));
  const offerId = offerResult.data.offer.id;

  const soldResult = await request('/api/listings/l1/sold', { method: 'POST', token: sellerToken });
  assert.equal(soldResult.status, 200, JSON.stringify(soldResult.data));
  assert.equal(soldResult.data.listing.status, 'sold');

  const sent = await request('/api/offers/sent', { token: buyerToken });
  const offer = sent.data.items.find((item) => item.id === offerId);
  assert.equal(offer.status, 'refused');
  assert.ok(offer.respondedAt);

  const notes = await request('/api/notifications', { token: buyerToken });
  assert.ok(notes.data.items.some((item) => item.type === 'offer_refused' && item.offerId === offerId));

  const overview = await request('/api/me/overview', { token: sellerToken });
  const listing = overview.data.listings.find((item) => item.id === 'l1');
  assert.equal(listing.status, 'sold');
  assert.equal(listing.pendingOffers, 0);

  const retry = await request('/api/offers', {
    method: 'POST',
    token: buyerToken,
    body: { listingId: 'l1', amount: 900 },
  });
  assert.equal(retry.status, 409);
  assert.equal(retry.data.code, 'LISTING_UNAVAILABLE');
});

test('CORS preflight allows the Vercel frontend to call the API', async () => {
  const response = await fetch(`${baseUrl}/api/health`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'https://diar.vercel.app',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'authorization,content-type',
    },
  });

  assert.equal(response.status, 204);
  assert.equal(response.headers.get('access-control-allow-origin'), '*');
  assert.match(response.headers.get('access-control-allow-headers'), /Authorization/i);
  assert.match(response.headers.get('access-control-allow-methods'), /POST/);
});

test('accepting a lingering offer on a sold listing is rejected', async () => {
  const sellerToken = await login('amina@diar.tn');
  const db = getDB();
  db.offers.push({
    id: 'o_stale',
    listingId: 'l20',
    buyerId: 'u2',
    sellerId: 'u1',
    amount: 1150,
    message: 'Stale offer',
    status: 'pending',
    createdAt: new Date().toISOString(),
    respondedAt: null,
  });

  const result = await request('/api/offers/o_stale/respond', {
    method: 'POST',
    token: sellerToken,
    body: { action: 'accept' },
  });
  assert.equal(result.status, 409);
  assert.equal(result.data.code, 'LISTING_UNAVAILABLE');
});
