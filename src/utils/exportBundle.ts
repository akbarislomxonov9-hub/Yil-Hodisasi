import { jsPDF } from 'jspdf';
import { Muxer, ArrayBufferTarget } from 'mp4-muxer';
import { UZBEK_MONTHS_GENITIVE, type BirthDate, type YearChronicle } from '../data';
import { getSolnomaFacts, isMeaningfulValue } from '../data/solnomaFacts';
import type { BirthdayResearchResponse, CelebrityPhotoResult } from '../data/liveTypes';
import { formatUzNumber, type PersonalStats } from './astronomy';
import { renderEraAudioBuffer, renderEraAudioWavBlob } from './eraAudio';

export interface ExportContext {
  birthDate: BirthDate;
  chronicle: YearChronicle;
  stats: PersonalStats;
  research: BirthdayResearchResponse | null;
  celebrityPhotos: Record<string, CelebrityPhotoResult>;
}

export interface SlideDescriptor {
  id: string;
  kicker: string;
  title: string;
  subtitle?: string;
  bullets: string[];
  accent?: string;
  theme: 'paper' | 'lapis' | 'sky' | 'ink';
  footer: string;
  photoUrl?: string | null;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function formatDateText(d: BirthDate): string {
  return `${d.year}-yil, ${d.day}-${UZBEK_MONTHS_GENITIVE[d.month - 1]}`;
}

export function buildSlidesForChronicle(ctx: ExportContext): SlideDescriptor[] {
  const { birthDate, chronicle, research, celebrityPhotos } = ctx;
  const csvFacts = getSolnomaFacts(chronicle.year);
  const dateText = formatDateText(birthDate);
  const slides: SlideDescriptor[] = [
    {
      id: 'cover',
      kicker: `VAQT SOLNOMASI · ${chronicle.eraTag.toUpperCase()}`,
      title: `${chronicle.year}-yil solnomasi`,
      subtitle: `${dateText} · ${ctx.stats.weekday}`,
      bullets: [
        chronicle.headline,
        `Yer aholisi: ${csvFacts ? `${csvFacts.worldPopulationBln} mlrd` : chronicle.population} · Muchal: ${ctx.stats.muchal} · Burj: ${ctx.stats.zodiac}`,
      ],
      theme: 'lapis',
      footer: `Vaqt Solnomasi · ${chronicle.year}`,
    },
    {
      id: 'lead-event',
      kicker: '01 · ASOSIY TARIXIY VOQEA',
      title: chronicle.leadEvent.title,
      subtitle: chronicle.leadEvent.date,
      bullets: [
        chronicle.leadEvent.body.slice(0, 210),
        ...chronicle.events.slice(0, 2).map((e) => `${e.date}: ${e.title}`),
      ],
      theme: 'paper',
      footer: 'Tarixiy solnoma',
    },
    ...(csvFacts
      ? [
          {
            id: 'passport',
            kicker: 'PASPORT · 1800–2026 ARXIVI',
            title: `${chronicle.year}-yil pasporti`,
            subtitle: csvFacts.keyEvent,
            bullets: [
              `Asr: ${csvFacts.century}-asr · Kabisa yili: ${csvFacts.isLeapYear} · 1-yanvar: ${csvFacts.jan1Weekday}`,
              `AQSh prezidenti: ${csvFacts.usPresident}${isMeaningfulValue(csvFacts.bukharaEmir) ? ` · Buxoro amiri: ${csvFacts.bukharaEmir}` : ''}`,
              [
                isMeaningfulValue(csvFacts.chessChampion) ? `Shaxmat: ${csvFacts.chessChampion}` : '',
                isMeaningfulValue(csvFacts.olympicsCity) ? `Olimpiada: ${csvFacts.olympicsCity}` : '',
                isMeaningfulValue(csvFacts.worldCupWinner) ? `JCH: ${csvFacts.worldCupWinner}` : '',
              ]
                .filter(Boolean)
                .join(' · ') || `Musiqa: ${csvFacts.famousMusic}`,
              [
                isMeaningfulValue(csvFacts.nobelLiterature) ? `Nobel: ${csvFacts.nobelLiterature}` : '',
                isMeaningfulValue(csvFacts.oscarBestPicture) ? `Oskar: ${csvFacts.oscarBestPicture}` : '',
                isMeaningfulValue(csvFacts.famousGame) ? `O‘yin: ${csvFacts.famousGame}` : '',
              ]
                .filter(Boolean)
                .join(' · ') || `Muchal: ${csvFacts.muchal}`,
            ].filter(Boolean),
            theme: 'ink' as const,
            footer: 'Yil pasporti · CSV bazasi',
          },
        ]
      : []),
    {
      id: 'press',
      kicker: '02 · DAVR XABARLARI',
      title: chronicle.press[0]?.headline || `${chronicle.year}-yil gazeta sahifalari`,
      subtitle: chronicle.press[0]?.paper || 'Tarixiy nashr',
      bullets: [
        chronicle.press[0]?.deck || '',
        chronicle.press[1] ? `${chronicle.press[1].paper}: ${chronicle.press[1].headline}` : '',
        `“${chronicle.quote.text}” — ${chronicle.quote.author}`,
      ].filter(Boolean),
      theme: 'paper',
      footer: 'Matbuot arxivi',
    },
    {
      id: 'music',
      kicker: '03 · MUSIQA VA KINO',
      title: `${chronicle.year}-yil xit qo‘shiqlari`,
      subtitle: chronicle.decade.moodName,
      bullets: [
        ...chronicle.songs.slice(0, 3).map((s) => `${s.title} — ${s.artist} (${s.origin})`),
        ...chronicle.screen.slice(0, 2).map((m) => `Kino: ${m.title} (${m.creator})`),
      ],
      theme: 'ink',
      footer: 'Musiqa va ekran',
    },
  ];

  const firstCeleb = chronicle.celebrities[0];
  const celebPhoto = firstCeleb ? celebrityPhotos[firstCeleb.name]?.proxyUrl : null;
  slides.push({
    id: 'stars',
    kicker: '04 · DAVR YULDUZLARI',
    title: `${chronicle.year}-yilda porlagan siymolar`,
    bullets: chronicle.celebrities.slice(0, 3).map(
      (c) => `${c.name} (${c.role}) — ${c.milestone}`
    ),
    theme: 'sky',
    footer: 'Yulduzlar va tungi osmon',
    photoUrl: celebPhoto,
  });

  if (research?.data) {
    const { birds, foods, winterSnow, fruits } = research.data;
    slides.push({
      id: 'nature-food',
      kicker: '05 · TABIAT, TAOMLAR VA QISH',
      title: `${chronicle.year}-yil hayoti va mavsumi`,
      bullets: [
        birds[0] ? `Qush: ${birds[0].name} — ${birds[0].note.slice(0, 95)}` : '',
        foods[0] ? `Taom: ${foods[0].name} — ${foods[0].note.slice(0, 95)}` : '',
        winterSnow?.uzbekistanSnow
          ? `Qishki qor: ${winterSnow.uzbekistanSnow.slice(0, 110)}`
          : '',
        fruits[0] ? `Mavsumiy meva: ${fruits[0].name} (${fruits[0].region})` : '',
      ].filter(Boolean),
      theme: 'paper',
      footer: 'Manbalardan yig‘ilgan ma’lumotlar',
    });
  }

  slides.push({
    id: 'life-fashion',
    kicker: '06 · HAYOT, OYLIK VA MODA',
    title: `${chronicle.year}-yilda turmush tarzi`,
    subtitle: `O‘rtacha oylik: ${chronicle.economy.uzSalary}`,
    bullets: [
      `1 non: ${chronicle.economy.bread} · 1 kg go‘sht: ${chronicle.economy.meat}`,
      `Yaxshi ish: ${chronicle.goodDeed.slice(0, 120)}`,
      `Moda: ${chronicle.fashion.summary.slice(0, 120)}`,
    ],
    theme: 'paper',
    footer: 'Iqtisod va moda',
  });

  slides.push({
    id: 'closing',
    kicker: 'VAQT SOLNOMASI',
    title: `Tug‘ilgan kuningiz muborak, ${birthDate.year}!`,
    subtitle: dateText,
    bullets: [
      ctx.stats.isFuture
        ? 'Kelajakdagi bu yil yangi kashfiyotlar yili bo‘lsin.'
        : `Siz dunyoda ${formatUzNumber(ctx.stats.totalDays)} kundan beri yashayapsiz (${ctx.stats.ageYears} yosh, ${ctx.stats.ageMonths} oy, ${ctx.stats.ageDays} kun).`,
      'Barcha tarixiy ma’lumotlar bir sahifada saqlandi.',
    ],
    theme: 'lapis',
    footer: 'Vaqt Solnomasi arxivi',
  });

  return slides;
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function drawSlideToCanvas(
  ctx: CanvasRenderingContext2D,
  slide: SlideDescriptor,
  width: number,
  height: number,
  progress = 0,
  photoImg?: HTMLImageElement | null
): void {
  const palette =
    slide.theme === 'lapis'
      ? { bg: '#1B3B6F', fg: '#F9F8F4', muted: '#D9E1EE', rule: 'rgba(249,248,244,0.28)', accent: '#C9B282' }
      : slide.theme === 'sky'
        ? { bg: '#0B101B', fg: '#F2EFE9', muted: '#B8C2D6', rule: 'rgba(201,178,130,0.32)', accent: '#C9B282' }
        : slide.theme === 'ink'
          ? { bg: '#1C1B19', fg: '#F9F8F4', muted: '#CBC6BC', rule: 'rgba(249,248,244,0.22)', accent: '#C9B282' }
          : { bg: '#F9F8F4', fg: '#1A1918', muted: '#4A4640', rule: '#CFC9BC', accent: '#1B3B6F' };

  ctx.save();
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative editorial frame & motion
  const pad = Math.round(width * 0.055);
  ctx.strokeStyle = palette.rule;
  ctx.lineWidth = 2;
  ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2);

  // Subtle diagonal archival light sweep
  const sweepX = width * (0.2 + progress * 0.6);
  const grad = ctx.createRadialGradient(sweepX, height * 0.15, 20, sweepX, height * 0.25, width * 0.7);
  grad.addColorStop(0, slide.theme === 'paper' ? 'rgba(27,59,111,0.06)' : 'rgba(201,178,130,0.12)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const innerX = pad + Math.round(width * 0.045);
  const innerRight = width - innerX;
  const hasPhoto = Boolean(photoImg && photoImg.complete && photoImg.naturalWidth > 0);
  const contentWidth = hasPhoto ? Math.round((innerRight - innerX) * 0.63) : innerRight - innerX;

  // Fade-in motion on text entrance
  const enterAlpha = Math.min(1, Math.max(0.25, progress * 3.8));
  const driftY = Math.round((1 - Math.min(1, progress * 3)) * 18);
  ctx.globalAlpha = enterAlpha;

  // Kicker
  ctx.font = `500 ${Math.round(width * 0.0155)}px "IBM Plex Mono", monospace`;
  ctx.fillStyle = palette.accent;
  ctx.textBaseline = 'top';
  ctx.fillText(slide.kicker, innerX, pad + Math.round(height * 0.065) + driftY);

  // Title
  const titleSize = Math.round(width * 0.044);
  ctx.font = `700 ${titleSize}px "Playfair Display", Georgia, serif`;
  ctx.fillStyle = palette.fg;
  const titleLines = wrapCanvasText(ctx, slide.title, contentWidth).slice(0, 3);
  let cursorY = pad + Math.round(height * 0.125) + driftY;
  for (const line of titleLines) {
    ctx.fillText(line, innerX, cursorY);
    cursorY += Math.round(titleSize * 1.15);
  }

  // Subtitle
  if (slide.subtitle) {
    cursorY += Math.round(height * 0.015);
    ctx.font = `italic ${Math.round(width * 0.022)}px "Playfair Display", Georgia, serif`;
    ctx.fillStyle = palette.accent;
    ctx.fillText(slide.subtitle, innerX, cursorY);
    cursorY += Math.round(height * 0.055);
  } else {
    cursorY += Math.round(height * 0.03);
  }

  // Divider rule
  ctx.strokeStyle = palette.rule;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(innerX, cursorY);
  ctx.lineTo(innerX + contentWidth, cursorY);
  ctx.stroke();
  cursorY += Math.round(height * 0.042);

  // Bullets
  const bulletSize = Math.round(width * 0.0195);
  ctx.font = `400 ${bulletSize}px "DM Sans", Arial, sans-serif`;
  ctx.fillStyle = palette.muted;
  for (const rawBullet of slide.bullets.slice(0, 4)) {
    const lines = wrapCanvasText(ctx, rawBullet, contentWidth - 28).slice(0, 3);
    if (lines.length === 0) continue;
    ctx.fillStyle = palette.accent;
    ctx.fillRect(innerX, cursorY + Math.round(bulletSize * 0.45), 10, 2.5);
    ctx.fillStyle = palette.muted;
    for (const line of lines) {
      if (cursorY > height - pad - height * 0.1) break;
      ctx.fillText(line, innerX + 24, cursorY);
      cursorY += Math.round(bulletSize * 1.42);
    }
    cursorY += Math.round(height * 0.02);
  }

  // Optional real celebrity portrait with subtle Ken Burns scale
  if (hasPhoto && photoImg) {
    const boxW = Math.round((innerRight - innerX) * 0.30);
    const boxH = Math.round(height * 0.56);
    const boxX = innerRight - boxW;
    const boxY = pad + Math.round(height * 0.14);
    ctx.save();
    ctx.beginPath();
    ctx.rect(boxX, boxY, boxW, boxH);
    ctx.clip();
    const scale = 1.0 + progress * 0.06;
    const imgRatio = photoImg.naturalWidth / photoImg.naturalHeight;
    const boxRatio = boxW / boxH;
    let drawW = boxW;
    let drawH = boxH;
    if (imgRatio > boxRatio) {
      drawH = boxH * scale;
      drawW = drawH * imgRatio;
    } else {
      drawW = boxW * scale;
      drawH = drawW / imgRatio;
    }
    const drawX = boxX - (drawW - boxW) / 2;
    const drawY = boxY - (drawH - boxH) / 2;
    ctx.drawImage(photoImg, drawX, drawY, drawW, drawH);
    ctx.restore();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.strokeRect(boxX, boxY, boxW, boxH);
  }

  // Footer
  ctx.globalAlpha = 0.85;
  ctx.font = `400 ${Math.round(width * 0.0135)}px "IBM Plex Mono", monospace`;
  ctx.fillStyle = palette.muted;
  ctx.fillText(slide.footer, innerX, height - pad - Math.round(height * 0.055));

  // Progress bar along bottom inner frame
  ctx.fillStyle = palette.accent;
  ctx.fillRect(pad, height - pad - 4, Math.round((width - pad * 2) * progress), 4);

  ctx.restore();
}

export async function loadImageSafe(url: string | null | undefined): Promise<HTMLImageElement | null> {
  if (!url) return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 4000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

export async function downloadPosterPng(ctxData: ExportContext): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 1600;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas qo‘llab-quvvatlanmadi.');

  const { birthDate, chronicle, stats, research } = ctxData;
  c.fillStyle = '#F9F8F4';
  c.fillRect(0, 0, canvas.width, canvas.height);

  c.strokeStyle = '#1A1918';
  c.lineWidth = 3;
  c.strokeRect(48, 48, 1184, 1504);
  c.strokeStyle = '#CFC9BC';
  c.lineWidth = 1.5;
  c.strokeRect(60, 60, 1160, 1480);

  c.textBaseline = 'top';
  c.font = '500 22px "IBM Plex Mono", monospace';
  c.fillStyle = '#1B3B6F';
  c.fillText(`VAQT SOLNOMASI · ${formatDateText(birthDate).toUpperCase()}`, 104, 108);

  c.font = '700 84px "Playfair Display", Georgia, serif';
  c.fillStyle = '#1A1918';
  c.fillText(`${chronicle.year}-yil solnomasi`, 104, 156);

  c.font = 'italic 30px "Playfair Display", Georgia, serif';
  c.fillStyle = '#4A4640';
  let y = 268;
  for (const line of wrapCanvasText(c, chronicle.headline, 1060).slice(0, 2)) {
    c.fillText(line, 104, y);
    y += 40;
  }

  y += 26;
  c.strokeStyle = '#1A1918';
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(104, y);
  c.lineTo(1176, y);
  c.stroke();
  y += 32;

  const drawBlock = (label: string, lines: string[]) => {
    c.font = '600 18px "IBM Plex Mono", monospace';
    c.fillStyle = '#1B3B6F';
    c.fillText(label, 104, y);
    y += 30;
    c.font = '400 24px "DM Sans", Arial, sans-serif';
    c.fillStyle = '#1A1918';
    for (const raw of lines) {
      for (const line of wrapCanvasText(c, raw, 1060).slice(0, 2)) {
        c.fillText(line, 104, y);
        y += 34;
      }
    }
    y += 22;
  };

  const csvFacts = getSolnomaFacts(chronicle.year);
  drawBlock('SHAXSIY MA’LUMOT', [
    `Hafta kuni: ${stats.weekday} · Muchal: ${stats.muchal} · Burj: ${stats.zodiac} · Yer aholisi: ${csvFacts ? `${csvFacts.worldPopulationBln} mlrd` : chronicle.population}`,
  ]);

  if (csvFacts) {
    drawBlock('YIL PASPORTI', [
      `Muhim voqea: ${csvFacts.keyEvent}`,
      `AQSh prezidenti: ${csvFacts.usPresident}${isMeaningfulValue(csvFacts.bukharaEmir) ? ` · Buxoro amiri: ${csvFacts.bukharaEmir}` : ''}${isMeaningfulValue(csvFacts.chessChampion) ? ` · Shaxmat: ${csvFacts.chessChampion}` : ''}`,
      [
        isMeaningfulValue(csvFacts.famousMusic) ? `Musiqa: ${csvFacts.famousMusic}` : '',
        isMeaningfulValue(csvFacts.famousGame) ? `O‘yin: ${csvFacts.famousGame}` : '',
      ]
        .filter(Boolean)
        .join(' · ') || `Asr: ${csvFacts.century}-asr`,
    ]);
  }

  drawBlock('ASOSIY TARIXIY HODISA', [
    `${chronicle.leadEvent.date} — ${chronicle.leadEvent.title}`,
    chronicle.leadEvent.body.slice(0, 180),
  ]);

  drawBlock('GAZETA SARLAVHALARI', chronicle.press.slice(0, 2).map((p) => `${p.paper}: “${p.headline}”`));
  drawBlock('MASHHUR QO‘SHIQLAR', chronicle.songs.slice(0, 3).map((s) => `${s.title} — ${s.artist}`));
  drawBlock('KINO VA SERIALLAR', chronicle.screen.slice(0, 3).map((m) => `${m.title} (${m.creator})`));

  if (research?.data) {
    const birdLine = research.data.birds[0] ? `Qush: ${research.data.birds[0].name}` : '';
    const foodLine = research.data.foods[0] ? `Taom: ${research.data.foods[0].name}` : '';
    const snowLine = research.data.winterSnow.uzbekistanSnow
      ? `Qishki qor: ${research.data.winterSnow.uzbekistanSnow}`
      : '';
    drawBlock('TABIAT, TAOMLAR VA QISH', [birdLine, foodLine, snowLine].filter(Boolean));
  }

  drawBlock('IQTISOD VA MODA', [
    `O‘rtacha oylik: ${chronicle.economy.uzSalary} · Non: ${chronicle.economy.bread} · Go‘sht: ${chronicle.economy.meat}`,
    `Moda: ${chronicle.fashion.summary.slice(0, 150)}`,
  ]);

  c.font = '400 18px "IBM Plex Mono", monospace';
  c.fillStyle = '#6B655B';
  c.fillText(`“${chronicle.quote.text.slice(0, 95)}” — ${chronicle.quote.author}`, 104, 1468);

  await new Promise<void>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error('PNG yaratib bo‘lmadi.'));
        return;
      }
      triggerBlobDownload(blob, `vaqt-solnomasi-${chronicle.year}-${birthDate.month}-${birthDate.day}.png`);
      resolve();
    }, 'image/png');
  });
}

