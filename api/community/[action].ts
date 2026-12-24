import crypto from 'node:crypto';
import { MAX_YEAR, MIN_YEAR, extractAction, sanitizeText, type ApiReq, type ApiRes } from '../_shared.js';
import {
  extractBearerToken,
  getVercelCommunityStore,
  parseJsonBody,
  verifyToken,
} from '../_communityStore.js';

export default function handler(req: ApiReq, res: ApiRes): void {
  try {
    const action = extractAction(req, '/api/community/');
    const store = getVercelCommunityStore();

  if (action === 'public' && req.method === 'GET') {
    const leaderboard = store.settings.showLeaderboardOnSite
      ? [...store.users]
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

    res.status(200).json({
      settings: store.settings,
      userCount: store.settings.showUserCountOnSite ? store.users.length : null,
      leaderboard,
      reviews: store.reviews.slice(0, 40),
    });
    return;
  }

  if (action === 'review' && req.method === 'POST') {
    const token = verifyToken(extractBearerToken(req));
    const body = parseJsonBody(req.body);
    const year = Number(body.year);
    const rating = Number(body.rating);
    const text = sanitizeText(body.text, 280);

    if (!Number.isInteger(year) || year < MIN_YEAR || year > MAX_YEAR) {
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

    const user = token?.role === 'user' ? store.users.find((u) => u.id === token.sub) : undefined;
    const displayName = user
      ? user.username
      : sanitizeText(body.username, 24) || 'Mehmon';

    if (user) {
      user.starsGiven += rating;
      user.lastYear = year;
    }

    const review = {
      id: crypto.randomUUID(),
      userId: user ? user.id : null,
      username: displayName,
      year,
      rating,
      text,
      createdAt: new Date().toISOString(),
    };
    store.reviews.unshift(review);
    if (store.reviews.length > 200) store.reviews.length = 200;

    res.status(201).json({ review });
    return;
  }

  if (action === 'track-research' && req.method === 'POST') {
    const token = verifyToken(extractBearerToken(req));
    if (!token || token.role !== 'user') {
      res.status(401).json({ error: 'Tizimga kiring.' });
      return;
    }
    const body = parseJsonBody(req.body);
    const year = Number(body.year);
    const user = store.users.find((u) => u.id === token.sub);
    if (user) {
      user.researchCount += 1;
      if (Number.isInteger(year) && year >= MIN_YEAR && year <= MAX_YEAR) {
        user.lastYear = year;
      }
    }
    res.status(200).json({ ok: true });
    return;
  }

  res.status(404).json({ error: 'Topilmadi.' });
  } catch (err) {
    console.error('Community API error:', err);
    res.status(500).json({ error: 'Hamjamiyat serverida xatolik yuz berdi.' });
  }
}
