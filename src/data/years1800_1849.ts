import type { EventCategory, RawYearRecord } from './types';

export type CompactYear = [
  number, // year
  string, // eraTag
  string, // headline
  string, // population
  string, // eventDate
  EventCategory, // category
  string, // eventTitle
  string, // eventBody
  string, // uzNote
  string, // songTitle
  string, // songArtist
  string, // celebName
  string, // celebRole
  string, // goodDeed
  string, // fashionNote
];

function formatUzPop(millions: number): string {
  if (millions < 1000) return `${Math.round(millions)} mln`;
  return `${(millions / 1000).toFixed(2).replace('.', ',')} mlrd`;
}

// Smooth historical UN/HYDE-calibrated world population (millions) for 1800–1899
function getHistoricWorldPopulation(year: number): string {
  if (year < 1850) {
    // 1800: 978 mln -> 1849: 1,250 mln (no collision with 1850: 1,260 mln)
    const t = (year - 1800) / 49;
    return formatUzPop(978 + t * (1250 - 978));
  }
  if (year < 1900) {
    // 1850: 1,260 mln -> 1899: 1,640 mln (smoothly meets 1900: 1,650 mln)
    const t = (year - 1850) / 49;
    return formatUzPop(1260 + t * (1640 - 1260));
  }
  return '';
}

function buildHistoricEconomy(year: number) {
  if (year < 1865) {
    const tangaBase = 12 + Math.floor((year - 1800) * 0.14);
    const nonTiyin = (2 + (year % 2)).toFixed(0);
    const usdPerYear = (0.65 + (year - 1800) * 0.008).toFixed(2).replace('.', ',');
    return {
      uzSalary: `Oyiga ~${tangaBase}–${tangaBase + 6} kumush tanga (hunarmand / dehqon)`,
      worldSalary: `Kuniga ~$${usdPerYear} (ishchi maoshi)`,
      usdRate: `1 kumush tanga ≈ ${20 + (year % 3)} tiyin (${year}-yil)`,
      bread: `${nonTiyin}–${Number(nonTiyin) + 1} tiyin (non / kulcha)`,
      fuel: year < 1850 ? 'O‘tin va ko‘mir' : 'O‘tin va ilk kerosin',
      meat: `${8 + Math.floor((year - 1800) / 15)}–${14 + Math.floor((year - 1800) / 12)} tiyin / funt`,
      cinema: 'Choyxona va teatr tomoshalari',
      newspaperPrice: year < 1850 ? 'Qo‘lyozma va xabarlar' : '1–3 tiyin (yillik obuna)',
      breadCount: 45 + (year % 12),
      fuelCount: 16 + (year % 6),
      note: `${year}-yilda Markaziy Osiyo bozorlarida kumush tanga va mahsulot ayirboshlash amalda edi.`,
    };
  }
  if (year < 1914) {
    const rub = 11 + Math.floor((year - 1865) * 0.32);
    const usMo = 26 + Math.floor((year - 1865) * 0.45);
    const breadCop = 3 + Math.floor((year - 1865) / 22);
    return {
      uzSalary: `Oyiga ~${rub}–${rub + 7} rubl (Turkiston davri)`,
      worldSalary: `Oyiga ~$${usMo} (AQSh/Yevropa)`,
      usdRate: year < 1897 ? `1 USD ≈ ${(1.45 + ((year - 1865) % 8) * 0.06).toFixed(2).replace('.', ',')} rubl` : `1 USD ≈ 1,94 rubl (oltin standarti, ${year})`,
      bread: `${breadCop}–${breadCop + 1} tiyin`,
      fuel: year < 1890 ? 'Kerosin va o‘tin' : 'Kerosin va toshko‘mir',
      meat: `${12 + Math.floor((year - 1865) / 10)}–${18 + Math.floor((year - 1865) / 8)} tiyin / funt`,
      cinema: year < 1897 ? 'Teatr va tomosha: 15–25 tiyin' : `Ilk kinoteatr: ${15 + (year % 3) * 5} tiyin`,
      newspaperPrice: year < 1870 ? '3 tiyin' : '2–4 tiyin (“Turkiston viloyatining gazeti”)',
      breadCount: 52 + (year % 14),
      fuelCount: 18 + (year % 8),
      note: `${year}-yilda Turkistonda narx va maoshlar imperiya rubli hamda kumush tangada yuritilgan.`,
    };
  }
  if (year < 1925) {
    const rub = 35 + (year - 1914) * 6;
    const usMo = 55 + (year - 1914) * 4;
    return {
      uzSalary: `Oyiga ~${rub}–${rub + 15} rubl (${year}-yil, taxminiy)`,
      worldSalary: `Oyiga ~$${usMo} (AQSh)`,
      usdRate: `1 USD ≈ ${(1.95 + (year - 1914) * 0.25).toFixed(2).replace('.', ',')} rubl (tarixiy)`,
      bread: `${5 + (year - 1914) * 2}–${10 + (year - 1914) * 3} tiyin`,
      fuel: 'Kerosin va o‘tin (tanqis davr)',
      meat: `${25 + (year - 1914) * 5} tiyin / funt`,
      cinema: '20–40 tiyin',
      newspaperPrice: '3–5 tiyin',
      breadCount: 28 + (year % 8),
      fuelCount: 11 + (year % 5),
      note: `${year}-yilda urush va siyosiy o‘zgarishlar narx-navo va pul qadriga jiddiy ta’sir qilgan.`,
    };
  }
  if (year <= 1940) {
    const rub = Math.round(48 + (year - 1925) * 18.5);
    const usMo = year >= 1930 && year <= 1935 ? 95 - (year - 1930) * 4 : 110 + (year - 1925) * 2;
    return {
      uzSalary: `${rub} rubl (${year}-yil, o‘rtacha)`,
      worldSalary: `Oyiga ~$${usMo}`,
      usdRate: year < 1936 ? '1 USD ≈ 1,94–1,15 rubl' : `1 USD ≈ 5,30 rubl (${year}-yil)`,
      bread: `${Math.round(18 + (year - 1925) * 4)} tiyin / kg`,
      fuel: 'Kerosin (40–65 tiyin / l)',
      meat: `${(1.8 + (year - 1925) * 0.28).toFixed(1).replace('.', ',')} rubl / kg`,
      cinema: '1–2 rubl',
      newspaperPrice: '5–10 tiyin',
      breadCount: 68 + (year % 15),
      fuelCount: 22 + (year % 7),
      note: `${year}-yilda sanoatlashuv va yangi davlat korxonalari davri bo‘lib, maoshlar bosqichma-bosqich oshgan.`,
    };
  }
  if (year <= 1945) {
    const rub = 355 + (year - 1941) * 18;
    return {
      uzSalary: `${rub} rubl (${year}-yil, urush davri)`,
      worldSalary: `Oyiga ~$${140 + (year - 1941) * 14}`,
      usdRate: `1 USD ≈ 5,30 rubl (rasmiy, ${year})`,
      bread: 'Kartochka tizimi (kunlik me’yor)',
      fuel: 'Qat’iy me’yorlangan',
      meat: 'Bozor va kartochka narxi (turlicha)',
      cinema: '2–4 rubl',
      newspaperPrice: '10–20 tiyin',
      breadCount: 35 + (year - 1941) * 2,
      fuelCount: 9 + (year - 1941),
      note: `${year}-yil front orti mehnat yili bo‘lib, asosiy oziq-ovqat kartochka orqali taqsimlangan.`,
    };
  }
  const rubPost = 480 + (year - 1946) * 26;
  return {
    uzSalary: `${rubPost} rubl (${year}-yil, tiklanish davri)`,
    worldSalary: `Oyiga ~$${215 + (year - 1946) * 10}`,
    usdRate: `1 USD ≈ 5,30 rubl (${year}-yil)`,
    bread: year >= 1948 ? '2,8–3,0 rubl / kg' : 'Kartochka / bozor narxi',
    fuel: 'Kerosin (~1,8 rubl / l)',
    meat: year >= 1948 ? '28–30 rubl / kg' : 'Yuqori bozor narxi',
    cinema: '3–5 rubl',
    newspaperPrice: '20 tiyin',
    breadCount: 55 + (year - 1946) * 5,
    fuelCount: 18 + (year - 1946) * 2,
    note:
      year === 1947
        ? '1947-yil dekabrda pul islohoti o‘tkazilib, kartochka tizimi bekor qilindi.'
        : `${year}-yilda urushdan keyingi tiklanish va narxlarni barqarorlashtirish davom etdi.`,
  };
}

