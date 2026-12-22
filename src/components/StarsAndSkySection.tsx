import { useEffect, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { UZBEK_MONTHS_GENITIVE, type BirthDate, type YearChronicle } from '../data';
import type { CelebrityPhotoResult } from '../data/liveTypes';
import {
  BRIGHT_STARS,
  CONSTELLATIONS,
  UZ_CITIES,
  formatLst,
  getLocalSiderealTimeDeg,
  getMoonInfo,
  projectStar,
} from '../utils/astronomy';

interface StarsAndSkySectionProps {
  birthDate: BirthDate;
  chronicle: YearChronicle;
  celebrityPhotos?: Record<string, CelebrityPhotoResult>;
}

function MoonPhaseGraphic({ phase }: { phase: number }) {
  // phase: 0 new, 0.25 first quarter, 0.5 full, 0.75 last quarter
  const r = 24;
  const cx = 28;
  const cy = 28;
  const isWaxing = phase < 0.5;
  const sweepOuter = isWaxing ? 1 : 0;
  const rx = Math.abs(Math.cos(phase * 2 * Math.PI)) * r;
  const sweepInner = phase < 0.25 || phase > 0.75 ? (isWaxing ? 0 : 1) : isWaxing ? 1 : 0;

  return (
    <svg width="56" height="56" viewBox="0 0 56 56" aria-hidden="true" className="shrink-0">
      <circle cx={cx} cy={cy} r={r} fill="#182236" stroke="#C9B282" strokeWidth="1" />
      {phase > 0.02 && phase < 0.98 && (
        <path
          d={`M ${cx} ${cy - r} A ${r} ${r} 0 0 ${sweepOuter} ${cx} ${cy + r} A ${rx.toFixed(
            2
          )} ${r} 0 0 ${sweepInner} ${cx} ${cy - r} Z`}
          fill="#F2EFE9"
        />
      )}
    </svg>
  );
}

export function StarsAndSkySection({
  birthDate,
  chronicle,
  celebrityPhotos = {},
}: StarsAndSkySectionProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [cityId, setCityId] = useState('toshkent');
  const [showLines, setShowLines] = useState(true);
  const [showLabels, setShowLabels] = useState(true);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  const city = UZ_CITIES.find((c) => c.id === cityId) ?? UZ_CITIES[0];
  const moon = getMoonInfo(birthDate);
  const lstDeg = getLocalSiderealTimeDeg(birthDate, city.lon);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const size = 480;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 34;

    // Background plate
    ctx.fillStyle = '#0B101B';
    ctx.fillRect(0, 0, size, size);

    // Subtle radial dome gradient
    const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, radius);
    grad.addColorStop(0, '#141E33');
    grad.addColorStop(0.75, '#0D1424');
    grad.addColorStop(1, '#080C15');
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Clip to horizon disk
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.clip();

    // Subtle altitude rings & crosshairs
    ctx.strokeStyle = 'rgba(201, 178, 130, 0.14)';
    ctx.lineWidth = 0.75;
    [0.33, 0.66].forEach((f) => {
      ctx.beginPath();
      ctx.arc(cx, cy, radius * f, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(cx - radius, cy);
    ctx.lineTo(cx + radius, cy);
    ctx.moveTo(cx, cy - radius);
    ctx.lineTo(cx, cy + radius);
    ctx.stroke();

    // Deterministic faint background starfield (rotated by LST)
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < 240; i += 1) {
      const ra = rand() * 24;
      const dec = -25 + rand() * 115;
      const pt = projectStar(ra, Math.min(89.5, dec), city.lat, lstDeg, radius, cx, cy);
      if (!pt) continue;
      const alpha = 0.18 + rand() * 0.45;
      const r = 0.5 + rand() * 0.9;
      ctx.fillStyle = `rgba(242, 239, 233, ${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Project real catalog stars
    const projected = new Map<string, { x: number; y: number; alt: number }>();
    BRIGHT_STARS.forEach((star) => {
      const pt = projectStar(star.ra, star.dec, city.lat, lstDeg, radius, cx, cy);
      if (pt) projected.set(star.id, pt);
    });

    // Draw constellation lines
    if (showLines) {
      ctx.strokeStyle = 'rgba(201, 178, 130, 0.5)';
      ctx.lineWidth = 1;
      CONSTELLATIONS.forEach((con) => {
        con.lines.forEach(([aId, bId]) => {
          const a = projected.get(aId);
          const b = projected.get(bId);
          if (!a || !b) return;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        });
      });
    }

    // Draw bright stars
    BRIGHT_STARS.forEach((star) => {
      const pt = projected.get(star.id);
      if (!pt) return;
      const starRadius = Math.max(1.4, 3.6 - star.mag * 0.65);

      // Soft halo for brightest stars
      if (star.mag < 1.2) {
        const halo = ctx.createRadialGradient(pt.x, pt.y, 0.5, pt.x, pt.y, starRadius * 3.2);
        halo.addColorStop(0, 'rgba(242, 239, 233, 0.45)');
        halo.addColorStop(1, 'rgba(242, 239, 233, 0)');
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, starRadius * 3.2, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.fillStyle = star.id === 'betelgeuse' || star.id === 'antares' || star.id === 'aldebaran'
        ? '#F3D2A2'
        : '#F8F6F0';
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, starRadius, 0, Math.PI * 2);
      ctx.fill();

      if (showLabels && star.label && pt.alt > 0.14) {
        ctx.font = '11px "IBM Plex Mono", monospace';
        ctx.fillStyle = 'rgba(201, 178, 130, 0.92)';
        ctx.fillText(star.label, pt.x + starRadius + 5, pt.y + 3);
      }
    });

    ctx.restore();

    // Outer engraved compass ring
    ctx.strokeStyle = 'rgba(201, 178, 130, 0.65)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(201, 178, 130, 0.28)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.arc(cx, cy, radius + 6, 0, Math.PI * 2);
    ctx.stroke();

    // Cardinal labels (Uzbek: Sh = Shimol, J = Janub, Shq = Sharq, G' = G'arb)
    ctx.font = '500 12px "IBM Plex Mono", monospace';
    ctx.fillStyle = '#C9B282';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Sh', cx, 14);
    ctx.fillText('J', cx, size - 14);
    ctx.fillText('Shq', 15, cy);
    ctx.fillText('G‘', size - 15, cy);
  }, [city.lat, lstDeg, showLines, showLabels]);

  const dateText = `${birthDate.year}-yil, ${birthDate.day}-${UZBEK_MONTHS_GENITIVE[birthDate.month - 1]}`;

  return (
    <section id="yulduzlar" className="py-16 lg:py-20 border-b border-rule scroll-mt-16">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* Part A: Celebrities & their looks */}
        <div className="mb-16">
          <div className="mb-10">
            <p className="text-xs font-mono text-ink-soft mb-2">04 · Davr qiyofalari va osmon</p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink tracking-tight">
              {chronicle.year}-yil yulduzlari qanday ko‘ringan?
            </h2>
            <p className="mt-2 text-base text-ink-muted max-w-2xl">
              O‘sha yili jahon va O‘zbekiston sahnasida porlagan mashhur insonlarning o‘ziga xos qiyofasi,
              uslubi hamda eng muhim yutuqlari.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {chronicle.celebrities.map((person, idx) => {
              const initials = person.name
                .replace(/[“”"]/g, '')
                .split(' ')
                .slice(0, 2)
                .map((w) => w[0])
                .join('')
                .toUpperCase();

              const photo = celebrityPhotos[person.name];
              const imgSrc = photo?.proxyUrl && !failedImages[person.name] ? photo.proxyUrl : null;

              return (
                <article
                  key={`${person.name}-${idx}`}
                  className="bg-paper-pure border border-rule flex flex-col justify-between overflow-hidden"
                >
                  <div>
                    <div className="relative h-64 bg-paper-alt border-b border-rule overflow-hidden">
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={`${person.name} portreti`}
                          referrerPolicy="no-referrer"
                          onError={() =>
                            setFailedImages((prev) => ({ ...prev, [person.name]: true }))
                          }
                          className="w-full h-full object-cover object-top"
                        />
                      ) : (
                        <div className="w-full h-full bg-lapis/95 text-paper-pure flex flex-col items-center justify-center p-4 text-center">
                          <span className="font-serif text-5xl font-bold tracking-tight">
                            {initials}
                          </span>
                          <span className="mt-2 text-[11px] font-mono text-paper-pure/75">
                            Arxiv qiyofasi
                          </span>
                        </div>
                      )}
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-ink/80 via-ink/35 to-transparent px-4 py-3 text-paper-pure">
                        <p className="text-[11px] font-mono opacity-90">
                          {person.role} · {person.region}
                        </p>
                      </div>
                    </div>

                    <div className="p-6">
                      <div className="flex items-start justify-between gap-2 mb-3">
                        <h3 className="font-serif text-2xl font-bold text-ink leading-snug">
                          {person.name}
                        </h3>
                        {photo?.wikiUrl && (
                          <a
                            href={photo.wikiUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-lapis hover:text-lapis-hover mt-1 shrink-0 no-print"
                            title="Vikipediya ma’lumoti"
                            aria-label={`${person.name} haqida batafsil`}
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        )}
                      </div>

                      <div className="space-y-3 text-sm leading-relaxed">
                        <div>
                          <p className="text-xs font-mono text-lapis mb-0.5">O‘sha yilgi ko‘rinishi</p>
                          <p className="text-ink-muted">{person.look}</p>
                        </div>
                        <div className="pt-2 border-t border-rule/70">
                          <p className="text-xs font-mono text-ink-soft mb-0.5">Asosiy yutug‘i</p>
                          <p className="text-ink">{person.milestone}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Part B: Real Astronomical Night Sky Star Map */}
        <div className="bg-sky-deep text-sky-ink border border-rule-strong p-6 sm:p-10 lg:p-12">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 flex flex-col items-center">
              <canvas
                ref={canvasRef}
                className="w-full max-w-[440px] aspect-square block"
                aria-label={`${dateText} kuni ${city.name} osmonidagi yulduzlar xaritasi`}
              />
            </div>

            <div className="lg:col-span-6 flex flex-col justify-between gap-8">
              <div>
                <p className="text-xs font-mono text-sky-gold tracking-wide mb-2">
                  Tungi osmon xaritasi · 22:00 mahalliy vaqt
                </p>
                <h3 className="font-serif text-2xl sm:text-3xl font-bold text-sky-ink leading-snug mb-3">
                  Tug‘ilgan kechangizdagi yulduzlar joylashuvi
                </h3>
                <p className="text-sm sm:text-base text-sky-ink/80 leading-relaxed tracking-[0.005em]">
                  Ushbu xarita {dateText} kuni kechqurun {city.name} osmonida haqiqiy astronomik
                  yulduz vaqti asosida ko‘ringan yorqin yulduzlar va turkumlarni (Katta Ayiq,
                  Kassiopeya, Orion, Oqqush, Arslon va boshqalar) aks ettiradi.
                </p>
              </div>

              {/* Moon Phase */}
              <div className="flex items-center gap-5 py-5 border-t border-b border-sky-ink/15">
                <MoonPhaseGraphic phase={moon.phase} />
                <div>
                  <p className="text-xs font-mono text-sky-gold">O‘sha tungi Oy fazasi</p>
                  <p className="font-serif text-xl font-semibold text-sky-ink mt-0.5">
                    {moon.name}
                  </p>
                  <p className="text-xs font-mono text-sky-ink/70 tabular-nums mt-0.5">
                    Yorug‘lik: {moon.illumination}% · Oy yoshi: {moon.ageDays.toFixed(1)} kun
                  </p>
                </div>
              </div>

              {/* Coordinates */}
              <dl className="grid grid-cols-2 gap-6 text-xs font-mono tabular-nums">
                <div>
                  <dt className="text-sky-ink/60 mb-1">Kuzatuv nuqtasi</dt>
                  <dd className="text-sky-ink">
                    {city.lat.toFixed(2)}° Sh · {city.lon.toFixed(2)}° Shq
                  </dd>
                </div>
                <div>
                  <dt className="text-sky-ink/60 mb-1">Mahalliy yulduz vaqti</dt>
                  <dd className="text-sky-ink">{formatLst(lstDeg)}</dd>
                </div>
              </dl>

              {/* Controls */}
              <div className="flex flex-wrap items-center gap-4 pt-2 no-print">
                <div>
                  <label htmlFor="sky-city" className="sr-only">
                    Shaharni tanlash
                  </label>
                  <select
                    id="sky-city"
                    value={cityId}
                    onChange={(e) => setCityId(e.target.value)}
                    className="h-10 px-3 bg-sky-surface border border-sky-ink/25 text-xs text-sky-ink focus:border-sky-gold"
                  >
                    {UZ_CITIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setShowLines((v) => !v)}
                  aria-pressed={showLines}
                  className={`h-10 px-3.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    showLines
                      ? 'bg-sky-gold text-sky-deep border-sky-gold'
                      : 'bg-transparent text-sky-ink border-sky-ink/25 hover:border-sky-ink/60'
                  }`}
                >
                  Chiziqlar
                </button>

                <button
                  type="button"
                  onClick={() => setShowLabels((v) => !v)}
                  aria-pressed={showLabels}
                  className={`h-10 px-3.5 text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    showLabels
                      ? 'bg-sky-gold text-sky-deep border-sky-gold'
                      : 'bg-transparent text-sky-ink border-sky-ink/25 hover:border-sky-ink/60'
                  }`}
                >
                  Nomlar
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
