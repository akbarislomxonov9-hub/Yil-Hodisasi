import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type { Express, Request, Response } from 'express';

interface StoredUser {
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

interface StoredReview {
  id: string;
  userId: string | null;
  username: string;
  year: number;
  rating: number;
  text: string;
  createdAt: string;
}

interface CommunityDb {
  adminHash: string | null;
  adminSalt: string | null;
  settings: {
    showUserCountOnSite: boolean;
    showLeaderboardOnSite: boolean;
  };
  users: StoredUser[];
  reviews: StoredReview[];
}

interface TokenPayload {
  role: 'user' | 'admin';
  sub: string;
  username?: string;
  exp: number;
}

const FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getSigningSecret(): string {
  const fromEnv = process.env.SESSION_SECRET;
  return fromEnv && fromEnv.trim().length >= 8 ? fromEnv.trim() : FALLBACK_SECRET;
}

function hashSecret(raw: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex ?? crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(raw, salt, 32).toString('hex');
  return { salt, hash };
}

function verifySecret(raw: string, salt: string, expectedHex: string): boolean {
  try {
    const derived = crypto.scryptSync(raw, salt, 32);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function timingSafeEqualString(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function signToken(payload: Omit<TokenPayload, 'exp'>, ttlSeconds = 86400 * 7): string {
  const full: TokenPayload = { ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds };
  const body = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSigningSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken(token: string | null): TokenPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getSigningSecret()).update(body).digest('base64url');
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

function extractBearer(req: Request): string | null {
  const raw = req.headers.authorization;
  if (typeof raw !== 'string') return null;
  const match = /^Bearer\s+(.+)$/i.exec(raw.trim());
  return match ? match[1].trim() : null;
}

function sanitize(raw: unknown, maxLen = 280): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(/\s+/g, ' ').trim().slice(0, maxLen);
}

function validateUsername(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim();
  if (clean.length < 3 || clean.length > 24) return null;
  if (!/^[a-zA-Z0-9_.\-ʻ‘’]+$/.test(clean)) return null;
  return clean;
}

function validateCode(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const clean = raw.trim();
  return /^\d{6}$/.test(clean) ? clean : null;
}

function getAdminEnvPasscode(): string | null {
  const raw = process.env.ADMIN_PASSCODE;
  return typeof raw === 'string' && raw.trim().length >= 4 ? raw.trim() : null;
}

function toPublicUser(u: StoredUser) {
  return {
    id: u.id,
    username: u.username,
    createdAt: u.createdAt,
    starsGiven: u.starsGiven,
    researchCount: u.researchCount,
    lastYear: u.lastYear,
  };
}

export function registerCommunityRoutes(
  app: Express,
  dataDir: string,
  minYear: number,
  maxYear: number
): void {
  const dbPath = path.resolve(dataDir, 'community.json');
  if (!dbPath.startsWith(dataDir + path.sep)) {
    throw new Error('Invalid community storage path');
  }

  const loadDb = (): CommunityDb => {
    try {
      if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
      if (!fs.existsSync(dbPath)) {
        return {
          adminHash: null,
          adminSalt: null,
          settings: { showUserCountOnSite: false, showLeaderboardOnSite: false },
          users: [],
          reviews: [],
        };
      }
      const parsed = JSON.parse(fs.readFileSync(dbPath, 'utf8')) as Partial<CommunityDb>;
      return {
        adminHash: typeof parsed.adminHash === 'string' ? parsed.adminHash : null,
        adminSalt: typeof parsed.adminSalt === 'string' ? parsed.adminSalt : null,
        settings: {
          showUserCountOnSite: Boolean(parsed.settings?.showUserCountOnSite),
          showLeaderboardOnSite: Boolean(parsed.settings?.showLeaderboardOnSite),
        },
        users: Array.isArray(parsed.users) ? parsed.users : [],
        reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
      };
    } catch {
      return {
        adminHash: null,
        adminSalt: null,
        settings: { showUserCountOnSite: false, showLeaderboardOnSite: false },
        users: [],
        reviews: [],
      };
    }
  };

  let db: CommunityDb = loadDb();

  const saveDb = () => {
    try {
      if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });
      const tmp = `${dbPath}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(db, null, 2), 'utf8');
      fs.renameSync(tmp, dbPath);
    } catch (err) {
      console.error('Could not save community db:', err);
    }
  };

  const requireAdmin = (req: Request, res: Response): boolean => {
    const token = verifyToken(extractBearer(req));
    if (!token || token.role !== 'admin') {
      res.status(401).json({ error: 'Admin ruxsati talab qilinadi.' });
      return false;
    }
    return true;
  };

  // --- User Auth ---
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const username = validateUsername(req.body?.username);
    const code = validateCode(req.body?.code);
    if (!username) {
      res.status(400).json({ error: 'Username 3–24 ta belgi (harf, raqam, _ ) bo‘lishi kerak.' });
      return;
    }
    if (!code) {
      res.status(400).json({ error: 'Kod aniq 6 ta raqamdan iborat bo‘lishi kerak (masalan: 123456).' });
      return;
    }
    const lower = username.toLowerCase();
    if (db.users.some((u) => u.usernameLower === lower)) {
      res.status(409).json({ error: 'Bu username allaqachon band. “Kirish” bo‘limidan foydalaning.' });
      return;
    }
    const { salt, hash } = hashSecret(code);
    const user: StoredUser = {
      id: crypto.randomUUID(),
      username,
      usernameLower: lower,
      salt,
      codeHash: hash,
      createdAt: new Date().toISOString(),
      starsGiven: 0,
      researchCount: 0,
      lastYear: null,
    };
    db.users.unshift(user);
    saveDb();
    const token = signToken({ role: 'user', sub: user.id, username: user.username });
    res.status(201).json({ token, user: toPublicUser(user) });
  });

  app.post('/api/auth/login', (req: Request, res: Response) => {
    const username = validateUsername(req.body?.username);
    const code = validateCode(req.body?.code);
    if (!username || !code) {
      res.status(400).json({ error: 'Username va 6 xonali kodni to‘g‘ri kiriting.' });
      return;
    }
    const user = db.users.find((u) => u.usernameLower === username.toLowerCase());
    if (!user || !verifySecret(code, user.salt, user.codeHash)) {
      res.status(401).json({ error: 'Username yoki 6 xonali kod noto‘g‘ri.' });
      return;
    }
    const token = signToken({ role: 'user', sub: user.id, username: user.username });
    res.json({ token, user: toPublicUser(user) });
  });

  app.post('/api/auth/logout', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // --- Community Public & Reviews ---
  app.get('/api/community/public', (_req: Request, res: Response) => {
    const leaderboard = db.settings.showLeaderboardOnSite
      ? [...db.users]
          .sort((a, b) => b.starsGiven - a.starsGiven || b.researchCount - a.researchCount)
          .slice(0, 25)
          .map((u) => ({
            id: u.id,
            username: u.username,
            starsGiven: u.starsGiven,
            researchCount: u.researchCount,
            createdAt: u.createdAt,
          }))
      : [];

    res.json({
      settings: db.settings,
      userCount: db.settings.showUserCountOnSite ? db.users.length : null,
      leaderboard,
      reviews: db.reviews.slice(0, 40),
    });
  });

  app.post('/api/community/review', (req: Request, res: Response) => {
    const token = verifyToken(extractBearer(req));
    const year = Number(req.body?.year);
    const rating = Number(req.body?.rating);
    const text = sanitize(req.body?.text, 280);

    if (!Number.isInteger(year) || year < minYear || year > maxYear) {
      res.status(400).json({ error: 'Yil noto‘g‘ri.' });
      return;
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Baho 1 dan 5 gacha bo‘lishi kerak.' });
      return;
    }
    if (text.length < 3) {
      res.status(400).json({ error: 'Sharh kamida 3 ta belgidan iborat bo‘lishi kerak.' });
      return;
    }

    const user = token?.role === 'user' ? db.users.find((u) => u.id === token.sub) : undefined;
    const displayName = user ? user.username : sanitize(req.body?.username, 24) || 'Mehmon';
    if (user) {
      user.starsGiven += rating;
      user.lastYear = year;
    }

    const review: StoredReview = {
      id: crypto.randomUUID(),
      userId: user ? user.id : null,
      username: displayName,
      year,
      rating,
      text,
      createdAt: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    if (db.reviews.length > 200) db.reviews.length = 200;
    saveDb();
    res.status(201).json({ review });
  });

  app.post('/api/community/track-research', (req: Request, res: Response) => {
    const token = verifyToken(extractBearer(req));
    if (!token || token.role !== 'user') {
      res.status(401).json({ error: 'Tizimga kiring.' });
      return;
    }
    const year = Number(req.body?.year);
    const user = db.users.find((u) => u.id === token.sub);
    if (user) {
      user.researchCount += 1;
      if (Number.isInteger(year) && year >= minYear && year <= maxYear) {
        user.lastYear = year;
      }
      saveDb();
    }
    res.json({ ok: true });
  });

  // --- Admin Panel ---
  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const envCode = getAdminEnvPasscode();
    if (envCode) {
      res.json({ configured: true, source: 'env' });
    } else if (db.adminHash && db.adminSalt) {
      res.json({ configured: true, source: 'claimed' });
    } else {
      res.json({ configured: false, source: 'none' });
    }
  });

  app.post('/api/admin/bootstrap', (req: Request, res: Response) => {
    if (getAdminEnvPasscode() || (db.adminHash && db.adminSalt)) {
      res.status(409).json({ error: 'Admin kodi allaqachon o‘rnatilgan.' });
      return;
    }
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < 4 || passcode.length > 64) {
      res.status(400).json({ error: 'Admin kodi kamida 4 ta belgidan iborat bo‘lishi kerak.' });
      return;
    }
    const { salt, hash } = hashSecret(passcode);
    db.adminSalt = salt;
    db.adminHash = hash;
    saveDb();
    res.status(201).json({ token: signToken({ role: 'admin', sub: 'admin' }, 3600 * 6) });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Admin kodini kiriting.' });
      return;
    }
    const envCode = getAdminEnvPasscode();
    let ok = false;
    if (envCode) {
      ok = timingSafeEqualString(passcode, envCode);
    } else if (db.adminHash && db.adminSalt) {
      ok = verifySecret(passcode, db.adminSalt, db.adminHash);
    } else {
      res.status(412).json({ error: 'Admin kodi hali o‘rnatilmagan.' });
      return;
    }
    if (!ok) {
      res.status(401).json({ error: 'Admin kodi noto‘g‘ri.' });
      return;
    }
    res.json({ token: signToken({ role: 'admin', sub: 'admin' }, 3600 * 6) });
  });

  app.get('/api/admin/dashboard', (req: Request, res: Response) => {
    if (!requireAdmin(req, res)) return;
    const totalStars = db.reviews.reduce((sum, r) => sum + r.rating, 0);
    const averageRating = db.reviews.length > 0 ? Number((totalStars / db.reviews.length).toFixed(2)) : 0;
    res.json({
      stats: {
        totalUsers: db.users.length,
        totalStars,
        totalReviews: db.reviews.length,
        averageRating,
      },
      settings: db.settings,
      users: db.users.map(toPublicUser),
      reviews: db.reviews,
    });
  });

  app.patch('/api/admin/settings', (req: Request, res: Response) => {
    if (!requireAdmin(req, res)) return;
    if (typeof req.body?.showUserCountOnSite === 'boolean') {
      db.settings.showUserCountOnSite = req.body.showUserCountOnSite;
    }
    if (typeof req.body?.showLeaderboardOnSite === 'boolean') {
      db.settings.showLeaderboardOnSite = req.body.showLeaderboardOnSite;
    }
    saveDb();
    res.json({ settings: db.settings });
  });

  app.post('/api/admin/delete-user', (req: Request, res: Response) => {
    if (!requireAdmin(req, res)) return;
    const id = typeof req.body?.id === 'string' ? req.body.id : '';
    db.users = db.users.filter((u) => u.id !== id);
    saveDb();
    res.json({ ok: true });
  });

  app.post('/api/admin/delete-review', (req: Request, res: Response) => {
    if (!requireAdmin(req, res)) return;
    const id = typeof req.body?.id === 'string' ? req.body.id : '';
    db.reviews = db.reviews.filter((r) => r.id !== id);
    saveDb();
    res.json({ ok: true });
  });
}
