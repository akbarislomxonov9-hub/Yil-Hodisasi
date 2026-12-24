import crypto from 'node:crypto';
import { extractAction, type ApiReq, type ApiRes } from '../_shared.js';
import {
  getVercelCommunityStore,
  hashSecret,
  parseJsonBody,
  signToken,
  toPublicUser,
  validateSixDigitCode,
  validateUsername,
  verifySecret,
} from '../_communityStore.js';

export default function handler(req: ApiReq, res: ApiRes): void {
  try {
    const action = extractAction(req, '/api/auth/');
    const store = getVercelCommunityStore();

  if (action === 'register' && req.method === 'POST') {
    const body = parseJsonBody(req.body);
    const username = validateUsername(body.username);
    const code = validateSixDigitCode(body.code);

    if (!username) {
      res.status(400).json({ error: 'Username 3–24 ta belgi (harf, raqam, _ ) bo‘lishi kerak.' });
      return;
    }
    if (!code) {
      res.status(400).json({ error: 'Kod aniq 6 ta raqamdan iborat bo‘lishi kerak (masalan: 123456).' });
      return;
    }

    const lower = username.toLowerCase();
    if (store.users.some((u) => u.usernameLower === lower)) {
      res.status(409).json({ error: 'Bu username allaqachon band. “Kirish” bo‘limidan foydalaning.' });
      return;
    }

    const { salt, hash } = hashSecret(code);
    const user = {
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
    store.users.unshift(user);
    const token = signToken({ role: 'user', sub: user.id, username: user.username });
    res.status(201).json({ token, user: toPublicUser(user) });
    return;
  }

  if (action === 'login' && req.method === 'POST') {
    const body = parseJsonBody(req.body);
    const username = validateUsername(body.username);
    const code = validateSixDigitCode(body.code);

    if (!username || !code) {
      res.status(400).json({ error: 'Username va 6 xonali kodni to‘g‘ri kiriting.' });
      return;
    }

    const user = store.users.find((u) => u.usernameLower === username.toLowerCase());
    if (!user || !verifySecret(code, user.salt, user.codeHash)) {
      res.status(401).json({ error: 'Username yoki 6 xonali kod noto‘g‘ri.' });
      return;
    }

    const token = signToken({ role: 'user', sub: user.id, username: user.username });
    res.status(200).json({ token, user: toPublicUser(user) });
    return;
  }

  if (action === 'logout' && req.method === 'POST') {
    res.status(200).json({ ok: true });
    return;
  }

  res.status(404).json({ error: 'Topilmadi.' });
  } catch (err) {
    console.error('Auth API error:', err);
    res.status(500).json({ error: 'Autentifikatsiya serverida xatolik yuz berdi.' });
  }
}
