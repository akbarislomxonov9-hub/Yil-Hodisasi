import { extractAction, type ApiReq, type ApiRes } from '../_shared.js';
import {
  extractBearerToken,
  getAdminEnvPasscode,
  getVercelCommunityStore,
  hashSecret,
  parseJsonBody,
  signToken,
  timingSafeEqualString,
  toPublicUser,
  verifySecret,
  verifyToken,
} from '../_communityStore.js';

function requireAdmin(req: ApiReq, res: ApiRes): boolean {
  const token = verifyToken(extractBearerToken(req));
  if (!token || token.role !== 'admin') {
    res.status(401).json({ error: 'Admin ruxsati talab qilinadi.' });
    return false;
  }
  return true;
}

export default function handler(req: ApiReq, res: ApiRes): void {
  try {
    const action = extractAction(req, '/api/admin/');
    const store = getVercelCommunityStore();
    const envCode = getAdminEnvPasscode();

  if (action === 'status' && req.method === 'GET') {
    if (envCode) {
      res.status(200).json({ configured: true, source: 'env' });
    } else if (store.adminHash && store.adminSalt) {
      res.status(200).json({ configured: true, source: 'claimed' });
    } else {
      res.status(200).json({ configured: false, source: 'none' });
    }
    return;
  }

  if (action === 'bootstrap' && req.method === 'POST') {
    if (envCode || (store.adminHash && store.adminSalt)) {
      res.status(409).json({ error: 'Admin kodi allaqachon o‘rnatilgan.' });
      return;
    }
    const body = parseJsonBody(req.body);
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (passcode.length < 4 || passcode.length > 64) {
      res.status(400).json({ error: 'Admin kodi kamida 4 ta belgidan iborat bo‘lishi kerak.' });
      return;
    }
    const { salt, hash } = hashSecret(passcode);
    store.adminSalt = salt;
    store.adminHash = hash;
    const token = signToken({ role: 'admin', sub: 'admin' }, 3600 * 6);
    res.status(201).json({ token });
    return;
  }

  if (action === 'login' && req.method === 'POST') {
    const body = parseJsonBody(req.body);
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';
    if (!passcode) {
      res.status(400).json({ error: 'Admin kodini kiriting.' });
      return;
    }

    let ok = false;
    if (envCode) {
      ok = timingSafeEqualString(passcode, envCode);
    } else if (store.adminHash && store.adminSalt) {
      ok = verifySecret(passcode, store.adminSalt, store.adminHash);
    } else {
      res.status(412).json({ error: 'Admin kodi hali o‘rnatilmagan.' });
      return;
    }

    if (!ok) {
      res.status(401).json({ error: 'Admin kodi noto‘g‘ri.' });
      return;
    }

    const token = signToken({ role: 'admin', sub: 'admin' }, 3600 * 6);
    res.status(200).json({ token });
    return;
  }

  if (action === 'dashboard' && req.method === 'GET') {
    if (!requireAdmin(req, res)) return;
    const totalStars = store.reviews.reduce((sum, r) => sum + r.rating, 0);
    const averageRating = store.reviews.length > 0 ? Number((totalStars / store.reviews.length).toFixed(2)) : 0;
    res.status(200).json({
      stats: {
        totalUsers: store.users.length,
        totalStars,
        totalReviews: store.reviews.length,
        averageRating,
      },
      settings: store.settings,
      users: store.users.map(toPublicUser),
      reviews: store.reviews,
    });
    return;
  }

  if (action === 'settings' && req.method === 'PATCH') {
    if (!requireAdmin(req, res)) return;
    const body = parseJsonBody(req.body);
    if (typeof body.showUserCountOnSite === 'boolean') {
      store.settings.showUserCountOnSite = body.showUserCountOnSite;
    }
    if (typeof body.showLeaderboardOnSite === 'boolean') {
      store.settings.showLeaderboardOnSite = body.showLeaderboardOnSite;
    }
    res.status(200).json({ settings: store.settings });
    return;
  }

  if (action === 'delete-user' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const body = parseJsonBody(req.body);
    const id = typeof body.id === 'string' ? body.id : '';
    store.users = store.users.filter((u) => u.id !== id);
    res.status(200).json({ ok: true });
    return;
  }

  if (action === 'delete-review' && req.method === 'POST') {
    if (!requireAdmin(req, res)) return;
    const body = parseJsonBody(req.body);
    const id = typeof body.id === 'string' ? body.id : '';
    store.reviews = store.reviews.filter((r) => r.id !== id);
    res.status(200).json({ ok: true });
    return;
  }

  res.status(404).json({ error: 'Topilmadi.' });
  } catch (err) {
    console.error('Admin API error:', err);
    res.status(500).json({ error: 'Admin serverida xatolik yuz berdi.' });
  }
}
