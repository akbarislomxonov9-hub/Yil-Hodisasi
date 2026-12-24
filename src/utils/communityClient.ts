import type {
  AdminDashboardPayload,
  AdminStatusResponse,
  AuthResponse,
  CommunityPublicSnapshot,
  CommunityReview,
  CommunitySettings,
  UserPublicProfile,
} from '../data/communityTypes';

// Keep auth & admin bearer tokens strictly in JS/React memory (never in localStorage)
let userToken: string | null = null;
let adminToken: string | null = null;

// Non-sensitive local cache solely for stateless static/Vercel fallback display
const LOCAL_USERS_KEY = 'vaqt_solnomasi_local_users_v1';
const LOCAL_REVIEWS_KEY = 'vaqt_solnomasi_local_reviews_v1';
const LOCAL_SETTINGS_KEY = 'vaqt_solnomasi_local_settings_v1';

export function getUserToken(): string | null {
  return userToken;
}

export function setUserToken(token: string | null): void {
  userToken = token;
}

export function getAdminToken(): string | null {
  return adminToken;
}

export function setAdminToken(token: string | null): void {
  adminToken = token;
}

interface LocalUserEntry extends UserPublicProfile {
  codeDigest: string;
}

function readLocalUsers(): LocalUserEntry[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_USERS_KEY);
    return raw ? (JSON.parse(raw) as LocalUserEntry[]) : [];
  } catch {
    return [];
  }
}

function writeLocalUsers(users: LocalUserEntry[]): void {
  try {
    window.localStorage.setItem(LOCAL_USERS_KEY, JSON.stringify(users.slice(0, 100)));
  } catch {
    // ignore storage errors
  }
}

function readLocalReviews(): CommunityReview[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_REVIEWS_KEY);
    return raw ? (JSON.parse(raw) as CommunityReview[]) : [];
  } catch {
    return [];
  }
}

function writeLocalReviews(reviews: CommunityReview[]): void {
  try {
    window.localStorage.setItem(LOCAL_REVIEWS_KEY, JSON.stringify(reviews.slice(0, 200)));
  } catch {
    // ignore storage errors
  }
}

function readLocalSettings(): CommunitySettings {
  try {
    const raw = window.localStorage.getItem(LOCAL_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<CommunitySettings>;
      return {
        showUserCountOnSite: Boolean(parsed.showUserCountOnSite),
        showLeaderboardOnSite: Boolean(parsed.showLeaderboardOnSite),
      };
    }
  } catch {
    // ignore
  }
  return { showUserCountOnSite: false, showLeaderboardOnSite: false };
}

function writeLocalSettings(settings: CommunitySettings): void {
  try {
    window.localStorage.setItem(LOCAL_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await window.crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function registerUser(username: string, code: string): Promise<AuthResponse> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, code }),
  });

  if (res.ok) {
    const json = (await res.json()) as AuthResponse;
    userToken = json.token;
    // Mirror non-sensitive public record locally for Vercel cold-start continuity
    const digest = await sha256Hex(`vs:${username.toLowerCase()}:${code}`);
    const list = readLocalUsers().filter((u) => u.username.toLowerCase() !== json.user.username.toLowerCase());
    writeLocalUsers([{ ...json.user, codeDigest: digest }, ...list]);
    return json;
  }

  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    const err = (await res.json()) as { error?: string };
    throw new Error(err.error || 'Ro‘yxatdan o‘tib bo‘lmadi.');
  }

  // Pure static fallback only when API route isn't reachable
  const digest = await sha256Hex(`vs:${username.toLowerCase()}:${code}`);
  const users = readLocalUsers();
  if (users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
    throw new Error('Bu username allaqachon band.');
  }
  const newUser: LocalUserEntry = {
    id: `local-${Date.now()}`,
    username: username.trim(),
    createdAt: new Date().toISOString(),
    starsGiven: 0,
    researchCount: 0,
    lastYear: null,
    codeDigest: digest,
  };
  writeLocalUsers([newUser, ...users]);
  userToken = `local-session-${newUser.id}`;
  return {
    token: userToken,
    user: {
      id: newUser.id,
      username: newUser.username,
      createdAt: newUser.createdAt,
      starsGiven: 0,
      researchCount: 0,
      lastYear: null,
    },
  };
}

export async function loginUser(username: string, code: string): Promise<AuthResponse> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, code }),
  });

  if (res.ok) {
    const json = (await res.json()) as AuthResponse;
    userToken = json.token;
    return json;
  }

  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) {
    const err = (await res.json()) as { error?: string };
    throw new Error(err.error || 'Username yoki 6 xonali kod noto‘g‘ri.');
  }

  const digest = await sha256Hex(`vs:${username.toLowerCase()}:${code}`);
  const found = readLocalUsers().find(
    (u) => u.username.toLowerCase() === username.toLowerCase() && u.codeDigest === digest
  );
  if (!found) throw new Error('Username yoki 6 xonali kod noto‘g‘ri.');
  userToken = `local-session-${found.id}`;
  return {
    token: userToken,
    user: {
      id: found.id,
      username: found.username,
      createdAt: found.createdAt,
      starsGiven: found.starsGiven,
      researchCount: found.researchCount,
      lastYear: found.lastYear,
    },
  };
}

export async function logoutUser(): Promise<void> {
  try {
    await fetch('/api/auth/logout', { method: 'POST' });
  } catch {
    // ignore
  }
  userToken = null;
}

