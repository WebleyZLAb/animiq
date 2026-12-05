// UI slike (art/ui → assets/ui): logo, pozadine, ikonice iz jednog lista (ikone-v1).

export const UI = {
  logo: require('../../assets/ui/logo.webp'),
  splash: require('../../assets/ui/splash.webp'),
  homeBg: require('../../assets/ui/home-bg.webp'),
  quizBg: require('../../assets/ui/kviz-bg.webp'),
};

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
};
export type IconName = keyof typeof ICON;