function getUzbekMusicNote(year: number): { title: string; artist: string; genre: string; note: string } {
  if (year < 1865) {
    const traditions = [
      ['Buxoro Shashmaqomi — Buzruk va Rost', 'Buxoro maqom ustalari', 'Maqom'],
      ['Xorazm maqomlari — Dugoh va Segoh', 'Xiva saroy sozandalari', 'Maqom'],
      ['Farg‘ona–Toshkent katta ashula an’anasi', 'Xalq hofizlari', 'Katta ashula'],
      ['Alpomish va Go‘ro‘g‘li doston ohanglari', 'Xalq baxshilari', 'Doston'],
    ];
    const [title, artist, genre] = traditions[year % traditions.length];
    return { title: `${title} (${year})`, artist, genre, note: `${year}-yilda Markaziy Osiyoda jonli ijrodagi mumtoz kuy va dostonlar asosiy musiqiy meros edi.` };
  }
  if (year < 1917) {
    const traditions = [
      ['Turkiston maqom kechalari', 'Samarqand va Buxoro hofizlari', 'Maqom'],
      ['Feruz va Xorazm sozandalari kuylari', 'Xiva ijrochilari', 'Mumtoz kuy'],
      ['Farg‘ona ashula va yalla yo‘llari', 'Vodiylik sozandalar', 'Xalq musiqasi'],
    ];
    const [title, artist, genre] = traditions[year % traditions.length];
    return { title: `${title} (${year})`, artist, genre, note: `${year}-yilda dutor, tanbur va doira jo‘rligidagi mumtoz kechalar keng tarqalgan edi.` };
  }
  if (year < 1930) {
    return {
      title: `Milliy teatr va maqom yozuvlari (${year})`,
      artist: 'Hoji Abdulaziz Abdurasulov va safdoshlari',
      genre: 'Maqom / Teatr',
      note: `${year}-yilda ilk gramplastinka yozuvlari va sahna musiqasi orqali o‘zbek ohanglari saqlandi.`,
    };
  }
  return {
    title: `O‘zbek radio va sahna qo‘shiqlari (${year})`,
    artist: year < 1940 ? 'Yunus Rajabiy va Tamara Xonim maktabi' : 'Halima Nosirova va o‘zbek ansambllari',
    genre: 'Estrada / Maqom',
    note: `${year}-yilda radioeshittirishlar va teatr sahnalari orqali yangi o‘zbek qo‘shiqlari ommalashdi.`,
  };
}

function getUzbekPressMasthead(year: number): string {
  if (year < 1870) return `Tarixiy solnoma (${year}-yil)`;
  if (year < 1906) return 'Turkiston viloyatining gazeti';
  if (year === 1906) return 'Taraqqiy';
  if (year < 1913) return 'Turkiston viloyatining gazeti';
  if (year === 1913) return 'Samarqand / Oyna';
  if (year < 1918) return 'Sadoi Turkiston';
  if (year === 1923) return 'Mushtum';
  if (year < 1925) return 'Turkiston / Mushtum';
  return 'Qizil O‘zbekiston';
}

function buildFashionItems(year: number, fashionNote: string): string[] {
  const cleanFirst = fashionNote.replace(/\.$/, '');
  const periodExtras =
    year < 1850
      ? ['Ipak va paxta gazlamalar', 'Zardo‘zi belbog‘ va chopon', 'Silindr yoki milliy salla']
      : year < 1900
        ? ['Krinolin yoki turnyur silueti', 'Qo‘lda tikilgan doppi va shollar', 'Charm etik va soyabon']
        : year < 1920
          ? ['Klassik jun palto va kamzul', 'Nafis shlyapa yoki ro‘mol', 'Milliy chopon va etik']
          : ['Art-deko / klassik kostyum', 'Qulay shlyapa yoki doppi', 'Kundalik charm poyabzal'];
  return [cleanFirst, ...periodExtras];
}