export async function downloadChroniclePdf(ctxData: ExportContext): Promise<void> {
  const slides = buildSlidesForChronicle(ctxData);
  const doc = new jsPDF({ orientation: 'landscape', unit: 'px', format: [1280, 720] });
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas qo‘llab-quvvatlanmadi.');

  for (let i = 0; i < slides.length; i += 1) {
    const slide = slides[i];
    const photo = slide.photoUrl ? await loadImageSafe(slide.photoUrl) : null;
    drawSlideToCanvas(c, slide, 1280, 720, 1, photo);
    let imgData: string;
    try {
      imgData = canvas.toDataURL('image/jpeg', 0.92);
    } catch {
      // If external image tainted canvas on Vercel/CORS, redraw cleanly without photo
      drawSlideToCanvas(c, slide, 1280, 720, 1, null);
      imgData = canvas.toDataURL('image/jpeg', 0.92);
    }
    if (i > 0) doc.addPage([1280, 720], 'landscape');
    doc.addImage(imgData, 'JPEG', 0, 0, 1280, 720);
  }

  doc.save(`vaqt-solnomasi-${ctxData.chronicle.year}-${ctxData.birthDate.month}-${ctxData.birthDate.day}.pdf`);
}

function escapeHtmlText(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function downloadSlidePng(
  slide: SlideDescriptor,
  year: number,
  slideIndex: number,
  photoImg?: HTMLImageElement | null
): Promise<void> {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Canvas qo‘llab-quvvatlanmadi.');

  drawSlideToCanvas(c, slide, canvas.width, canvas.height, 1, photoImg ?? null);

  const exportBlob = () =>
    new Promise<Blob>((resolve, reject) => {
      try {
        canvas.toBlob((blob) => {
          if (!blob) reject(new Error('Slayd rasmini yaratib bo‘lmadi.'));
          else resolve(blob);
        }, 'image/png');
      } catch (err) {
        reject(err);
      }
    });

  let blob: Blob;
  try {
    blob = await exportBlob();
  } catch {
    drawSlideToCanvas(c, slide, canvas.width, canvas.height, 1, null);
    blob = await exportBlob();
  }
  triggerBlobDownload(blob, `vaqt-solnomasi-${year}-slayd-${slideIndex + 1}.png`);
}

export function downloadSlidesHtml(ctxData: ExportContext): void {
  const slides = buildSlidesForChronicle(ctxData);
  const title = `Vaqt Solnomasi — ${ctxData.chronicle.year}-yil slaydlari`;
  const slideSections = slides
    .map((s, idx) => {
      const themeClass = `theme-${s.theme}`;
      const bulletsHtml = s.bullets
        .map((b) => `<li>${escapeHtmlText(b)}</li>`)
        .join('');
      return `<section class="slide ${themeClass}" data-idx="${idx}">
        <div class="frame">
          <p class="kicker">${escapeHtmlText(s.kicker)}</p>
          <h1>${escapeHtmlText(s.title)}</h1>
          ${s.subtitle ? `<p class="subtitle">${escapeHtmlText(s.subtitle)}</p>` : ''}
          <hr />
          <ul>${bulletsHtml}</ul>
          <footer><span>${escapeHtmlText(s.footer)}</span><span>${idx + 1} / ${slides.length}</span></footer>
        </div>
      </section>`;
    })
    .join('\n');

  const html = `<!doctype html>
<html lang="uz">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${escapeHtmlText(title)}</title>
<style>
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:Georgia,"Times New Roman",serif;background:#0B101B;color:#F9F8F4;min-height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px}
  .deck{width:min(1120px,100%);aspect-ratio:16/9;position:relative;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.45)}
  .slide{position:absolute;inset:0;padding:5%;display:none}
  .slide.active{display:flex}
  .frame{width:100%;height:100%;border:2px solid currentColor;opacity:.96;padding:4% 5%;display:flex;flex-direction:column}
  .theme-lapis{background:#1B3B6F;color:#F9F8F4}
  .theme-sky{background:#0B101B;color:#F2EFE9}
  .theme-ink{background:#1C1B19;color:#F9F8F4}
  .theme-paper{background:#F9F8F4;color:#1A1918}
  .kicker{font-family:ui-monospace,monospace;font-size:clamp(11px,1.2vw,16px);letter-spacing:.08em;color:#C9B282;margin-bottom:14px}
  .theme-paper .kicker{color:#1B3B6F}
  h1{font-size:clamp(24px,3.8vw,50px);line-height:1.12;margin-bottom:12px}
  .subtitle{font-style:italic;font-size:clamp(14px,1.8vw,24px);color:#C9B282;margin-bottom:16px}
  .theme-paper .subtitle{color:#1B3B6F}
  hr{border:none;border-top:1px solid currentColor;opacity:.3;margin:10px 0 22px}
  ul{list-style:none;font-family:system-ui,-apple-system,sans-serif;font-size:clamp(13px,1.65vw,21px);line-height:1.5;display:grid;gap:14px}
  li{padding-left:20px;position:relative}
  li::before{content:"—";position:absolute;left:0;color:#C9B282}
  .theme-paper li::before{color:#1B3B6F}
  footer{margin-top:auto;display:flex;justify-content:space-between;font-family:ui-monospace,monospace;font-size:12px;opacity:.72}
  .controls{margin-top:18px;display:flex;gap:12px;align-items:center}
  button{background:#C9B282;color:#0B101B;border:none;padding:10px 18px;font-family:ui-monospace,monospace;font-size:13px;font-weight:700;cursor:pointer}
  button:hover{opacity:.9}
  @media print{
    body{background:#fff;padding:0;display:block}
    .deck{width:100%;aspect-ratio:auto;box-shadow:none}
    .slide{position:relative;display:flex!important;height:100vh;page-break-after:always}
    .controls{display:none}
  }
</style>
</head>
<body>
  <div class="deck">${slideSections}</div>
  <div class="controls">
    <button onclick="go(-1)">← Oldingi</button>
    <span id="cnt" style="font-family:ui-monospace,monospace;font-size:13px">1 / ${slides.length}</span>
    <button onclick="go(1)">Keyingi →</button>
    <button onclick="window.print()">PDF / Chop etish</button>
  </div>
<script>
  const slides=[...document.querySelectorAll('.slide')];
  let idx=0;
  function show(i){
    idx=(i+slides.length)%slides.length;
    slides.forEach((s,k)=>s.classList.toggle('active',k===idx));
    document.getElementById('cnt').textContent=(idx+1)+' / '+slides.length;
  }
  function go(d){show(idx+d);}
  document.addEventListener('keydown',e=>{if(e.key==='ArrowRight')go(1);if(e.key==='ArrowLeft')go(-1);});
  show(0);
</script>
</body>
</html>`;

  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  triggerBlobDownload(blob, `vaqt-solnomasi-${ctxData.chronicle.year}-slaydlar.html`);
}

function csvCell(val: unknown): string {
  const str = String(val ?? '').replace(/\r?\n/g, ' ');
  return `"${str.replace(/"/g, '""')}"`;
}

export function downloadChronicleCsv(ctxData: ExportContext): void {
  const { birthDate, chronicle, research, stats } = ctxData;
  const csvFacts = getSolnomaFacts(chronicle.year);
  const rows: Array<[string, string, string]> = [
    ['Bo‘lim', 'Sarlavha', 'Ma’lumot'],
    ['Sana', 'Tug‘ilgan kun', formatDateText(birthDate)],
    ['Shaxsiy', 'Hafta kuni', stats.weekday],
    ['Shaxsiy', 'Yoshingiz', stats.isFuture ? 'Kelgusi sana' : `${stats.ageYears} yosh, ${stats.ageMonths} oy, ${stats.ageDays} kun`],
    ['Shaxsiy', 'Yashagan kunlar', stats.isFuture ? `Qoldi: ${stats.daysUntilBirth} kun` : `${stats.totalDays} kun (${stats.totalWeeks} hafta, ${stats.totalHours} soat)`],
    ['Shaxsiy', 'Keyingi tug‘ilgan kun', stats.isBirthdayToday ? 'Bugun' : `${stats.nextBirthdayDays} kun (${stats.nextAge} yosh)`],
    ['Shaxsiy', 'Muchal va burj', `${stats.muchal} · ${stats.zodiac}`],
    ...(csvFacts
      ? ([
          ['Pasport', 'Asr', `${csvFacts.century}-asr`],
          ['Pasport', 'Kabisa yili', csvFacts.isLeapYear],
          ['Pasport', '1-yanvar hafta kuni', csvFacts.jan1Weekday],
          ['Pasport', 'Muchal', csvFacts.muchal],
          ['Pasport', 'Dunyo aholisi (mlrd)', csvFacts.worldPopulationBln],
          ['Pasport', 'Muhim voqea', csvFacts.keyEvent],
          ['Pasport', 'Buxoro amiri', csvFacts.bukharaEmir],
          ['Pasport', 'AQSh prezidenti', csvFacts.usPresident],
          ['Pasport', 'Shaxmat jahon chempioni', csvFacts.chessChampion],
          ['Pasport', 'Olimpiada shahri', csvFacts.olympicsCity],
          ['Pasport', 'Futbol JCH g‘olibi', csvFacts.worldCupWinner],
          ['Pasport', 'Adabiyot bo‘yicha Nobel', csvFacts.nobelLiterature],
          ['Pasport', 'Oskar eng yaxshi film', csvFacts.oscarBestPicture],
          ['Pasport', 'Taniqli musiqa', csvFacts.famousMusic],
          ['Pasport', 'Taniqli o‘yin', csvFacts.famousGame],
        ] as Array<[string, string, string]>)
      : []),
    ['Asosiy', 'Yer aholisi', chronicle.population],
    ['Hodisa', chronicle.leadEvent.title, `${chronicle.leadEvent.date} — ${chronicle.leadEvent.body}`],
    ...chronicle.events.map((e): [string, string, string] => ['Hodisa', e.title, `${e.date} — ${e.summary}`]),
    ...chronicle.press.map((p): [string, string, string] => ['Gazeta', p.paper, `${p.headline} — ${p.deck}`]),
    ...chronicle.songs.map((s): [string, string, string] => ['Qo‘shiq', s.title, `${s.artist} (${s.origin}) — ${s.note}`]),
    ...chronicle.screen.map((m): [string, string, string] => ['Kino/Serial', m.title, `${m.creator} — ${m.note}`]),
    ...chronicle.celebrities.map((p): [string, string, string] => ['Yulduz', p.name, `${p.role}: ${p.look} (${p.milestone})`]),
    ['Iqtisod', 'O‘rtacha oylik', chronicle.economy.uzSalary],
    ['Iqtisod', 'Narxlar', `Non: ${chronicle.economy.bread}, Go‘sht: ${chronicle.economy.meat}, Yoqilg‘i: ${chronicle.economy.fuel}`],
    ...chronicle.laws.map((l): [string, string, string] => ['Qonun', l.title, l.impact]),
    ['Yaxshi ish', 'Davr ezgu ishi', chronicle.goodDeed],
    ['Moda', 'Trend', chronicle.fashion.summary],
  ];

  if (research?.data) {
    for (const b of research.data.birds) {
      rows.push(['Qushlar', b.name, `${b.region}: ${b.note}`]);
    }
    for (const f of research.data.foods) {
      rows.push(['Taomlar', f.name, `${f.origin}: ${f.note}`]);
    }
    rows.push(['Qishki qor', 'O‘zbekiston', research.data.winterSnow.uzbekistanSnow]);
    rows.push(['Qishki qor', 'Jahon', research.data.winterSnow.worldRecord]);
    for (const fr of research.data.fruits) {
      rows.push(['Mevalar', fr.name, `${fr.region}: ${fr.seasonNote}`]);
    }
  }

  const csvContent = '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  triggerBlobDownload(blob, `vaqt-solnomasi-${chronicle.year}-${birthDate.month}-${birthDate.day}.csv`);
}

export function downloadChronicleJson(ctxData: ExportContext): void {
  const payload = {
    sana: formatDateText(ctxData.birthDate),
    yil: ctxData.chronicle.year,
    davr: ctxData.chronicle.eraTag,
    pasport: getSolnomaFacts(ctxData.chronicle.year),
    shaxsiy: ctxData.stats,
    asosiyHodisa: ctxData.chronicle.leadEvent,
    hodisalar: ctxData.chronicle.events,
    gazeta: ctxData.chronicle.press,
    qoshiqlar: ctxData.chronicle.songs,
    kinoVaSerial: ctxData.chronicle.screen,
    yulduzlar: ctxData.chronicle.celebrities,
    iqtisod: ctxData.chronicle.economy,
    qonunlar: ctxData.chronicle.laws,
    yaxshiIsh: ctxData.chronicle.goodDeed,
    moda: ctxData.chronicle.fashion,
    manbalardanTadqiqot: ctxData.research?.data ?? null,
    manbalar: ctxData.research?.sources ?? [],
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
  triggerBlobDownload(blob, `vaqt-solnomasi-${ctxData.chronicle.year}-${ctxData.birthDate.month}-${ctxData.birthDate.day}.json`);
}

export async function downloadEraMusicWav(chronicle: YearChronicle): Promise<void> {
  const blob = await renderEraAudioWavBlob(
    chronicle.decade.chords,
    chronicle.decade.tempoMs,
    chronicle.decade.decade,
    24
  );
  triggerBlobDownload(blob, `vaqt-solnomasi-${chronicle.year}-musiqa.wav`);
}

export async function exportSlideshowVideo(
  ctxData: ExportContext,
  onProgress?: (pct: number, label: string) => void
): Promise<{ format: 'mp4' | 'webm' }> {
  const slides = buildSlidesForChronicle(ctxData);
  const width = 1280;
  const height = 720;
  const fps = 24;
  const secondsPerSlide = 4;
  const totalFrames = slides.length * secondsPerSlide * fps;
  const totalDurationSec = slides.length * secondsPerSlide;

  onProgress?.(5, 'Rasmlar tayyorlanmoqda...');
  const photos = new Map<string, HTMLImageElement | null>();
  for (const s of slides) {
    if (s.photoUrl) {
      photos.set(s.id, await loadImageSafe(s.photoUrl));
    }
  }

  onProgress?.(10, 'Davr musiqasi yaratilmoqda...');
  const audioBuffer = await renderEraAudioBuffer(
    ctxData.chronicle.decade.chords,
    ctxData.chronicle.decade.tempoMs,
    ctxData.chronicle.decade.decade,
    totalDurationSec,
    44100
  );

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const c = canvas.getContext('2d');
  if (!c) throw new Error('Video yaratish uchun Canvas ishlamadi.');

  // Try genuine H.264/MP4 via WebCodecs + mp4-muxer
  const canUseWebCodecs = typeof window !== 'undefined' && 'VideoEncoder' in window && 'VideoFrame' in window;
  if (canUseWebCodecs) {
    try {
      const videoSupport = await VideoEncoder.isConfigSupported({
        codec: 'avc1.42001f',
        width,
        height,
        bitrate: 2_600_000,
        framerate: fps,
      });

      if (videoSupport.supported) {
        let muxAudio = false;
        if ('AudioEncoder' in window) {
          try {
            const audioSupport = await AudioEncoder.isConfigSupported({
              codec: 'mp4a.40.2',
              sampleRate: audioBuffer.sampleRate,
              numberOfChannels: 2,
              bitrate: 128_000,
            });
            muxAudio = Boolean(audioSupport.supported);
          } catch {
            muxAudio = false;
          }
        }

        const target = new ArrayBufferTarget();
        const muxer = new Muxer({
          target,
          video: { codec: 'avc', width, height },
          ...(muxAudio
            ? {
                audio: {
                  codec: 'aac',
                  sampleRate: audioBuffer.sampleRate,
                  numberOfChannels: 2,
                },
              }
            : {}),
          fastStart: 'in-memory',
        });

        const videoEncoder = new VideoEncoder({
          output: (chunk, meta) => muxer.addVideoChunk(chunk, meta),
          error: (e) => {
            throw e;
          },
        });
        videoEncoder.configure({
          codec: 'avc1.42001f',
          width,
          height,
          bitrate: 2_600_000,
          framerate: fps,
        });

        let audioEncoder: AudioEncoder | null = null;
        if (muxAudio) {
          audioEncoder = new AudioEncoder({
            output: (chunk, meta) => muxer.addAudioChunk(chunk, meta),
            error: (e) => {
              throw e;
            },
          });
          audioEncoder.configure({
            codec: 'mp4a.40.2',
            sampleRate: audioBuffer.sampleRate,
            numberOfChannels: 2,
            bitrate: 128_000,
          });
        }

        // Encode frames slide by slide
        for (let f = 0; f < totalFrames; f += 1) {
          const slideIdx = Math.min(slides.length - 1, Math.floor(f / (secondsPerSlide * fps)));
          const localFrame = f - slideIdx * secondsPerSlide * fps;
          const slideProgress = localFrame / Math.max(1, secondsPerSlide * fps - 1);
          const slide = slides[slideIdx];
          drawSlideToCanvas(c, slide, width, height, slideProgress, photos.get(slide.id));

          const timestampUs = Math.round((f * 1_000_000) / fps);
          let frame: VideoFrame;
          try {
            frame = new VideoFrame(canvas, { timestamp: timestampUs, duration: Math.round(1_000_000 / fps) });
          } catch {
            drawSlideToCanvas(c, slide, width, height, slideProgress, null);
            frame = new VideoFrame(canvas, { timestamp: timestampUs, duration: Math.round(1_000_000 / fps) });
          }
          videoEncoder.encode(frame, { keyFrame: localFrame === 0 });
          frame.close();

          if (f % 8 === 0) {
            const pct = 15 + Math.round((f / totalFrames) * 70);
            onProgress?.(pct, `MP4 kadrlar yozilmoqda (${f + 1}/${totalFrames})...`);
            await new Promise((r) => window.setTimeout(r, 0));
          }
        }

        if (audioEncoder && 'AudioData' in window) {
          onProgress?.(88, 'Musiqa yo‘lagi qo‘shilmoqda...');
          const sr = audioBuffer.sampleRate;
          const left = audioBuffer.getChannelData(0);
          const right = audioBuffer.getChannelData(1);
          const chunkSize = 1024;
          for (let offset = 0; offset < audioBuffer.length; offset += chunkSize) {
            const len = Math.min(chunkSize, audioBuffer.length - offset);
            const planar = new Float32Array(len * 2);
            planar.set(left.subarray(offset, offset + len), 0);
            planar.set(right.subarray(offset, offset + len), len);
            const audioData = new AudioData({
              format: 'f32-planar',
              sampleRate: sr,
              numberOfFrames: len,
              numberOfChannels: 2,
              timestamp: Math.round((offset / sr) * 1_000_000),
              data: planar,
            });
            audioEncoder.encode(audioData);
            audioData.close();
          }
          await audioEncoder.flush();
          audioEncoder.close();
        }

        onProgress?.(94, 'MP4 fayl yakunlanmoqda...');
        await videoEncoder.flush();
        videoEncoder.close();
        muxer.finalize();

        const blob = new Blob([target.buffer], { type: 'video/mp4' });
        triggerBlobDownload(blob, `vaqt-solnomasi-${ctxData.chronicle.year}-slayd.mp4`);
        onProgress?.(100, 'MP4 video tayyor!');
        return { format: 'mp4' };
      }
    } catch (err) {
      console.warn('WebCodecs MP4 failed, falling back to MediaRecorder:', err);
    }
  }

  // Fallback: MediaRecorder WebM (live audio + canvas stream)
  onProgress?.(18, 'Brauzer video yozuvchisi ishga tushmoqda...');
  const stream = canvas.captureStream(fps);
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const actx = new AudioCtx();
  const dest = actx.createMediaStreamDestination();
  const srcNode = actx.createBufferSource();
  srcNode.buffer = audioBuffer;
  srcNode.connect(dest);
  dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));

  const mime = MediaRecorder.isTypeSupported('video/mp4')
    ? 'video/mp4'
    : MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
      ? 'video/webm;codecs=vp9,opus'
      : 'video/webm';
  const recorder = new MediaRecorder(stream, { mimeType: mime });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const donePromise = new Promise<void>((resolve) => {
    recorder.onstop = () => resolve();
  });

  recorder.start();
  srcNode.start();

  const startMs = performance.now();
  const totalMs = totalDurationSec * 1000;
  await new Promise<void>((resolve) => {
    const step = () => {
      const elapsed = performance.now() - startMs;
      const ratio = Math.min(1, elapsed / totalMs);
      const slideIdx = Math.min(slides.length - 1, Math.floor((elapsed / 1000) / secondsPerSlide));
      const slideProgress = ((elapsed / 1000) % secondsPerSlide) / secondsPerSlide;
      const slide = slides[slideIdx];
      drawSlideToCanvas(c, slide, width, height, slideProgress, photos.get(slide.id));
      onProgress?.(20 + Math.round(ratio * 75), `Video yozilmoqda... ${Math.round(ratio * 100)}%`);
      if (elapsed >= totalMs) {
        resolve();
      } else {
        window.requestAnimationFrame(step);
      }
    };
    window.requestAnimationFrame(step);
  });

  recorder.stop();
  srcNode.stop();
  await donePromise;
  await actx.close();

  const isMp4 = mime.includes('mp4');
  const blob = new Blob(chunks, { type: mime });
  triggerBlobDownload(blob, `vaqt-solnomasi-${ctxData.chronicle.year}-slayd.${isMp4 ? 'mp4' : 'webm'}`);
  onProgress?.(100, 'Video tayyor!');
  return { format: isMp4 ? 'mp4' : 'webm' };
}
