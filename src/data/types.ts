export type EventCategory = 'jahon' | 'ozbekiston' | 'fan' | 'sport';

export interface HistoricalEvent {
  date: string;
  category: EventCategory;
  title: string;
  summary: string;
}

export interface SongItem {
  title: string;
  artist: string;
  origin: 'Jahon' | "O'zbekiston";
  genre: string;
  note: string;
}

export interface ScreenItem {
  title: string;
  creator: string;
  type: 'film' | 'serial' | 'ozbek';
  genre: string;
  note: string;
}

export interface NewspaperItem {
  paper: string;
  region: 'Jahon' | "O'zbekiston";
  headline: string;
  deck: string;
}

export interface CelebrityLook {
  name: string;
  role: string;
  region: 'Jahon' | "O'zbekiston";
  look: string;
  milestone: string;
}

export interface PriceItem {
  label: string;
  value: string;
  unitCount?: number;
  unitName?: string;
}

export interface EconomyData {
  uzSalary: string;
  uzSalaryNumeric: number;
  uzCurrency: string;
  worldSalary: string;
  usdRate: string;
  prices: PriceItem[];
  newspaperPrice: string;
  note: string;
}

export interface LawItem {
  title: string;
  scope: 'Jahon' | "O'zbekiston";
  impact: string;
}

export interface GoodWorkItem {
  title: string;
  description: string;
}

export interface ColorSwatch {
  name: string;
  hex: string;
}

export interface FashionData {
  headline: string;
  summary: string;
  clothing: string[];
  hairstyle: string;
  accessories: string;
  palette: ColorSwatch[];
}

export interface RawYearRecord {
  year: number;
  eraTag: string;
  headline: string;
  population: string;
  leadEvent: {
    date: string;
    category: EventCategory;
    title: string;
    body: string;
  };
  events: HistoricalEvent[];
  songs: SongItem[];
  screen: ScreenItem[];
  press: NewspaperItem[];
  quote: {
    text: string;
    author: string;
  };
  celebrities: CelebrityLook[];
  economy: {
    uzSalary: string;
    worldSalary: string;
    usdRate: string;
    bread: string;
    fuel: string;
    meat: string;
    cinema: string;
    newspaperPrice: string;
    breadCount: number;
    fuelCount: number;
    note: string;
  };
  laws: LawItem[];
  goodDeed: string;
  fashionNote: string;
  fashionItems: string[];
}

export interface DecadeProfile {
  decade: number;
  label: string;
  image: string;
  imageCaption: string;
  moodName: string;
  chords: number[][];
  tempoMs: number;
  hairstyle: string;
  accessories: string;
  palette: ColorSwatch[];
  topJobs: GoodWorkItem[];
  extraGoodDeed: GoodWorkItem;
  extraPressBriefs: string[];
}

export interface YearChronicle extends RawYearRecord {
  decade: DecadeProfile;
  fashion: FashionData;
  topJobs: GoodWorkItem[];
  goodDeeds: GoodWorkItem[];
  pressBriefs: string[];
}

export interface BirthDate {
  day: number;
  month: number; // 1-12
  year: number;
}
