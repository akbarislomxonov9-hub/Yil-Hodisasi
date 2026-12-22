import type { DecadeProfile } from './types';

export const HERO_IMAGE = '/src/assets/images/hero_archive_chronicle_1797927199138.jpg';
export const FASHION_IMAGE = '/src/assets/images/fashion_editorial_plate_1797927200210.jpg';

const IMG_50_60 = '/src/assets/images/era_retro_1950s_1960s_1797927197852.jpg';
const IMG_70_80 = '/src/assets/images/era_classic_1970s_1980s_1797927198629.jpg';
const IMG_90_00 = '/src/assets/images/era_nostalgia_1990s_2000s_1797927200483.jpg';
const IMG_10_20 = '/src/assets/images/era_modern_2010s_2020s_1797927201978.jpg';

export const DECADES: Record<number, DecadeProfile> = {
  1950: {
    decade: 1950,
    label: '1950-yillar',
    image: IMG_50_60,
    imageCaption: 'O‘rta asrlar klassik shahar muhiti va tiklanish davri ruhi, arxiv lavhasi.',
    moodName: 'Klassik du-vop va jaz akkordlari',
    chords: [
      [261.63, 329.63, 392.0],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66],
    ],
    tempoMs: 2400,
    hairstyle: 'Ayollarda yumshoq to‘lqinli “pin-up” va qisqa bob; erkaklarda yon tarafga silliq taralgan klassik soch.',
    accessories: 'Ingichka marvarid marjonlar, fetrdan tikilgan shlyapalar, charmli kichik sumkalar va mexanik qo‘l soatlari.',
    palette: [
      { name: 'Kumush kulrang', hex: '#8E949B' },
      { name: 'To‘q ko‘k', hex: '#1F3A5F' },
      { name: 'Fil suyagi', hex: '#EAE4D7' },
      { name: 'Bordo', hex: '#6E2B32' },
    ],
    topJobs: [
      { title: 'Muhandis-quruvchi va me’mor', description: 'Shaharlar, zavodlar va turar-joy mavzelarini tiklashda eng hurmatli kasb edi.' },
      { title: 'Maktab o‘qituvchisi va shifokor', description: 'Savodxonlik va sog‘liqni saqlashni ommalashtirishda jamiyatning tayanchi sanalgan.' },
      { title: 'Mashinasozlik va uchuvchi mutaxassislar', description: 'Sanoat va fuqaro aviatsiyasining tez o‘sishi yangi ish o‘rinlarini ochdi.' },
    ],
    extraGoodDeed: {
      title: 'Ommaviy emlash va savodxonlik harakatlari',
      description: 'Ko‘plab mamlakatlarda yuqumli kasalliklarga qarshi emlash dasturlari va bepul boshlang‘ich ta’lim keng yo‘lga qo‘yildi.',
    },
    extraPressBriefs: [
      'Shahar kinoteatrlarida rangli filmlar namoyishi tomoshabinlar oqimini oshirdi.',
      'Yangi radioqabulqilgichlar va plastinka pleyerlari xonadonlarning asosiy bezagiga aylandi.',
      'Temiryo‘l va avtobus qatnovlari viloyat markazlarini yanada yaqinlashtirdi.',
    ],
  },
  1960: {
    decade: 1960,
    label: '1960-yillar',
    image: IMG_50_60,
    imageCaption: 'Oltmishinchi yillar xiyobonlari, klassik avtomobillar va yangi avlod madaniyati.',
    moodName: 'Oltmishinchi yillar yumshoq soul ohangi',
    chords: [
      [293.66, 369.99, 440.0],
      [246.94, 293.66, 369.99],
      [196.0, 246.94, 293.66],
      [220.0, 277.18, 329.63],
    ],
    tempoMs: 2200,
    hairstyle: 'Baland ko‘tarilgan “bixayv” (babette) va geometrik bob; erkaklarda tabiiyroq uzunchoq chelkalar.',
    accessories: 'Katta dumaloq yoki “mushuk ko‘zi” ko‘zoynaklar, ipak ro‘mollar, tor galstuklar va ixcham fotoapparatlar.',
    palette: [
      { name: 'Zaytun yashil', hex: '#556B4E' },
      { name: 'Xantal sariq', hex: '#C2953B' },
      { name: 'Osmon ko‘k', hex: '#4A7C9B' },
      { name: 'Oq marmar', hex: '#F1EFEA' },
    ],
    topJobs: [
      { title: 'Koinot va fizika tadqiqotchisi', description: 'Kosmik parvozlar davri ilm-fan va aerokosmik muhandislikka ulkan qiziqish uyg‘otdi.' },
      { title: 'Telejurnalist va radio diktori', description: 'Televideniye har bir oilaga kirib kelishi bilan efir kasblari yulduzlik maqomini oldi.' },
      { title: 'Geolog va energetik', description: 'Yangi konlar, gaz quvurlari va elektr stansiyalarini topish va qurish ustuvor bo‘ldi.' },
    ],
    extraGoodDeed: {
      title: 'Toshkent zilzilasidan so‘ng xalqaro hamjihatlik va tibbiy taraqqiyot',
      description: 'O‘n yillik davomida tibbiyotda yangi vaksinalar va tabiiy ofatlardan keyingi umumxalq hasharlari ko‘plab hayotlarni saqlab qoldi.',
    },
    extraPressBriefs: [
      'Televizor sotib olish uchun navbatlar kengayib, kechki efirlar oilaviy an’anaga aylandi.',
      'Koinotga parvozlar munosabati bilan maktablarda astronomiya to‘garaklari ommalashdi.',
      'O‘zbek adabiyoti va kinosida yangi avlod ijodkorlari maydonga chiqdi.',
    ],
  },
  1970: {
    decade: 1970,
    label: '1970-yillar',
    image: IMG_70_80,
    imageCaption: 'Vinil plastinkalar, analog fotoapparatlar va yetmishinchi yillarning sokin oqshomi.',
    moodName: 'Yetmishinchi yillar iliq elektro-piano',
    chords: [
      [174.61, 220.0, 261.63, 329.63],
      [164.81, 196.0, 246.94, 293.66],
      [146.83, 174.61, 220.0, 261.63],
      [196.0, 246.94, 293.66, 349.23],
    ],
    tempoMs: 2500,
    hairstyle: 'Uzun, tabiiy to‘lqinli va o‘rtadan farq ochilgan sochlar; erkaklarda qalin bakenbard va yumshoq uzun soch.',
    accessories: 'Keng charmli kamarlar, aviator ko‘zoynaklar, baland platformali tuflilar va yog‘och munchoqlar.',
    palette: [
      { name: 'Yong‘oq jigarrang', hex: '#6B4423' },
      { name: 'Kahrabo', hex: '#B87A2B' },
      { name: 'O‘rmon yashil', hex: '#2F4F3E' },
      { name: 'Qaymoq rang', hex: '#ECE3D0' },
    ],
    topJobs: [
      { title: 'Avtomobilsozlik va transport ustasi', description: 'Yengil mashinalar va metro qurilishi texnik mutaxassislarga talabni oshirdi.' },
      { title: 'Ilmiy-tadqiqot instituti xodimi', description: 'Kimyo, qishloq xo‘jaligi va kibernetika laboratoriyalarida ishlash nufuzli edi.' },
      { title: 'Diplomat va tarjimon', description: 'Xalqaro aloqalar, madaniy almashinuv va chet tillarini bilish yuqori qadrlandi.' },
    ],
    extraGoodDeed: {
      title: 'Tabiatni muhofaza qilish va chechakni tugatish harakati',
      description: 'Jahon sog‘liqni saqlash tashkiloti chechak kasalligini butunlay yo‘qotish sari hal qiluvchi qadamlarni tashladi.',
    },
    extraPressBriefs: [
      'Kassetali magnitofonlar va vinil albomlar yoshlar orasida eng sevimli sovg‘aga aylandi.',
      'Yangi madaniyat saroylari va shahar kutubxonalari o‘z eshiklarini ochdi.',
      'Sport musobaqalari ilk bor keng ko‘lamda rangli televideniye orqali uzatila boshlandi.',
    ],
  },
  1980: {
    decade: 1980,
    label: '1980-yillar',
    image: IMG_70_80,
    imageCaption: 'Kassetalar, sintezatorlar va saksoninchi yillarning o‘ziga xos estetikasi.',
    moodName: 'Saksoninchi yillar analog sintezator ohangi',
    chords: [
      [220.0, 261.63, 329.63, 392.0],
      [174.61, 220.0, 261.63, 329.63],
      [261.63, 329.63, 392.0, 493.88],
      [196.0, 246.94, 293.66, 392.0],
    ],
    tempoMs: 2100,
    hairstyle: 'Hajmli jingalak sochlar va yuqoriga taralgan chelkalar; erkaklarda klassik qisqa yonli va “mullet” uslublari.',
    accessories: 'Elektron raqamli qo‘l soatlari, yirik sirg‘alar, sport krossovkalari va portativ pleyerlar.',
    palette: [
      { name: 'Kobalt ko‘k', hex: '#1B3B6F' },
      { name: 'Olcha qizil', hex: '#8B2635' },
      { name: 'Grafit', hex: '#343A40' },
      { name: 'Ochiq denim', hex: '#6B8EAD' },
    ],
    topJobs: [
      { title: 'Elektronika va EHM dasturchisi', description: 'Ilk shaxsiy kompyuterlar paydo bo‘lishi bilan yangi raqamli avlod kasbi shakllandi.' },
      { title: 'Jarroh va zamonaviy tibbiyot mutaxassisi', description: 'Yangi diagnostika uskunalari shifokorlik kasbining imkoniyatlarini kengaytirdi.' },
      { title: 'Xalqaro savdo va iqtisodchi', description: 'Moliya, eksport va korxona boshqaruvi bo‘yicha mutaxassislarga ehtiyoj ortdi.' },
    ],
    extraGoodDeed: {
      title: 'Ozon qatlamini himoya qilish va xayriya konsertlari',
      description: 'Monreal protokoli va Live Aid kabi global tashabbuslar insoniyatni umumiy muammolar atrofida birlashtirdi.',
    },
    extraPressBriefs: [
      'Ilk shaxsiy kompyuterlar va video-magnitofonlar texnologiya olamida shov-shuv ko‘tardi.',
      'Aerobika va sog‘lom turmush tarzi teledasturlari millionlab tomoshabinlarni jalb qildi.',
      'O‘zbek estrada ansambllari xorijiy festivallarda muvaffaqiyatli chiqishlar qildi.',
    ],
  },
  1990: {
    decade: 1990,
    label: '1990-yillar',
    image: IMG_90_00,
    imageCaption: 'To‘qsoninchi yillar oqshomgi kinoteatr maydoni va yoshlar madaniyati.',
    moodName: 'To‘qsoninchi yillar sokin R&B va akustika',
    chords: [
      [146.83, 174.61, 220.0, 261.63],
      [196.0, 233.08, 293.66, 349.23],
      [130.81, 164.81, 196.0, 246.94],
      [174.61, 220.0, 261.63, 329.63],
    ],
    tempoMs: 2600,
    hairstyle: 'Qatlamli “Reychel” uslubi va qisqa silliq bob; erkaklarda o‘rtadan ikkiga ajratilgan “curtain” sochlar.',
    accessories: 'Ingichka oval ko‘zoynaklar, kichik ryukzaklar, klassik beysbolkalar va jinsi kurtkalar.',
    palette: [
      { name: 'Indigo jinsi', hex: '#2B4570' },
      { name: 'To‘q shifer', hex: '#3D4849' },
      { name: 'Qum rang', hex: '#C7B89E' },
      { name: 'Oq paxta', hex: '#F4F3EF' },
    ],
    topJobs: [
      { title: 'Huquqshunos va bankir', description: 'Mustaqil iqtisodiyot va moliya tizimi shakllanishida eng talabgir va daromadli sohalar edi.' },
      { title: 'Tadbirkor va tizim administratori', description: 'Xususiy biznes va ilk kompyuter tarmoqlari yangi imkoniyatlar eshigini ochdi.' },
      { title: 'Ingliz tili o‘qituvchisi va tarjimon', description: 'Dunyoga ochilish davrida xorijiy tillarni o‘rganish eng muhim ustunlikka aylandi.' },
    ],
    extraGoodDeed: {
      title: 'Butunjahon internetning bepul ochilishi va tinchlik kelishuvlari',
      description: 'Tim Berners-Li tomonidan yaratilgan veb-texnologiyaning barcha uchun ochiq qilinishi bilim almashinuvini abadiy o‘zgartirdi.',
    },
    extraPressBriefs: [
      'Ilk mobil telefonlar va peyjerlar shahar ko‘chalarida yangi aloqa davrini boshlab berdi.',
      'CD-disklar asta-sekin audiokassetalar o‘rnini egallay boshladi.',
      'O‘zbekistonda yangi banklar, oliygohlar va mustaqil teleradiokanallar ish boshladi.',
    ],
  },
  2000: {
    decade: 2000,
    label: '2000-yillar',
    image: IMG_90_00,
    imageCaption: 'Yangi mingyillik shahar muhiti, kino oqshomlari va raqamli davr ostonasi.',
    moodName: 'Ikki minginchi yillar yumshoq pop-akustika',
    chords: [
      [261.63, 329.63, 392.0],
      [196.0, 246.94, 293.66],
      [220.0, 261.63, 329.63],
      [174.61, 220.0, 261.63],
    ],
    tempoMs: 2200,
    hairstyle: 'Silliq tekislangan va yengil melirovka qilingan sochlar; erkaklarda qisqa shakllantirilgan sport sochlari.',
    accessories: 'MP3 pleyerlar, qopqoqli mobil telefonlar, katta quyosh ko‘zoynaklari va charmli belbog‘lar.',
    palette: [
      { name: 'Po‘lat ko‘k', hex: '#46637F' },
      { name: 'Kumush metall', hex: '#A7B0B9' },
      { name: 'Shokolad', hex: '#4E3B31' },
      { name: 'Kulrang tosh', hex: '#D4D2CC' },
    ],
    topJobs: [
      { title: 'Veb-dasturchi va telekommunikatsiya muhandisi', description: 'Mobil aloqa va internetning tez kirib kelishi IT mutaxassislariga talabni oshirdi.' },
      { title: 'Moliya tahlilchisi va marketolog', description: 'Yangi brendlar, bank xizmatlari va reklama bozori jadal rivojlandi.' },
      { title: 'Logistika va xalqaro menejer', description: 'Savdo yo‘llari va zamonaviy kompaniyalar boshqaruvida muhim o‘rin tutdi.' },
    ],
    extraGoodDeed: {
      title: 'Inson genomining to‘liq o‘qilishi va Vikipediya yaratilishi',
      description: 'Ochiq onlayn bilimlar bazasi va tibbiyotdagi genetik kashfiyotlar butun insoniyatga ulkan foyda keltirdi.',
    },
    extraPressBriefs: [
      'Internet-kafelar va ilk ijtimoiy tarmoqlar yoshlar muloqotining asosiy markaziga aylandi.',
      'Raqamli fotoapparatlar va ilk sensorli smartfonlar kundalik hayotni o‘zgartira boshladi.',
      'O‘zbekistonlik sportchilar xalqaro maydonlarda yorqin g‘alabalarga erishdi.',
    ],
  },
  2010: {
    decade: 2010,
    label: '2010-yillar',
    image: IMG_10_20,
    imageCaption: 'An’anaviy me’morchilik va zamonaviy madaniy maydonlar uyg‘unligi.',
    moodName: 'O‘ninchi yillar mayin indi-ambient ohangi',
    chords: [
      [164.81, 196.0, 246.94, 329.63],
      [130.81, 164.81, 196.0, 246.94],
      [196.0, 246.94, 293.66, 392.0],
      [146.83, 185.0, 220.0, 293.66],
    ],
    tempoMs: 2400,
    hairstyle: 'Tabiiy “ombre” va erkin to‘lqinlar; erkaklarda qisqa “fade” va tartibli soqol uslubi.',
    accessories: 'Aqlli soatlar, minimalist teri ryukzaklar, klassik oq krossovkalar va simsiz quloqchinlar.',
    palette: [
      { name: 'Lapis ko‘k', hex: '#1B3B6F' },
      { name: 'Tosh kulrang', hex: '#7A8288' },
      { name: 'Ochiq zaytun', hex: '#6E7F68' },
      { name: 'Alabastr', hex: '#F3F1EC' },
    ],
    topJobs: [
      { title: 'Mobil ilova dasturchisi va UX dizayner', description: 'Smartfonlar davri raqamli mahsulot yaratuvchilarini eng talabgir mutaxassislarga aylantirdi.' },
      { title: 'Ma’lumotlar tahlilchisi (Data Analyst)', description: 'Katta ma’lumotlar asosida qaror qabul qilish biznes va fanda hal qiluvchi rol o‘ynadi.' },
      { title: 'Raqamli marketing va kontent muallifi', description: 'Onlayn platformalar yangi ijodiy va tijoriy kasblar to‘lqinini yaratdi.' },
    ],
    extraGoodDeed: {
      title: 'Parij iqlim kelishuvi va qayta tiklanuvchi energiya yutuqlari',
      description: 'Deyarli barcha davlatlar sayyora iqlimini asrash va quyosh-shamol energiyasini kengaytirish bo‘yicha kelishib oldi.',
    },
    extraPressBriefs: [
      'Yuqori tezlikdagi mobil internet va striming xizmatlari media iste’molini butunlay yangiladi.',
      'O‘zbekistonda Afrosiyob tezyurar poyezdi qatnovi shaharlararo safarni yanada qulay qildi.',
      'Startap madaniyati va masofaviy ishlash imkoniyatlari yoshlar orasida kengaydi.',
    ],
  },
  2020: {
    decade: 2020,
    label: '2020-yillar',
    image: IMG_10_20,
    imageCaption: 'Zamonaviy shahar madaniyati, yorug‘ me’morchilik va yangi avlod kutubxonalari.',
    moodName: 'Yigirmanchi yillar sokin zamonaviy klavish',
    chords: [
      [174.61, 220.0, 261.63, 349.23],
      [261.63, 329.63, 392.0, 493.88],
      [220.0, 261.63, 329.63, 392.0],
      [196.0, 246.94, 293.66, 369.99],
    ],
    tempoMs: 2600,
    hairstyle: 'Tabiiy tekstura, yengil “parda” chelkalar va minimal parvarish; erkaklarda erkin tabiiy qatlamlar.',
    accessories: 'Sifatli matoli xaltalar, minimalist ko‘zoynaklar, qulay retro-krossovkalar va funksional soatlar.',
    palette: [
      { name: 'Chuqur ko‘k', hex: '#18345E' },
      { name: 'Issiq bo‘z', hex: '#B8B0A2' },
      { name: 'To‘q ko‘mir', hex: '#23272D' },
      { name: 'Sokin oq', hex: '#F7F6F2' },
    ],
    topJobs: [
      { title: 'Sun’iy intellekt va dasturiy muhandis', description: 'Avtomatlashtirish, bulutli tizimlar va intellektual dasturlar eng tez o‘sayotgan yo‘nalishga aylandi.' },
      { title: 'Kiberxavfsizlik va yashil energetika mutaxassisi', description: 'Raqamli himoya hamda ekologik toza texnologiyalar global ustuvorlikka chiqdi.' },
      { title: 'Biotexnologiya va masofaviy mahsulot menejeri', description: 'Zamonaviy tibbiyot va global jamoalarni boshqarish yuqori qiymat kasb etmoqda.' },
    ],
    extraGoodDeed: {
      title: 'Yangi avlod vaksinalari va global ilm-fan hamkorligi',
      description: 'Olimlarning tezkor hamkorligi, Orolbo‘yini yashillashtirish va qayta tiklanuvchi energiya loyihalari yangi umid uyg‘otdi.',
    },
    extraPressBriefs: [
      'Masofaviy ta’lim, onlayn bank xizmatlari va raqamli davlat portallari odatiy holga aylandi.',
      'O‘zbekistonlik shaxmatchilar va sportchilar jahon arenasida tarixiy g‘alabalarni qo‘lga kiritdi.',
      'Ekologik toza elektromobillar va quyosh panellari kundalik hayotga faol kirib kelmoqda.',
    ],
  },
};

export function getDecadeProfile(year: number): DecadeProfile {
  const decade = Math.floor(year / 10) * 10;
  return DECADES[decade] ?? DECADES[1990];
}