export function expandHistoricYear(row: CompactYear): RawYearRecord {
  const [
    year, eraTag, headline, rawPop, eventDate, category,
    eventTitle, eventBody, uzNote, songTitle, songArtist,
    celebName, celebRole, goodDeed, fashionNote,
  ] = row;

  const population = year < 1900 ? getHistoricWorldPopulation(year) : rawPop;
  const uzMusic = getUzbekMusicNote(year);
  const uzPaper = getUzbekPressMasthead(year);
  const isHistoricEra = year < 1895;

  return {
    year,
    eraTag,
    headline,
    population,
    leadEvent: {
      date: eventDate,
      category,
      title: eventTitle,
      body: eventBody,
    },
    events: [
      { date: eventDate, category, title: eventTitle, summary: eventBody },
      { date: `${year}-yil`, category: 'ozbekiston', title: `${year}-yilda Markaziy Osiyo`, summary: uzNote },
      { date: `${year}-yil`, category: 'fan', title: `${year}-yilning muhim yangiligi`, summary: goodDeed },
    ],
    songs: [
      {
        title: songTitle,
        artist: songArtist,
        origin: 'Jahon',
        genre: year < 1900 ? 'Klassik' : 'Tarixiy xit',
        note: `${year}-yil muhitini aks ettiruvchi mashhur musiqiy asar.`,
      },
      {
        title: uzMusic.title,
        artist: uzMusic.artist,
        origin: "O'zbekiston",
        genre: uzMusic.genre,
        note: uzMusic.note,
      },
    ],
    screen: [
      {
        title: isHistoricEra ? `${eventTitle} — adabiyot va sahna (${year})` : `${eventTitle} — kino va teatr (${year})`,
        creator: celebName,
        type: 'film',
        genre: isHistoricEra ? 'Teatr / Adabiyot' : 'Tarixiy kino',
        note: isHistoricEra
          ? `${year}-yilda sahna asarlari, musiqa kechalari va jonli o‘qishlar asosiy madaniy hordiq edi.`
          : `${year}-yilda kino va teatr san’ati tomoshabinlarni yangi tasvirlar bilan hayratga soldi.`,
      },
    ],
    press: [
      {
        paper: uzPaper,
        region: year < 1870 ? 'Jahon' : "O'zbekiston",
        headline: `${year}-yil Markaziy Osiyo xabarlari`,
        deck: uzNote,
      },
      {
        paper: year < 1900 ? 'The Times / Jahon matbuoti' : 'Jahon gazetasi arxivi',
        region: 'Jahon',
        headline: `${eventTitle} (${eventDate})`,
        deck: eventBody,
      },
    ],
    quote: {
      text: goodDeed,
      author: `${celebName} davri (${year}-yil)`,
    },
    celebrities: [
      {
        name: celebName,
        role: celebRole,
        region: 'Jahon',
        look: fashionNote,
        milestone: `${year}-yilda “${eventTitle}” voqeasi bilan tarixda qolgan shaxs.`,
      },
    ],
    economy: buildHistoricEconomy(year),
    laws: [
      {
        title: `${eventTitle} va ${year}-yilgi tartiblar`,
        scope: category === 'ozbekiston' ? "O'zbekiston" : 'Jahon',
        impact: uzNote,
      },
    ],
    goodDeed,
    fashionNote,
    fashionItems: buildFashionItems(year, fashionNote),
  };
}