export async function trackUserResearch(year: number): Promise<void> {
  if (!userToken) return;
  try {
    await fetch('/api/community/track-research', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${userToken}`,
      },
      body: JSON.stringify({ year }),
    });
  } catch {
    // ignore
  }
}

export async function fetchCommunityPublic(): Promise<CommunityPublicSnapshot> {
  const localSettings = readLocalSettings();
  const localReviews = readLocalReviews();
  const localUsers = readLocalUsers();

  try {
    const res = await fetch('/api/community/public');
    if (res.ok && (res.headers.get('content-type') || '').includes('application/json')) {
      const data = (await res.json()) as CommunityPublicSnapshot;
      // Merge local reviews only if server returned empty (e.g. cold Vercel instance)
      const reviews = data.reviews.length > 0 ? data.reviews : localReviews;
      return { ...data, reviews };
    }
  } catch {
    // fallback below
  }

  return {
    settings: localSettings,
    userCount: localSettings.showUserCountOnSite ? localUsers.length : null,
    leaderboard: localSettings.showLeaderboardOnSite
      ? [...localUsers]
          .sort((a, b) => b.starsGiven - a.starsGiven)
          .slice(0, 25)
          .map(({ id, username, starsGiven, researchCount, createdAt }) => ({
            id,
            username,
            starsGiven,
            researchCount,
            createdAt,
          }))
      : [],
    reviews: localReviews,
  };
}

export async function submitCommunityReview(input: {
  year: number;
  rating: number;
  text: string;
  username?: string;
}): Promise<CommunityReview> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (userToken) headers.Authorization = `Bearer ${userToken}`;

  try {
    const res = await fetch('/api/community/review', {
      method: 'POST',
      headers,
      body: JSON.stringify(input),
    });
    if (res.ok) {
      const json = (await res.json()) as { review: CommunityReview };
      const existing = readLocalReviews().filter((r) => r.id !== json.review.id);
      writeLocalReviews([json.review, ...existing]);
      return json.review;
    }
    if ((res.headers.get('content-type') || '').includes('application/json')) {
      const err = (await res.json()) as { error?: string };
      throw new Error(err.error || 'Sharh yuborib bo‘lmadi.');
    }
  } catch (err) {
    if (err instanceof Error && err.message.includes('Sharh')) throw err;
  }

  const localReview: CommunityReview = {
    id: `rev-${Date.now()}`,
    userId: null,
    username: input.username?.trim() || 'Mehmon',
    year: input.year,
    rating: input.rating,
    text: input.text.trim(),
    createdAt: new Date().toISOString(),
  };
  writeLocalReviews([localReview, ...readLocalReviews()]);
  return localReview;
}

async function readJsonSafe<T>(res: Response): Promise<T | null> {
  try {
    const text = await res.text();
    if (!text.trim()) return null;
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export async function fetchAdminStatus(): Promise<AdminStatusResponse> {
  const res = await fetch('/api/admin/status');
  const json = await readJsonSafe<AdminStatusResponse & { error?: string }>(res);
  if (!res.ok || !json || typeof json.configured !== 'boolean') {
    throw new Error(json?.error || `Admin serveriga ulanib bo‘lmadi (HTTP ${res.status}).`);
  }
  return json;
}

export async function bootstrapAdminPasscode(passcode: string): Promise<string> {
  const res = await fetch('/api/admin/bootstrap', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const json = await readJsonSafe<{ token?: string; error?: string }>(res);
  if (!res.ok || !json?.token) {
    throw new Error(json?.error || `Admin kodini saqlab bo‘lmadi (HTTP ${res.status}).`);
  }
  adminToken = json.token;
  return json.token;
}

export async function loginAdminPasscode(passcode: string): Promise<string> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  });
  const json = await readJsonSafe<{ token?: string; error?: string }>(res);
  if (!res.ok || !json?.token) {
    throw new Error(json?.error || `Admin kodi noto‘g‘ri yoki server xatosi (HTTP ${res.status}).`);
  }
  adminToken = json.token;
  return json.token;
}

export async function fetchAdminDashboard(): Promise<AdminDashboardPayload> {
  if (!adminToken) throw new Error('Admin sessiyasi topilmadi.');
  const res = await fetch('/api/admin/dashboard', {
    headers: { Authorization: `Bearer ${adminToken}` },
  });
  const json = await readJsonSafe<AdminDashboardPayload & { error?: string }>(res);
  if (!res.ok || !json?.stats) {
    throw new Error(json?.error || `Ma’lumotlarni yuklab bo‘lmadi (HTTP ${res.status}).`);
  }
  return json;
}

export async function updateAdminSettings(patch: Partial<CommunitySettings>): Promise<CommunitySettings> {
  if (!adminToken) throw new Error('Admin sessiyasi topilmadi.');
  const res = await fetch('/api/admin/settings', {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify(patch),
  });
  const json = await readJsonSafe<{ settings?: CommunitySettings; error?: string }>(res);
  if (!res.ok || !json?.settings) {
    throw new Error(json?.error || `Sozlamani saqlab bo‘lmadi (HTTP ${res.status}).`);
  }
  writeLocalSettings(json.settings);
  return json.settings;
}

export async function adminDeleteUser(id: string): Promise<void> {
  if (!adminToken) throw new Error('Admin sessiyasi topilmadi.');
  const res = await fetch('/api/admin/delete-user', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ id }),
  });
  if (!res.ok) {
    const json = await readJsonSafe<{ error?: string }>(res);
    throw new Error(json?.error || `Foydalanuvchini o‘chirib bo‘lmadi (HTTP ${res.status}).`);
  }
}

export async function adminDeleteReview(id: string): Promise<void> {
  if (!adminToken) throw new Error('Admin sessiyasi topilmadi.');
  const res = await fetch('/api/admin/delete-review', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${adminToken}`,
    },
    body: JSON.stringify({ id }),
  });
  if (!res.ok) {
    const json = await readJsonSafe<{ error?: string }>(res);
    throw new Error(json?.error || `Sharhni o‘chirib bo‘lmadi (HTTP ${res.status}).`);
  }
}
