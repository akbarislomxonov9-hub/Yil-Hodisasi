import { Download, Award, Calendar, Crown, Flag, Gamepad2, Globe2, Music2, Trophy, Users, Film, BookOpen } from 'lucide-react';
import { SOLNOMA_CSV_PATH, getSolnomaFacts, isMeaningfulValue } from '../data/solnomaFacts';

interface YearPassportSectionProps {
  year: number;
}

interface PassportField {
  label: string;
  value: string;
  icon: typeof Calendar;
  highlight?: boolean;
}

export function YearPassportSection({ year }: YearPassportSectionProps) {
  const facts = getSolnomaFacts(year);
  if (!facts) return null;

  const fields: PassportField[] = [
    { label: 'Asr', value: `${facts.century}-asr`, icon: Calendar },
    { label: 'Kabisa yili', value: facts.isLeapYear, icon: Calendar },
    { label: '1-yanvar hafta kuni', value: facts.jan1Weekday, icon: Calendar },
    { label: 'Muchal yili', value: `${facts.muchal} yili`, icon: Flag },
    { label: 'Dunyo aholisi (taxminiy)', value: `${facts.worldPopulationBln} mlrd kishi`, icon: Users },
    { label: 'Buxoro amiri (yil oxirida)', value: isMeaningfulValue(facts.bukharaEmir) ? facts.bukharaEmir : '— (Amirlik mavjud emas)', icon: Crown },
    { label: 'AQSh prezidenti (yil oxirida)', value: facts.usPresident, icon: Flag },
    { label: 'Shaxmat jahon chempioni', value: isMeaningfulValue(facts.chessChampion) ? facts.chessChampion : '—', icon: Trophy },
    { label: 'Olimpiada shahri', value: isMeaningfulValue(facts.olympicsCity) ? facts.olympicsCity : '—', icon: Award },
    { label: 'Futbol JCH g‘olibi', value: isMeaningfulValue(facts.worldCupWinner) ? facts.worldCupWinner : '—', icon: Trophy },
    { label: 'Adabiyot bo‘yicha Nobel', value: isMeaningfulValue(facts.nobelLiterature) ? facts.nobelLiterature : '—', icon: BookOpen },
    { label: 'Oskar — eng yaxshi film', value: isMeaningfulValue(facts.oscarBestPicture) ? facts.oscarBestPicture : '—', icon: Film },
    { label: 'Taniqli musiqa', value: isMeaningfulValue(facts.famousMusic) ? facts.famousMusic : '—', icon: Music2, highlight: true },
    { label: 'Taniqli o‘yin', value: isMeaningfulValue(facts.famousGame) ? facts.famousGame : '—', icon: Gamepad2, highlight: true },
  ];

  return (
    <section
      id="pasport"
      aria-label={`${year}-yil pasporti`}
      className="py-12 lg:py-16 border-b border-rule bg-paper-pure scroll-mt-16"
    >
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-mono text-lapis mb-1.5">
              Yil pasporti · 1800–2026 to‘liq ma’lumotlar bazasi
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink tracking-tight">
              {year}-yilning rasmiy qisqa pasporti
            </h2>
          </div>

          <a
            href={SOLNOMA_CSV_PATH}
            download={`solnoma_1800_2026.csv`}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-rule bg-paper text-ink hover:bg-paper-alt transition-colors whitespace-nowrap shrink-0 no-print"
          >
            <Download className="w-3.5 h-3.5 text-lapis" />
            <span>To‘liq 1800–2026 CSV yuklab olish</span>
          </a>
        </div>

        {/* Key event banner */}
        <div className="mb-6 bg-sky-deep text-sky-ink border border-rule-strong p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="w-10 h-10 shrink-0 flex items-center justify-center border border-sky-gold/50 text-sky-gold">
            <Globe2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-mono text-sky-gold mb-1">
              {year}-yilning muhim voqeasi
            </p>
            <p className="font-serif text-lg sm:text-xl font-semibold text-sky-ink leading-snug">
              {facts.keyEvent}
            </p>
          </div>
        </div>

        {/* Structured grid of all remaining CSV passport fields */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-px bg-rule border border-rule">
          {fields.map((field) => {
            const Icon = field.icon;
            const muted = field.value === '—' || field.value.startsWith('— (');
            return (
              <div
                key={field.label}
                className={`p-4 sm:p-5 flex items-start gap-3 ${
                  field.highlight ? 'bg-paper-warm' : 'bg-paper'
                }`}
              >
                <Icon
                  className={`w-4 h-4 mt-0.5 shrink-0 ${
                    muted ? 'text-ink-soft/60' : 'text-lapis'
                  }`}
                />
                <div className="min-w-0">
                  <p className="text-[11px] font-mono text-ink-soft mb-0.5">
                    {field.label}
                  </p>
                  <p
                    className={`text-sm font-medium leading-snug break-words ${
                      muted ? 'text-ink-soft font-normal' : 'text-ink'
                    }`}
                  >
                    {field.value}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
