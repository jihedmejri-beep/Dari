import express from 'express';
import compression from 'compression';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

import { getDB, saveDB } from './store.js';
import { seedDatabase } from './seed.js';
import {
  hashPassword,
  verifyPassword,
  signToken,
  verifyToken,
  newId,
  publicUser,
} from './auth.js';
import {
  CATEGORIES,
  CONDITIONS,
  CITIES,
  validatePublicText,
  detectProfanity,
  detectScam,
  inspectImage,
} from './moderation.js';
import { computeDeal, matchesQuery, localizedStrings } from './scoring.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const UPLOADS_DIR = process.env.DIAR_UPLOADS_DIR
  ? path.resolve(process.env.DIAR_UPLOADS_DIR)
  : path.join(ROOT_DIR, 'uploads');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

const AVATAR_KEYS = ['terracotta', 'forest', 'gold', 'ocean', 'plum', 'sage'];
const MAX_UPLOAD_BYTES = 12 * 1024 * 1024;

function fail(res, status, code, error, extra = {}) {
  return res.status(status).json({ code, error, ...extra });
}

function asString(value, max = 5000) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}

function qstr(value) {
  if (Array.isArray(value)) return typeof value[0] === 'string' ? value[0] : '';
  return typeof value === 'string' ? value : '';
}

function toNumber(value) {
  if (value === '' || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function publicSelf(user) {
  return publicUser(user, { self: true });
}

function findUser(db, id) {
  return db.users.find((u) => u.id === id) || null;
}

function findListing(db, id) {
  return db.listings.find((l) => l.id === id) || null;
}

function findPost(db, id) {
  return db.posts.find((p) => p.id === id) || null;
}

function summarizeListing(listing) {
  if (!listing) return null;
  return {
    id: listing.id,
    title: listing.title,
    price: listing.price,
    category: listing.category,
    city: listing.city,
    status: listing.status,
    images: listing.images?.slice(0, 1) || [],
  };
}

function enrichListing(db, listing, viewerId = null) {
  if (!listing) return null;
  const seller = findUser(db, listing.sellerId);
  const deal = computeDeal(listing, seller);
  const savedByMe = viewerId ? db.saves.some((s) => s.userId === viewerId && s.listingId === listing.id) : false;
  return {
    ...listing,
    seller: publicUser(seller),
    deal,
    savedByMe,
    isOwner: viewerId === listing.sellerId,
  };
}

function enrichPost(db, post, viewerId = null) {
  if (!post) return null;
  const listing = post.listingId ? findListing(db, post.listingId) : null;
  return {
    ...post,
    author: publicUser(findUser(db, post.authorId)),
    comments: post.comments.map((comment) => ({
      ...comment,
      author: publicUser(findUser(db, comment.userId)),
    })),
    likedByMe: viewerId ? post.likes.includes(viewerId) : false,
    likeCount: post.likes.length,
    listing: listing ? enrichListing(db, listing, viewerId) : null,
  };
}

function enrichOffer(db, offer) {
  const listing = findListing(db, offer.listingId);
  return {
    ...offer,
    listing: summarizeListing(listing),
    buyer: publicUser(findUser(db, offer.buyerId)),
    seller: publicUser(findUser(db, offer.sellerId)),
  };
}

function enrichConversation(db, conversation, viewerId) {
  const otherId = conversation.participants.find((id) => id !== viewerId);
  const otherUser = publicUser(findUser(db, otherId));
  const listing = conversation.listingId ? findListing(db, conversation.listingId) : null;
  const convoMessages = db.messages.filter((m) => m.conversationId === conversation.id);
  const lastMessage = convoMessages.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)).at(-1) || null;
  const unreadCount = convoMessages.filter((m) => m.senderId !== viewerId && !m.readBy.includes(viewerId)).length;
  return {
    ...conversation,
    otherUser,
    listing: summarizeListing(listing),
    lastMessage: lastMessage
      ? {
          id: lastMessage.id,
          senderId: lastMessage.senderId,
          body: lastMessage.body ?? null,
          system: Boolean(lastMessage.system),
          type: lastMessage.type || null,
          amount: lastMessage.amount ?? null,
          createdAt: lastMessage.createdAt,
          mine: lastMessage.senderId === viewerId,
        }
      : null,
    unreadCount,
  };
}

function notify(db, payload) {
  db.notifications.push({
    id: newId('n'),
    read: false,
    createdAt: new Date().toISOString(),
    ...payload,
  });
}

function refusePendingOffers(db, listingId, now, actorId, exceptOfferId = null) {
  let changed = 0;
  for (const offer of db.offers) {
    if (offer.id === exceptOfferId || offer.listingId !== listingId || offer.status !== 'pending') continue;
    offer.status = 'refused';
    offer.respondedAt = now;
    notify(db, {
      userId: offer.buyerId,
      type: 'offer_refused',
      actorId,
      offerId: offer.id,
      listingId,
    });
    changed += 1;
  }
  return changed;
}

function getAuthUser(req, db) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  const data = verifyToken(header.slice(7).trim());
  if (!data) return null;
  return findUser(db, data.uid);
}

