import crypto from 'node:crypto';

const SECRET = process.env.AUTH_SECRET || 'diar-local-dev-secret-change-me';
const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 30;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password, stored) {
  if (!stored || !stored.includes(':')) return false;
  const [salt, hash] = stored.split(':');
  const candidate = crypto.scryptSync(String(password), salt, 64);
  const expected = Buffer.from(hash, 'hex');
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

export function signToken(userId) {
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp: Date.now() + TOKEN_TTL_MS })).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

export function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.uid || !data.exp || data.exp < Date.now()) return null;
    return data;
  } catch {
    return null;
  }
}

export function newId(prefix) {
  return `${prefix}_${crypto.randomBytes(6).toString('hex')}`;
}

export function publicUser(user, { self = false } = {}) {
  if (!user) return null;
  const base = {
    id: user.id,
    name: user.name,
    avatar: user.avatar || 'forest',
    city: user.city || 'tunis',
    rating: user.rating || 0,
    reviewsCount: user.reviewsCount || 0,
    joinedAt: user.joinedAt,
    bio: user.bio || '',
  };
  if (self) {
    return {
      ...base,
      email: user.email,
      chatStrikes: user.chatStrikes || 0,
      chatRestrictedUntil: user.chatRestrictedUntil || null,
      termsAcceptedAt: user.termsAcceptedAt || null,
    };
  }
  return base;
}

export function sanitizeUserForAuth(user) {
  return {
    ...publicUser(user, { self: true }),
    savedCount: 0,
  };
}
