// Tekstovi likova za Balkan — iz balkan/skripta.md. `[ime]` = nadimak igrača.

export type Speaker = 'vaske' | 'riki' | 'sofija' | 'kata' | 'pip' | 'misko';

export const SPEAKER: Record<Speaker, { name: string; emoji: string }> = {
  vaske: { name: 'Vaske', emoji: '🦦' },
  riki: { name: 'Riki', emoji: '🦝' },
  sofija: { name: 'Sova Sofija', emoji: '🦉' },
  kata: { name: 'Kornjača Kata', emoji: '🐢' },
  pip: { name: 'Pero Puh', emoji: '😴' },
  misko: { name: 'Medvjed Miško', emoji: '🐻' },
};

export type Line = { who: Speaker; text: string };

export const COMIC: Record<string, Line[]> = {
  'balkan-1': [
    { who: 'vaske', text: 'O ne, šta se desilo sa rijekom?' },
    { who: 'kata', text: 'Polako, mladiću... Riki je noćas tražeći stranice Atlasa po dnu sve zamutio!' },
    { who: 'kata', text: 'Tri stranice su potonule na dno. Požurite — ali pažljivo!' },
  ],
  'balkan-2': [
    { who: 'kata', text: 'Vjetar ih je odnio gore, na planinu. Ja sam spora... ali zato pametna.' },
    { who: 'riki', text: 'Planina je MOJA! Ovaj put je moje!' },
    { who: 'pip', text: 'Zzz... Riki, je li ovo dio plana?' },
    { who: 'riki', text: 'Tišina, Pero!' },
  ],
  'balkan-3': [
    { who: 'vaske', text: 'Lažni putokazi... „Stranice OVDJE →“. Ovo je sigurno Riki...' },
    { who: 'misko', text: 'Ja... ja sam samo htio malo meda.' },
    { who: 'vaske', text: 'Ne brini, Miško! Izvući ćemo te!' },
  ],
  sef: [
    { who: 'vaske', text: 'Riki je zatvorio rijeku!' },
    { who: 'riki', text: 'Gledao sam dabra i naučio! Sve stranice Balkana su MOJE! Ovaj put je stvarno moje!' },
    { who: 'vaske', text: '[ime], srušimo tu branu!' },
  ],
};

export const LEVEL_INTRO: Record<string, Line> = {
  '1-1': { who: 'riki', text: 'Hehe! Ova rijeka je moja! Pobijedi me ako možeš!' },
  '1-2': { who: 'vaske', text: 'Ovo je moja vrsta — vidra! Da ti kažem nešto o nama.' },
  '1-3': { who: 'riki', text: 'Sad imam više karata. Ovaj put je moje!' },
  '1-4': { who: 'sofija', text: 'Dobar dan, istraživači! Hm, gdje su mi naočale... a, evo ih! Pet pitanja za vas.' },
  '1-5': { who: 'kata', text: 'Ovo je dabar, moj komšija. Gradi brane bolje od ikoga.' },
  '1-6': { who: 'riki', text: 'Sve četiri osobine? Nema veze, i dalje sam bolji!' },
  '2-1': { who: 'riki', text: 'Sad ću birati pametno. Pazi se!' },
  '2-2': { who: 'vaske', text: 'Psst... vidiš uši sa čupercima? To je ris!' },
  '2-3': { who: 'riki', text: 'Ja znam SVE o životinjama! Slušaj i uči!' },
  '2-4': { who: 'sofija', text: 'Danas ćemo tražiti gdje životinje žive. Gledajte mapu!' },
  '2-5': { who: 'riki', text: 'Ovaj put nema predaje!' },
  '2-6': { who: 'vaske', text: 'Gledaj gore! Ono je suri orao!' },
  '3-1': { who: 'riki', text: 'Puna pravila, osam karata. Sad ćeš vidjeti pravog majstora!' },
  '3-2': { who: 'vaske', text: 'Da otvorimo kavez, moramo pobijediti tri runde zaredom!' },
  '3-3': { who: 'misko', text: 'Hvala vam... Ja sam mrki medvjed. Volim maline.' },
  '3-4': { who: 'sofija', text: 'Danas slažemo po redu. Ko je najlakši, a ko najteži?' },
  '3-5': { who: 'misko', text: 'Čuješ li zavijanje? To moj komšija vuk zove svoj čopor.' },
  '3-6': { who: 'riki', text: 'Šumu znam napamet! Svaka moja riječ je istina! ...Skoro svaka.' },
  '3-7': { who: 'vaske', text: 'Danas je obrnuto — manji broj pobjeđuje! Sad smo mi mali jaki!' },
  sef: { who: 'riki', text: 'Moja brana, moja pravila! Hajde, probaj!' },
};

