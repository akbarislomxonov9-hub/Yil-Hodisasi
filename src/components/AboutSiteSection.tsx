import { useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  ChevronDown,
  Download,
  Gamepad2,
  Globe2,
  History,
  Music2,
  Newspaper,
  Scale,
  Shirt,
  Sparkles,
  Star,
  ArrowUpRight,
  Database,
} from 'lucide-react';

interface SectionGuideItem {
  num: string;
  title: string;
  href: string;
  description: string;
  highlights: string[];
  icon: typeof CalendarDays;
}

const SITE_SECTIONS_GUIDE: SectionGuideItem[] = [
  {
    num: '01',
    title: 'Aniq shaxsiy yosh va kunlar kalkulyatori',
    href: '#top',
    description:
      'Tug‘ilgan sanangizni (1800–2026) kiritishingiz bilan Toshkent vaqti (UTC+5) bo‘yicha aniq hisob-kitob chiqadi.',
    highlights: [
      'Yosh: yil, oy va kun ko‘rinishida',
      'Jami yashagan kunlar, haftalar va soatlar',
      'Tug‘ilgan hafta kuni, muchal, burj va keyingi tug‘ilgan kungacha qolgan kunlar',
    ],
    icon: CalendarDays,
  },
  {
    num: '02',
    title: 'Yil pasporti (1800–2026 · 16 ko‘rsatkich)',
    href: '#pasport',
    description:
      'Har bir yil uchun to‘liq jadvaldan olingan rasmiy qisqa pasport va umumiy 1800–2026 CSV bazasini yuklab olish.',
    highlights: [
      'Asr, kabisa yili, 1-yanvar hafta kuni, muchal va dunyo aholisi',
      'Buxoro amiri, AQSh prezidenti va yilning muhim voqeasi',
      'Shaxmat chempioni, Olimpiada, JCH g‘olibi, Nobel, Oskar, taniqli musiqa va o‘yin',
    ],
    icon: Database,
  },
  {
    num: '03',
    title: 'Tarixiy hodisalar va xronika',
    href: '#hodisalar',
    description:
      '1800-yildan 2026-yilgacha bo‘lgan har bir yilning asosiy jahon va O‘zbekiston voqealari alohida jamlangan.',
    highlights: [
      'Asosiy tarixiy voqea tafsilotlari',
      'O‘sha yildagi muhim sanalar ketma-ketligi',
      'Tasdiqlangan davr shiori va iqtibosi',
    ],
    icon: History,
  },
  {
    num: '04',
    title: 'Tarixiy gazeta sahifasi',
    href: '#gazeta',
    description:
      'Tug‘ilgan kuningizda chiqqandek bezatilgan arxiv gazetasi ko‘rinishi va o‘sha davr matbuot sarlavhalari.',
    highlights: [
      'Maxsus son raqami (1800-yildan beri o‘tgan kunlar asosida)',
      'Asosiy maqola va davr xabarlari',
      'Chop etish uchun mos klassik sahifa',
    ],
    icon: Newspaper,
  },
  {
    num: '05',
    title: 'Musiqa, kino va seriallar',
    href: '#madaniyat',
    description:
      'Aylanadigan vinil plastinka va igna animatsiyasi bilan haqiqiy internet audio namunalari hamda ekran asarlari.',
    highlights: [
      'iTunes orqali 30 soniyalik haqiqiy qo‘shiq namunalari va albom muqovalari',
      '1800-yillardagi klassik asarlar ham (Bethoven, Motsart, Shopen va b.)',
      'YouTube/Apple havolalari va WAV musiqa yuklab olish',
    ],
    icon: Music2,
  },
  {
    num: '06',
    title: 'O‘yinlar — jonli ko‘rinish va o‘ynash',
    href: '#oyinlar',
    description:
      'Har bir yilga mos mashhur o‘yinlar jonli preview ko‘rinishida ochiladi hamda klassik o‘yinlarni o‘ynab ko‘rish mumkin.',
    highlights: [
      'Vikipediya surati va tavsifi, Internet Archive hamda YouTube havolalari',
      'Pong, Snake, Breakout, Xotira va 2048 o‘yinlari',
      'Yil pasportidagi taniqli o‘yin alohida ajratilgan',
    ],
    icon: Gamepad2,
  },
  {
    num: '07',
    title: 'Dunyo xaritasi, ob-havo va mavsum',
    href: '#xarita',
    description:
      'Interaktiv dunyo xaritasi bilan birga Open-Meteo va Wikipedia manbalaridan olingan real ob-havo va tabiat ma’lumotlari.',
    highlights: [
      'Toshkent qishida yog‘gan qor (sm) va tug‘ilgan kundagi harorat (1940-yildan)',
      'Mavsumiy mevalar, qushlar va mashhur taomlar',
      '~10 soniyalik tezkor qidiruv va kutish paytida rasm chizish/kofe/o‘yincha',
    ],
    icon: Globe2,
  },
  {
    num: '08',
    title: 'Tungi osmon va davr mashhurlari',
    href: '#yulduzlar',
    description:
      'Tug‘ilgan sanangizdagi yulduzlar xaritasi hamda o‘sha yilda porlagan mashhur insonlarning haqiqiy suratlari.',
    highlights: [
      'Vikipediyadan olinadigan real portretlar',
      'Tarixiy shaxslar va ijodkorlar qisqa tarjimai holi',
      'Kecha osmonining interaktiv ko‘rinishi',
    ],
    icon: Sparkles,
  },
  {
    num: '09',
    title: 'Iqtisod, narxlar, qonunlar va moda',
    href: '#hayot',
    description:
      'O‘sha yildagi o‘rtacha oylik maosh, kundalik narxlar, qabul qilingan muhim qonunlar va moda uslublari.',
    highlights: [
      'Non, go‘sht va yoqilg‘i narxlari hamda o‘rtacha maosh',
      'Davrning ezgu ishlari va qonunlari',
      'Kiyinish madaniyati va moda tendensiyalari',
    ],
    icon: Shirt,
  },
  {
    num: '10',
    title: 'Ikki yilni solishtirish',
    href: '#solishtirish',
    description:
      'O‘zingizning yilingizni ota-onangiz yoki boshqa tarixiy yil bilan yonma-yon solishtirib ko‘ring.',
    highlights: [
      'Aholi soni, oylik maosh va narxlar farqi',
      'Asosiy hodisalar va madaniyat taqqoslanishi',
      'Istalgan ikki yil (1800–2026) o‘rtasida tezkor o‘tish',
    ],
    icon: Scale,
  },
  {
    num: '11',
    title: 'Yulduzlar, sharhlar va eksport',
    href: '#baholash',
    description:
      'Tanlagan yilingizga 1–5 yulduz bering, sharh yuboring va solnomani barcha qulay formatlarda saqlab oling.',
    highlights: [
      '3 ta tayyor sharh (1 bosishda) yoki o‘zingizning fikringiz',
      'Ro‘yxatdan o‘tish — oddiy username va 6 xonali kod bilan',
      'PDF, CSV, PNG, JSON, WAV, Slayd PNG, HTML slayd va MP4 video yuklab olish',
    ],
    icon: Star,
  },
];

