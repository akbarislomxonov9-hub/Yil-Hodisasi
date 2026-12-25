export interface RealTrackPreview {
  query: string;
  previewUrl: string | null;
  artworkUrl: string | null;
  trackName: string;
  artistName: string;
  albumName: string | null;
  trackViewUrl: string | null;
  durationSec: number;
  matchedExact?: boolean;
}

const previewCache = new Map<string, RealTrackPreview | null>();

const CACHE_VERSION = 'v2:';

/**
 * Exact overrides for Uzbek/classical titles in the 1800–1949 archive
 * so iTunes Search API resolves the exact intended composition.
 */
const EXACT_QUERY_MAP: Array<[RegExp, string]> = [
  [/bethoven.*1-simfoniya/i, 'Beethoven Symphony No. 1'],
  [/bethoven.*oydin\s*sonata/i, 'Beethoven Moonlight Sonata'],
  [/bethoven.*2-simfoniya/i, 'Beethoven Symphony No. 2'],
  [/bethoven.*kreyser\s*sonat/i, 'Beethoven Kreutzer Sonata'],
  [/bethoven.*3-simfoniya/i, 'Beethoven Symphony No. 3 Eroica'],
  [/bethoven.*fidelio/i, 'Beethoven Fidelio Overture'],
  [/bethoven.*skripka\s*konsert/i, 'Beethoven Violin Concerto'],
  [/bethoven.*koriolan/i, 'Beethoven Coriolan Overture'],
  [/bethoven.*5-?\s*va\s*6-?simfoniya/i, 'Beethoven Symphony No. 5'],
  [/bethoven.*5-fortepiano\s*konsert/i, 'Beethoven Piano Concerto No. 5 Emperor'],
  [/bethoven.*egmont/i, 'Beethoven Egmont Overture'],
  [/veber.*abu\s*hasan/i, 'Weber Abu Hassan Overture'],
  [/bethoven.*7-simfoniya/i, 'Beethoven Symphony No. 7'],
  [/rossini.*tankred/i, 'Rossini Tancredi Overture'],
  [/shubert.*gretchen/i, 'Schubert Gretchen am Spinnrade'],
  [/shubert.*o'rmon\s*shohi/i, 'Schubert Erlkonig'],
  [/rossini.*sevilya\s*sartarosh/i, 'Rossini Barber of Seville Overture'],
  [/rossini.*zolushka/i, 'Rossini La Cenerentola Overture'],
  [/stille\s*nacht.*gruber/i, 'Silent Night Stille Nacht'],
  [/shubert.*forel\s*kvintet/i, 'Schubert Trout Quintet'],
  [/veber.*erkin\s*o'qchi/i, 'Weber Der Freischutz Overture'],
  [/shubert.*tugallanmagan\s*simfoniya/i, 'Schubert Unfinished Symphony No. 8'],
  [/shubert.*go'zal\s*tegirmonchi/i, 'Schubert Die schone Mullerin'],
  [/bethoven.*9-simfoniya/i, 'Beethoven Symphony No. 9'],
  [/shubert.*ave\s*maria/i, 'Schubert Ave Maria'],
  [/mendelson.*yoz\s*tunidagi\s*tush/i, 'Mendelssohn Midsummer Night Dream Overture'],
  [/shubert.*qishki\s*yo'l/i, 'Schubert Winterreise'],
  [/rossini.*graf\s*ori/i, 'Rossini Le Comte Ory'],
  [/rossini.*vilgelm\s*tell/i, 'Rossini William Tell Overture'],
  [/berlioz.*fantastik\s*simfoniya/i, 'Berlioz Symphonie Fantastique'],
  [/bellini.*norma/i, 'Bellini Norma Casta Diva'],
  [/donitsetti.*sevgi\s*ichimligi/i, 'Donizetti L Elisir d Amore Una furtiva lagrima'],
  [/mendelson.*italyan\s*simfoniya/i, 'Mendelssohn Symphony No. 4 Italian'],
  [/berlioz.*italiyada\s*garold/i, 'Berlioz Harold in Italy'],
  [/donitsetti.*lyuchiya/i, 'Donizetti Lucia di Lammermoor'],
  [/glinka.*ivan\s*susanin/i, 'Glinka A Life for the Tsar'],
  [/berlioz.*rekviyem/i, 'Berlioz Requiem'],
  [/shuman.*bolalik\s*sahnalar/i, 'Schumann Kinderszenen Traumerei'],
  [/shopen.*24\s*prelyudiya/i, 'Chopin Prelude Op. 28'],
  [/donitsetti.*polk\s*qizi/i, 'Donizetti La Fille du Regiment'],
  [/shuman.*1-simfoniya/i, 'Schumann Symphony No. 1 Spring'],
  [/verdi.*nabukko/i, 'Verdi Nabucco Va Pensiero'],
  [/vagner.*uchar\s*gollandiyalik/i, 'Wagner Flying Dutchman Overture'],
  [/mendelson.*skripka\s*konsert/i, 'Mendelssohn Violin Concerto'],
  [/vagner.*tangeyzer/i, 'Wagner Tannhauser Overture'],
  [/mendelson.*iliyo/i, 'Mendelssohn Elijah'],
  [/verdi.*makbet/i, 'Verdi Macbeth'],
  [/vagner.*loengrin/i, 'Wagner Lohengrin Bridal Chorus'],
  [/shuman.*manfred/i, 'Schumann Manfred Overture'],
  [/shuman.*reyn\s*simfoniya/i, 'Schumann Symphony No. 3 Rhenish'],
  [/verdi.*rigoletto/i, 'Verdi Rigoletto La donna e mobile'],
  [/shuman.*4-simfoniya/i, 'Schumann Symphony No. 4'],
  [/verdi.*traviata/i, 'Verdi La Traviata Libiamo'],
  [/list.*prelyudlar/i, 'Liszt Les Preludes'],
  [/verdi.*sitsiliya/i, 'Verdi Les Vepres Siciliennes Overture'],
  [/dargomijskiy.*suv\s*parisi/i, 'Dargomyzhsky Rusalka'],
  [/list.*faust\s*simfoniya/i, 'Liszt Faust Symphony'],
  [/offenbax.*orfey\s*do'zaxda/i, 'Offenbach Orpheus in the Underworld'],
  [/guno.*faust/i, 'Gounod Faust'],
  [/brams.*1-torli\s*sekstet/i, 'Brahms String Sextet No. 1'],
  [/list.*mefisto\s*vals/i, 'Liszt Mephisto Waltz No. 1'],
  [/verdi.*taqdir\s*qudrati/i, 'Verdi La Forza del Destino Overture'],
  [/bize.*marvarid\s*izlovchilar/i, 'Bizet Pearl Fishers Duet'],
  [/offenbax.*go'zal\s*yelena/i, 'Offenbach La Belle Helene'],
  [/vagner.*tristan\s*va\s*izolda/i, 'Wagner Tristan und Isolde Prelude'],
  [/smetana.*sotilgan\s*kelin/i, 'Smetana Bartered Bride Overture'],
  [/shtraus.*go'zal\s*ko'k\s*dunay/i, 'Johann Strauss Blue Danube Waltz'],
  [/grig.*fortepiano\s*konsert/i, 'Grieg Piano Concerto'],
  [/borodin.*1-simfoniya/i, 'Borodin Symphony No. 1'],
  [/chaykovskiy.*romeo\s*va\s*julyetta/i, 'Tchaikovsky Romeo and Juliet'],
  [/verdi.*aida/i, 'Verdi Aida Triumphal March'],
  [/bize.*arlezianka/i, 'Bizet L Arlesienne Suite'],
  [/musorgskiy.*boris\s*godunov/i, 'Mussorgsky Boris Godunov'],
  [/musorgskiy.*ko'rgazmadan\s*suratlar/i, 'Mussorgsky Pictures at an Exhibition'],
  [/bize.*karmen/i, 'Bizet Carmen Habanera'],
  [/vagner.*nibelung\s*uzugi/i, 'Wagner Ride of the Valkyries'],
  [/chaykovskiy.*oqqush\s*ko'li/i, 'Tchaikovsky Swan Lake'],
  [/chaykovskiy.*4-simfoniya/i, 'Tchaikovsky Symphony No. 4'],
  [/chaykovskiy.*yevgeniy\s*onegin/i, 'Tchaikovsky Eugene Onegin'],
  [/chaykovskiy.*serenada/i, 'Tchaikovsky Serenade for Strings'],
  [/offenbax.*gofman\s*ertaklar/i, 'Offenbach Barcarolle Tales of Hoffmann'],
  [/vagner.*parsifal/i, 'Wagner Parsifal Prelude'],
  [/brams.*3-simfoniya/i, 'Brahms Symphony No. 3'],
  [/massne.*manon/i, 'Massenet Manon'],
  [/brams.*4-simfoniya/i, 'Brahms Symphony No. 4'],
  [/sen-sans.*hayvonlar\s*karnavali/i, 'Saint-Saens Carnival of the Animals'],
  [/verdi.*otello/i, 'Verdi Otello'],
  [/rimskiy-korsakov.*shahrizoda/i, 'Rimsky-Korsakov Scheherazade'],
  [/maler.*1-simfoniya/i, 'Mahler Symphony No. 1'],
  [/borodin.*knyaz\s*igor/i, 'Borodin Prince Igor Polovtsian Dances'],
  [/chaykovskiy.*shelkunchik/i, 'Tchaikovsky Nutcracker'],
  [/dvorjak.*yangi\s*dunyo/i, 'Dvorak Symphony No. 9 New World'],
  [/debyussi.*favn\s*tushki/i, 'Debussy Prelude to the Afternoon of a Faun'],
  [/puchchini.*bogema/i, 'Puccini La Boheme'],
  [/dyuka.*sehrgar\s*shogirdi/i, 'Dukas The Sorcerers Apprentice'],
  [/faure.*pelleas/i, 'Faure Pelleas et Melisande'],
  [/sibelius.*finlyandiya/i, 'Sibelius Finlandia'],
  [/puchchini.*toska/i, 'Puccini Tosca'],
  [/raxmaninov.*2-fortepiano\s*konsert/i, 'Rachmaninoff Piano Concerto No. 2'],
  [/joplin.*entertainer/i, 'Scott Joplin The Entertainer'],
  [/sati.*nok\s*shaklidagi/i, 'Erik Satie Trois morceaux en forme de poire'],
  [/puchchini.*madam\s*batterflyay/i, 'Puccini Madama Butterfly Un bel di'],
  [/debyussi.*dengiz/i, 'Debussy La Mer'],
  [/ayvz.*javobsiz\s*savol/i, 'Charles Ives The Unanswered Question'],
  [/ravel.*ispan\s*rapsodiya/i, 'Ravel Rapsodie Espagnole'],
  [/ravel.*tungi\s*gaspar/i, 'Ravel Gaspard de la Nuit'],
  [/shtraus.*elektra/i, 'Richard Strauss Elektra'],
  [/stravinskiy.*olov\s*qush/i, 'Stravinsky Firebird Suite'],
  [/stravinskiy.*petrushka/i, 'Stravinsky Petrushka'],
  [/ravel.*dafnis\s*va\s*xloya/i, 'Ravel Daphnis et Chloe'],
  [/stravinskiy.*muqaddas\s*bahor/i, 'Stravinsky Rite of Spring'],
  [/xendi.*st\.?\s*louis\s*blues/i, 'W. C. Handy St. Louis Blues'],
  [/falya.*sehrgar\s*muhabbat/i, 'Manuel de Falla Ritual Fire Dance'],
  [/xolst.*sayyoralar/i, 'Holst The Planets Jupiter'],
  [/ilk\s*jaz\s*plastinkasi|odjb/i, 'Original Dixieland Jazz Band Livery Stable Blues'],
  [/prokofyev.*klassik\s*simfoniya/i, 'Prokofiev Symphony No. 1 Classical'],
  [/elgar.*violonchel\s*konsert/i, 'Elgar Cello Concerto'],
  [/ravel.*vals/i, 'Ravel La Valse'],
  [/prokofyev.*uch\s*apelsinga/i, 'Prokofiev Love for Three Oranges March'],
  [/stravinskiy.*mavra/i, 'Stravinsky Mavra'],
  [/bessi\s*smit.*downhearted/i, 'Bessie Smith Downhearted Blues'],
  [/gershvin.*rhapsody\s*in\s*blue/i, 'Gershwin Rhapsody in Blue'],
  [/armstrong.*hot\s*five/i, 'Louis Armstrong Heebie Jeebies'],
  [/puchchini.*turandot/i, 'Puccini Turandot Nessun Dorma'],
  [/kern.*ol.?\s*man\s*river/i, 'Jerome Kern Ol Man River'],
  [/ravel.*bolero/i, 'Ravel Bolero'],
  [/gershvin.*i\s*got\s*rhythm/i, 'Gershwin I Got Rhythm'],
  [/as\s*time\s*goes\s*by/i, 'Dooley Wilson As Time Goes By'],
  [/dyuk\s*ellington.*it\s*don.t\s*mean/i, 'Duke Ellington It Dont Mean a Thing'],
  [/stormy\s*weather/i, 'Ethel Waters Stormy Weather'],
  [/raxmaninov.*paganini/i, 'Rachmaninoff Rhapsody on a Theme of Paganini'],
  [/gershvin.*porgi\s*va\s*bess/i, 'Gershwin Summertime Porgy and Bess'],
  [/prokofyev.*petya\s*va\s*bo'ri/i, 'Prokofiev Peter and the Wolf'],
  [/orff.*karmina\s*burana/i, 'Carl Orff Carmina Burana O Fortuna'],
  [/benni\s*gudmen.*sing,\s*sing,\s*sing/i, 'Benny Goodman Sing Sing Sing'],
  [/judi\s*garland.*over\s*the\s*rainbow/i, 'Judy Garland Over the Rainbow'],
  [/shostakovich.*7-simfoniya/i, 'Shostakovich Symphony No. 7 Leningrad'],
  [/bing\s*krosbi.*white\s*christmas/i, 'Bing Crosby White Christmas'],
  [/xachaturyan.*gayane/i, 'Khachaturian Gayane Sabre Dance'],
  [/koplend.*appalachi/i, 'Aaron Copland Appalachian Spring'],
  [/prokofyev.*zolushka/i, 'Prokofiev Cinderella'],
  [/net\s*king\s*koul.*christmas\s*song/i, 'Nat King Cole The Christmas Song'],
  [/xachaturyan.*qilich\s*raqsi/i, 'Khachaturian Sabre Dance'],
];

const COMPOSER_TRANSLIT: Array<[RegExp, string]> = [
  [/\bbethoven\b/gi, 'Beethoven'],
  [/\bmotsart\b|\bmosart\b/gi, 'Mozart'],
  [/\bshubert\b/gi, 'Schubert'],
  [/\bshopen\b/gi, 'Chopin'],
  [/\bshuman\b/gi, 'Schumann'],
  [/\bchaykovskiy\b/gi, 'Tchaikovsky'],
  [/\braxmaninov\b/gi, 'Rachmaninoff'],
  [/\bmusorgskiy\b|\bmussorgskiy\b/gi, 'Mussorgsky'],
  [/\bprokofyev\b/gi, 'Prokofiev'],
  [/\bshostakovich\b/gi, 'Shostakovich'],
  [/\bstravinskiy\b/gi, 'Stravinsky'],
  [/\bvagner\b/gi, 'Wagner'],
  [/\bbrams\b/gi, 'Brahms'],
  [/\bmaler(?:ning)?\b/gi, 'Mahler'],
  [/\bdvorjak\b|\bdvorak\b/gi, 'Dvorak'],
  [/\bshtraus\b/gi, 'Strauss'],
  [/\bverdi\b/gi, 'Verdi'],
  [/\bpuchchini\b/gi, 'Puccini'],
  [/\brossini\b/gi, 'Rossini'],
  [/\bbize\b/gi, 'Bizet'],
  [/\bdebyussi\b|\bdebussi\b/gi, 'Debussy'],
  [/\bravel\b/gi, 'Ravel'],
  [/\blist\b/gi, 'Liszt'],
  [/\bpaganini\b/gi, 'Paganini'],
  [/\bgri(?:g|eg)?\b/gi, 'Grieg'],
  [/\bbax\b/gi, 'Bach'],
  [/\bberlioz\b/gi, 'Berlioz'],
  [/\bmentelssohn\b|\bmendelson\b/gi, 'Mendelssohn'],
  [/\bdonitsetti\b/gi, 'Donizetti'],
  [/\bveber\b/gi, 'Weber'],
  [/\bsen-sans\b/gi, 'Saint-Saens'],
  [/\brimskiy-korsakov\b/gi, 'Rimsky-Korsakov'],
  [/\boffenbax\b/gi, 'Offenbach'],
  [/\bguno\b/gi, 'Gounod'],
  [/\bmassne\b/gi, 'Massenet'],
  [/\bgershvin\b/gi, 'Gershwin'],
  [/\bxachaturyan\b/gi, 'Khachaturian'],
  [/\bkoplend\b/gi, 'Copland'],
  [/\bsati\b/gi, 'Satie'],
  [/\bdyuka\b/gi, 'Dukas'],
  [/\b(\d+)-simfoniya(?:si)?\b/gi, 'Symphony No. $1'],
  [/\b(\d+)-fortepiano\s*konsert(?:i)?\b/gi, 'Piano Concerto No. $1'],
  [/\b(\d+)-torli\s*sekstet\b/gi, 'String Sextet No. $1'],
  [/\bsimfoniya(?:si)?\b/gi, 'Symphony'],
  [/\bkontsert(?:i)?\b|\bkonsert(?:i)?\b/gi, 'Concerto'],
  [/\bsanata(?:si)?\b|\bsonata(?:si)?\b/gi, 'Sonata'],
  [/\bvals(?:i)?\b/gi, 'Waltz'],
  [/\buvertyura(?:si)?\b/gi, 'Overture'],
  [/\bopera(?:si)?\b/gi, 'Opera'],
  [/\bprelyudiya(?:lar)?\b/gi, 'Prelude'],
  [/\bnoktyurn\b/gi, 'Nocturne'],
  [/\betud\b|\betyud\b/gi, 'Etude'],
  [/\bbalet(?:i)?\b/gi, 'Ballet'],
  [/\bfortepiano\b/gi, 'Piano'],
  [/\bskripka\b/gi, 'Violin'],
  [/\bviolonchel\b/gi, 'Cello'],
  [/\brekviyem\b/gi, 'Requiem'],
  [/\bkvintet(?:i)?\b/gi, 'Quintet'],
  [/\bkvartet(?:i)?\b/gi, 'Quartet'],
  [/\btort\s*fasl\b/gi, 'Four Seasons'],
  [/\boy(?:i|din)\s*nuri\b/gi, 'Moonlight'],
  [/\bshodlik\s*odasi\b/gi, 'Ode to Joy'],
  [/\bqahramonlik\b/gi, 'Eroica'],
  [/\boqqush\s*ko'li\b/gi, 'Swan Lake'],
  [/\bshelkunchik\b/gi, 'Nutcracker'],
  [/\buyqudagi\s*go'zal\b/gi, 'Sleeping Beauty'],
  [/\bkarmen\b/gi, 'Carmen'],
  [/\btraviata\b/gi, 'La Traviata'],
  [/\brigoletto\b/gi, 'Rigoletto'],
  [/\baida\b/gi, 'Aida'],
  [/\bbolero\b/gi, 'Bolero'],
  [/\((?:to'liq|yozilishi|yangi tahrir|sahna asari|ilk ijro|yakunlandi|AQShda xit)\)/gi, ''],
];

const ROMAN_TO_NUM: Record<string, string> = {
  i: '1',
  ii: '2',
  iii: '3',
  iv: '4',
  v: '5',
  vi: '6',
  vii: '7',
  viii: '8',
  ix: '9',
  x: '10',
  xi: '11',
  xii: '12',
};

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'of', 'in', 'to', 'for', 'and', 'feat', 'ft', 'with', 'va', 'by', 'no', 'op', 'major', 'minor', 'flat', 'sharp',
]);

const JUNK_WORDS = [
  'karaoke',
  'tribute',
  'ringtone',
  '8-bit',
  '8bit',
  'lullaby',
  'music box',
  'made famous by',
  'originally performed',
  'in the style of',
  'in style of',
  'piano tutorial',
  'piano cover',
  'guitar cover',
  'drum cover',
  'cover version',
  'instrumental version',
  'backing track',
  'soundalike',
  'songs that don',
  'workout',
  'relaxing',
  'baby sleep',
];

const UNREQUESTED_ALT_WORDS = [
  'remix',
  'cover',
  'instrumental',
  'acoustic',
  'sped up',
  'slowed',
  'nightcore',
  'reverb',
  'parody',
  'lo-fi',
  'lofi',
];

function cleanApostrophes(str: string): string {
  return str
    .replace(/[«»“”"'()[\]]/g, ' ')
    .replace(/[‘’ʻʼ`]/g, "'")
    .replace(/[:–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeMusicSearchQuery(raw: string): string {
  const apostropheSafe = cleanApostrophes(raw);

  for (const [pattern, replacement] of EXACT_QUERY_MAP) {
    if (pattern.test(apostropheSafe)) {
      return replacement;
    }
  }

  let q = apostropheSafe;
  for (const [pattern, replacement] of COMPOSER_TRANSLIT) {
    q = q.replace(pattern, replacement);
  }

  return q.replace(/\s+/g, ' ').trim();
}

export function splitMusicEntry(entry: string): { artist: string; title: string } {
  const colonIdx = entry.indexOf(':');
  if (colonIdx > 0 && colonIdx < entry.length - 1) {
    return {
      artist: entry.slice(0, colonIdx).trim(),
      title: entry.slice(colonIdx + 1).trim(),
    };
  }
  const dashIdx = entry.indexOf('—');
  if (dashIdx > 0 && dashIdx < entry.length - 1) {
    return {
      artist: entry.slice(0, dashIdx).trim(),
      title: entry.slice(dashIdx + 1).trim(),
    };
  }
  return { artist: '', title: entry.trim() };
}

function normalizeForCompare(str: string): string {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[‘’ʻʼ']/g, '')
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractNumbers(str: string): string[] {
  const norm = normalizeForCompare(str);
  const found = new Set<string>();

  for (const m of norm.matchAll(/\b(?:no|symphony|concerto|sonata|sextet|quartet|quintet|waltz)\s+(\d{1,2})\b/g)) {
    found.add(String(Number(m[1])));
  }

  for (const m of norm.matchAll(/\bno\s+(i|ii|iii|iv|v|vi|vii|viii|ix|x|xi|xii)\b/g)) {
    const mapped = ROMAN_TO_NUM[m[1]];
    if (mapped) found.add(mapped);
  }

  for (const m of norm.matchAll(/\b(\d{1,2})\b/g)) {
    found.add(String(Number(m[1])));
  }

  return [...found];
}

function extractMeaningfulTokens(str: string): string[] {
  return normalizeForCompare(str)
    .split(' ')
    .filter((t) => t.length >= 2 && !STOP_WORDS.has(t));
}

interface ItunesResultItem {
  previewUrl?: string;
  artworkUrl100?: string;
  artworkUrl60?: string;
  trackName?: string;
  artistName?: string;
  collectionName?: string;
  trackViewUrl?: string;
  trackTimeMillis?: number;
}

function scoreCandidate(
  item: ItunesResultItem,
  queryNormalized: string,
  expectedArtist: string,
  expectedTitle: string
): number {
  const trackName = item.trackName ?? '';
  const artistName = item.artistName ?? '';
  const albumName = item.collectionName ?? '';

  const trackNorm = normalizeForCompare(trackName);
  const artistNorm = normalizeForCompare(artistName);
  const albumNorm = normalizeForCompare(albumName);
  const combinedNorm = `${trackNorm} ${artistNorm} ${albumNorm}`;

  const qNorm = normalizeForCompare(queryNormalized);
  const qArtistNorm = normalizeForCompare(expectedArtist);
  const qTitleNorm = normalizeForCompare(expectedTitle);

  let score = 0;

  // Prefer playable audio previews
  if (item.previewUrl) score += 20;
  else score -= 40;

  // Exact or substring title match
  if (qTitleNorm && trackNorm === qTitleNorm) {
    score += 140;
  } else if (qTitleNorm && trackNorm.startsWith(`${qTitleNorm} `)) {
    score += 110;
  } else if (qTitleNorm && trackNorm.includes(qTitleNorm)) {
    score += 75;
  }

  // Exact full normalized query tokens inside track+artist
  const allTokens = extractMeaningfulTokens(qNorm);
  const titleTokens = extractMeaningfulTokens(qTitleNorm);
  const artistTokens = extractMeaningfulTokens(qArtistNorm);

  let titleMatches = 0;
  for (const tok of titleTokens) {
    if (trackNorm.includes(tok)) {
      score += 24;
      titleMatches++;
    } else if (albumNorm.includes(tok)) {
      score += 10;
    }
  }
  if (titleTokens.length > 0 && titleMatches === titleTokens.length) {
    score += 45;
  }

  let artistMatches = 0;
  let trueArtistHits = 0;
  for (const tok of artistTokens) {
    if (artistNorm.includes(tok)) {
      score += 36;
      artistMatches++;
      trueArtistHits++;
    } else if (trackNorm.includes(tok) || albumNorm.includes(tok)) {
      // Smaller credit for classical titles where composer appears in trackName (e.g. "Beethoven: Symphony No. 1")
      score += 10;
      artistMatches++;
    }
  }
  if (artistTokens.length > 0 && trueArtistHits === artistTokens.length) {
    score += 55;
  } else if (artistTokens.length > 0 && artistMatches === artistTokens.length) {
    score += 20;
  }

  // For single-string queries with no separator
  if (!expectedArtist) {
    let genericHits = 0;
    for (const tok of allTokens) {
      if (combinedNorm.includes(tok)) {
        score += 18;
        genericHits++;
      }
    }
    if (allTokens.length > 0 && genericHits === allTokens.length) {
      score += 40;
    }
  }

  // CRITICAL: Exact number matching for classical works (Symphony No. 1 vs No. 7!)
  const queryNums = extractNumbers(queryNormalized);
  if (queryNums.length > 0) {
    const candidateNums = new Set(extractNumbers(`${trackName} ${albumName}`));
    const trackNums = new Set(extractNumbers(trackName));
    const hasExactNum = queryNums.every((n) => trackNums.has(n));
    const hasInAlbum = queryNums.every((n) => candidateNums.has(n));

    if (hasExactNum) {
      score += 95;
    } else if (hasInAlbum) {
      score += 45;
    } else {
      // Heavy penalty when requested work number is missing or conflicts
      score -= 160;
    }

    // Check explicit conflicting "No. X" in trackName (e.g. asked for Symphony No. 1, got No. 7)
    const numMatch = trackNorm.match(/\b(?:symphony|concerto|sonata|sextet|quartet|quintet|waltz)\s+no\s+(\d{1,2})\b/);
    if (numMatch && !queryNums.includes(String(Number(numMatch[1])))) {
      score -= 200;
    }
    const noMatch = trackNorm.match(/\bno\s+(\d{1,2})\b/);
    if (noMatch && !queryNums.includes(String(Number(noMatch[1])))) {
      score -= 130;
    }
  }

  // Penalize karaoke / tribute / ringtone / cover junk unless explicitly requested
  for (const junk of JUNK_WORDS) {
    if (combinedNorm.includes(junk) && !qNorm.includes(junk)) {
      score -= 140;
    }
  }
  for (const alt of UNREQUESTED_ALT_WORDS) {
    const re = new RegExp(`\\b${alt.replace('-', '[- ]?')}\\b`);
    if ((re.test(trackNorm) || re.test(artistNorm)) && !re.test(qNorm)) {
      score -= alt === 'cover' || alt === 'instrumental' || alt === 'parody' ? 110 : 45;
    }
  }
  // Slightly prefer original studio recordings over live cuts unless requested
  if (/\blive\b/.test(trackNorm) && !/\blive\b/.test(qNorm)) {
    score -= 18;
  }

  // Slight penalty for wildly shortened ringtones/intros (< 20s)
  if (item.trackTimeMillis && item.trackTimeMillis < 20000) {
    score -= 35;
  }

  return score;
}

async function queryItunesList(term: string, limit = 15, timeoutMs = 6000): Promise<ItunesResultItem[]> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const url = `https://itunes.apple.com/search?term=${encodeURIComponent(term)}&media=music&entity=song&limit=${limit}`;
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return [];
    const json = (await res.json()) as { results?: ItunesResultItem[] };
    return json.results ?? [];
  } catch {
    return [];
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchRealTrackPreview(
  rawQuery: string,
  hints?: { artist?: string; title?: string }
): Promise<RealTrackPreview | null> {
  const clean = normalizeMusicSearchQuery(rawQuery);
  if (!clean || clean === '—' || clean === '-') return null;

  const cacheKey = `${CACHE_VERSION}${clean.toLowerCase()}|${(hints?.artist ?? '').toLowerCase()}|${(hints?.title ?? '').toLowerCase()}`;
  if (previewCache.has(cacheKey)) {
    return previewCache.get(cacheKey) ?? null;
  }

  // Determine normalized artist/title hints for strict scoring
  const rawParts = splitMusicEntry(rawQuery);
  const normParts = splitMusicEntry(clean);
  const expectedArtist =
    (hints?.artist ? normalizeMusicSearchQuery(hints.artist) : '') ||
    normParts.artist ||
    (rawParts.artist ? normalizeMusicSearchQuery(rawParts.artist) : '');
  const expectedTitle =
    (hints?.title ? normalizeMusicSearchQuery(hints.title) : '') ||
    normParts.title ||
    clean;

  // Build ordered unique search attempts
  const searchTerms = Array.from(
    new Set(
      [
        clean,
        expectedArtist && expectedTitle && expectedArtist !== expectedTitle
          ? `${expectedArtist} ${expectedTitle}`
          : '',
        rawQuery.replace(/[:–—]/g, ' ').trim(),
      ]
        .map((s) => s.trim())
        .filter((s) => s.length >= 2)
    )
  );

  let bestItem: ItunesResultItem | null = null;
  let bestScore = -Infinity;
  const seenTracks = new Set<string>();

  for (let i = 0; i < searchTerms.length; i++) {
    const term = searchTerms[i];
    const items = await queryItunesList(term, 15);
    for (const item of items) {
      const dedupeKey = `${item.trackName ?? ''}|${item.artistName ?? ''}|${item.previewUrl ?? ''}`;
      if (seenTracks.has(dedupeKey)) continue;
      seenTracks.add(dedupeKey);

      const s = scoreCandidate(item, clean, expectedArtist, expectedTitle);
      if (s > bestScore) {
        bestScore = s;
        bestItem = item;
      }
    }

    // Stop early only if we found a very strong original playable match
    if (bestItem?.previewUrl && bestScore >= 210) {
      break;
    }
  }

  if (!bestItem) {
    previewCache.set(cacheKey, null);
    return null;
  }

  const art = bestItem.artworkUrl100
    ? bestItem.artworkUrl100.replace('100x100bb', '300x300bb')
    : bestItem.artworkUrl60 ?? null;

  const result: RealTrackPreview = {
    query: rawQuery,
    previewUrl: bestItem.previewUrl ?? null,
    artworkUrl: art,
    trackName: bestItem.trackName || rawQuery,
    artistName: bestItem.artistName || '',
    albumName: bestItem.collectionName ?? null,
    trackViewUrl: bestItem.trackViewUrl ?? null,
    durationSec: bestItem.trackTimeMillis ? Math.round(bestItem.trackTimeMillis / 1000) : 30,
    matchedExact: bestScore >= 95,
  };

  previewCache.set(cacheKey, result);
  return result;
}