function requireAuth(req, res, next) {
  const db = getDB();
  const user = getAuthUser(req, db);
  if (!user) return fail(res, 401, 'UNAUTHORIZED', 'Please sign in to continue.');
  req.user = user;
  req.db = db;
  return next();
}

function optionalAuth(req, res, next) {
  const db = getDB();
  req.user = getAuthUser(req, db);
  req.db = db;
  return next();
}

/* -------------------------------------------------------------------------- */
/*                            Validation: listings                            */
/* -------------------------------------------------------------------------- */

function sanitizeSpecs(raw) {
  const specs = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return specs;
  for (const key of ['dimensions', 'material', 'brand', 'color']) {
    const value = asString(raw[key], 90);
    if (value) specs[key] = value;
  }
  return specs;
}

function validateUploadedImages(db, user, rawImages, { min = 1, max = 5 } = {}) {
  const list = Array.isArray(rawImages) ? rawImages : [];
  if (list.length < min) {
    return { ok: false, code: 'PHOTOS_REQUIRED', error: 'Please add at least one verified photo.' };
  }
  if (list.length > max) {
    return { ok: false, code: 'TOO_MANY_PHOTOS', error: `You can add up to ${max} photos.` };
  }
  const images = [];
  for (const raw of list) {
    const url = typeof raw === 'string' ? raw : raw?.url;
    if (typeof url !== 'string' || !url.startsWith('/uploads/')) {
      return { ok: false, code: 'INVALID_IMAGE', error: 'One of the photos is invalid. Please upload it again.' };
    }
    const record = db.uploads[url];
    if (!record || record.userId !== user.id) {
      return { ok: false, code: 'INVALID_IMAGE', error: 'One of the photos could not be verified. Please upload it again.' };
    }
    if (record.authenticity?.status === 'rejected') {
      return { ok: false, code: 'AI_IMAGE_DETECTED', error: 'One of the photos failed the authenticity check.' };
    }
    images.push({ url, authenticity: record.authenticity });
  }
  return { ok: true, images };
}

function validateDealPayload(db, user, payload) {
  const category = asString(payload.category, 40);
  if (!CATEGORIES.includes(category)) {
    return { ok: false, code: 'INVALID_CATEGORY', error: 'Please choose a furniture category.' };
  }
  const title = asString(payload.title, 110);
  const description = asString(payload.description, 2500);
  if (title.length < 5) {
    return { ok: false, code: 'INVALID_TITLE', error: 'Please add a descriptive title (at least 5 characters).' };
  }
  if (description.length < 20) {
    return { ok: false, code: 'INVALID_DESCRIPTION', error: 'Please describe the item in at least 20 characters.' };
  }
  const price = Math.round(Number(payload.price));
  if (!Number.isFinite(price) || price < 1 || price > 500000) {
    return { ok: false, code: 'INVALID_PRICE', error: 'Please enter a valid price in TND.' };
  }
  const condition = asString(payload.condition, 20);
  if (!CONDITIONS.includes(condition)) {
    return { ok: false, code: 'INVALID_CONDITION', error: 'Please choose the item condition.' };
  }
  const city = asString(payload.city, 30);
  if (!CITIES.includes(city)) {
    return { ok: false, code: 'INVALID_CITY', error: 'Please choose a city.' };
  }
  if (payload.acceptTerms !== true) {
    return { ok: false, code: 'TERMS_REQUIRED', error: 'Please accept the community rules and privacy terms.' };
  }
  const imagesCheck = validateUploadedImages(db, user, payload.images, { min: 1, max: 5 });
  if (!imagesCheck.ok) return imagesCheck;

  const verdict = validatePublicText({ title, body: description, kind: 'deal', category });
  if (!verdict.ok) return verdict;

  return {
    ok: true,
    data: {
      category,
      title,
      description,
      price,
      condition,
      city,
      specs: sanitizeSpecs(payload.specs),
      images: imagesCheck.images,
      termsAcceptedAt: new Date().toISOString(),
    },
  };
}

function validateQuestionPayload(db, user, payload) {
  const category = asString(payload.category, 40);
  if (!CATEGORIES.includes(category)) {
    return { ok: false, code: 'INVALID_CATEGORY', error: 'Please choose a furniture category.' };
  }
  const title = asString(payload.title, 130);
  const body = asString(payload.body, 3000);
  if (title.length < 8) {
    return { ok: false, code: 'INVALID_TITLE', error: 'Please write a clear question (at least 8 characters).' };
  }
  if (body.length < 15) {
    return { ok: false, code: 'INVALID_DESCRIPTION', error: 'Please add a little more detail (at least 15 characters).' };
  }
  if (payload.acceptTerms !== true) {
    return { ok: false, code: 'TERMS_REQUIRED', error: 'Please accept the community rules and privacy terms.' };
  }
  const rawImages = Array.isArray(payload.images) ? payload.images : [];
  let images = [];
  if (rawImages.length > 0) {
    const imagesCheck = validateUploadedImages(db, user, rawImages, { min: 0, max: 4 });
    if (!imagesCheck.ok) return imagesCheck;
    images = imagesCheck.images;
  }
  const verdict = validatePublicText({ title, body, kind: 'question', category });
  if (!verdict.ok) return verdict;

  return { ok: true, data: { category, title, body, images, termsAcceptedAt: new Date().toISOString() } };
}

