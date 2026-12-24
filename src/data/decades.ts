import type { DecadeProfile } from './types';

export const HERO_IMAGE = '/src/assets/images/hero_archive_chronicle_1797927199138.jpg';
export const FASHION_IMAGE = '/src/assets/images/fashion_editorial_plate_1797927200210.jpg';

const IMG_50_60 = '/src/assets/images/era_retro_1950s_1960s_1797927197852.jpg';
const IMG_70_80 = '/src/assets/images/era_classic_1970s_1980s_1797927198629.jpg';
const IMG_90_00 = '/src/assets/images/era_nostalgia_1990s_2000s_1797927200483.jpg';
const IMG_10_20 = '/src/assets/images/era_modern_2010s_2020s_1797927201978.jpg';

function buildClassicDecade(
  decade: number,
  label: string,
  moodName: string,
  chords: number[][],
  hairstyle: string,
  accessories: string,
  topJobs: DecadeProfile['topJobs'],
  extraGoodDeed: DecadeProfile['extraGoodDeed'],
  extraPressBriefs: string[],
  imageCaption: string
): DecadeProfile {
  return {
    decade,
    label,
    image: decade < 1920 ? HERO_IMAGE : IMG_50_60,
    imageCaption,
    moodName,
    chords,
    tempoMs: 2650,
    hairstyle,
    accessories,
    palette: [
      { name: 'Siyoh qora', hex: '#23201C' },
      { name: 'Pergament', hex: '#E6DBC7' },
      { name: 'Chuqur ko‘k', hex: '#1F3A5F' },
      { name: 'Qizil moxir', hex: '#7A2D28' },
    ],
    topJobs,
    extraGoodDeed,
    extraPressBriefs,
  };
}

