export interface CitationSource {
  title: string;
  url: string;
}

export interface ResearchDateHighlight {
  date: string;
  title: string;
  summary: string;
  region: string;
}

export interface BirdInfo {
  name: string;
  scientificName: string;
  region: string;
  note: string;
}

export interface FoodInfo {
  name: string;
  origin: string;
  note: string;
}

export interface WinterSnowInfo {
  summary: string;
  uzbekistanSnow: string;
  worldRecord: string;
  avgTemp: string;
}

export interface FruitInfo {
  name: string;
  region: string;
  variety: string;
  seasonNote: string;
  color: string;
}

export interface WorldMapPin {
  country: string;
  isoNumeric: string;
  lat: number;
  lon: number;
  title: string;
  summary: string;
  fruit: string;
  fruitNote: string;
}

export interface BirthdayResearchData {
  overview: string;
  dateHighlights: ResearchDateHighlight[];
  birds: BirdInfo[];
  foods: FoodInfo[];
  winterSnow: WinterSnowInfo;
  fruits: FruitInfo[];
  worldPins: WorldMapPin[];
  verifiedFacts: string[];
}

export interface BirthdayResearchResponse {
  cached?: boolean;
  data: BirthdayResearchData;
  sources: CitationSource[];
  fetchedAt: string;
}

export interface CelebrityPhotoResult {
  name: string;
  imageUrl: string | null;
  proxyUrl: string | null;
  title: string | null;
  description: string | null;
  wikiUrl: string | null;
}

export interface YearRatingSummary {
  year: number;
  average: number;
  count: number;
  distribution: [number, number, number, number, number];
  overallAverage: number;
  overallCount: number;
}