const DATA_1800_1849: CompactYear[] = [
  [1800, 'XIX asr ostonasi', 'Volta elektr batareyasini yaratdi', '978 mln', '20-mart 1800', 'fan', 'Ilk elektr batareyasi', 'Alessandro Volta birinchi barqaror elektr manbai — volta ustunini e’lon qildi.', 'Buxoro amirligida Haydar davri boshlanib, Qo‘qon va Xiva savdo aloqalari rivojlandi.', 'Simfoniya №1', 'Lyudvig van Betxoven', 'Alessandro Volta', 'Fizik olim', 'Insoniyat ilk bor uzluksiz elektr tokini olishga erishdi.', 'Yevropada ampir uslubi, Turkistonda zarli chopon va salla urfda edi.'],
  [1801, 'Ilmiy kashfiyotlar', 'Birinchi asteroid — Serera topildi', '985 mln', '1-yanvar 1801', 'fan', 'Serera kashfiyoti', 'Astronom Juzeppe Pyatssi Mars va Yupiter orasida Sererani kashf etdi.', 'Markaziy Osiyo bozorlarida Samarqand qog‘ozi va Buxoro ipaklari mashhur edi.', 'Oy nuri sonatasi', 'Lyudvig van Betxoven', 'Giuseppe Piazzi', 'Astronom', 'Quyosh tizimidagi ilk mitti sayyora qayd etildi.', 'Klassik uzun liboslar va qo‘lda to‘qilgan belbog‘lar.'],
  [1802, 'Amyen sulhi yili', 'Amyen tinchlik sulhi imzolandi', '992 mln', '25-mart 1802', 'jahon', 'Amyen sulhi', 'Fransiya va Buyuk Britaniya o‘rtasida qisqa muddatli tinchlik kelishuvi tuzildi.', 'Xiva va Buxoro karvonlari Rossiya hamda Hindiston bilan savdo qilardi.', 'Patetik sonata', 'Lyudvig van Betxoven', 'Napoleon Bonaparte', 'Davlat arbobi', 'Ilk bor chechakka qarshi emlash kengroq qo‘llanildi.', 'Yengil paxta va ipak matolardan tikilgan liboslar.'],
  [1803, 'Yangi xaritalar', 'Luiziana savdosi amalga oshdi', '1 mlrd', '30-aprel 1803', 'jahon', 'Luiziana kelishuvi', 'AQSh Fransiyadan ulkan hududni sotib olib, o‘z maydonini ikki baravar kengaytirdi.', 'Qo‘qon xonligida sug‘orish kanallari ta’mirlanib, dehqonchilik kengaydi.', 'Kreyser sonatasi', 'Lyudvig van Betxoven', 'Thomas Jefferson', 'AQSh prezidenti', 'Jon Dalton atom nazariyasini ilgari surdi.', 'Silindr shlyapalar va keng sharflar ommalashdi.'],
  [1804, 'Mustaqillik va bug‘', 'Gaiti mustaqilligi va ilk parovoz', '1,01 mlrd', '1-yanvar 1804', 'jahon', 'Gaiti mustaqilligi', 'Lotin Amerikasidagi ilk mustaqil davlat — Gaiti tashkil topdi.', 'Buxoro madrasalarida falakiyot va tibbiyot darslari davom etardi.', 'Qahramonona simfoniya №3', 'Lyudvig van Betxoven', 'Richard Trevithick', 'Ixtirochi', 'Richard Trevitik ilk temiryo‘l parovozini sinovdan o‘tkazdi.', 'Ampir redingot va baland yoqali ko‘ylaklar.'],
  [1805, 'Trafalgar jangi', 'Trafalgar dengiz jangi bo‘ldi', '1,02 mlrd', '21-oktabr 1805', 'jahon', 'Trafalgar jangi', 'Admiral Nelson boshchiligidagi Britaniya floti muhim dengiz g‘alabasiga erishdi.', 'Farg‘ona vodiysida ipakchilik va bog‘dorchilik rivojlanishda davom etdi.', 'Fidelio operasi', 'Lyudvig van Betxoven', 'Horatio Nelson', 'Admiral', 'Morfiy kimyoviy modda sifatida tibbiyot uchun ajratib olindi.', 'Harbiy uslubdagi kamzullar va shlyapalar.'],
  [1806, 'Savdo va yo‘llar', 'Muqaddas Rim imperiyasi tugatildi', '1,03 mlrd', '6-avgust 1806', 'jahon', 'Yevropa xaritasining o‘zgarishi', 'Ko‘p asrlik Muqaddas Rim imperiyasi o‘z faoliyatini yakunladi.', 'Xiva xonligida Muhammad Rahimxon I davri boshlanib, shahar obodonlashtirildi.', 'Skripka konserti', 'Lyudvig van Betxoven', 'Muhammad Rahimxon I', 'Xiva xoni', 'Bofort shamol shkalasi dengizchilar uchun joriy qilindi.', 'Keng palto va ipak ro‘mollar urfda edi.'],
  [1807, 'Dengiz transporti', 'Ilk tijoriy paroxod qatnadi', '1,04 mlrd', '17-avgust 1807', 'fan', 'Fulton paroxodi', 'Robert Fultonning “Klermont” paroxodi Gudzon daryosida muntazam qatnovni boshladi.', 'Buxoro va Qo‘qon bozorlarida quritilgan mevalar asosiy eksport tovari edi.', 'Simfoniya №4', 'Lyudvig van Betxoven', 'Robert Fulton', 'Muhandis', 'Britaniyada qul savdosini taqiqlovchi qonun qabul qilindi.', 'Sodda chiziqli ko‘ylaklar va charm botinkalar.'],
  [1808, 'Musiqa va adabiyot', 'Betxovenning 5-simfoniyasi yangradi', '1,05 mlrd', '22-dekabr 1808', 'jahon', '5-simfoniya premyerasi', 'Venada Betxovenning afsonaviy 5- va 6-simfoniyalari ilk bor ijro etildi.', 'Markaziy Osiyoda xattotlik maktablari yangi qo‘lyozmalarni yaratdi.', 'Simfoniya №5', 'Lyudvig van Betxoven', 'Johann Wolfgang von Goethe', 'Yozuvchi', 'Gey-Lyussak gazlar qonunini e’lon qildi.', 'Klassik ampir silueti va uzun qo‘lqoplar.'],
  [1809, 'Darvin va Linkoln', 'Avraam Linkoln va Charlz Darvin tug‘ildi', '1,06 mlrd', '12-fevral 1809', 'fan', 'Buyuk shaxslar tug‘ilgan yil', 'Bir kunda Avraam Linkoln hamda Charlz Darvin dunyoga keldi.', 'Qo‘qon xonligida Umarxon davri madaniy yuksalishga tayyorlandi.', 'Imperator konserti', 'Lyudvig van Betxoven', 'Charles Darwin', 'Olim', 'Nikolas Apper oziq-ovqatni konserva qilish usulini rivojlantirdi.', 'Zardo‘zi choponlar va Yevropada yumshoq shlyapalar.'],
  [1810, 'Yangi davlatlar', 'Meksikada mustaqillik harakati', '1,07 mlrd', '16-sentabr 1810', 'jahon', 'Grito de Dolores', 'Meksika va Janubiy Amerikada mustaqillik kurashlari boshlandi.', 'Qo‘qon saroyida shoir va adiblar yig‘inlari kuchaydi.', 'Elizaga (Für Elise)', 'Lyudvig van Betxoven', 'Simon Bolivar', 'Davlat arbobi', 'Ilk metall konserva bankasi patentlandi.', 'Ballo ko‘ylaklari va nozik shollar.'],
  [1811, 'Kometalar yili', 'Ulug‘ kometa osmonda porladi', '1,08 mlrd', 'mart 1811', 'fan', '1811-yil Buyuk kometasi', 'Yil davomida tungi osmonda yorqin kometa odamlarni hayratga soldi.', 'Xiva shahrida me’moriy obidalar ta’mirlanib, bozorlar kengaydi.', 'Buxoro shashmaqomi', 'Xalq merosi', 'Amedeo Avogadro', 'Kimyogar', 'Avogadro gaz molekulalari qonunini ilgari surdi.', 'To‘q rangli movut paltolar va doppilar.'],
  [1812, 'Tarixiy janglar', 'Borodino jangi va 1812-yil urushi', '1,09 mlrd', '7-sentabr 1812', 'jahon', 'Borodino jangi', 'Yevropadagi eng yirik janglardan biri Napoleon yurishining burilish nuqtasi bo‘ldi.', 'Buxoro va Xiva karvonlari orqali sharqona gilamlar eksporti davom etdi.', '1812-yil uvertyurasi (mavzusi)', 'Tarixiy davr', 'Grimm brothers', 'Ertakchilar', 'Aka-uka Grimmlar xalq ertaklarining ilk to‘plamini nashr etdi.', 'Qalin shollar, charm etiklar va klassik shlyapalar.'],
  [1813, 'Jeyn Ostin romani', '“Andisha va g‘urur” chop etildi', '1,10 mlrd', '28-yanvar 1813', 'jahon', 'Jeyn Ostin romani', 'Jeyn Ostinning mashhur “Andisha va g‘urur” asari dunyo yuzini ko‘rdi.', 'Qo‘qonda Umarxon va Nodirabegim homiyligida she’riyat maktabi gulladi.', 'Simfoniya №7', 'Lyudvig van Betxoven', 'Jane Austen', 'Yozuvchi', 'Yod elementi kashf etilib, tibbiyotda qo‘llana boshladi.', 'Nafis oq liboslar va rangli lentalar.'],
  [1814, 'Texnika va transport', 'Stivenson ilk samarali parovozni qurdi', '1,11 mlrd', '25-iyul 1814', 'fan', 'Blücher parovozi', 'Jorj Stivenson konlar uchun kuchli bug‘ lokomotivini muvaffaqiyatli sinadi.', 'Buxoro va Samarqandda yangi hunarmandchilik rastalari ishga tushdi.', 'Margareta urchug‘i', 'Frans Shubert', 'George Stephenson', 'Muhandis', 'London ko‘chalari gaz chiroqlari bilan yoritila boshlandi.', 'Klassik belbog‘li liboslar va redingotlar.'],
  [1815, 'Tinchlik kongressi', 'Vaterlo jangi va Vena kongressi', '1,12 mlrd', '18-iyun 1815', 'jahon', 'Vaterlo jangi', 'Napoleon davri yakunlanib, Yevropada uzoq yillik tinchlik tartibi belgilandi.', 'Markaziy Osiyoda Tambora vulqoni tufayli salqinroq yoz kuzatildi.', 'O‘rmon shohi (Erlkönig)', 'Frans Shubert', 'Arthur Wellesley', 'Sarkarda', 'Konchilar xavfsizligi uchun Deyvi chirog‘i ixtiro qilindi.', 'Keng etakli liboslar va silindr shlyapalar.'],
  [1816, 'Iqlim tarixi', '“Yozsiz yil” nomi bilan qoldi', '1,13 mlrd', 'iyun 1816', 'fan', 'Yozsiz yil', 'Tambora vulqoni kuli tufayli Yevropa va Shimoliy Amerikada yoz sovuq keldi.', 'Buxoro amirligida g‘alla zaxiralari va suv taqsimotiga e’tibor kuchaytirildi.', 'Avliyo Mariya (Ave Maria davri)', 'Frans Shubert', 'Mary Shelley', 'Yozuvchi', 'Rene Laennek birinchi stetoskopni ixtiro qildi.', 'Issiq jun ro‘mollar va qalin paltolar.'],
  [1817, 'Ilk velosiped', 'Velosipedning ilk ajdodi yaratildi', '1,14 mlrd', '12-iyun 1817', 'fan', 'Drezina ixtirosi', 'Karl Drays yog‘ochdan yasalgan ikki g‘ildirakli ilk yurish mashinasini namoyish qildi.', 'Qo‘qonda Nodirabegim ijodi va madaniy homiyligi keng tarqaldi.', 'Kvartetlar va qo‘shiqlar', 'Frans Shubert', 'Karl Drais', 'Ixtirochi', 'Ilk velosiped prototipi va kauchuk sanoati rivojlandi.', 'Klassik uzun yubkalar va qisqa jaketlar.'],
  [1818, 'Adabiyot va musiqa', '“Tinch tun” qo‘shig‘i yangradi', '1,15 mlrd', '24-dekabr 1818', 'jahon', '“Silent Night” premyerasi', 'Avstriyada dunyoga mashhur “Tinch tun” qo‘shig‘i ilk bor kuylandi.', 'Xiva va Buxoro madrasalarida tarixiy asarlar yozish davom etdi.', 'Silent Night (Tinch tun)', 'Frans Gruber', 'Mary Shelley', 'Yozuvchi', '“Frankenshteyn” romani nashr etilib, ilmiy fantastika boshlandi.', 'Romantik shlyapalar va keng yengli ko‘ylaklar.'],
  [1819, 'Okean safari', 'Ilk bug‘ kemasi Atlantikani kesib o‘tdi', '1,16 mlrd', 'may 1819', 'fan', 'SS Savannah safari', '“Savannah” kemasi bug‘ yordamida Atlantika okeanini kesib o‘tdi.', 'Buxoro karvonlari Sharqiy Turkiston bilan ipak va choy savdosini kengaytirdi.', 'Forel kvinteti', 'Frans Shubert', 'Simon Bolivar', 'Davlat arbobi', 'Singapur port shahri sifatida asos solindi.', 'Yorqin rangli ro‘mollar va klassik kostyumlar.'],
  [1820, 'Elektromagnetizm', 'Elektromagnetizm kashf etildi', '1,17 mlrd', '21-aprel 1820', 'fan', 'Ersted kashfiyoti', 'Xans Kristian Ersted elektr toki magnit maydon hosil qilishini isbotladi.', 'Turkistonda bog‘dorchilik va qovun-uzum yetishtirish asosiy xo‘jalik edi.', 'Tugallanmagan simfoniya (davri)', 'Frans Shubert', 'Hans Christian Oersted', 'Fizik olim', 'Antarktida qit’asi tadqiqotchilar tomonidan ko‘rildi.', 'Nafis bal liboslari va zardo‘zi belbog‘lar.'],
  [1821, 'Mustaqillik va elektr', 'Faradey ilk elektr motorni yaratdi', '1,18 mlrd', 'sentabr 1821', 'fan', 'Elektr dvigatel asoslari', 'Maykl Faradey elektr energiyasini aylanma harakatga aylantirdi.', 'Qo‘qon xonligida yangi she’riy to‘plamlar va devonlar tuzildi.', 'Erkin o‘qchi (Der Freischütz)', 'Karl Mariya Veber', 'Michael Faraday', 'Fizik va kimyogar', 'Meksika va Peru mustaqillikka erishdi.', 'Keng etakli liboslar va katta shlyapalar.'],
  [1822, 'Tarix sirlari', 'Misr iyerogliflari o‘qildi', '1,19 mlrd', '27-sentabr 1822', 'fan', 'Rozetta toshi siri', 'Jan-Fransua Shampolyon qadimgi Misr yozuvlarini o‘qish kalitini topdi.', 'Qo‘qonda Muhammad Alixon davri boshlanib, shahar obodonlashtirildi.', 'Tugallanmagan simfoniya', 'Frans Shubert', 'Jean-Francois Champollion', 'Tarixchi olim', 'Braziliya mustaqilligini e’lon qildi.', 'Klassik mo‘ynali paltolar va ipak sharflar.'],
  [1823, 'Sport va qonunlar', 'Regbi o‘yini boshlanishi', '1,20 mlrd', '1823', 'sport', 'Regbi sporti', 'Angliyaning Regbi maktabida to‘pni qo‘lda olib yugurish o‘yini an’ana bo‘ldi.', 'Buxoro va Xiva elchixonalari qo‘shni davlatlar bilan muzokaralar olib bordi.', 'Go‘zal tegirmonchi qiz', 'Frans Shubert', 'James Monroe', 'AQSh prezidenti', 'Charles Babbage hisoblash mashinasi loyihasini ishlab chiqdi.', 'Romantik belbog‘li liboslar.'],
  [1824, 'Buyuk musiqa', 'Betxovenning 9-simfoniyasi ijro etildi', '1,21 mlrd', '7-may 1824', 'jahon', '9-simfoniya premyerasi', 'Venada mashhur “Quvonch qasidasi” (Ode to Joy) ilk bor yangradi.', 'Xiva shahrida me’moriy obidalar va yangi bozorlar bunyod etildi.', 'Simfoniya №9', 'Lyudvig van Betxoven', 'Ludwig van Beethoven', 'Bastakor', 'Sementning zamonaviy turi (Portlend sementi) patentlandi.', 'Keng yenglari puflama liboslar.'],
  [1825, 'Temiryo‘l davri', 'Birinchi jamoat temiryo‘li ochildi', '1,22 mlrd', '27-sentabr 1825', 'fan', 'Stokton–Darlington temiryo‘li', 'Angliyada yo‘lovchilar va yuk tashuvchi ilk muntazam temiryo‘l ishga tushdi.', 'Buxoroda Nasrullaxon davri arafasida savdo yo‘llari faol edi.', 'Ave Maria', 'Frans Shubert', 'George Stephenson', 'Muhandis', 'Alyuminiy elementi ilk bor ajratib olindi.', 'Sayohat paltolari va charmli etiklar.'],
  [1826, 'Ilk surat', 'Tarixdagi birinchi fotosurat olindi', '1,23 mlrd', '1826', 'fan', 'Nyeps fotosurati', 'Jozef Nisefor Nyeps “Le Gras derazasidan ko‘rinish” deb nomlangan ilk suratni oldi.', 'Farg‘ona va Samarqandda kulolchilik hamda gilamdo‘zlik avjida edi.', 'Yoz kechasi tushi uvertyurasi', 'Feliks Mendelson', 'Nicephore Niepce', 'Ixtirochi', 'Fotografiya san’atining birinchi qadami qo‘yildi.', 'Nozik lentalar va klassik silindrlar.'],
  [1827, 'Kimyo va musiqa', 'Om qonuni e’lon qilindi', '1,24 mlrd', '1827', 'fan', 'Elektr zanjiri qonuni', 'Georg Om kuchlanish, tok va qarshilik o‘rtasidagi asosiy bog‘lanishni ochdi.', 'Buxoro amirligida hunarmandchilik soliq tizimi tartibga solindi.', 'Qishki yo‘l (Winterreise)', 'Frans Shubert', 'Georg Ohm', 'Fizik olim', 'Gugurtning zamonaviy turi ixtiro qilindi.', 'Katta qalpoqli shlyapalar va keng yubkalar.'],
  [1828, 'Tolstoy tug‘ildi', 'Lev Tolstoy tug‘ilgan yil', '1,25 mlrd', '9-sentabr 1828', 'jahon', 'Buyuk yozuvchi tug‘ilishi', 'Jahon adabiyotining yirik vakili Lev Tolstoy dunyoga keldi.', 'Xiva va Buxoro madrasalarida tarixiy solnomalar yozildi.', 'Serenada', 'Frans Shubert', 'Leo Tolstoy', 'Yozuvchi', 'Fridrix Vyoler organik kimyoga asos soldi.', 'Klassik redingot va qalin movut kamzullar.'],
  [1829, 'Transport', '“Rocket” parovozi musobaqada yutdi', '1,26 mlrd', 'oktabr 1829', 'fan', 'Rainhill sinovlari', 'Stivensonning “Rocket” parovozi soatiga 48 km tezlikka chiqdi.', 'Markaziy Osiyo karvon yo‘llarida choy va ipak savdosi kengaydi.', 'Vilgelm Tell uvertyurasi', 'Joakkino Rossini', 'Louis Braille', 'O‘qituvchi', 'Ko‘zi ojizlar uchun Brayl yozuvi yaratildi.', 'Nafis shollar va bezakli soch to‘g‘nog‘ichlari.'],
  [1830, 'Tezkor safar', 'Liverpul–Manchester poyezdi ochildi', '1,27 mlrd', '15-sentabr 1830', 'fan', 'Ilk yirik yo‘lovchi poyezdi', 'Ikki yirik shahar o‘rtasida poyezdlar har kuni qatnay boshladi.', 'Qo‘qon xonligida yangi masjid va madrasalar qurildi.', 'Fantastik simfoniya', 'Gektor Berlioz', 'Frederic Chopin', 'Bastakor', 'Tikuv mashinasining ilk patenti berildi.', 'Keng yengli ko‘ylaklar va uzun paltolar.'],
  [1831, 'Elektr inqilobi', 'Elektromagnit induksiya ochildi', '1,28 mlrd', 'avgust 1831', 'fan', 'Generator asosi', 'Maykl Faradey elektromagnit induksiyani kashf etib, elektr generatoriga yo‘l ochdi.', 'Buxoro bozorlarida gilam, mis idishlar va qorako‘l teri mashhur edi.', 'Noktyurnlar', 'Frederik Shopen', 'Michael Faraday', 'Fizik olim', 'Charles Darwin “Bigl” kemasida dunyo bo‘ylab ilmiy safarga chiqdi.', 'Keng etakli liboslar va ipak ro‘mollar.'],
  [1832, 'Sog‘liqni saqlash', 'Telegraf g‘oyasi tug‘ildi', '1,29 mlrd', '1832', 'fan', 'Morze telegrafi loyihasi', 'Semyuel Morze elektr telegraf yaratish ustida ish boshladi.', 'Samarqand va Toshkentda bog‘dorchilik an’analari davom etdi.', 'Polonezlar', 'Frederik Shopen', 'Samuel Morse', 'Ixtirochi', 'Dunyoda ilk zamonaviy saylov islohotlari qabul qilindi.', 'Baland shlyapalar va keng qo‘l yenglar.'],
  [1833, 'Qullik bekor qilindi', 'Britaniyada qullik bekor qilindi', '1,30 mlrd', '28-avgust 1833', 'jahon', 'Qullikni bekor qilish akti', 'Britaniya imperiyasida qullik rasman taqiqlandi.', 'Markaziy Osiyo xonliklarida sug‘orish tarmoqlari kengaytirildi.', 'Qora klavishlar etyudi', 'Frederik Shopen', 'William Wilberforce', 'Islohotchi', 'Karl Gauss va Vilgelm Veber ilk elektr telegrafni sinovdan o‘tkazdi.', 'Sodda va tartibli klassik liboslar.'],
  [1834, 'Mendeleyev yili', 'Mendeleyev tug‘ilgan yil', '1,31 mlrd', '8-fevral 1834', 'fan', 'Dmitriy Mendeleyev tug‘ildi', 'Kelajakda kimyoviy elementlar jadvalini tuzadigan olim dunyoga keldi.', 'Xiva shahrida me’moriy obidalar va karvonsaroylar qurildi.', 'Mazurek', 'Frederik Shopen', 'Dmitri Mendeleev', 'Kimyogar', 'Qishloq xo‘jaligi uchun mexanik o‘rim mashinasi patentlandi.', 'Keng bonet shlyapalar va jun paltolar.'],
  [1835, 'Andersen ertaklari', 'Mark Tven va Andersen ertaklari', '1,32 mlrd', '1835', 'jahon', 'Andersenning ilk ertaklari', 'Xans Kristian Andersen o‘zining ilk mashhur ertaklarini nashr etdi.', 'Buxoroda adabiyot va diniy-falsafiy ilm an’analari davom etdi.', 'Ballada №1', 'Frederik Shopen', 'Hans Christian Andersen', 'Yozuvchi', 'Galley kometasi yana Yerga yaqinlashib, kuzatildi.', 'Romantik kostyumlar va charmli etiklar.'],
  [1836, 'Tarix', 'Arxitektura va sport yangiliklari', '1,33 mlrd', '29-iyul 1836', 'jahon', 'Parijdagi Zafar arkasi', 'Parijda mashhur Zafar arkasi (Arc de Triomphe) tantanali ravishda ochildi.', 'Qo‘qonda hunarmandchilik va yog‘och o‘ymakorligi rivojlandi.', 'Fortepiano vals', 'Frederik Shopen', 'Samuel Colt', 'Ixtirochi', 'Telegraf tarmoqlari uchun yangi kod tizimlari ishlab chiqildi.', 'Nafis ipak liboslar va qo‘lqoplar.'],
  [1837, 'Viktoriya davri', 'Qirolicha Viktoriya taxtga chiqdi', '1,34 mlrd', '20-iyun 1837', 'jahon', 'Viktoriya davri boshlanishi', '63 yil davom etgan Viktoriya davri boshlandi; ilk elektr telegraf patentlandi.', 'Markaziy Osiyoda savdo karvonlari va shahar bozorlari faol ishladi.', 'Valse brillante', 'Frederik Shopen', 'Queen Victoria', 'Qirolicha', 'Charlz Dikkensning mashhur romanlari o‘quvchilarga yetib bordi.', 'Viktoriya uslubi: keng yubka va tartibli soch.'],
  [1838, 'Aloqa va fotolar', 'Birinchi odam tushgan fotosurat', '1,35 mlrd', '1838', 'fan', 'Parij bulvari surati', 'Lui Dagerning suratida tarixda birinchi marta tirik inson qiyofasi muhrlandi.', 'Xiva va Buxoroda bog‘dorchilik hamda qishloq xo‘jaligi kengaydi.', 'Prelyudiya №15', 'Frederik Shopen', 'Louis Daguerre', 'Ixtirochi', 'Birinchi paroxod muntazam Atlantika qatnovini boshladi.', 'Parij redingoti va keng soyabonlar.'],
  [1839, 'Fotografiya', 'Fotografiya rasman e’lon qilindi', '1,36 mlrd', '19-avgust 1839', 'fan', 'Dagerotipiya kashfiyoti', 'Fransiya hukumati fotografiya ixtirosini butun dunyoga bepul taqdim etdi.', 'Samarqandda hunarmandlar va savdogarlar faoliyati kengaydi.', 'Yomg‘ir tomchisi prelyudiyasi', 'Frederik Shopen', 'Louis Daguerre', 'Ixtirochi', 'Charlz Gudyer kauchukni vulkanizatsiya qilish usulini topdi.', 'Sodda jun liboslar va silindr shlyapalar.'],
  [1840, 'Pochta inqilobi', 'Birinchi pochta markasi chiqdi', '1,37 mlrd', '6-may 1840', 'jahon', '“Penny Black” markasi', 'Buyuk Britaniyada tarixdagi ilk yopishqoq pochta markasi muomalaga kirdi.', 'Buxoro amirligida madaniy va me’moriy ishlar davom etdi.', 'Fantaziya-ekspromt', 'Frederik Shopen', 'Rowland Hill', 'Islohotchi', 'Zamonaviy arzon pochta tizimi butun dunyoda tarqaldi.', 'Keng yubkalar va nozik dantelli yoqalar.'],
  [1841, 'Ilk turizm', 'Birinchi sayyohlik safari tashkil etildi', '1,38 mlrd', '5-iyul 1841', 'jahon', 'Tomas Kuk sayohati', 'Tomas Kuk tarixdagi ilk uyushgan sayyohlik poyezd safarini o‘tkazdi.', 'Qo‘qon xonligida adabiyot va musiqa davralari faol edi.', 'Fortepiano sonatasi', 'Robert Shuman', 'Thomas Cook', 'Tadbirkor', 'Ommaviy turizm tushunchasiga asos solindi.', 'Yengil sayohat liboslari va charm sumkalar.'],
  [1842, 'Tibbiyot', 'Ilk og‘riqsiz operatsiya o‘tkazildi', '1,39 mlrd', '30-mart 1842', 'fan', 'Efir anesteziyasi', 'Shifokor Krouford Long jarrohlikda og‘riqsizlantiruvchi efirni qo‘lladi.', 'Xiva shahrida Olloqulixon davrida obodonchilik ishlari yakunlandi.', 'Qahramonona polonez', 'Frederik Shopen', 'Crawford Long', 'Shifokor', 'Bemorlar uchun og‘riqsiz jarrohlik davri boshlandi.', 'To‘q rangli movut paltolar va uzun yubkalar.'],
  [1843, 'Ilk dastur', 'Ada Lavleys ilk algoritmni yozdi', '1,40 mlrd', '1843', 'fan', 'Tarixdagi ilk dasturchi', 'Ada Lavleys Bebbij mashinasi uchun birinchi kompyuter algoritmini yaratdi.', 'Buxoro va Xiva savdogarlari Rossiya yarmarkalarida qatnashdi.', 'Mazurek op. 56', 'Frederik Shopen', 'Ada Lovelace', 'Matematik', 'Ilk dasturlash tushunchasi va algoritmlar yaratildi.', 'Nafis ipak liboslar va bezakli soch turmagi.'],
  [1844, 'Telegraf xabari', 'Morze ilk rasmiy telegrammani yubordi', '1,41 mlrd', '24-may 1844', 'fan', '“What hath God wrought”', 'Vashingtondan Baltimorga birinchi elektr telegraf xabari yetib bordi.', 'Markaziy Osiyoda xalq shoirlari va dostonchilar ijodi gulladi.', 'Scherzo №4', 'Frederik Shopen', 'Samuel Morse', 'Ixtirochi', 'Tezkor aloqa tizimi butun dunyo matbuotini o‘zgartirdi.', 'Uzun sayohat paltosi va nafis bonet shlyapalar.'],
  [1845, 'Sport qoidalari', 'Beysbol qoidalari yozildi', '1,42 mlrd', '1845', 'sport', 'Beysbolning ilk qoidalari', 'Nyu-Yorkda zamonaviy beysbol o‘yinining birinchi rasmiy qoidalari tuzildi.', 'Qo‘qon xonligida Xudoyorxon davri boshlandi.', 'Mazureklar', 'Frederik Shopen', 'Alexander Cartwright', 'Sport tashkilotchisi', 'Jamoaviy sport o‘yinlari uyushgan shaklda rivojlandi.', 'Keng yubkalar va amaliy ko‘ylaklar.'],
  [1846, 'Neptun kashfiyoti', 'Neptun sayyorasi kashf etildi', '1,43 mlrd', '23-sentabr 1846', 'fan', 'Neptunning topilishi', 'Matematik hisob-kitoblar yordamida Quyosh tizimidagi 8-sayyora aniqlandi.', 'Buxoro va Xiva madrasalarida falakiyot bo‘yicha darslar davom etdi.', 'Barcarolle', 'Frederik Shopen', 'Urbain Le Verrier', 'Astronom', 'Bostonda efir anesteziyasi omma oldida muvaffaqiyatli namoyish etildi.', 'Klassik kostyumlar va zardo‘zi choponlar.'],
  [1847, 'Edison tug‘ildi', 'Tomas Edison tug‘ilgan yil', '1,44 mlrd', '11-fevral 1847', 'fan', 'Buyuk ixtirochi tug‘ildi', 'Lampochka va fonograf ixtirochisi Tomas Edison dunyoga keldi.', 'Samarqand va Toshkentda bog‘dorchilik hamda savdo rivojlandi.', 'Kichik it valsi', 'Frederik Shopen', 'Thomas Edison', 'Ixtirochi', 'Aleksandr Grexem Bell ham shu yili tug‘ildi.', 'Keng shollar va ipak ro‘mollar.'],
  [1848, 'Tarixiy burilish', 'Yevropada katta islohotlar yili', '1,45 mlrd', '1848', 'jahon', '1848-yil harakatlari', 'Yevropaning ko‘plab shaharlarida fuqarolik huquqlari va konstitutsiya uchun chiqishlar bo‘ldi.', 'Xiva xonligida Muhammad Aminxon davrida qurilishlar avj oldi.', 'Venger rapsodiyasi', 'Ferens List', 'Ferenc Liszt', 'Bastakor', 'Ayollar huquqlari bo‘yicha ilk yirik qurultoy (Seneka Folls) o‘tkazildi.', 'Klassik palto va zamonaviy shlyapalar.'],
  [1849, 'Qalqon va xavfsizlik', 'Xavfsiz to‘g‘nog‘ich (bulavka) ixtiro qilindi', '1,46 mlrd', '10-aprel 1849', 'fan', 'Kundalik ixtirolar', 'Uolter Xant kundalik hayotda hanuz ishlatiladigan bulavkani patentladi.', 'Xiva shahrida Kalta minor qurilishiga tayyorgarlik boshlandi.', 'Sevgi tushi (Liebestraum)', 'Ferens List', 'Walter Hunt', 'Ixtirochi', 'Kaliforniya oltin vasvasasi yangi shaharlar paydo bo‘lishiga olib keldi.', 'Sodda va qulay sayohat liboslari.'],
];

export const YEARS_1800_1849: RawYearRecord[] = DATA_1800_1849.map(expandHistoricYear);