const EXPORT_FORMATS = [
  { format: 'PDF', desc: 'Barcha asosiy bo‘limlar va yil pasportini bitta chiroyli albom-PDF qilib saqlaydi.' },
  { format: 'CSV', desc: 'Excel/Sheets uchun yilning shaxsiy hisob-kitobi, pasporti va voqealari jadvali.' },
  { format: 'PNG', desc: 'Ijtimoiy tarmoqlarda ulashish uchun yuqori sifatli vertikal plakat rasm.' },
  { format: 'Slayd (HTML)', desc: 'Internetsiz ham ochiladigan, tugmalar bilan varaqalanadigan interaktiv taqdimot.' },
  { format: 'Slayd PNG', desc: 'Slayd oynasidagi aynan ko‘rinib turgan sahifani alohida rasm qilib yuklash.' },
  { format: 'MP4 Video', desc: 'Davr musiqasi bilan tayyorlangan animatsiyali video-slayd.' },
  { format: 'WAV Musiqa', desc: 'Tanlangan o‘n yillik kayfiyatidagi sintez qilingan audio fayl.' },
  { format: 'JSON', desc: 'Dasturchilar va arxivchilar uchun barcha tuzilgan ma’lumotlar fayli.' },
];

const FAQ_ITEMS = [
  {
    q: 'Saytdagi ma’lumotlar qayerdan olinadi?',
    a: 'Asosiy 1800–2026 xronikasi va yil pasporti tasdiqlangan tarixiy arxiv hamda siz kiritgan CSV jadvaliga asoslanadi. “Boshlash (~10 soniya)” bosilganda qo‘shimcha ravishda Wikipedia (EN/UZ) va Open-Meteo (1940-yildan boshlab real ob-havo/qor arxivi) ma’lumotlari ulanadi. Musiqa namunalari iTunes Search API orqali internetdan olinadi.',
  },
  {
    q: 'Nima uchun 29-fevral va boshqa yosh hisob-kitoblari aniq ishlaydi?',
    a: 'Barcha kun va yosh hisob-kitoblari yozgi/qishki vaqt o‘zgarishiga (DST) bog‘liq bo‘lmagan UTC kunlari va Toshkent (UTC+5) sanasi asosida bajariladi. Kabisa yilida tug‘ilganlar uchun keyingi tug‘ilgan kun avtomatik ravishda to‘g‘ri aniqlanadi.',
  },
  {
    q: 'Musiqani qanday tinglash mumkin?',
    a: '“Musiqa va kino” bo‘limiga o‘ting va istalgan qo‘shiq yonidagi “Tinglash (30s)” tugmasini bosing — plastinka aylanib, igna tushadi va internetdan real audio namuna yangraydi. Agar biror kamyob asarga namuna topilmasa, YouTube havolasi yoki “Davr ohangini tinglash” tugmasi orqali eshitishingiz mumkin.',
  },
  {
    q: '“Boshlash” tugmasi nima uchun ro‘yxatdan o‘tishni so‘raydi?',
    a: 'Tezkor tashqi qidiruv (ob-havo, qor, qushlar, taomlar va dunyo xaritasi) natijalarini hisobingiz bilan bog‘lash va saytdagi faollikni tartibga solish uchun oddiy username hamda 6 xonali raqamli kod bilan kirish kifoya — email yoki murakkab parol talab qilinmaydi.',
  },
  {
    q: 'Sayt telefonlarda va Vercel’da to‘liq ishlaydimi?',
    a: 'Ha. Barcha bo‘limlar mobil ekranlarga moslangan, musiqa namunalari va eksportlar (PDF, CSV, PNG, HTML slayd, WAV, MP4) bevosita brauzerning o‘zida ishlaydi. Agar tashqi manba sekinlashsa ham, mahalliy arxiv va yil pasporti darhol ochilib turadi.',
  },
];