export const DECADES: Record<number, DecadeProfile> = {
  1800: buildClassicDecade(
    1800, '1800-yillar', 'XIX asr boshi klassik kamera ohangi',
    [[220, 261.63, 329.63], [196, 246.94, 293.66], [174.61, 220, 261.63], [164.81, 196, 246.94]],
    'Ayollarda baland yig‘ilgan jingalak soch; erkaklarda klassik qisqa yon soch va bakenbard.',
    'Silindr shlyapalar, qo‘l soatlari o‘rniga cho‘ntak zanjirli soatlar, ipak ro‘mollar.',
    [
      { title: 'Hunarmand va to‘quvchi', description: 'Matolar, gilamlar va metall buyumlar tayyorlash shahar iqtisodiyotining asosi edi.' },
      { title: 'Savdogar va karvonboshi', description: 'Buxoro, Xiva va Qo‘qon bozorlari orqali Ipak yo‘li savdosi davom etardi.' },
      { title: 'Mudarris va tabib', description: 'Madrasalar va an’anaviy tabobat jamiyatning ilm-ma’rifat tayanchi bo‘lgan.' },
    ],
    { title: 'Ilk elektr batareyasi va emlash', description: 'Alessandro Volta birinchi elektr batareyasini yaratdi, chechakka qarshi emlash tarqala boshladi.' },
    ['Bosma kitoblar va ilk gazetalar Yevropada ilm tarqalishini tezlashtirdi.', 'Bug‘ mashinalari transport va sanoatda yangi davrni boshlab berdi.'],
    'XIX asr boshlari tarixiy qo‘lyozmalar va klassik arxiv nashri.'
  ),
  1810: buildClassicDecade(
    1810, '1810-yillar', 'Romantik fortepiano va simfonik ohang',
    [[196, 246.94, 293.66], [146.83, 196, 246.94], [164.81, 196, 261.63], [174.61, 220, 293.66]],
    '“Ampir” uslubidagi yig‘ilgan sochlar; erkaklarda to‘lqinli klassik tarash.',
    'Keng shollar, zardo‘zi doppilar, charmli botinkalar va mis chiroqlar.',
    [
      { title: 'Dehqon va bog‘bon', description: 'Sug‘orma dehqonchilik, paxta, bug‘doy va bog‘dorchilik asosiy tirikchilik manbai edi.' },
      { title: 'Xattot va shoir', description: 'Qo‘lyozma asarlar ko‘chirish va she’riyat Markaziy Osiyoda yuksak qadrlangan.' },
      { title: 'Muhandis va kema ustasi', description: 'Bug‘ kemalari va dastlabki mexanik stanoklar rivojlandi.' },
    ],
    { title: 'Parovoz va ilk fotografiya tajribalari', description: 'Dastlabki bug‘ lokomotivlari va yorug‘lik bilan tasvir olish izlanishlari boshlandi.' },
    ['Markaziy Osiyo xonliklarida yangi madrasa va saroylar barpo etildi.', 'Romantik adabiyot va simfonik musiqa butun dunyoda gullab-yashnadi.'],
    '1810-yillar klassik adabiyot va qo‘lyozma merosi.'
  ),
  1820: buildClassicDecade(
    1820, '1820-yillar', 'Klassik skripka va fortepiano sadosi',
    [[261.63, 329.63, 392], [220, 261.63, 329.63], [174.61, 220, 261.63], [196, 246.94, 293.66]],
    'Yon tomonida jingalak halqalar bo‘lgan soch turmagi; erkaklarda klassik uzun yoqali kamzul.',
    'Cho‘ntak soatlari, ipak belbog‘lar, soyabonlar va charmli portfellar.',
    [
      { title: 'Temiryo‘l quruvchisi', description: 'Ilk temiryo‘llar ochilishi bilan yangi muhandislik kasblari paydo bo‘ldi.' },
      { title: 'Kulol va naqqosh', description: 'Rishton va G‘ijduvon kulolchiligi hamda yog‘och o‘ymakorligi rivoj topdi.' },
      { title: 'Olim va fizik', description: 'Elektromagnetizm kashfiyotlari zamonaviy elektr asriga zamin yaratdi.' },
    ],
    { title: 'Birinchi temiryo‘l va Brayl yozuvi', description: 'Ko‘zi ojizlar uchun Brayl alifbosi yaratildi va ilk jamoat temiryo‘li ishga tushdi.' },
    ['Ilk doimiy fotosurat (1826) tarixda birinchi marta yorug‘lik yordamida muhrlandi.', 'Dunyoda xalqaro pochta va transport aloqalari tezlashdi.'],
    '1820-yillar sanoat va fan burilish davri.'
  ),
  1830: buildClassicDecade(
    1830, '1830-yillar', 'Erta romantik vals akkordlari',
    [[174.61, 220, 261.63], [130.81, 164.81, 196], [196, 246.94, 293.66], [146.83, 174.61, 220]],
    'O‘rtadan farq ochilgan va orqaga tugun qilingan soch; erkaklarda chiroyli redingot.',
    'Keng bonet shlyapalar, to‘qilgan sharflar, zardo‘zi choponlar.',
    [
      { title: 'Telegraf operatorlari', description: 'Morze alifbosi orqali tezkor xabar yuborish yangi davrni boshladi.' },
      { title: 'Shifokor va jarroh', description: 'Anatomiya va zamonaviy tibbiyot maktablari kengaya boshladi.' },
      { title: 'Matbaachi va muharrir', description: 'Kundalik gazetalar soni tez sur’atda ko‘paydi.' },
    ],
    { title: 'Telegraf va fotografiya tug‘ilishi', description: 'Uzoq masofaga soniyalarda xabar yuborish va dagerotipiya kashf etildi.' },
    ['Ilk pochta markalari va muntazam poyezd qatnovlari tayyorlandi.', 'Qo‘qon, Xiva va Buxoro madaniy hayotida yangi tarixiy asarlar yozildi.'],
    '1830-yillar matbuot va kashfiyotlar muhiti.'
  ),
  1840: buildClassicDecade(
    1840, '1840-yillar', 'Viktoriya davri sokin vals ohangi',
    [[220, 261.63, 329.63], [174.61, 220, 261.63], [196, 246.94, 293.66], [164.81, 196, 246.94]],
    'Silliq taralgan klassik sochlar va yopiq yenglari keng ko‘ylaklar.',
    'Kumush taqinchoqlar, oq qo‘lqoplar, milliy belbog‘ va pichoqsozlik buyumlari.',
    [
      { title: 'Anesteziologiya shifokori', description: 'Ilk bor og‘riqsiz jarrohlik amaliyotlari muvaffaqiyatli o‘tkazildi.' },
      { title: 'Gazeta muxbiri', description: 'Telegraf yordamida yangiliklarni butun dunyoga tez yetkazish boshlandi.' },
      { title: 'Me’mor va bog‘bon', description: 'Shahar maydonlari, saroylar va bog‘lar rejalashtirildi.' },
    ],
    { title: 'Og‘riqsiz jarrohlik va pochta markasi', description: 'Efir anesteziyasi millionlab bemorlarga og‘riqsiz davolanish imkonini berdi.' },
    ['Neptun sayyorasi matematik hisob-kitoblar orqali kashf etildi.', 'Dunyoda ilk xalqaro pochta markalari muomalaga kiritildi.'],
    '1840-yillar tibbiyot va astronomiya yuksalishi.'
  ),
  1850: buildClassicDecade(
    1850, '1850-yillar', 'Klassik salon musiqasi',
    [[261.63, 329.63, 392], [174.61, 220, 261.63], [220, 261.63, 329.63], [196, 246.94, 293.66]],
    'Keng yubkali ko‘ylaklar va o‘rtadan taralgan soch; erkaklarda klassik kostyum va galstuk.',
    'Toshli broshlar, ipak dastro‘mollar va charm chamadonlar.',
    [
      { title: 'Temirchi va metallurg', description: 'Bessemer usuli po‘lat ishlab chiqarishni arzon va ommaviy qildi.' },
      { title: 'Biolog va tabiatshunos', description: 'Tirik tabiat va evolyutsiya haqidagi ilmiy ishlar keng muhokama qilindi.' },
      { title: 'Hamshira va shifokor', description: 'Zamonaviy kasalxona gigiyenasi va hamshiralik ishi shakllandi.' },
    ],
    { title: 'Zamonaviy hamshiralik va suvosti kabeli', description: 'Atlantika okeani tubidan ilk telegraf kabeli tortildi va tibbiy parvarish yaxshilandi.' },
    ['Londonda birinchi Butunjahon ko‘rgazmasi bo‘lib o‘tdi.', 'Dunyoning yirik shaharlarida gaz chiroqlari va zamonaviy ko‘priklar qurildi.'],
    '1850-yillar texnika ko‘rgazmalari davri.'
  ),
  1860: buildClassicDecade(
    1860, '1860-yillar', 'Cholg‘u ansambli va balladalar',
    [[196, 246.94, 293.66], [220, 261.63, 329.63], [174.61, 220, 261.63], [130.81, 164.81, 196]],
    'To‘rli shlyapalar, qisqa jingalak kokillar; erkaklarda tartibli soqol va palto.',
    'Oltin zanjirli soatlar, qo‘l mehnati kashtali liboslar va teri etiklar.',
    [
      { title: 'Kimyogar va tadqiqotchi', description: 'Kimyoviy elementlarning davriy jadvali ilm-fanda ulkan burilish yasadi.' },
      { title: 'Temiryo‘l muhandisi', description: 'Qit’alararo temiryo‘llar va Suvaysh kanali dunyo savdosini o‘zgartirdi.' },
      { title: 'Bosmaxona ustasi', description: 'O‘zbek va jahon adabiyoti bosma nusxalari keng tarqala boshladi.' },
    ],
    { title: 'Qizil Xoch va Davriy jadval', description: 'Xalqaro insonparvarlik yordami tashkiloti tuzildi va Mendeleyev jadvali yaratildi.' },
    ['Suvaysh kanali ochilishi dengiz yo‘llarini minglab kilometrga qisqartirdi.', 'Toshkentda ilk zamonaviy gazeta va bosmaxona tashkil topdi.'],
    '1860-yillar ilm-fan va xalqaro yo‘llar davri.'
  ),
  1870: buildClassicDecade(
    1870, '1870-yillar', 'Impressionizm davri fortepiano ohangi',
    [[146.83, 174.61, 220], [196, 246.94, 293.66], [261.63, 329.63, 392], [220, 261.63, 329.63]],
    'Orqa qismi hajmli ko‘ylaklar (turnyur) va nafis shlyapalar; erkaklarda qisqa soch va mo‘ylov.',
    'Kichik soyabonlar, qo‘l soatlari, ipak sharflar va ko‘zoynaklar.',
    [
      { title: 'Elektr muhandisi', description: 'Telefon va elektr lampochkasining ixtirosi dunyoni yoritdi.' },
      { title: 'Rassom va fotograf', description: 'Yangi ranglar va portret fotografiyasi san’atda ommalashdi.' },
      { title: 'O‘qituvchi va ma’rifatparvar', description: 'Turkistonda “Turkiston viloyatining gazeti” orqali ilm-ma’rifat tarqaldi.' },
    ],
    { title: 'Telefon va elektr lampochkasi', description: 'Insoniyat ilk bor sim orqali ovoz eshitdi va elektr nurida tunni yoritdi.' },
    ['Toshkentda birinchi ommaviy kutubxona (1870) o‘z eshiklarini ochdi.', 'Tomas Edison fonografni yaratib, ovozni yozib olish davrini boshladi.'],
    '1870-yillar elektr va ovoz kashfiyotlari.'
  ),
  1880: buildClassicDecade(
    1880, '1880-yillar', 'Klassik simfonik va teatr musiqasi',
    [[174.61, 220, 261.63], [220, 261.63, 329.63], [196, 246.94, 293.66], [261.63, 329.63, 392]],
    'Baland yoqali ko‘ylaklar, yig‘ilgan sochlar; erkaklarda silindr yoki bowler shlyapa.',
    'Qo‘l soatlari, cho‘ntak termometrlari, charm sumkalar.',
    [
      { title: 'Avtomobil mexanigi', description: 'Benzinli ilk avtomobillar yaratilib, transport inqilobi boshlandi.' },
      { title: 'Mikrobiolog va shifokor', description: 'Lui Paster quturishga qarshi vaksina bilan ko‘plab hayotlarni saqladi.' },
      { title: 'Bino muhandisi', description: 'Eyfel minorasi va ilk osmono‘par binolar metall konstruksiya qudratini ko‘rsatdi.' },
    ],
    { title: 'Quturishga qarshi vaksina va Eyfel minorasi', description: 'Mikrobiologiya tibbiyotni yangi bosqichga ko‘tardi, Parijda Eyfel minorasi qurildi.' },
    ['Parijda Eyfel minorasi (1889) ochildi.', 'Karl Bens tarixdagi birinchi ichki yonuv dvigatelli avtomobilni patentladi.'],
    '1880-yillar muhandislik mo‘jizalari davri.'
  ),
  1890: buildClassicDecade(
    1890, '1890-yillar', 'Kech XIX asr romantik ohangi',
    [[220, 261.63, 329.63], [164.81, 196, 246.94], [174.61, 220, 261.63], [196, 246.94, 293.66]],
    '“Gibson girl” uslubidagi yumshoq baland sochlar; erkaklarda uch qismli klassik kostyum.',
    'Kichik velosipedlar, cho‘ntak fotoapparatlari va ipak galstuklar.',
    [
      { title: 'Kino operatori', description: 'Aka-uka Lyumyerlar kino san’atini boshlab berishdi.' },
      { title: 'Radio muhandisi', description: 'Simsiz aloqa va rentgen nurlari ilm-fanda yangi ufq ochdi.' },
      { title: 'Temiryo‘l xodimi', description: 'Transkaspiy temiryo‘li Samarqand va Toshkentgacha yetib keldi.' },
    ],
    { title: 'Ilk zamonaviy Olimpiada va rentgen nurlari', description: '1896-yilda Afinada zamonaviy Olimpiya o‘yinlari tiklandi, rentgen tibbiyotga kirdi.' },
    ['Samarqand va Toshkent temiryo‘l bilan bog‘landi.', 'Dunyoda ilk kinoseans namoyish etildi (1895).'],
    '1890-yillar kino va radio tug‘ilgan davr.'
  ),
  1900: buildClassicDecade(
    1900, '1900-yillar', 'Yangi asr regtaym va orkestr ohangi',
    [[261.63, 329.63, 392], [196, 246.94, 293.66], [220, 261.63, 329.63], [174.61, 220, 261.63]],
    'Katta gulli shlyapalar va nafis uzun ko‘ylaklar; erkaklarda klassik kostyum va kepka.',
    'Ilk bilak soatlar, fotoapparatlar va charm qo‘lqoplar.',
    [
      { title: 'Uchuvchi va aviakonstruktor', description: 'Rayt birodarlarning parvozi insoniyatning osmonga ko‘tarilish orzusini ro‘yobga chiqardi.' },
      { title: 'Jadid o‘qituvchi', description: 'Turkistonda yangi usul maktablari va ma’rifatparvarlik harakati kuchaydi.' },
      { title: 'Fizik olim', description: 'Eynshteynning nisbiylik nazariyasi fizika fanini tubdan yangiladi.' },
    ],
    { title: 'Birinchi parvoz va Nobel mukofoti', description: '1901-yildan Nobel mukofotlari topshirila boshlandi, 1903-yilda ilk samolyot uchdi.' },
    ['Toshkent va Orenburg o‘rtasida temiryo‘l ochildi (1906).', 'Ford Model T avtomobili ommaviy transport davrini boshladi.'],
    '1900-yillar aviatsiya va ma’rifat davri.'
  ),
  1910: buildClassicDecade(
    1910, '1910-yillar', 'Erta jaz va gramofon akkordlari',
    [[196, 246.94, 293.66], [174.61, 220, 261.63], [261.63, 329.63, 392], [220, 261.63, 329.63]],
    'Qisqarishni boshlagan sochlar va yengilroq liboslar; erkaklarda qisqa palto.',
    'Gramofonlar, kichik metall soatlar va qulay sayohat sumkalari.',
    [
      { title: 'Shifokor va hamshira', description: 'Urush va pandemiya yillarida shifokorlar eng qahramonona kasb egalari bo‘ldi.' },
      { title: 'O‘qituvchi va yozuvchi', description: 'Abdulla Qodiriy, Cho‘lpon va Fitrat kabi ijodkorlar yangi o‘zbek adabiyotini boshladi.' },
      { title: 'Konveyer muhandisi', description: 'Avtomobil zavodlarida ommaviy ishlab chiqarish tizimi joriy etildi.' },
    ],
    { title: 'Panama kanali va zamonaviy universitetlar', description: 'Ikki okeanni bog‘lovchi Panama kanali ochildi, Toshkentda oliy ta’lim muassasasi tashkil topdi.' },
    ['Toshkentda ilk oliy o‘quv yurti (hozirgi O‘zMU) poydevori qo‘yildi.', 'Ovoz yozuvchi gramofonlar uylarda mashhur bo‘la boshladi.'],
    '1910-yillar tarixiy burilishlar davri.'
  ),
  1920: buildClassicDecade(
    1920, '1920-yillar', 'Sving va klassik jaz ohangi',
    [[261.63, 329.63, 392], [220, 261.63, 329.63], [146.83, 174.61, 220], [196, 246.94, 293.66]],
    'Qisqa “bob” soch turmagi va lenta bog‘ichlar; erkaklarda silliq taralgan soch va fedor shlyapa.',
    'Marvarid marjonlar, dumaloq ko‘zoynaklar, qisqa charm kurtkalar.',
    [
      { title: 'Radio diktori va muhandis', description: 'Radio eshittirishlar har bir xonadonga kirib kelib, axborotni tezlashirdi.' },
      { title: 'Bakteriolog olim', description: 'Penitsillin kashfiyoti tibbiyot tarixida millionlab hayotlarni saqlab qoldi.' },
      { title: 'Quruvchi va o‘qituvchi', description: 'O‘zbekistonda yangi maktablar, teatrlar va sanoat korxonalari ochildi.' },
    ],
    { title: 'Insulin va penitsillin kashfiyoti', description: 'Qandli diabetni davolash uchun insulin va infeksiyalarga qarshi penitsillin topildi.' },
    ['1924-yilda O‘zbekiston SSR tashkil etildi va Samarqand ilk poytaxt bo‘ldi.', 'Ilk ovozli filmlar kino zalida shov-shuv ko‘tardi.'],
    '1920-yillar radio, kino va kashfiyotlar davri.'
  ),
  1930: buildClassicDecade(
    1930, '1930-yillar', 'Oltin sving va orkestr sadosi',
    [[174.61, 220, 261.63], [146.83, 174.61, 220], [196, 246.94, 293.66], [261.63, 329.63, 392]],
    'Yumshoq to‘lqinli uzunchoq sochlar; erkaklarda keng yelkali klassik kostyum.',
    'Tweed palto, qo‘l soatlari, kichik sumkalar va beret shlyapalar.',
    [
      { title: 'Irrigatsiya va qurilish muhandisi', description: 'Katta Farg‘ona kanali kabi yirik suv inshootlari xalq hashari bilan qurildi.' },
      { title: 'Kino aktyori va rejissyor', description: '“O‘zbekfilm” studiyasi ilk milliy badiiy filmlarni suratga oldi.' },
      { title: 'Uchuvchi va astronom', description: 'Pluton kashf etildi va qit’alararo aviatsiya parvozlari kengaydi.' },
    ],
    { title: 'Katta Farg‘ona kanali va ilk televizorlar', description: 'Minglab odamlar birgalikda kanal qazishdi, televideniye sinovlari boshlandi.' },
    ['Toshkent O‘zbekiston poytaxti sifatida belgilandi (1930).', 'Ilk jahon futbol chempionati Urugvayda o‘tkazildi (1930).'],
    '1930-yillar ulkan qurilishlar va kino davri.'
  ),
  1940: buildClassicDecade(
    1940, '1940-yillar', 'Urushdan keyingi iliq orkestr ohangi',
    [[220, 261.63, 329.63], [174.61, 220, 261.63], [196, 246.94, 293.66], [130.81, 164.81, 196]],
    'Orqaga o‘ralgan “victory rolls” soch turmagi; erkaklarda qisqa tartibli soch.',
    'Amaliy paltolar, qalin charmli poyabzal va klassik ro‘mollar.',
    [
      { title: 'Shifokor va evakuatsiya yordamchisi', description: 'O‘zbekistonda urush yillarida yuz minglab odamlarga boshpana va mehr berildi.' },
      { title: 'Akademiya olimi', description: '1943-yilda O‘zbekiston Fanlar akademiyasi tashkil etildi.' },
      { title: 'Elektronika muhandisi', description: 'Ilk kompyuterlar va tranzistor ixtirosi raqamli asrni ochdi.' },
    ],
    { title: 'BMT tashkil topishi va tinchlik', description: 'Ikkinchi jahon urushi yakunlandi va xalqaro tinchlik uchun BMT tuzildi.' },
    ['Toshkentda Alisher Navoiy nomidagi Opera va balet teatri ochildi (1947).', 'Ilk tranzistor (1947) zamonaviy elektronika asosini qo‘ydi.'],
    '1940-yillar matonat va tiklanish davri.'
  ),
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