/* -------------------------------------------------------------------------- */
/*                                   App                                      */
/* -------------------------------------------------------------------------- */

export function createApp() {
  if (!getDB()) seedDatabase();

  const app = express();
  app.disable('x-powered-by');
  app.use(compression());
  app.use(express.json({ limit: '6mb' }));
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    if (req.path.startsWith('/api')) res.setHeader('Cache-Control', 'no-store');
    next();
  });

  const corsOrigin = process.env.CORS_ORIGIN || '*';
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', corsOrigin);
    if (corsOrigin !== '*') res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    return next();
  });

  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
    fileFilter: (req, file, cb) => {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.mimetype)) {
        const error = new Error('unsupported');
        error.code = 'UNSUPPORTED_IMAGE';
        return cb(error);
      }
      return cb(null, true);
    },
  });

  app.get('/api/health', (req, res) => {
    const db = getDB();
    res.json({
      ok: true,
      listings: db.listings.length,
      users: db.users.length,
      time: new Date().toISOString(),
    });
  });

  app.get('/api/meta', (req, res) => {
    res.json({ categories: CATEGORIES, conditions: CONDITIONS, cities: CITIES });
  });

  /* ------------------------------- Auth ---------------------------------- */

  app.post('/api/auth/register', (req, res) => {
    const db = getDB();
    const name = asString(req.body?.name, 50);
    const email = asString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const city = asString(req.body?.city, 30) || 'tunis';

    if (name.length < 2) return fail(res, 422, 'INVALID_NAME', 'Please enter your full name.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return fail(res, 422, 'INVALID_EMAIL', 'Please enter a valid email address.');
    }
    if (password.length < 8) {
      return fail(res, 422, 'WEAK_PASSWORD', 'Password must be at least 8 characters.');
    }
    if (!CITIES.includes(city)) return fail(res, 422, 'INVALID_CITY', 'Please choose a city.');
    if (req.body?.acceptTerms !== true) {
      return fail(res, 422, 'TERMS_REQUIRED', 'Please accept the community rules and privacy terms.');
    }
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      return fail(res, 409, 'EMAIL_TAKEN', 'An account with this email already exists.');
    }

    const user = {
      id: newId('u'),
      name,
      email,
      passwordHash: hashPassword(password),
      avatar: AVATAR_KEYS[db.users.length % AVATAR_KEYS.length],
      city,
      rating: 0,
      reviewsCount: 0,
      joinedAt: new Date().toISOString(),
      chatStrikes: 0,
      chatRestrictedUntil: null,
      termsAcceptedAt: new Date().toISOString(),
    };
    db.users.push(user);
    saveDB(db);
    return res.status(201).json({ token: signToken(user.id), user: publicSelf(user) });
  });

  app.post('/api/auth/login', (req, res) => {
    const db = getDB();
    const email = asString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return fail(res, 401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    }
    return res.json({ token: signToken(user.id), user: publicSelf(user) });
  });

  app.get('/api/auth/me', requireAuth, (req, res) => {
    res.json({ user: publicSelf(req.user) });
  });

  /* ------------------------------ Uploads -------------------------------- */

  app.post('/api/uploads', requireAuth, (req, res, next) => {
    upload.single('photo')(req, res, (err) => {
      if (err) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return fail(res, 413, 'IMAGE_TOO_LARGE', 'Each photo must be 12 MB or smaller.');
        }
        if (err.code === 'UNSUPPORTED_IMAGE') {
          return fail(res, 415, 'UNSUPPORTED_IMAGE', 'Please upload a JPEG, PNG or WebP photo.');
        }
        return fail(res, 400, 'UPLOAD_FAILED', 'The photo could not be uploaded. Please try again.');
      }
      try {
        if (!req.file) return fail(res, 400, 'PHOTO_REQUIRED', 'Please choose a photo to upload.');
        const db = req.db;
        const result = inspectImage(req.file.buffer);

        if (result.status === 'rejected') {
          const messages = {
            AI_IMAGE_DETECTED: 'This image carries generative-AI signatures, so it cannot be published. Please upload an original photo of the real item.',
            IMAGE_TOO_SMALL: 'This photo is too small to verify. Please upload a clear photo at least 320 px wide.',
            UNSUPPORTED_IMAGE: 'Only JPEG, PNG and WebP photos are supported.',
          };
          return res.status(422).json({
            code: result.code,
            error: messages[result.code] || 'This photo failed the authenticity check.',
            authenticity: result,
          });
        }

        const ext = result.format === 'jpeg' ? 'jpg' : result.format;
        const filename = `${crypto.randomBytes(12).toString('hex')}.${ext}`;
        fs.writeFileSync(path.join(UPLOADS_DIR, filename), req.file.buffer);
        const url = `/uploads/${filename}`;
        db.uploads[url] = {
          id: newId('up'),
          userId: req.user.id,
          url,
          originalName: asString(req.file.originalname, 160),
          size: req.file.size,
          format: result.format,
          authenticity: result,
          createdAt: new Date().toISOString(),
        };
        saveDB(db);
        return res.status(201).json({ url, authenticity: result });
      } catch (error) {
        return next(error);
      }
    });
  });

  /* ------------------------------ Listings ------------------------------- */

  app.get('/api/listings', optionalAuth, (req, res) => {
    const db = req.db;
    const viewerId = req.user?.id || null;
    const q = qstr(req.query.q).slice(0, 120);
    const category = qstr(req.query.category);
    const condition = qstr(req.query.condition);
    const city = qstr(req.query.city);
    const min = toNumber(qstr(req.query.min));
    const max = toNumber(qstr(req.query.max));
    const sort = qstr(req.query.sort) || 'smart';
    const limit = Math.min(60, Math.max(1, toNumber(qstr(req.query.limit)) || 24));

    let items = db.listings
      .filter((l) => l.status === 'active')
      .map((l) => enrichListing(db, l, viewerId));

    if (category && CATEGORIES.includes(category)) items = items.filter((l) => l.category === category);
    if (condition && CONDITIONS.includes(condition)) items = items.filter((l) => l.condition === condition);
    if (city && CITIES.includes(city)) items = items.filter((l) => l.city === city);
    if (min !== null) items = items.filter((l) => l.price >= min);
    if (max !== null) items = items.filter((l) => l.price <= max);
    if (q) items = items.filter((l) => matchesQuery(l, l.seller, q, null));

    const sorters = {
      smart: (a, b) => b.deal.score - a.deal.score || b.deal.savingsPct - a.deal.savingsPct,
      price_asc: (a, b) => a.price - b.price,
      price_desc: (a, b) => b.price - a.price,
      newest: (a, b) => new Date(b.createdAt) - new Date(a.createdAt),
      savings: (a, b) => b.deal.savingsPct - a.deal.savingsPct,
    };
    items.sort(sorters[sort] || sorters.smart);

    const total = items.length;
    const paged = items.slice(0, limit);
    return res.json({ items: paged, total, query: { q, category, condition, city, min, max, sort } });
  });

  app.get('/api/listings/:id', optionalAuth, (req, res) => {
    const db = req.db;
    const listing = findListing(db, req.params.id);
    if (!listing) return fail(res, 404, 'LISTING_NOT_FOUND', 'This listing could not be found.');

    if (req.user?.id !== listing.sellerId) {
      listing.views = (listing.views || 0) + 1;
      saveDB(db);
    }

    const enriched = enrichListing(db, listing, req.user?.id || null);
    const similar = db.listings
      .filter((l) => l.status === 'active' && l.id !== listing.id && l.category === listing.category)
      .map((l) => enrichListing(db, l, req.user?.id || null))
      .sort((a, b) => b.deal.score - a.deal.score)
      .slice(0, 4);

    return res.json({ listing: enriched, similar });
  });

  app.post('/api/listings', requireAuth, (req, res) => {
    const db = req.db;
    const check = validateDealPayload(db, req.user, req.body || {});
    if (!check.ok) return fail(res, 422, check.code, check.error, check.detail ? { detail: check.detail } : {});
    const now = new Date().toISOString();
    const listing = {
      id: newId('l'),
      sellerId: req.user.id,
      ...check.data,
      status: 'active',
      soldAt: null,
      views: 0,
      source: 'direct',
      createdAt: now,
      updatedAt: now,
    };
    db.listings.push(listing);
    saveDB(db);
    return res.status(201).json({ listing: enrichListing(db, listing, req.user.id) });
  });

  app.post('/api/listings/:id/sold', requireAuth, (req, res) => {
    const db = req.db;
    const listing = findListing(db, req.params.id);
    if (!listing) return fail(res, 404, 'LISTING_NOT_FOUND', 'This listing could not be found.');
    if (listing.sellerId !== req.user.id) return fail(res, 403, 'FORBIDDEN', 'Only the seller can update this listing.');
    if (listing.status !== 'sold') {
      const now = new Date().toISOString();
      listing.status = 'sold';
      listing.soldAt = now;
      listing.updatedAt = now;
      refusePendingOffers(db, listing.id, now, req.user.id);
      saveDB(db);
    }
    return res.json({ listing: enrichListing(db, listing, req.user.id) });
  });

  app.post('/api/listings/:id/save', requireAuth, (req, res) => {
    const db = req.db;
    const listing = findListing(db, req.params.id);
    if (!listing) return fail(res, 404, 'LISTING_NOT_FOUND', 'This listing could not be found.');
    const index = db.saves.findIndex((s) => s.userId === req.user.id && s.listingId === listing.id);
    let saved;
    if (index >= 0) {
      db.saves.splice(index, 1);
      saved = false;
    } else {
      db.saves.push({ userId: req.user.id, listingId: listing.id, createdAt: new Date().toISOString() });
      saved = true;
    }
    saveDB(db);
    return res.json({ saved });
  });

  /* -------------------------------- Posts -------------------------------- */

  app.get('/api/posts', optionalAuth, (req, res) => {
    const db = req.db;
    const viewerId = req.user?.id || null;
    const type = qstr(req.query.type);
    const category = qstr(req.query.category);
    const limit = Math.min(40, Math.max(1, toNumber(qstr(req.query.limit)) || 20));
    let posts = [...db.posts];
    if (type === 'deal' || type === 'question') posts = posts.filter((p) => p.type === type);
    if (category && CATEGORIES.includes(category)) posts = posts.filter((p) => p.category === category);
    posts.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    const items = posts.slice(0, limit).map((p) => enrichPost(db, p, viewerId));
    return res.json({ items, total: posts.length });
  });

  app.post('/api/posts', requireAuth, (req, res) => {
    const db = req.db;
    const type = asString(req.body?.type, 20) || 'deal';
    if (!['deal', 'question'].includes(type)) {
      return fail(res, 422, 'INVALID_TYPE', 'Post type must be a deal or a question.');
    }

    const now = new Date().toISOString();

    if (type === 'deal') {
      const check = validateDealPayload(db, req.user, req.body || {});
      if (!check.ok) return fail(res, 422, check.code, check.error, check.detail ? { detail: check.detail } : {});
      const listing = {
        id: newId('l'),
        sellerId: req.user.id,
        ...check.data,
        status: 'active',
        soldAt: null,
        views: 0,
        source: 'community',
        createdAt: now,
        updatedAt: now,
      };
      const post = {
        id: newId('p'),
        authorId: req.user.id,
        type: 'deal',
        category: listing.category,
        title: listing.title,
        body: listing.description,
        listingId: listing.id,
        images: listing.images,
        likes: [],
        comments: [],
        createdAt: now,
      };
      db.listings.push(listing);
      db.posts.push(post);
      saveDB(db);
      return res.status(201).json({ post: enrichPost(db, post, req.user.id), listing: enrichListing(db, listing, req.user.id) });
    }

    const check = validateQuestionPayload(db, req.user, req.body || {});
    if (!check.ok) return fail(res, 422, check.code, check.error, check.detail ? { detail: check.detail } : {});
    const post = {
      id: newId('p'),
      authorId: req.user.id,
      type: 'question',
      ...check.data,
      likes: [],
      comments: [],
      createdAt: now,
    };
    db.posts.push(post);
    saveDB(db);
    return res.status(201).json({ post: enrichPost(db, post, req.user.id) });
  });

  app.post('/api/posts/:id/like', requireAuth, (req, res) => {
    const db = req.db;
    const post = findPost(db, req.params.id);
    if (!post) return fail(res, 404, 'POST_NOT_FOUND', 'This post could not be found.');
    const index = post.likes.indexOf(req.user.id);
    let liked;
    if (index >= 0) {
      post.likes.splice(index, 1);
      liked = false;
    } else {
      post.likes.push(req.user.id);
      liked = true;
    }
    saveDB(db);
    return res.json({ liked, likeCount: post.likes.length });
  });

  app.post('/api/posts/:id/comments', requireAuth, (req, res) => {
    const db = req.db;
    const post = findPost(db, req.params.id);
    if (!post) return fail(res, 404, 'POST_NOT_FOUND', 'This post could not be found.');
    const body = asString(req.body?.body, 700);
    if (body.length < 2) return fail(res, 422, 'INVALID_COMMENT', 'Please write a comment first.');
    if (body.length > 600) return fail(res, 422, 'COMMENT_TOO_LONG', 'Comments can be up to 600 characters.');

    const verdict = validatePublicText({ title: '', body, kind: 'comment' });
    if (!verdict.ok) return fail(res, 422, verdict.code, verdict.error);

    const comment = { id: newId('c'), userId: req.user.id, body, createdAt: new Date().toISOString() };
    post.comments.push(comment);
    if (post.authorId !== req.user.id) {
      notify(db, { userId: post.authorId, type: 'comment', actorId: req.user.id, postId: post.id, commentId: comment.id });
    }
    saveDB(db);
    return res.status(201).json({
      comment: { ...comment, author: publicUser(req.user) },
      commentCount: post.comments.length,
    });
  });

  /* -------------------------------- Offers ------------------------------- */

  app.post('/api/offers', requireAuth, (req, res) => {
    const db = req.db;
    const listing = findListing(db, req.body?.listingId);
    if (!listing) return fail(res, 404, 'LISTING_NOT_FOUND', 'This listing could not be found.');
    if (listing.status !== 'active') {
      return fail(res, 409, 'LISTING_UNAVAILABLE', 'This item is no longer available.');
    }
    if (listing.sellerId === req.user.id) {
      return fail(res, 422, 'OWN_LISTING', 'You cannot make an offer on your own listing.');
    }
    const amount = Math.round(Number(req.body?.amount));
    if (!Number.isFinite(amount) || amount < 1) {
      return fail(res, 422, 'INVALID_AMOUNT', 'Please enter a valid offer amount.');
    }
    if (amount > listing.price) {
      return fail(res, 422, 'OFFER_TOO_HIGH', 'Your offer cannot be higher than the asking price.');
    }
    const message = asString(req.body?.message, 320);
    const combined = `${message}`;
    if (detectProfanity(combined).found) {
      return fail(res, 422, 'PROFANITY', 'Please keep offer messages respectful.');
    }
    if (detectScam(combined).found) {
      return fail(res, 422, 'SCAM_RISK', 'Please keep offers on Diar and avoid unusual payment requests.');
    }

    const existing = db.offers.find(
      (o) => o.listingId === listing.id && o.buyerId === req.user.id && o.status === 'pending',
    );
    if (existing) {
      existing.amount = amount;
      existing.message = message;
      existing.createdAt = new Date().toISOString();
      saveDB(db);
      return res.json({ offer: enrichOffer(db, existing), updated: true });
    }

    const offer = {
      id: newId('o'),
      listingId: listing.id,
      buyerId: req.user.id,
      sellerId: listing.sellerId,
      amount,
      message,
      status: 'pending',
      createdAt: new Date().toISOString(),
      respondedAt: null,
    };
    db.offers.push(offer);
    notify(db, { userId: listing.sellerId, type: 'offer_received', actorId: req.user.id, offerId: offer.id, listingId: listing.id });
    saveDB(db);
    return res.status(201).json({ offer: enrichOffer(db, offer) });
  });

  app.get('/api/offers/received', requireAuth, (req, res) => {
    const db = req.db;
    const items = db.offers
      .filter((o) => o.sellerId === req.user.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((o) => enrichOffer(db, o));
    return res.json({ items });
  });

  app.get('/api/offers/sent', requireAuth, (req, res) => {
    const db = req.db;
    const items = db.offers
      .filter((o) => o.buyerId === req.user.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((o) => enrichOffer(db, o));
    return res.json({ items });
  });

  app.post('/api/offers/:id/respond', requireAuth, (req, res) => {
    const db = req.db;
    const offer = db.offers.find((o) => o.id === req.params.id);
    if (!offer) return fail(res, 404, 'OFFER_NOT_FOUND', 'This offer could not be found.');
    if (offer.sellerId !== req.user.id) return fail(res, 403, 'FORBIDDEN', 'Only the seller can respond to this offer.');
    if (offer.status !== 'pending') return fail(res, 409, 'OFFER_ALREADY_HANDLED', 'This offer has already been handled.');
    const action = asString(req.body?.action, 20);
    if (!['accept', 'refuse'].includes(action)) return fail(res, 422, 'INVALID_ACTION', 'Action must be accept or refuse.');

    const now = new Date().toISOString();
    const listing = findListing(db, offer.listingId);

    if (action === 'refuse') {
      offer.status = 'refused';
      offer.respondedAt = now;
      notify(db, { userId: offer.buyerId, type: 'offer_refused', actorId: req.user.id, offerId: offer.id, listingId: offer.listingId });
      saveDB(db);
      return res.json({ offer: enrichOffer(db, offer) });
    }

    if (!listing) return fail(res, 404, 'LISTING_NOT_FOUND', 'This listing could not be found.');
    if (listing.status !== 'active') {
      return fail(res, 409, 'LISTING_UNAVAILABLE', 'This item is no longer available.');
    }

    offer.status = 'accepted';
    offer.respondedAt = now;
    listing.status = 'sold';
    listing.soldAt = now;
    listing.updatedAt = now;
    refusePendingOffers(db, listing.id, now, req.user.id, offer.id);

    let conversation = db.conversations.find(
      (c) =>
        c.listingId === offer.listingId &&
        c.participants.length === 2 &&
        c.participants.includes(offer.buyerId) &&
        c.participants.includes(offer.sellerId),
    );
    if (!conversation) {
      conversation = {
        id: newId('cv'),
        participants: [offer.buyerId, offer.sellerId],
        listingId: offer.listingId,
        createdAt: now,
        updatedAt: now,
      };
      db.conversations.push(conversation);
    }
    conversation.updatedAt = now;
    db.messages.push({
      id: newId('m'),
      conversationId: conversation.id,
      senderId: req.user.id,
      body: null,
      system: true,
      type: 'offer_accepted',
      amount: offer.amount,
      createdAt: now,
      readBy: [req.user.id],
    });

    notify(db, { userId: offer.buyerId, type: 'offer_accepted', actorId: req.user.id, offerId: offer.id, listingId: offer.listingId });
    saveDB(db);
    return res.json({ offer: enrichOffer(db, offer), conversationId: conversation.id });
  });

  /* ----------------------------- Conversations --------------------------- */

  app.post('/api/conversations', requireAuth, (req, res) => {
    const db = req.db;
    const otherId = asString(req.body?.userId, 60);
    const listingId = asString(req.body?.listingId, 60) || null;
    if (!otherId || otherId === req.user.id) {
      return fail(res, 422, 'INVALID_PARTICIPANT', 'Please choose another community member.');
    }
    const other = findUser(db, otherId);
    if (!other) return fail(res, 404, 'USER_NOT_FOUND', 'This member could not be found.');
    if (listingId && !findListing(db, listingId)) {
      return fail(res, 404, 'LISTING_NOT_FOUND', 'This listing could not be found.');
    }
    let conversation = db.conversations.find(
      (c) =>
        c.listingId === listingId &&
        c.participants.length === 2 &&
        c.participants.includes(req.user.id) &&
        c.participants.includes(otherId),
    );
    let created = false;
    if (!conversation) {
      const now = new Date().toISOString();
      conversation = {
        id: newId('cv'),
        participants: [req.user.id, otherId],
        listingId,
        createdAt: now,
        updatedAt: now,
      };
      db.conversations.push(conversation);
      saveDB(db);
      created = true;
    }
    return res.status(created ? 201 : 200).json({ conversation: enrichConversation(db, conversation, req.user.id) });
  });

  app.get('/api/conversations', requireAuth, (req, res) => {
    const db = req.db;
    const items = db.conversations
      .filter((c) => c.participants.includes(req.user.id))
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
      .map((c) => enrichConversation(db, c, req.user.id));
    return res.json({ items });
  });

  app.get('/api/conversations/:id', requireAuth, (req, res) => {
    const db = req.db;
    const conversation = db.conversations.find((c) => c.id === req.params.id);
    if (!conversation) return fail(res, 404, 'CONVERSATION_NOT_FOUND', 'This conversation could not be found.');
    if (!conversation.participants.includes(req.user.id)) {
      return fail(res, 403, 'FORBIDDEN', 'You do not have access to this conversation.');
    }
    const messages = db.messages
      .filter((m) => m.conversationId === conversation.id)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
    let changed = false;
    for (const m of messages) {
      if (m.senderId !== req.user.id && !m.readBy.includes(req.user.id)) {
        m.readBy.push(req.user.id);
        changed = true;
      }
    }
    if (changed) saveDB(db);
    return res.json({
      conversation: enrichConversation(db, conversation, req.user.id),
      messages: messages.map((m) => ({
        ...m,
        mine: m.senderId === req.user.id,
        author: publicUser(findUser(db, m.senderId)),
      })),
      otherUser: publicUser(findUser(db, conversation.participants.find((id) => id !== req.user.id))),
    });
  });

  app.post('/api/conversations/:id/messages', requireAuth, (req, res) => {
    const db = req.db;
    const conversation = db.conversations.find((c) => c.id === req.params.id);
    if (!conversation) return fail(res, 404, 'CONVERSATION_NOT_FOUND', 'This conversation could not be found.');
    if (!conversation.participants.includes(req.user.id)) {
      return fail(res, 403, 'FORBIDDEN', 'You do not have access to this conversation.');
    }

    const now = Date.now();
    if (req.user.chatRestrictedUntil && new Date(req.user.chatRestrictedUntil).getTime() > now) {
      return fail(res, 403, 'CHAT_RESTRICTED', 'Your chat is temporarily restricted because of abusive language.', {
        restrictedUntil: req.user.chatRestrictedUntil,
        strikes: req.user.chatStrikes || 0,
      });
    }

    const body = asString(req.body?.body, 900);
    if (!body) return fail(res, 422, 'EMPTY_MESSAGE', 'Please write a message first.');
    if (body.length > 800) return fail(res, 422, 'MESSAGE_TOO_LONG', 'Messages can be up to 800 characters.');

    const profanity = detectProfanity(body);
    if (profanity.found) {
      const strikes = (req.user.chatStrikes || 0) + 1;
      const hoursByStrike = [24, 24 * 7, 24 * 30];
      const restrictionHours = hoursByStrike[Math.min(strikes - 1, hoursByStrike.length - 1)];
      const restrictedUntil = new Date(now + restrictionHours * 3600 * 1000).toISOString();
      req.user.chatStrikes = strikes;
      req.user.chatRestrictedUntil = restrictedUntil;
      db.moderationLogs.push({
        id: newId('mod'),
        userId: req.user.id,
        type: 'chat_profanity',
        conversationId: conversation.id,
        terms: profanity.terms,
        strike: strikes,
        restrictionHours,
        restrictedUntil,
        createdAt: new Date(now).toISOString(),
      });
      saveDB(db);
      return res.status(422).json({
        code: 'PROFANITY_BLOCKED',
        error: 'Cursing is not allowed on Diar. Your message was not sent and your chat is now restricted.',
        restrictedUntil,
        restrictionHours,
        strikes,
        user: publicSelf(req.user),
      });
    }

    const message = {
      id: newId('m'),
      conversationId: conversation.id,
      senderId: req.user.id,
      body,
      createdAt: new Date(now).toISOString(),
      readBy: [req.user.id],
    };
    db.messages.push(message);
    conversation.updatedAt = message.createdAt;
    saveDB(db);
    return res.status(201).json({ message: { ...message, mine: true, author: publicUser(req.user) } });
  });

  /* ---------------------------- Notifications ---------------------------- */

  app.get('/api/notifications', requireAuth, (req, res) => {
    const db = req.db;
    const mine = db.notifications.filter((n) => n.userId === req.user.id);
    const unread = mine.filter((n) => !n.read).length;
    const items = mine
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 30)
      .map((n) => {
        const offer = n.offerId ? db.offers.find((o) => o.id === n.offerId) : null;
        const post = n.postId ? findPost(db, n.postId) : null;
        const listing = n.listingId ? findListing(db, n.listingId) : null;
        return {
          ...n,
          actor: publicUser(findUser(db, n.actorId)),
          offer: offer ? { id: offer.id, amount: offer.amount, status: offer.status } : null,
          post: post ? { id: post.id, title: post.title, type: post.type } : null,
          listing: summarizeListing(listing),
        };
      });
    return res.json({ items, unread });
  });

  app.post('/api/notifications/read', requireAuth, (req, res) => {
    const db = req.db;
    for (const n of db.notifications) {
      if (n.userId === req.user.id) n.read = true;
    }
    saveDB(db);
    return res.json({ ok: true });
  });

  app.get('/api/me/badges', requireAuth, (req, res) => {
    const db = req.db;
    const unreadNotifications = db.notifications.filter((n) => n.userId === req.user.id && !n.read).length;
    let unreadMessages = 0;
    for (const c of db.conversations) {
      if (!c.participants.includes(req.user.id)) continue;
      unreadMessages += db.messages.filter(
        (m) => m.conversationId === c.id && m.senderId !== req.user.id && !m.readBy.includes(req.user.id),
      ).length;
    }
    return res.json({ unreadNotifications, unreadMessages });
  });

  /* ------------------------------- Account ------------------------------- */

  app.get('/api/me/overview', requireAuth, (req, res) => {
    const db = req.db;
    const me = req.user;
    const myListings = db.listings
      .filter((l) => l.sellerId === me.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((l) => ({
        ...enrichListing(db, l, me.id),
        pendingOffers: db.offers.filter((o) => o.listingId === l.id && o.status === 'pending').length,
      }));
    const offersReceived = db.offers
      .filter((o) => o.sellerId === me.id)
      .sort((a, b) => {
        if (a.status === 'pending' && b.status !== 'pending') return -1;
        if (b.status === 'pending' && a.status !== 'pending') return 1;
        return new Date(b.createdAt) - new Date(a.createdAt);
      })
      .map((o) => enrichOffer(db, o));
    const offersSent = db.offers
      .filter((o) => o.buyerId === me.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((o) => enrichOffer(db, o));
    const saved = db.saves
      .filter((s) => s.userId === me.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .map((s) => findListing(db, s.listingId))
      .filter((l) => l)
      .map((l) => enrichListing(db, l, me.id));

    let unreadMessages = 0;
    for (const c of db.conversations) {
      if (!c.participants.includes(me.id)) continue;
      unreadMessages += db.messages.filter(
        (m) => m.conversationId === c.id && m.senderId !== me.id && !m.readBy.includes(me.id),
      ).length;
    }

    return res.json({
      user: publicSelf(me),
      listings: myListings,
      offersReceived,
      offersSent,
      saved,
      stats: {
        activeListings: myListings.filter((l) => l.status === 'active').length,
        soldListings: myListings.filter((l) => l.status === 'sold').length,
        pendingOffers: offersReceived.filter((o) => o.status === 'pending').length,
        offersSent: offersSent.length,
        savedCount: saved.length,
        unreadMessages,
        totalViews: myListings.reduce((sum, l) => sum + (l.views || 0), 0),
      },
    });
  });

  /* -------------------------------- Reports ------------------------------ */

  app.post('/api/reports', requireAuth, (req, res) => {
    const db = req.db;
    const targetType = asString(req.body?.targetType, 20);
    const targetId = asString(req.body?.targetId, 60);
    const reason = asString(req.body?.reason, 400);
    if (!['post', 'listing', 'user', 'message'].includes(targetType)) {
      return fail(res, 422, 'INVALID_TARGET', 'Invalid report target.');
    }
    const exists =
      (targetType === 'post' && findPost(db, targetId)) ||
      (targetType === 'listing' && findListing(db, targetId)) ||
      (targetType === 'user' && findUser(db, targetId)) ||
      (targetType === 'message' && db.messages.some((m) => m.id === targetId));
    if (!exists) return fail(res, 404, 'TARGET_NOT_FOUND', 'The reported content no longer exists.');
    if (reason.length < 4) return fail(res, 422, 'INVALID_REASON', 'Please tell us briefly what is wrong.');
    db.reports.push({
      id: newId('r'),
      reporterId: req.user.id,
      targetType,
      targetId,
      reason,
      status: 'open',
      createdAt: new Date().toISOString(),
    });
    saveDB(db);
    return res.status(201).json({ ok: true, message: 'Thanks — our moderation team will review this.' });
  });

  /* ------------------------------- Static -------------------------------- */

  app.use('/uploads', express.static(UPLOADS_DIR, { maxAge: '7d', fallthrough: true }));

  if (fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR, { index: false, maxAge: '1h' }));
    app.use((req, res, next) => {
      if (
        req.method === 'GET' &&
        !req.path.startsWith('/api') &&
        !req.path.startsWith('/uploads') &&
        req.accepts('html')
      ) {
        return res.sendFile(path.join(DIST_DIR, 'index.html'));
      }
      return next();
    });
  }

  app.use('/api', (req, res) => fail(res, 404, 'NOT_FOUND', 'API endpoint not found.'));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    if (err?.type === 'entity.too.large') {
      return fail(res, 413, 'PAYLOAD_TOO_LARGE', 'The request is too large.');
    }
    if (err?.type === 'entity.parse.failed') {
      return fail(res, 400, 'INVALID_JSON', 'The request body is not valid JSON.');
    }
    console.error('[diar] server error:', err);
    return fail(res, 500, 'SERVER_ERROR', 'Something went wrong on our side. Please try again.');
  });

  return app;
}

export const paths = { ROOT_DIR, UPLOADS_DIR, DIST_DIR };
