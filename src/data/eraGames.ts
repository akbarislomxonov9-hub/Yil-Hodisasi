export type PlayableGameId = 'pong' | 'snake' | 'breakout' | 'memory' | 'g2048';

export interface FamousEraGame {
  title: string;
  year: number;
  platform: string;
  genre: string;
  note: string;
  wikiTitle: string;
  archiveQuery: string;
  youtubeQuery: string;
  playableId: PlayableGameId;
}

export interface EraGamesInfo {
  eraLabel: string;
  defaultPlayable: PlayableGameId;
  games: FamousEraGame[];
}

export const PLAYABLE_GAMES_META: Record<
  PlayableGameId,
  { title: string; subtitle: string; controls: string; yearTag: string }
> = {
  pong: {
    title: 'Pong (Stol tennisi)',
    subtitle: 'Afsonaviy CRT ekran tennis o‘yini — sun’iy intellekt raqibiga qarshi 7 ochkogacha.',
    controls: '↑ / ↓ yoki W / S tugmalari · sichqoncha yoki barmoq bilan surish',
    yearTag: '1958–1976',
  },
  snake: {
    title: 'Iloncha (Snake)',
    subtitle: 'Arcade va afsonaviy Nokia 3310 telefonlaridagi mashhur klassik iloncha o‘yini.',
    controls: 'Yo‘nalish tugmalari (← ↑ → ↓ / WASD) yoki pastdagi tugmalar',
    yearTag: '1977–2000',
  },
  breakout: {
    title: 'G‘isht buzish (Breakout)',
    subtitle: 'Rangli g‘isht devorini to‘p va taxta yordamida sindirib, bosqichma-bosqich yuting.',
    controls: '← / → tugmalari yoki sichqoncha / barmoq bilan harakatlantiring',
    yearTag: '1976–1995',
  },
  memory: {
    title: 'Xotira kartalari (Memory)',
    subtitle: 'Davr belgilarini yashirin kartalardan topib, eng kam yurishda barcha juftlikni yig‘ing.',
    controls: 'Kartalarga ketma-ket bosib juftliklarni toping',
    yearTag: '1995–2010',
  },
  g2048: {
    title: '2048 — Raqamlar kubigi',
    subtitle: 'Bir xil sonlarni qo‘shib 2048 katagiga yeting — mobil va brauzer xiti.',
    controls: '← ↑ → ↓ / WASD yoki pastdagi tugmalar',
    yearTag: '2010–2026',
  },
};

export function getArchiveSearchUrl(query: string): string {
  return `https://archive.org/search?query=${encodeURIComponent(query)}`;
}

export function getYouTubeSearchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

export function getWikiFallbackUrl(wikiTitle: string): string {
  return `https://en.wikipedia.org/wiki/${encodeURIComponent(wikiTitle.replace(/\s+/g, '_'))}`;
}

