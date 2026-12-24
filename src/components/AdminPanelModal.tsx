import { useEffect, useState, type FormEvent } from 'react';
import {
  Eye,
  EyeOff,
  Lock,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Star,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import type { AdminDashboardPayload, CommunitySettings } from '../data/communityTypes';
import {
  adminDeleteReview,
  adminDeleteUser,
  bootstrapAdminPasscode,
  fetchAdminDashboard,
  fetchAdminStatus,
  getAdminToken,
  loginAdminPasscode,
  setAdminToken,
  updateAdminSettings,
} from '../utils/communityClient';

interface AdminPanelModalProps {
  open: boolean;
  onClose: () => void;
  onSettingsChanged: (settings: CommunitySettings) => void;
}

export function AdminPanelModal({ open, onClose, onSettingsChanged }: AdminPanelModalProps) {
  const [stage, setStage] = useState<'checking' | 'setup' | 'login' | 'dashboard'>('checking');
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [dashboard, setDashboard] = useState<AdminDashboardPayload | null>(null);
  const [tab, setTab] = useState<'users' | 'reviews'>('users');
  const [sourceInfo, setSourceInfo] = useState<'env' | 'claimed' | 'none'>('none');

  const loadDashboard = async () => {
    const data = await fetchAdminDashboard();
    setDashboard(data);
    setStage('dashboard');
  };

  useEffect(() => {
    if (!open) return;
    setError(null);
    setPasscode('');

    if (getAdminToken()) {
      loadDashboard().catch(() => {
        setAdminToken(null);
        setStage('login');
      });
      return;
    }

    setStage('checking');
    fetchAdminStatus()
      .then((status) => {
        setSourceInfo(status.source);
        setStage(status.configured ? 'login' : 'setup');
      })
      .catch(() => {
        setError('Serverga ulanib bo‘lmadi.');
        setStage('login');
      });
  }, [open]);

  if (!open) return null;

  const handleAuthSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = passcode.trim();
    if (trimmed.length < 4) {
      setError('Kamida 4 ta belgidan iborat kod kiriting.');
      return;
    }
    setSubmitting(true);
    try {
      if (stage === 'setup') {
        await bootstrapAdminPasscode(trimmed);
      } else {
        await loginAdminPasscode(trimmed);
      }
      setPasscode('');
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kod noto‘g‘ri.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleSetting = async (key: keyof CommunitySettings) => {
    if (!dashboard) return;
    const nextValue = !dashboard.settings[key];
    try {
      const updated = await updateAdminSettings({ [key]: nextValue });
      setDashboard((prev) => (prev ? { ...prev, settings: updated } : prev));
      onSettingsChanged(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sozlamani saqlab bo‘lmadi.');
    }
  };

  const handleDeleteUser = async (id: string) => {
    try {
      await adminDeleteUser(id);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'O‘chirib bo‘lmadi.');
    }
  };

  const handleDeleteReview = async (id: string) => {
    try {
      await adminDeleteReview(id);
      await loadDashboard();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'O‘chirib bo‘lmadi.');
    }
  };

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString('uz-UZ', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso.slice(0, 10);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/85 backdrop-blur-xs p-3 sm:p-6 no-print"
      role="dialog"
      aria-modal="true"
      aria-label="Admin panel"
    >
      <div
        className={`w-full ${
          stage === 'dashboard' ? 'max-w-5xl' : 'max-w-md'
        } max-h-[92vh] overflow-y-auto bg-paper border-2 border-ink shadow-2xl`}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between gap-4 px-5 sm:px-6 py-4 bg-sky-deep text-sky-ink border-b border-sky-gold/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="w-5 h-5 text-sky-gold shrink-0" />
            <div className="min-w-0">
              <p className="text-[11px] font-mono text-sky-gold">Ctrl + Shift + A · Boshqaruv</p>
              <h2 className="font-serif text-lg sm:text-xl font-bold truncate">
                {stage === 'dashboard'
                  ? 'Vaqt Solnomasi — Admin panel'
                  : stage === 'setup'
                    ? 'Admin kodini birinchi marta o‘rnating'
                    : 'Admin kodini kiriting'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {stage === 'dashboard' && (
              <button
                type="button"
                onClick={() => void loadDashboard()}
                className="w-9 h-9 inline-flex items-center justify-center border border-sky-ink/30 text-sky-ink hover:bg-sky-surface cursor-pointer"
                title="Yangilash"
                aria-label="Yangilash"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 inline-flex items-center justify-center border border-sky-ink/30 text-sky-ink hover:bg-sky-surface cursor-pointer"
              aria-label="Yopish"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6">
          {stage === 'checking' && (
            <p className="text-center py-8 text-sm font-mono text-ink-soft">
              Holat tekshirilmoqda...
            </p>
          )}

          {(stage === 'login' || stage === 'setup') && (
            <form onSubmit={handleAuthSubmit} className="space-y-4">
              <p className="text-xs text-ink-muted leading-relaxed">
                {stage === 'setup'
                  ? 'Birinchi marta ochilmoqda: admin panelini himoyalash uchun maxfiy kodingizni kiriting. Kod serverda shifrlangan holda saqlanadi (yoki Vercel / Secrets sozlamalarida ADMIN_PASSCODE qo‘yishingiz mumkin).'
                  : `Admin paneliga kirish uchun ${sourceInfo === 'env' ? 'serverda o‘rnatilgan ' : ''}maxfiy admin kodini kiriting.`}
              </p>

              <div>
                <label htmlFor="admin-passcode" className="block text-xs font-medium text-ink-muted mb-1.5">
                  Admin kodi
                </label>
                <div className="relative">
                  <input
                    id="admin-passcode"
                    type="password"
                    autoFocus
                    value={passcode}
                    onChange={(e) => setPasscode(e.target.value)}
                    placeholder="Kod kiriting..."
                    className="w-full h-11 pl-10 pr-3.5 bg-paper-pure border border-rule text-sm text-ink focus:border-lapis focus:outline-none"
                    required
                  />
                  <Lock className="w-4 h-4 text-ink-soft absolute left-3 top-3.5 pointer-events-none" />
                </div>
              </div>

              {error && (
                <p className="text-xs text-crimson font-mono" role="alert">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full h-11 bg-lapis text-paper-pure text-sm font-medium hover:bg-lapis-hover disabled:opacity-60 transition-colors cursor-pointer"
              >
                {submitting
                  ? 'Tekshirilmoqda...'
                  : stage === 'setup'
                    ? 'Kodni saqlash va ochish'
                    : 'Admin panelga kirish'}
              </button>
            </form>
          )}

          {stage === 'dashboard' && dashboard && (
            <div className="space-y-6">
              {error && (
                <p className="text-xs text-crimson font-mono bg-paper-alt border border-crimson/30 p-2.5">
                  {error}
                </p>
              )}

              {/* Summary metrics */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-paper-pure border border-rule p-4">
                  <p className="text-xs text-ink-soft mb-1 flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-lapis" />
                    <span>Jami foydalanuvchi</span>
                  </p>
                  <p className="font-serif text-3xl font-bold text-ink tabular-nums">
                    {dashboard.stats.totalUsers}
                  </p>
                </div>
                <div className="bg-paper-pure border border-rule p-4">
                  <p className="text-xs text-ink-soft mb-1 flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-[#C99B32]" />
                    <span>Yig‘ilgan yulduzlar</span>
                  </p>
                  <p className="font-serif text-3xl font-bold text-ink tabular-nums">
                    {dashboard.stats.totalStars}
                  </p>
                </div>
                <div className="bg-paper-pure border border-rule p-4">
                  <p className="text-xs text-ink-soft mb-1 flex items-center gap-1.5">
                    <MessageSquare className="w-3.5 h-3.5 text-lapis" />
                    <span>Jami sharhlar</span>
                  </p>
                  <p className="font-serif text-3xl font-bold text-ink tabular-nums">
                    {dashboard.stats.totalReviews}
                  </p>
                </div>
                <div className="bg-paper-pure border border-rule p-4">
                  <p className="text-xs text-ink-soft mb-1">O‘rtacha baho</p>
                  <p className="font-serif text-3xl font-bold text-ink tabular-nums">
                    {dashboard.stats.averageRating > 0 ? dashboard.stats.averageRating.toFixed(1) : '0.0'} ★
                  </p>
                </div>
              </div>

              {/* Visibility Toggles */}
              <div className="bg-paper-pure border border-rule p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-ink">
                      Foydalanuvchilar sonini saytda ko‘rsatish
                    </p>
                    <p className="text-xs text-ink-soft mt-0.5">
                      Yoqilsa, barcha mehmonlarga nechta odam ro‘yxatdan o‘tgani ko‘rinadi.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleToggleSetting('showUserCountOnSite')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border shrink-0 cursor-pointer transition-colors ${
                      dashboard.settings.showUserCountOnSite
                        ? 'bg-lapis text-paper-pure border-lapis'
                        : 'bg-paper text-ink border-rule hover:bg-paper-alt'
                    }`}
                  >
                    {dashboard.settings.showUserCountOnSite ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" />
                    )}
                    <span>{dashboard.settings.showUserCountOnSite ? 'Saytda ochiq' : 'Yashirin'}</span>
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4 md:border-l md:border-rule md:pl-4">
                  <div>
                    <p className="text-sm font-medium text-ink">
                      Ro‘yxat va yulduzlarni saytda ko‘rsatish
                    </p>
                    <p className="text-xs text-ink-soft mt-0.5">
                      Yoqilsa, kim ro‘yxatdan o‘tgani va necha yulduz yig‘gani ko‘rinadi.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleToggleSetting('showLeaderboardOnSite')}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border shrink-0 cursor-pointer transition-colors ${
                      dashboard.settings.showLeaderboardOnSite
                        ? 'bg-lapis text-paper-pure border-lapis'
                        : 'bg-paper text-ink border-rule hover:bg-paper-alt'
                    }`}
                  >
                    {dashboard.settings.showLeaderboardOnSite ? (
                      <Eye className="w-3.5 h-3.5" />
                    ) : (
                      <EyeOff className="w-3.5 h-3.5" />
                    )}
                    <span>{dashboard.settings.showLeaderboardOnSite ? 'Saytda ochiq' : 'Yashirin'}</span>
                  </button>
                </div>
              </div>

              {/* Tabs */}
              <div className="flex items-center justify-between gap-4 border-b border-rule">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setTab('users')}
                    className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                      tab === 'users'
                        ? 'border-lapis text-ink'
                        : 'border-transparent text-ink-muted hover:text-ink'
                    }`}
                  >
                    Ro‘yxatdan o‘tganlar ({dashboard.users.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab('reviews')}
                    className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors cursor-pointer ${
                      tab === 'reviews'
                        ? 'border-lapis text-ink'
                        : 'border-transparent text-ink-muted hover:text-ink'
                    }`}
                  >
                    Sharhlar ({dashboard.reviews.length})
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setAdminToken(null);
                    setStage('login');
                  }}
                  className="text-xs font-mono text-ink-soft hover:text-crimson cursor-pointer"
                >
                  Admin chiqish
                </button>
              </div>

              {tab === 'users' && (
                <div className="overflow-x-auto border border-rule bg-paper-pure">
                  {dashboard.users.length === 0 ? (
                    <p className="p-6 text-center text-sm text-ink-soft">
                      Hozircha hech kim ro‘yxatdan o‘tmagan.
                    </p>
                  ) : (
                    <table className="w-full text-left text-xs">
                      <thead className="bg-paper-alt border-b border-rule font-mono text-ink-soft">
                        <tr>
                          <th className="px-4 py-3">Username</th>
                          <th className="px-4 py-3">Yulduzlar</th>
                          <th className="px-4 py-3">Qidiruvlar</th>
                          <th className="px-4 py-3">Oxirgi yil</th>
                          <th className="px-4 py-3">Qo‘shilgan</th>
                          <th className="px-4 py-3 text-right">Amal</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-rule">
                        {dashboard.users.map((u) => (
                          <tr key={u.id} className="hover:bg-paper">
                            <td className="px-4 py-3 font-medium text-ink">{u.username}</td>
                            <td className="px-4 py-3 font-mono tabular-nums text-lapis">
                              {u.starsGiven} ★
                            </td>
                            <td className="px-4 py-3 font-mono tabular-nums">{u.researchCount}</td>
                            <td className="px-4 py-3 font-mono tabular-nums">{u.lastYear ?? '—'}</td>
                            <td className="px-4 py-3 font-mono text-ink-soft whitespace-nowrap">
                              {formatDate(u.createdAt)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              <button
                                type="button"
                                onClick={() => void handleDeleteUser(u.id)}
                                className="inline-flex items-center gap-1 text-crimson hover:underline cursor-pointer"
                                title="Foydalanuvchini o‘chirish"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              )}

              {tab === 'reviews' && (
                <div className="space-y-2.5">
                  {dashboard.reviews.length === 0 ? (
                    <p className="p-6 text-center text-sm text-ink-soft bg-paper-pure border border-rule">
                      Hozircha sharhlar yuborilmagan.
                    </p>
                  ) : (
                    dashboard.reviews.map((rev) => (
                      <div
                        key={rev.id}
                        className="bg-paper-pure border border-rule p-4 flex items-start justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs font-mono mb-1">
                            <span className="font-semibold text-ink">{rev.username}</span>
                            <span className="text-[#C99B32]">{'★'.repeat(rev.rating)}</span>
                            <span className="text-lapis">{rev.year}-yil</span>
                            <span className="text-ink-soft">{formatDate(rev.createdAt)}</span>
                          </div>
                          <p className="text-sm text-ink-muted">{rev.text}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleDeleteReview(rev.id)}
                          className="p-1.5 text-ink-soft hover:text-crimson cursor-pointer shrink-0"
                          title="Sharhni o‘chirish"
                          aria-label="Sharhni o‘chirish"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
