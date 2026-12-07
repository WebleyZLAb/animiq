// UI slike (art/ui → assets/ui): logo, pozadine, ikonice iz jednog lista (ikone-v1).

export const UI = {
  logo: require('../../assets/ui/logo-prazan.webp'),
  splash: require('../../assets/ui/splash.webp'),
  homeBg: require('../../assets/ui/home-bg.webp'),
  quizBg: require('../../assets/ui/kviz-bg.webp'),
};

// Pozadine epizoda (mapa): 0-2 epizode, 3 šef. Koriste se i kao zamućena pozadina razgovora.
export const MAP_BG = [
  require('../../assets/mapa/ep1.webp'),
  require('../../assets/mapa/ep2.webp'),
  require('../../assets/mapa/ep3.webp'),
  require('../../assets/mapa/sef.webp'),
];

export const ICON = {
  ribica: require('../../assets/ui/ik-ribica.webp'),
  skoljka: require('../../assets/ui/ik-skoljka.webp'),
  biser: require('../../assets/ui/ik-biser.webp'),
  album: require('../../assets/ui/ik-album.webp'),
  trofej: require('../../assets/ui/ik-trofej.webp'),
  skrinja: require('../../assets/ui/ik-skrinja.webp'),
  kalendar: require('../../assets/ui/ik-kalendar.webp'),
  staniste: require('../../assets/ui/ik-staniste.webp'),
  igraonica: require('../../assets/ui/ik-igraonica.webp'),
  // polja na mapi Avanture
  duel: require('../../assets/ui/ik-duel.webp'),
  upoznaj: require('../../assets/ui/ik-upoznaj.webp'),
  izazov: require('../../assets/ui/ik-izazov.webp'),
  lokot: require('../../assets/ui/ik-lokot.webp'),
};
export type IconName = keyof typeof ICON;

// Igraonica: ikone igara (i onih koje stižu uskoro) i zona za igru Razvrstaj.
export const GAME_ICON = {
  memorija: require('../../assets/ui/ig-memorija.webp'),
  kviz: require('../../assets/ui/ig-kviz.webp'),
  ime: require('../../assets/ui/ig-ime.webp'),
  razvrstaj: require('../../assets/ui/ig-razvrstaj.webp'),
  ciscenje: require('../../assets/ui/ig-ciscenje.webp'),
  slagalica: require('../../assets/ui/ig-slagalica.webp'),
  hrana: require('../../assets/ui/ig-hrana.webp'),
};
export const ZONE_ICON = {
  rijeka: require('../../assets/ui/zona-rijeka.webp'),
  planina: require('../../assets/ui/zona-planina.webp'),
  suma: require('../../assets/ui/zona-suma.webp'),
};
// Zvjezdica (XP) i klica (rezerva za buduće karte biljaka).
export const ICON_EXTRA = {
  zvijezda: require('../../assets/ui/ik-zvijezda.webp'),
  klica: require('../../assets/ui/ik-klica.webp'),
};

// Poleđina karte životinje po rijetkosti (šapa iz logotipa). Za biljke će trebati drugi znak.
export const CARD_BACK = {
  obicna: require('../../assets/ui/karta-ledja-obicna.webp'),
  rijetka: require('../../assets/ui/karta-ledja-rijetka.webp'),
  epska: require('../../assets/ui/karta-ledja-epska.webp'),
  legendarna: require('../../assets/ui/karta-ledja-legendarna.webp'),
};

// Ukrasni okvir lica karte po rijetkosti (providna sredina), u stilu poleđina.
export const CARD_FRAME = {
  obicna: require('../../assets/ui/okvir-obicna.webp'),
  rijetka: require('../../assets/ui/okvir-rijetka.webp'),
  epska: require('../../assets/ui/okvir-epska.webp'),
  legendarna: require('../../assets/ui/okvir-legendarna.webp'),
};

// Elementi Staništa (list staniste1): ključ je id elementa iz HABITAT_PHASES.
export const HABITAT_ICON: Record<string, ReturnType<typeof require>> = {
  kamenje_obala: require('../../assets/ui/el-kamenje_obala.webp'),
  trska: require('../../assets/ui/el-trska.webp'),
  vrbe: require('../../assets/ui/el-vrbe.webp'),
  lopoci: require('../../assets/ui/el-lopoci.webp'),
  dabrova_brana: require('../../assets/ui/el-dabrova_brana.webp'),
  litica: require('../../assets/ui/el-litica.webp'),
  borovi: require('../../assets/ui/el-borovi.webp'),
  planinska_livada: require('../../assets/ui/el-planinska_livada.webp'),
  gnijezdo_litica: require('../../assets/ui/el-gnijezdo_litica.webp'),
  pecina: require('../../assets/ui/el-pecina.webp'),
  stari_hrast: require('../../assets/ui/el-stari_hrast.webp'),
  bukova_suma: require('../../assets/ui/el-bukova_suma.webp'),
  malinjak: require('../../assets/ui/el-malinjak.webp'),
  proplanak: require('../../assets/ui/el-proplanak.webp'),
  jazbina: require('../../assets/ui/el-jazbina.webp'),
};
