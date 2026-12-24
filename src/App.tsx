import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  MAX_YEAR,
  MIN_YEAR,
  getDaysInMonth,
  getYearChronicle,
  type BirthDate,
} from './data';
import type { BirthdayResearchResponse, CelebrityPhotoResult } from './data/liveTypes';
import type { CommunityPublicSnapshot, UserPublicProfile } from './data/communityTypes';
import { getPersonalStats } from './utils/astronomy';
import { exportSlideshowVideo } from './utils/exportBundle';
import {
  fetchBirthdayResearchClientSide,
  fetchCelebrityPhotoClientSide,
} from './utils/clientResearch';
import {
  fetchCommunityPublic,
  logoutUser,
  trackUserResearch,
} from './utils/communityClient';
import { getSolnomaFacts } from './data/solnomaFacts';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { ExportBar } from './components/ExportBar';
import { YearPassportSection } from './components/YearPassportSection';
import { EventsSection } from './components/EventsSection';
import { NewspaperSection } from './components/NewspaperSection';
import { CultureSection } from './components/CultureSection';
import { EraGamesSection } from './components/EraGamesSection';
import { YearRatingSection } from './components/YearRatingSection';
import { WorldMapSection } from './components/WorldMapSection';
import { StarsAndSkySection } from './components/StarsAndSkySection';
import { LifeAndFashionSection } from './components/LifeAndFashionSection';
import { CompareYearsSection } from './components/CompareYearsSection';
import { Footer } from './components/Footer';
import { ResearchLoadingModal } from './components/ResearchLoadingModal';
import { SlideVideoModal } from './components/SlideVideoModal';
import { AuthModal } from './components/AuthModal';
import { AdminPanelModal } from './components/AdminPanelModal';

const STORAGE_KEY = 'vaqt_solnomasi_birthdate';
const DEFAULT_DATE: BirthDate = { day: 15, month: 3, year: 1998 };

function sanitizeDate(raw: Partial<BirthDate> | null | undefined): BirthDate {
  const year = Math.max(MIN_YEAR, Math.min(MAX_YEAR, Number(raw?.year) || DEFAULT_DATE.year));
  const month = Math.max(1, Math.min(12, Number(raw?.month) || DEFAULT_DATE.month));
  const maxDay = getDaysInMonth(year, month);
  const day = Math.max(1, Math.min(maxDay, Number(raw?.day) || DEFAULT_DATE.day));
  return { day, month, year };
}

function getInitialDate(): BirthDate {
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.has('y')) {
      return sanitizeDate({
        year: Number(params.get('y')),
        month: Number(params.get('m') || 1),
        day: Number(params.get('d') || 1),
      });
    }
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      return sanitizeDate(JSON.parse(saved) as Partial<BirthDate>);
    }
  } catch {
    // Ignore storage/URL parsing errors
  }
  return DEFAULT_DATE;
}