/** Kraj epizode: `meet` je uvod u kratak upoznaj nagradne životinje, `after` ide poslije. */
export const EP_END: Record<string, { meet: Line; after: Line[] }> = {
  'balkan-1': {
    meet: { who: 'kata', text: 'Bistra je! Gledajte ko se vratio u plićak — moja prijateljica čaplja!' },
    after: [
      { who: 'vaske', text: 'Jedan dio je gotov! [ime], ti si pravi istraživač!' },
      { who: 'vaske', text: 'Sad možemo urediti obalu. Pogledaj Stanište na početnom ekranu!' },
    ],
  },
  'balkan-2': {
    meet: { who: 'vaske', text: 'Planina je oživjela! Vidi, na onoj stijeni — divokoza!' },
    after: [
      { who: 'pip', text: 'Zzz... uzmi ovo. Meni ne treba...' },
      { who: 'vaske', text: 'Pero nam je dao tri savjeta! Kad zapne u kvizu, Pero pomaže.' },
      { who: 'riki', text: 'Pero! Šta to radiš?!' },
      { who: 'pip', text: '...Ništa. Spavam.' },
    ],
  },
  'balkan-3': {
    meet: { who: 'misko', text: 'Hvala vam! Upoznajte još jednu moju komšinicu — srnu.' },
    after: [
      { who: 'misko', text: 'Sad mogu opet po maline.' },
      { who: 'vaske', text: 'Ostala je još samo rijeka... Čuješ li ti to lupanje?' },
    ],
  },
};

export const BOSS_LINES = {
  damage: { who: 'vaske', text: 'Pukla je jedna greda! Samo tako!' } as Line,
  quick: { who: 'sofija', text: 'Brzo, istraživači! Svaki tačan odgovor je pukotina u brani!' } as Line,
  final: { who: 'riki', text: 'Dobro... sad igram NAJJAČIM kartama — i pamtim svaku koja izađe!' } as Line,
  lost: { who: 'vaske', text: 'Skoro! Brana se klima. Pokušajmo ovu fazu ponovo.' } as Line,
  win: [
    { who: 'pip', text: 'Mmm... što je ovo tvrdo pod mnom? *povuče polugu*' },
    { who: 'riki', text: 'Perooo! *brana pukne, Riki je sav mokar*' },
    { who: 'riki', text: 'Ovo je bila čista sreća! ...Ali dobro igraš, priznajem. Malo.' },
    { who: 'sofija', text: 'Sjajno, istraživači! Atlas je dobio prve prave boje.' },
    { who: 'sofija', text: 'Sljedeće stranice su odletjele preko planina. Put je dug — morate još učiti prije nego krenete.' },
  ] as Line[],
};

export const GATE_LINES = {
  level: 'Trebamo još malo znanja! Odigraj kviz ili ponovi nivo za tri zvjezdice.',
  habitat: 'Stanište još nije gotovo. Trebamo [element] za [životinju]!',
  many: 'Još malo pa krećemo! Pogledaj šta nam fali.',
  ready: 'Spremni ste. Put vas čeka — sretno, istraživači!',
};

const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];

export const REACT = {
  correct: () => pick(['Bravo!', 'Tako je!', 'Znao si!', 'Super, [ime]!', 'Jeee!', 'Pravi istraživač!']),
  wrong: () => pick(['Skoro! Pogledaj ovo:', 'Nema veze, sad znamo!', 'Hajde, sljedeće je naše!', 'I ja sam to mislio! Ali gledaj:']),
  duelWon: () => pick(['Pobijedili smo! Stranica je naša!', 'Riki je bez riječi!']),
  duelLost: () => pick(['Riki je imao sreće. Idemo opet?', 'Sad znamo njegove karte!']),
  sofijaCorrect: () => pick(['Odlično!', 'Tačno tako.', 'Vidim da si učio.']),
  sofijaWrong: () => pick(['Svaka greška je korak do znanja.', 'Hm, pogledajmo zajedno.']),
  rikiCaught: () => pick(['Ups... kako si znao?!', 'Pa... samo sam te provjeravao!']),
  rikiFooled: () => pick(['Ha! Rekao sam ti!', 'Ovaj put je moje!', 'Uči od majstora!']),
  pipHint: () => pick(['Zzz... nije ovo...', 'Mmm... ja bih izbacio ovaj...']),
};

export function withName(text: string, name: string) {
  const who = name || 'istraživaču';
  // na početku rečenice veliko slovo ("Istraživaču, srušimo...")
  return text.replace(/\[ime\]/g, (_, at: number) =>
    at === 0 || /[.!?]\s*$/.test(text.slice(0, at)) ? who.charAt(0).toUpperCase() + who.slice(1) : who,
  );
}
