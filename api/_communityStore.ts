import crypto from 'node:crypto';
import type { ApiReq } from './_shared.js';

export interface StoredUser {
  id: string;
  username: string;
  usernameLower: string;
  salt: string;
  codeHash: string;
  createdAt: string;
  starsGiven: number;
  researchCount: number;
  lastYear: number | null;
}

export interface StoredReview {
  id: string;
  userId: string | null;
  username: string;
  year: number;
  rating: number;
  text: string;
  createdAt: string;
}

export interface CommunityStoreState {
  adminHash: string | null;
  adminSalt: string | null;
  settings: {
    showUserCountOnSite: boolean;
    showLeaderboardOnSite: boolean;
  };
  users: StoredUser[];
  reviews: StoredReview[];
}

// Keep ephemeral signing secret in memory if SESSION_SECRET is unset (never hardcoded)
const FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  const fromEnv = process.env.SESSION_SECRET;
  return fromEnv && fromEnv.trim().length >= 8 ? fromEnv.trim() : FALLBACK_SECRET;
}

export function hashSecret(raw: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(raw, salt, 32).toString('hex');
  return { salt, hash };
}

export function verifySecret(raw: string, salt: string, expectedHex: string): boolean {
  try {
    const derived = crypto.scryptSync(raw, salt, 32);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function timingSafeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export interface TokenPayload {
  role: 'user' | 'admin';
  sub: string;
  username?: string;
  exp: number;
}

export function signToken(payload: Omit<TokenPayload, 'exp'>, ttlSeconds = 86400 * 7): string {
  const full: TokenPayload = { ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const body = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(body)
    .digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(token: string | null): TokenPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(body)
    .digest('base64url');
  if (!timingSafeEqualString(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    if (parsed.role !== 'user' && parsed.role !== 'admin') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function extractBearerToken(req: ApiReq & { headers?: Record<string, string | string[] | undefined> }): string | null {
  const auth = req.headers?.authorization ?? req.headers?.Authorization;
  const raw = Array.isArray(auth) ? auth[0] : auth;
  if (typeof raw !== 'string') return null;
  const match = /^Bearer\s+(.+)$/i.exec(raw.trim());
  return match ? match[1].trim() : null;
}

export function parseJsonBody(body: unknown): Record<string, unknown> {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      const parsed = JSON.parse(body) as unknown;
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
        ? (parsed as Record<string, unknown>)
        : {};
    } catch {
      return {};
    }
  }
  return typeof body === 'object' && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
}

export function toPublicUser(u: StoredUser) {
  return {
    id: u.id,
    username: u.username,
    createdAt: u.createdAt,
    starsGiven: u.starsGiven,
    researchCount: u.researchCount,
    lastYear: u.lastYear,
  };
}

export function validateUsername(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim();
  if (clean.length < 3 || clean.length > 24) return null;
  if (!/^[a-zA-Z0-9_.\-ʻ‘’]+$/.test(clean)) return null;
  return clean;
}

export function validateSixDigitCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim();
  if (!/^\d{6}$/.test(clean)) return null;
  return clean;
}

export function getAdminEnvPasscode(): string | null {
  const raw = process.env.ADMIN_PASSCODE;
  if (typeof raw === 'string' && raw.trim().length >= 4) {
    return raw.trim();
  }
  return null;
}

// Global in-memory store for Vercel serverless warm instances
const globalKey = '__vaqt_solnomasi_community_store__';
const g = globalThis as unknown as Record<string, CommunityStoreState | undefined>;

export function getVercelCommunityStore(): CommunityStoreState {
  if (!g[globalKey]) {
    g[globalKey] = {
      adminHash: null,
      adminSalt: null,
      settings: {
        showUserCountOnSite: false,
        showLeaderboardOnSite: false,
      },
      users: [],
      reviews: [],
    };
  }
  return g[globalKey]!;
}