export function App() {
  const [birthDate, setBirthDate] = useState<BirthDate>(getInitialDate);
  const yearInputRef = useRef<HTMLSelectElement | null>(null);

  const chronicle = useMemo(() => getYearChronicle(birthDate.year), [birthDate.year]);
  const stats = useMemo(() => getPersonalStats(birthDate), [birthDate]);

  // Grounded deep research state keyed by YYYY-M-D
  const [researchByDate, setResearchByDate] = useState<Record<string, BirthdayResearchResponse>>({});
  const [researchModalOpen, setResearchModalOpen] = useState(false);
  const [researchStatus, setResearchStatus] = useState<'loading' | 'done' | 'error'>('loading');
  const [researchError, setResearchError] = useState<string | null>(null);
  const [isResearching, setIsResearching] = useState(false);

  // Real celebrity photos fetched via Wikipedia proxy
  const [celebrityPhotos, setCelebrityPhotos] = useState<Record<string, CelebrityPhotoResult>>({});
  const attemptedPhotosRef = useRef<Set<string>>(new Set());

  // Slide / Video viewer & MP4 export state
  const [slidesOpen, setSlidesOpen] = useState(false);
  const [isExportingMp4, setIsExportingMp4] = useState(false);
  const [mp4Progress, setMp4Progress] = useState(0);
  const [mp4ProgressText, setMp4ProgressText] = useState('');

  // User auth, public community snapshot & secret admin panel (Ctrl+Shift+A)
  const [currentUser, setCurrentUser] = useState<UserPublicProfile | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authReason, setAuthReason] = useState<string | null>(null);
  const [pendingResearchDate, setPendingResearchDate] = useState<BirthDate | null>(null);
  const [adminOpen, setAdminOpen] = useState(false);
  const [community, setCommunity] = useState<CommunityPublicSnapshot | null>(null);

  const dateKey = `${birthDate.year}-${birthDate.month}-${birthDate.day}`;
  const currentResearch = researchByDate[dateKey] ?? null;

  const refreshCommunity = useCallback(() => {
    fetchCommunityPublic()
      .then((snap) => setCommunity(snap))
      .catch(() => {
        // ignore offline errors
      });
  }, []);

  useEffect(() => {
    refreshCommunity();
  }, [refreshCommunity]);

  // Global secret shortcut: Ctrl + Shift + A opens Admin Panel passcode prompt
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key.toLowerCase() === 'a' || e.code === 'KeyA')) {
        e.preventDefault();
        setAdminOpen(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(birthDate));
      const url = new URL(window.location.href);
      url.searchParams.set('y', String(birthDate.year));
      url.searchParams.set('m', String(birthDate.month));
      url.searchParams.set('d', String(birthDate.day));
      window.history.replaceState({}, '', url.toString());
    } catch {
      // Ignore history/storage errors in restricted environments
    }
    document.title = `${birthDate.year}-yil solnomasi — Vaqt Solnomasi`;
  }, [birthDate]);

  // Fetch real portrait photos (server API first, direct Wikipedia CORS fallback for Vercel/static)
  useEffect(() => {
    let active = true;
    for (const person of chronicle.celebrities) {
      if (attemptedPhotosRef.current.has(person.name)) continue;
      attemptedPhotosRef.current.add(person.name);

      fetch(`/api/celebrity-photo?name=${encodeURIComponent(person.name)}&year=${chronicle.year}`)
        .then(async (res) => {
          if (res.ok) {
            const contentType = res.headers.get('content-type') || '';
            if (contentType.includes('application/json')) {
              return (await res.json()) as CelebrityPhotoResult;
            }
          }
          return fetchCelebrityPhotoClientSide(person.name);
        })
        .catch(() => fetchCelebrityPhotoClientSide(person.name))
        .then((data) => {
          if (active && data) {
            setCelebrityPhotos((prev) => ({ ...prev, [person.name]: data }));
          }
        });
    }
    return () => {
      active = false;
    };
  }, [chronicle.celebrities, chronicle.year]);

  const runBirthdayResearch = useCallback(async (targetDate: BirthDate) => {
    const safe = sanitizeDate(targetDate);
    const targetChronicle = getYearChronicle(safe.year);
    setBirthDate(safe);
    setResearchModalOpen(true);
    setResearchStatus('loading');
    setResearchError(null);
    setIsResearching(true);
    void trackUserResearch(safe.year);

    try {
      let json: BirthdayResearchResponse | null = null;

      // 1. Try server /api/research-birthday (works in AI Studio Express & Vercel Serverless, capped at 13s)
      const controller = new AbortController();
      const timeoutId = window.setTimeout(() => controller.abort(), 13000);
      try {
        const res = await fetch('/api/research-birthday', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(safe),
          signal: controller.signal,
        });
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          const parsed = (await res.json()) as BirthdayResearchResponse;
          if (parsed && parsed.data) json = parsed;
        }
      } catch {
        // Fallback to fast direct browser API fetch below
      } finally {
        window.clearTimeout(timeoutId);
      }

      // 2. Fallback: fetch real Open-Meteo + Wikipedia EN/UZ directly from the browser (~2s)
      if (!json) {
        try {
          json = await fetchBirthdayResearchClientSide(safe, targetChronicle);
        } catch {
          json = null;
        }
      }

      // 3. Guaranteed offline/CSV fallback so the user never hits a dead-end error screen on Vercel
      if (!json) {
        const csvFacts = getSolnomaFacts(safe.year);
        json = {
          cached: false,
          data: {
            overview: `${safe.year}-yil solnomasi va 1800–2026 pasport arxivi asosida tayyorlandi.${csvFacts ? ` Muhim voqea: ${csvFacts.keyEvent}.` : ''}`,
            dateHighlights: targetChronicle.events.slice(0, 4).map((e) => ({
              date: e.date,
              title: e.title,
              summary: e.summary,
              region: 'Arxiv',
            })),
            birds: [
              { name: 'Oq laylak', scientificName: 'Ciconia ciconia', region: 'O‘zbekiston', note: 'Tinchlik va bahor ramzi sifatida e’zozlanadigan qush.' },
              { name: 'Qirg‘ovul', scientificName: 'Phasianus colchicus', region: 'Zarafshon va Amudaryo', note: 'O‘zbekiston tabiatining noyob qushlaridan biri.' },
              { name: 'Burgut', scientificName: 'Aquila chrysaetos', region: 'Tog‘li hududlar', note: 'Baland tog‘larda yashovchi yirik yirtqich qush.' },
            ],
            foods: [
              { name: 'Palov (Osh)', origin: 'O‘zbekiston', note: `${safe.year}-yilda ham bayram va kundalik dasturxonning bosh taomi.` },
              { name: 'Somsa', origin: 'O‘zbekiston', note: 'Tandir va pechda pishirilgan an’anaviy taom.' },
              { name: 'Manti va lag‘mon', origin: 'O‘zbekiston', note: 'Oilaviy yig‘inlarda eng mashhur milliy taomlar.' },
            ],
            winterSnow: {
              summary: `${safe.year}-yil ob-havo arxivi va tarixiy ma’lumotlar bilan tanishing.`,
              uzbekistanSnow: 'Tashqi ob-havo serveri vaqtincha band bo‘ldi — mahalliy arxiv ko‘rsatilmoqda.',
              worldRecord: `${safe.year}-yilgi asosiy voqea: ${csvFacts?.keyEvent || targetChronicle.leadEvent.title}`,
              avgTemp: '—',
            },
            fruits: [
              { name: 'Anor', region: 'Quva / Surxondaryo', variety: 'Qora anor', seasonNote: 'O‘zbekiston bog‘larining mashhur mevasi.', color: '#9E2A2B' },
              { name: 'Uzum', region: 'Farg‘ona / Parkent', variety: 'Kishmish', seasonNote: 'Mashhur mahalliy uzum navi.', color: '#5A3E6B' },
              { name: 'Olma', region: 'Namangan / Toshkent', variety: 'Qizil olma', seasonNote: 'Yil davomida sevimli meva.', color: '#B5382A' },
            ],
            worldPins: [
              {
                country: 'O‘zbekiston',
                isoNumeric: '860',
                lat: 41.3,
                lon: 64.5,
                title: `${safe.year}-yil O‘zbekistonda`,
                summary: targetChronicle.leadEvent.title,
                fruit: 'Anor va uzum',
                fruitNote: 'Mahalliy bog‘ hosili.',
              },
            ],
            verifiedFacts: [
              csvFacts ? `Pasport: ${csvFacts.keyEvent}` : targetChronicle.leadEvent.title,
              csvFacts ? `AQSh prezidenti: ${csvFacts.usPresident}` : targetChronicle.headline,
            ],
          },
          sources: [{ title: `Wikipedia — ${safe.year}-yil`, url: `https://en.wikipedia.org/wiki/${safe.year}` }],
          fetchedAt: new Date().toISOString(),
        };
      }

      const key = `${safe.year}-${safe.month}-${safe.day}`;
      setResearchByDate((prev) => ({ ...prev, [key]: json! }));
      setResearchStatus('done');
    } catch {
      setResearchStatus('error');
      setResearchError('Manbalarga ulanib bo‘lmadi. Internet aloqangizni tekshirib qayta urinib ko‘ring.');
    } finally {
      setIsResearching(false);
    }
  }, []);

  const startBirthdayResearch = useCallback(
    (targetDate: BirthDate) => {
      const safe = sanitizeDate(targetDate);
      if (!currentUser) {
        setPendingResearchDate(safe);
        setAuthReason('Ma’lumotlarni yig‘ishni boshlash uchun username va 6 xonali oddiy kod bilan ro‘yxatdan o‘ting yoki kiring.');
        setAuthModalOpen(true);
        return;
      }
      void runBirthdayResearch(safe);
    },
    [currentUser, runBirthdayResearch]
  );

  const exportContext = useMemo(
    () => ({
      birthDate,
      chronicle,
      stats,
      research: currentResearch,
      celebrityPhotos,
    }),
    [birthDate, chronicle, stats, currentResearch, celebrityPhotos]
  );

  const handleExportMp4 = useCallback(async () => {
    if (isExportingMp4) return;
    setIsExportingMp4(true);
    setMp4Progress(2);
    setMp4ProgressText('Video tayyorlanmoqda...');
    try {
      await exportSlideshowVideo(exportContext, (pct, label) => {
        setMp4Progress(pct);
        setMp4ProgressText(label);
      });
    } catch (err) {
      setMp4ProgressText(
        err instanceof Error ? err.message : 'MP4 video yaratishda xatolik yuz berdi.'
      );
    } finally {
      window.setTimeout(() => {
        setIsExportingMp4(false);
        setMp4Progress(0);
        setMp4ProgressText('');
      }, 1200);
    }
  }, [exportContext, isExportingMp4]);

  const handleSelectYearClick = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => {
      yearInputRef.current?.focus();
    }, 320);
  };

  const handleJumpYear = (year: number) => {
    const next = sanitizeDate({ day: birthDate.day, month: birthDate.month, year });
    setBirthDate(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-paper text-ink">
      <Header
        onSelectYearClick={handleSelectYearClick}
        currentUser={currentUser}
        onOpenAuth={() => {
          setAuthReason(null);
          setAuthModalOpen(true);
        }}
        onLogout={() => {
          void logoutUser();
          setCurrentUser(null);
        }}
      />

      <main className="flex-1">
        <HeroSection
          birthDate={birthDate}
          chronicle={chronicle}
          stats={stats}
          onChangeDate={(next) => setBirthDate(sanitizeDate(next))}
          onStartResearch={(next) => void startBirthdayResearch(next)}
          onOpenSlides={() => setSlidesOpen(true)}
          yearInputRef={yearInputRef}
        />

        <ExportBar
          context={exportContext}
          onOpenSlides={() => setSlidesOpen(true)}
          onExportMp4={() => void handleExportMp4()}
          isExportingMp4={isExportingMp4}
          mp4ProgressText={mp4ProgressText}
        />

        <YearPassportSection year={birthDate.year} />

        <EventsSection chronicle={chronicle} />

        <NewspaperSection birthDate={birthDate} chronicle={chronicle} />

        <CultureSection
          chronicle={chronicle}
          onOpenSlides={() => setSlidesOpen(true)}
        />

        <EraGamesSection year={birthDate.year} />

        {/* Community Star Rating + Quick Reviews + Admin-controlled Leaderboard */}
        <YearRatingSection
          year={birthDate.year}
          currentUser={currentUser}
          community={community}
          onCommunityUpdated={refreshCommunity}
        />

        {/* Interactive World Map + Live Seasonal Fruits + Birds + Foods + Winter Snow */}
        <WorldMapSection
          birthDate={birthDate}
          chronicle={chronicle}
          research={currentResearch}
          onTriggerResearch={() => void startBirthdayResearch(birthDate)}
          isResearching={isResearching}
        />

        <StarsAndSkySection
          birthDate={birthDate}
          chronicle={chronicle}
          celebrityPhotos={celebrityPhotos}
        />

        <LifeAndFashionSection chronicle={chronicle} />

        <CompareYearsSection primary={chronicle} />
      </main>

      <Footer onJumpYear={handleJumpYear} />

      <ResearchLoadingModal
        open={researchModalOpen}
        birthDate={birthDate}
        status={researchStatus}
        errorMessage={researchError}
        sourceCount={currentResearch?.sources.length ?? 0}
        onClose={() => {
          setResearchModalOpen(false);
          if (researchStatus === 'done') {
            document.getElementById('xarita')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        }}
        onRetry={() => void startBirthdayResearch(birthDate)}
      />

      <SlideVideoModal
        open={slidesOpen}
        onClose={() => setSlidesOpen(false)}
        context={exportContext}
        onExportMp4={() => void handleExportMp4()}
        isExportingMp4={isExportingMp4}
        mp4Progress={mp4Progress}
        mp4ProgressText={mp4ProgressText}
      />

      <AuthModal
        open={authModalOpen}
        reasonText={authReason}
        onClose={() => {
          setAuthModalOpen(false);
          setPendingResearchDate(null);
        }}
        onAuthenticated={(user) => {
          setCurrentUser(user);
          setAuthModalOpen(false);
          setAuthReason(null);
          refreshCommunity();
          if (pendingResearchDate) {
            const target = pendingResearchDate;
            setPendingResearchDate(null);
            void runBirthdayResearch(target);
          }
        }}
      />

      <AdminPanelModal
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        onSettingsChanged={() => refreshCommunity()}
      />
    </div>
  );
}

export default App;