export function AboutSiteSection() {
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <section
      id="sayt-haqida"
      aria-label="Sayt haqida to‘liq ma’lumot"
      className="py-16 lg:py-20 bg-paper border-b border-rule scroll-mt-16"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        {/* Intro header */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7">
            <p className="text-xs font-mono text-lapis mb-2 inline-flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5" />
              <span>To‘liq qo‘llanma · Vaqt Solnomasi</span>
            </p>
            <h2 className="font-serif text-3xl sm:text-4xl font-bold text-ink tracking-tight leading-tight">
              Bu sayt nima va undan qanday to‘liq foydalanish mumkin?
            </h2>
            <p className="mt-3 text-base text-ink-muted leading-relaxed">
              <strong className="text-ink">Vaqt Solnomasi</strong> — 1800-yildan 2026-yilgacha bo‘lgan
              227 yillik o‘zbekcha interaktiv tarixiy arxiv. Tug‘ilgan sanangizni kiritib, o‘sha kunda
              dunyo va O‘zbekistonda nimalar sodir bo‘lganini, qanday qo‘shiqlar tinglanganini,
              qaysi o‘yinlar mashhur bo‘lganini, qishda qancha qor yog‘ganini va necha kun yashaganingizni
              bitta sahifada bilib olishingiz mumkin.
            </p>
          </div>

          <div className="lg:col-span-5 grid grid-cols-3 gap-px bg-rule border border-rule">
            <div className="bg-paper-pure p-4 text-center">
              <p className="font-serif text-2xl sm:text-3xl font-bold text-lapis tabular-nums">227</p>
              <p className="text-[11px] font-mono text-ink-soft mt-1">Yillik arxiv</p>
            </div>
            <div className="bg-paper-pure p-4 text-center">
              <p className="font-serif text-2xl sm:text-3xl font-bold text-lapis tabular-nums">16</p>
              <p className="text-[11px] font-mono text-ink-soft mt-1">Pasport bandi</p>
            </div>
            <div className="bg-paper-pure p-4 text-center">
              <p className="font-serif text-2xl sm:text-3xl font-bold text-lapis tabular-nums">8</p>
              <p className="text-[11px] font-mono text-ink-soft mt-1">Yuklash turi</p>
            </div>
          </div>
        </div>

        {/* Complete 11-section breakdown */}
        <div>
          <h3 className="font-serif text-2xl font-bold text-ink mb-6">
            Saytdagi barcha bo‘limlar nimalarni ko‘rsatadi?
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {SITE_SECTIONS_GUIDE.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.num}
                  className="bg-paper-pure border border-rule p-5 flex flex-col justify-between hover:border-lapis/50 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="inline-flex items-center gap-2 text-xs font-mono text-lapis">
                        <Icon className="w-4 h-4" />
                        <span>{item.num}</span>
                      </span>
                      <a
                        href={item.href}
                        className="inline-flex items-center gap-0.5 text-[11px] font-mono text-ink-soft hover:text-lapis no-print"
                      >
                        <span>Ochish</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </a>
                    </div>

                    <h4 className="font-serif text-lg font-bold text-ink leading-snug mb-2">
                      {item.title}
                    </h4>
                    <p className="text-sm text-ink-muted leading-relaxed mb-3">
                      {item.description}
                    </p>
                    <ul className="space-y-1.5 text-xs text-ink-soft border-t border-rule pt-3">
                      {item.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2">
                          <span className="text-lapis font-bold leading-none mt-0.5">—</span>
                          <span>{h}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* Export formats summary */}
        <div className="bg-sky-deep text-sky-ink border border-rule-strong p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-mono text-sky-gold inline-flex items-center gap-1.5 mb-1.5">
                <Download className="w-3.5 h-3.5" />
                <span>Yuklab olish va ulashish imkoniyatlari</span>
              </p>
              <h3 className="font-serif text-2xl font-bold text-sky-ink">
                Har bir yil solnomasini 8 xil formatda saqlang
              </h3>
            </div>
            <p className="text-xs font-mono text-sky-ink/70">
              Barcha tugmalar sahifa boshidagi panelda joylashgan
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {EXPORT_FORMATS.map((f) => (
              <div
                key={f.format}
                className="border border-sky-ink/20 bg-sky-surface/40 p-4"
              >
                <p className="font-mono text-sm font-semibold text-sky-gold mb-1">
                  {f.format}
                </p>
                <p className="text-xs text-sky-ink/80 leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* FAQ Accordion */}
        <div>
          <h3 className="font-serif text-2xl font-bold text-ink mb-5">
            Ko‘p beriladigan savollar
          </h3>
          <div className="border-t border-b border-rule divide-y divide-rule bg-paper-pure">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={item.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-paper-alt transition-colors cursor-pointer"
                  >
                    <span className="font-serif text-base sm:text-lg font-semibold text-ink">
                      {item.q}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-lapis shrink-0 transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-5 text-sm text-ink-muted leading-relaxed">
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