export function getEraGamesInfo(year: number): EraGamesInfo {
  if (year < 1900) {
    return {
      eraLabel: '1800–1899 · Klassik stol va jamoaviy o‘yinlar davri',
      defaultPlayable: 'memory',
      games: [
        {
          title: 'Shaxmat (Chess)',
          year: 1851,
          platform: 'Taxta / Jahon chempionati',
          genre: 'Strategiya',
          note: 'XIX asrda Londonda ilk xalqaro shaxmat musobaqasi (1851) o‘tkazilib, zamonaviy qoidalar mustahkamlandi.',
          wikiTitle: 'Chess',
          archiveQuery: 'classic chess game',
          youtubeQuery: 'classic historic chess game preview',
          playableId: 'memory',
        },
        {
          title: 'Nard (Backgammon)',
          year: 1830,
          platform: 'An’anaviy taxta',
          genre: 'Stol o‘yini',
          note: 'Markaziy Osiyo va Sharq choyxonalarida avloddan avlodga o‘tib kelgan eng sevimli taxta o‘yini.',
          wikiTitle: 'Backgammon',
          archiveQuery: 'backgammon game',
          youtubeQuery: 'how to play backgammon game',
          playableId: 'memory',
        },
        {
          title: 'Domino',
          year: 1860,
          platform: 'An’anaviy toshlar',
          genre: 'Mantiq',
          note: 'XIX asr Yevropa va Sharq bozorlarida eng keng tarqalgan oilaviy va do‘stona stol o‘yini.',
          wikiTitle: 'Dominoes',
          archiveQuery: 'dominoes classic game',
          youtubeQuery: 'dominoes game history rules',
          playableId: 'memory',
        },
        {
          title: 'Stol tennisi (Ping-pong)',
          year: 1885,
          platform: 'Uy sporti',
          genre: 'Sport',
          note: 'Angliyada kechki ovqatdan keyin stol ustida o‘ynash uchun yaratilib, butun dunyoga tarqaldi.',
          wikiTitle: 'Table_tennis',
          archiveQuery: 'table tennis history',
          youtubeQuery: 'vintage table tennis history',
          playableId: 'pong',
        },
      ],
    };
  }

  if (year < 1930) {
    return {
      eraLabel: '1900–1929 · Krossvord va ilk stol o‘yinlari davri',
      defaultPlayable: 'memory',
      games: [
        {
          title: 'Krossvord (Crossword)',
          year: 1913,
          platform: 'Gazetalar',
          genre: 'So‘z boshqotirmasi',
          note: '1913-yilda Nyu-York gazetasida chop etilib, butun dunyo bo‘ylab ommaviy sevimli mashg‘ulotga aylandi.',
          wikiTitle: 'Crossword',
          archiveQuery: 'vintage crossword puzzle',
          youtubeQuery: 'history of crossword puzzle',
          playableId: 'memory',
        },
        {
          title: 'Majong (Mahjong)',
          year: 1920,
          platform: 'Stol o‘yini',
          genre: 'Strategiya',
          note: '1920-yillarda Xitoydan Yevropa va Amerikaga tarqalib, eng mashhur oilaviy o‘yinga aylangan.',
          wikiTitle: 'Mahjong',
          archiveQuery: 'mahjong classic game',
          youtubeQuery: 'mahjong gameplay rules',
          playableId: 'memory',
        },
        {
          title: 'The Landlord’s Game',
          year: 1904,
          platform: 'Stol o‘yini',
          genre: 'Iqtisodiy strategiya',
          note: 'Mashhur “Monopoly” o‘yinining asl ajdodi — Elizabet Megi yaratgan iqtisodiy taxta o‘yini.',
          wikiTitle: "The_Landlord's_Game",
          archiveQuery: 'landlords game monopoly history',
          youtubeQuery: 'the landlords game history monopoly',
          playableId: 'memory',
        },
        {
          title: 'Shaxmat (Kapablanka davri)',
          year: 1921,
          platform: 'Taxta / Chempionat',
          genre: 'Strategiya',
          note: 'Xose Raul Kapablanka va Aleksandr Alyoxin davrida shaxmat butun dunyoda katta qiziqish uyg‘otdi.',
          wikiTitle: 'Chess',
          archiveQuery: 'capablanca alekhine chess',
          youtubeQuery: 'capablanca chess classic game',
          playableId: 'memory',
        },
      ],
    };
  }

  if (year < 1950) {
    return {
      eraLabel: '1930–1949 · Zamonaviy stol o‘yinlari oltin davri',
      defaultPlayable: 'memory',
      games: [
        {
          title: 'Monopoly',
          year: 1935,
          platform: 'Parker Brothers taxta',
          genre: 'Iqtisodiy strategiya',
          note: '1935-yilda rasman chiqarilib, millionlab xonadonlarning eng mashhur oilaviy o‘yiniga aylandi.',
          wikiTitle: 'Monopoly_(game)',
          archiveQuery: 'monopoly board game 1935',
          youtubeQuery: 'monopoly board game gameplay',
          playableId: 'memory',
        },
        {
          title: 'Scrabble',
          year: 1938,
          platform: 'Stol o‘yini',
          genre: 'So‘z o‘yini',
          note: 'Alfred Batts yaratgan va hozirgacha 150 milliondan ortiq nusxada sotilgan mashhur so‘z o‘yini.',
          wikiTitle: 'Scrabble',
          archiveQuery: 'scrabble board game',
          youtubeQuery: 'scrabble gameplay preview',
          playableId: 'memory',
        },
        {
          title: 'Clue (Cluedo)',
          year: 1949,
          platform: 'Stol o‘yini',
          genre: 'Detektiv mantiq',
          note: '1949-yilda Britaniyada yaratilgan afsonaviy detektiv-topishmoq taxta o‘yini.',
          wikiTitle: 'Cluedo',
          archiveQuery: 'cluedo board game',
          youtubeQuery: 'cluedo clue board game preview',
          playableId: 'memory',
        },
      ],
    };
  }

  if (year < 1970) {
    return {
      eraLabel: '1950–1969 · Ilk elektron o‘yinlar davri',
      defaultPlayable: 'pong',
      games: [
        {
          title: 'Tennis for Two',
          year: 1958,
          platform: 'Ossillograf',
          genre: 'Sport simulyatori',
          note: 'Tarixdagi ilk grafik video o‘yinlardan biri bo‘lib, laboratoriya ekranida tennis to‘pini o‘ynatgan.',
          wikiTitle: 'Tennis_for_Two',
          archiveQuery: 'Tennis for Two 1958',
          youtubeQuery: 'Tennis for Two 1958 gameplay',
          playableId: 'pong',
        },
        {
          title: 'Spacewar!',
          year: 1962,
          platform: 'PDP-1 kompyuteri',
          genre: 'Kosmik jang',
          note: 'MIT talabalari yaratgan va zamonaviy video o‘yinlar sanoatiga asos solgan afsona.',
          wikiTitle: 'Spacewar!',
          archiveQuery: 'Spacewar! 1962 PDP-1',
          youtubeQuery: 'Spacewar 1962 PDP-1 gameplay',
          playableId: 'pong',
        },
        {
          title: 'Shaxmat (Sovet maktabi)',
          year: 1960,
          platform: 'An’anaviy taxta',
          genre: 'Strategiya',
          note: 'O‘zbekistonda va jahonda xonadonlarda shaxmat, nard va domino eng mashhur hordiq edi.',
          wikiTitle: 'Chess',
          archiveQuery: 'classic chess game 1960',
          youtubeQuery: 'chess classic tournament 1960s',
          playableId: 'memory',
        },
      ],
    };
  }

  if (year < 1980) {
    return {
      eraLabel: '1970–1979 · Arkada zallari boshlanishi',
      defaultPlayable: 'pong',
      games: [
        {
          title: 'Pong',
          year: 1972,
          platform: 'Atari arkada',
          genre: 'Stol tennisi',
          note: 'Video o‘yinlarni butun dunyo bo‘ylab ommalashtirgan birinchi yirik tijoriy xit.',
          wikiTitle: 'Pong',
          archiveQuery: 'Pong Atari arcade',
          youtubeQuery: 'Atari Pong 1972 arcade gameplay',
          playableId: 'pong',
        },
        {
          title: 'Breakout',
          year: 1976,
          platform: 'Atari / Arkada',
          genre: 'Arkada',
          note: 'G‘isht devorini to‘p bilan sindirish g‘oyasi yuzlab keyingi o‘yinlarga ilhom berdi.',
          wikiTitle: 'Breakout_(video_game)',
          archiveQuery: 'Breakout Atari 1976',
          youtubeQuery: 'Breakout 1976 Atari arcade gameplay',
          playableId: 'breakout',
        },
        {
          title: 'Space Invaders',
          year: 1978,
          platform: 'Arkada',
          genre: 'Otishma',
          note: 'Yaponiyada tangalar taqchilligiga sabab bo‘lgan afsonaviy kosmik arkada.',
          wikiTitle: 'Space_Invaders',
          archiveQuery: 'Space Invaders 1978 arcade',
          youtubeQuery: 'Space Invaders 1978 arcade gameplay',
          playableId: 'snake',
        },
      ],
    };
  }

  if (year < 1990) {
    return {
      eraLabel: '1980–1989 · 8-bit va Dendy oltin davri',
      defaultPlayable: 'breakout',
      games: [
        {
          title: 'Pac-Man',
          year: 1980,
          platform: 'Arkada',
          genre: 'Labirint',
          note: 'Dunyodagi eng taniqli sariq qahramon — millionlab bolalar va kattalar sevimlisi.',
          wikiTitle: 'Pac-Man',
          archiveQuery: 'Pac-Man arcade 1980',
          youtubeQuery: 'Pac-Man 1980 arcade gameplay',
          playableId: 'snake',
        },
        {
          title: 'Tetris',
          year: 1984,
          platform: 'Elektronika / Game Boy',
          genre: 'Boshqotirma',
          note: 'Har bir uyga kirib borgan va barcha davrlarning eng ko‘p sotilgan o‘yinlaridan biri.',
          wikiTitle: 'Tetris',
          archiveQuery: 'Tetris Game Boy classic',
          youtubeQuery: 'Tetris Game Boy 1989 gameplay',
          playableId: 'breakout',
        },
        {
          title: 'Super Mario Bros.',
          year: 1985,
          platform: 'NES / Dendy',
          genre: 'Platformer',
          note: 'O‘zbekistonda “Dendy” pristavkalari orqali har bir hovlining sevimli o‘yiniga aylangan.',
          wikiTitle: 'Super_Mario_Bros.',
          archiveQuery: 'Super Mario Bros NES 1985',
          youtubeQuery: 'Super Mario Bros NES 1985 gameplay',
          playableId: 'breakout',
        },
      ],
    };
  }

  if (year < 2000) {
    return {
      eraLabel: '1990–1999 · 16-bit, Sega va Nokia davri',
      defaultPlayable: 'snake',
      games: [
        {
          title: 'Snake (Nokia)',
          year: 1997,
          platform: 'Nokia telefonlari',
          genre: 'Arkada',
          note: 'Telefonlardagi eng mashhur klassik o‘yin — rekord qo‘yish uchun soatlab o‘ynalgan.',
          wikiTitle: 'Snake_(video_game_genre)',
          archiveQuery: 'Nokia Snake game',
          youtubeQuery: 'Nokia 3310 Snake II gameplay',
          playableId: 'snake',
        },
        {
          title: 'Mortal Kombat',
          year: 1992,
          platform: 'Sega Mega Drive',
          genre: 'Jang',
          note: '90-yillar o‘yin klublarida eng ko‘p navbat turilgan mashhur konsol xiti.',
          wikiTitle: 'Mortal_Kombat_(1992_video_game)',
          archiveQuery: 'Mortal Kombat 1992 DOS Genesis',
          youtubeQuery: 'Mortal Kombat 1992 Sega Genesis gameplay',
          playableId: 'breakout',
        },
        {
          title: 'Doom (1993)',
          year: 1993,
          platform: 'Kompyuter (PC)',
          genre: 'Ekshn / Otishma',
          note: 'Ilk kompyuter klublarining ochilishi bilan butun avlodni birlashtirgan afsonaviy o‘yin.',
          wikiTitle: 'Doom_(1993_video_game)',
          archiveQuery: 'DOOM 1993 MS-DOS',
          youtubeQuery: 'DOOM 1993 PC DOS gameplay',
          playableId: 'pong',
        },
      ],
    };
  }

  if (year < 2010) {
    return {
      eraLabel: '2000–2009 · Kompyuter klublari va onlayn davr',
      defaultPlayable: 'memory',
      games: [
        {
          title: 'Counter-Strike 1.6',
          year: 2000,
          platform: 'PC / Kompyuter klub',
          genre: 'Jamoaviy otishma',
          note: '2000-yillarda O‘zbekistondagi barcha kompyuter klublarining qiroli.',
          wikiTitle: 'Counter-Strike_(video_game)',
          archiveQuery: 'Counter-Strike 1.6',
          youtubeQuery: 'Counter-Strike 1.6 gameplay',
          playableId: 'snake',
        },
        {
          title: 'GTA: San Andreas',
          year: 2004,
          platform: 'PC / PlayStation 2',
          genre: 'Ochiq dunyo',
          note: 'O‘n millionlab o‘yinchilar qalbidan joy olgan afsonaviy ochiq dunyo sarguzashti.',
          wikiTitle: 'Grand_Theft_Auto:_San_Andreas',
          archiveQuery: 'Grand Theft Auto San Andreas',
          youtubeQuery: 'GTA San Andreas gameplay',
          playableId: 'memory',
        },
        {
          title: 'Plants vs. Zombies',
          year: 2009,
          platform: 'PC / Mobil',
          genre: 'Strategiya',
          note: 'Oilaviy kompyuterlarda eng ko‘p o‘ynalgan yorqin va qiziqarli strategiya o‘yini.',
          wikiTitle: 'Plants_vs._Zombies',
          archiveQuery: 'Plants vs Zombies 2009',
          youtubeQuery: 'Plants vs Zombies 2009 gameplay',
          playableId: 'memory',
        },
      ],
    };
  }

  if (year < 2018) {
    return {
      eraLabel: '2010–2017 · Smartfon va ijodiy o‘yinlar davri',
      defaultPlayable: 'g2048',
      games: [
        {
          title: 'Minecraft',
          year: 2011,
          platform: 'PC / Mobil',
          genre: 'Qumdon / Ijodkorlik',
          note: 'Bloklardan butun boshli shaharlar qurish imkonini bergan global fenomen.',
          wikiTitle: 'Minecraft',
          archiveQuery: 'Minecraft classic',
          youtubeQuery: 'Minecraft classic gameplay',
          playableId: 'g2048',
        },
        {
          title: '2048',
          year: 2014,
          platform: 'Mobil / Brauzer',
          genre: 'Boshqotirma',
          note: 'Butun dunyo bo‘ylab telefon va kompyuterlarda millionlab marta o‘ynalgan raqamlar o‘yini.',
          wikiTitle: '2048_(video_game)',
          archiveQuery: '2048 puzzle game',
          youtubeQuery: '2048 game gameplay',
          playableId: 'g2048',
        },
        {
          title: 'Subway Surfers',
          year: 2012,
          platform: 'Android / iOS',
          genre: 'Runner',
          note: 'Smartfon davrining eng mashhur va milliardlab marta yuklab olingan mobil o‘yini.',
          wikiTitle: 'Subway_Surfers',
          archiveQuery: 'Subway Surfers',
          youtubeQuery: 'Subway Surfers gameplay',
          playableId: 'snake',
        },
      ],
    };
  }

  return {
    eraLabel: '2018–2026 · Zamonaviy mobil va kibersport davri',
    defaultPlayable: 'g2048',
    games: [
      {
        title: 'PUBG: Battlegrounds',
        year: 2018,
        platform: 'Mobil / PC',
        genre: 'Battle Royale',
        note: 'Yoshlar orasida eng ommabop jamoaviy musobaqa va kibersport o‘yini.',
        wikiTitle: 'PUBG:_Battlegrounds',
        archiveQuery: 'PUBG Battlegrounds',
        youtubeQuery: 'PUBG Mobile gameplay preview',
        playableId: 'g2048',
      },
      {
        title: 'Among Us',
        year: 2020,
        platform: 'Multiplatforma',
        genre: 'Ijtimoiy detektiv',
        note: 'Do‘stlar bilan birga o‘ynalib, butun dunyoda rekord mashhurlikka erishgan xit.',
        wikiTitle: 'Among_Us',
        archiveQuery: 'Among Us',
        youtubeQuery: 'Among Us gameplay preview',
        playableId: 'memory',
      },
      {
        title: 'Elden Ring',
        year: 2022,
        platform: 'PC / Konsol',
        genre: 'RPG / Sarguzasht',
        note: 'Yil o‘yini unvoniga sazovor bo‘lgan zamonaviy ochiq dunyo durdonasi.',
        wikiTitle: 'Elden_Ring',
        archiveQuery: 'Elden Ring',
        youtubeQuery: 'Elden Ring official gameplay preview',
        playableId: 'g2048',
      },
    ],
  };
}
