import { useState, type FormEvent } from 'react';
import { KeyRound, LogIn, UserPlus, X } from 'lucide-react';
import type { UserPublicProfile } from '../data/communityTypes';
import { loginUser, registerUser } from '../utils/communityClient';

interface AuthModalProps {
  open: boolean;
  reasonText?: string | null;
  onClose: () => void;
  onAuthenticated: (user: UserPublicProfile) => void;
}

export function AuthModal({ open, reasonText, onClose, onAuthenticated }: AuthModalProps) {
  const [mode, setMode] = useState<'register' | 'login'>('register');
  const [username, setUsername] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanName = username.trim();
    const cleanCode = code.trim();
    if (cleanName.length < 3 || cleanName.length > 24) {
      setError('Username 3 dan 24 tagacha belgidan iborat bo‘lishi kerak.');
      return;
    }
    if (!/^\d{6}$/.test(cleanCode)) {
      setError('Kod aniq 6 ta raqamdan iborat bo‘lishi kerak (masalan: 123456).');
      return;
    }

    setLoading(true);
    try {
      const auth =
        mode === 'register'
          ? await registerUser(cleanName, cleanCode)
          : await loginUser(cleanName, cleanCode);
      setCode('');
      onAuthenticated(auth.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Xatolik yuz berdi.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/80 backdrop-blur-xs p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="w-full max-w-md bg-paper border-2 border-ink shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between gap-3 px-6 py-4 bg-paper-pure border-b border-rule">
          <div>
            <p className="text-[11px] font-mono text-lapis">Vaqt Solnomasi · Akkaunt</p>
            <h2 id="auth-modal-title" className="font-serif text-xl font-bold text-ink">
              {mode === 'register' ? 'Ro‘yxatdan o‘tish' : 'Tizimga kirish'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center border border-rule text-ink-muted hover:text-ink hover:bg-paper-alt cursor-pointer"
            aria-label="Yopish"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6">
          {reasonText && (
            <p className="mb-4 text-xs text-ink-muted bg-paper-alt border border-rule px-3.5 py-2.5 leading-relaxed">
              {reasonText}
            </p>
          )}

          <div className="grid grid-cols-2 gap-1 p-1 bg-paper-alt border border-rule mb-5">
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium cursor-pointer transition-colors ${
                mode === 'register' ? 'bg-paper-pure text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Ro‘yxatdan o‘tish</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError(null);
              }}
              className={`inline-flex items-center justify-center gap-1.5 py-2 text-xs font-medium cursor-pointer transition-colors ${
                mode === 'login' ? 'bg-paper-pure text-ink shadow-xs' : 'text-ink-muted hover:text-ink'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Kirish</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="auth-username" className="block text-xs font-medium text-ink-muted mb-1.5">
                Username (ismingiz)
              </label>
              <input
                id="auth-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Masalan: ali_98"
                maxLength={24}
                className="w-full h-11 px-3.5 bg-paper-pure border border-rule text-sm text-ink focus:border-lapis focus:outline-none"
                required
              />
            </div>

            <div>
              <label htmlFor="auth-code" className="block text-xs font-medium text-ink-muted mb-1.5">
                6 xonali oddiy kod
              </label>
              <div className="relative">
                <input
                  id="auth-code"
                  type="password"
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Masalan: 123456"
                  className="w-full h-11 pl-10 pr-3.5 bg-paper-pure border border-rule text-sm font-mono tracking-[0.25em] text-ink focus:border-lapis focus:outline-none"
                  required
                />
                <KeyRound className="w-4 h-4 text-ink-soft absolute left-3 top-3.5 pointer-events-none" />
              </div>
              <p className="mt-1 text-[11px] font-mono text-ink-soft">
                Faqat 6 ta raqam kiriting. Kodingiz serverda shifrlangan holda saqlanadi.
              </p>
            </div>

            {error && (
              <p className="text-xs text-crimson font-mono" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 inline-flex items-center justify-center gap-2 bg-lapis text-paper-pure text-sm font-medium hover:bg-lapis-hover disabled:opacity-60 transition-colors cursor-pointer"
            >
              {mode === 'register' ? <UserPlus className="w-4 h-4" /> : <LogIn className="w-4 h-4" />}
              <span>
                {loading
                  ? 'Tekshirilmoqda...'
                  : mode === 'register'
                    ? 'Ro‘yxatdan o‘tish va boshlash'
                    : 'Kirish va davom etish'}
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
