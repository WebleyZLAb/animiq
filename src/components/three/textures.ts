// GENERISANO alatom tools/make-3d-textures.py — ne mijenjati ručno.
// Slike za 3D scene u PNG/JPG, jer expo-gl (stb_image) na telefonu ne čita WebP.

export const CHEST_TEX = {
  drvena: { zatvorena: require('../../../assets/3d/ui/skrinja-drvena-zatvorena.png'), otvorena: require('../../../assets/3d/ui/skrinja-drvena-otvorena.png') },
  srebrna: { zatvorena: require('../../../assets/3d/ui/skrinja-srebrna-zatvorena.png'), otvorena: require('../../../assets/3d/ui/skrinja-srebrna-otvorena.png') },
  zlatna: { zatvorena: require('../../../assets/3d/ui/skrinja-zlatna-zatvorena.png'), otvorena: require('../../../assets/3d/ui/skrinja-zlatna-otvorena.png') },
};
export const CARD_BACK_TEX = {
  obicna: require('../../../assets/3d/ui/karta-ledja-obicna.png'),
  rijetka: require('../../../assets/3d/ui/karta-ledja-rijetka.png'),
  epska: require('../../../assets/3d/ui/karta-ledja-epska.png'),
  legendarna: require('../../../assets/3d/ui/karta-ledja-legendarna.png'),
};
export const CARD_FRAME_TEX = {
  obicna: require('../../../assets/3d/ui/okvir-obicna.png'),
  rijetka: require('../../../assets/3d/ui/okvir-rijetka.png'),
  epska: require('../../../assets/3d/ui/okvir-epska.png'),
  legendarna: require('../../../assets/3d/ui/okvir-legendarna.png'),
};
export const RARITY_TAG_TEX = {
  obicna: { lat: require('../../../assets/3d/ui/rijetkost/obicna-lat.png'), cyr: require('../../../assets/3d/ui/rijetkost/obicna-cyr.png') },
  rijetka: { lat: require('../../../assets/3d/ui/rijetkost/rijetka-lat.png'), cyr: require('../../../assets/3d/ui/rijetkost/rijetka-cyr.png') },
  epska: { lat: require('../../../assets/3d/ui/rijetkost/epska-lat.png'), cyr: require('../../../assets/3d/ui/rijetkost/epska-cyr.png') },
  legendarna: { lat: require('../../../assets/3d/ui/rijetkost/legendarna-lat.png'), cyr: require('../../../assets/3d/ui/rijetkost/legendarna-cyr.png') },
};
export const PARCHMENT_TEX = require('../../../assets/3d/ui/tex-pergament-ravno.jpg');
export const MEDAL_TEX = require('../../../assets/3d/ui/nivo-medalja.png');
export const PORTRAIT_TEX: Record<string, number> = {
  buljina: require('../../../assets/3d/karte/buljina.jpg'),
  caplja: require('../../../assets/3d/karte/caplja.jpg'),
  dabar: require('../../../assets/3d/karte/dabar.jpg'),
  divlja_svinja: require('../../../assets/3d/karte/divlja_svinja.jpg'),
  divokoza: require('../../../assets/3d/karte/divokoza.jpg'),
  gepard: require('../../../assets/3d/karte/gepard.jpg'),
  grbavi_kit: require('../../../assets/3d/karte/grbavi_kit.jpg'),
  jelen: require('../../../assets/3d/karte/jelen.jpg'),
  jez: require('../../../assets/3d/karte/jez.jpg'),
  klokan: require('../../../assets/3d/karte/klokan.jpg'),
  kornjaca: require('../../../assets/3d/karte/kornjaca.jpg'),
  krokodil: require('../../../assets/3d/karte/krokodil.jpg'),
  lav: require('../../../assets/3d/karte/lav.jpg'),
  lisica: require('../../../assets/3d/karte/lisica.jpg'),
  medvjed: require('../../../assets/3d/karte/medvjed.jpg'),
  nilski_konj: require('../../../assets/3d/karte/nilski_konj.jpg'),
  orao: require('../../../assets/3d/karte/orao.jpg'),
  polarni_medvjed: require('../../../assets/3d/karte/polarni_medvjed.jpg'),
  poskok: require('../../../assets/3d/karte/poskok.jpg'),
  puh: require('../../../assets/3d/karte/puh.jpg'),
  ris: require('../../../assets/3d/karte/ris.jpg'),
  slon: require('../../../assets/3d/karte/slon.jpg'),
  srna: require('../../../assets/3d/karte/srna.jpg'),
  sup: require('../../../assets/3d/karte/sup.jpg'),
  tigar: require('../../../assets/3d/karte/tigar.jpg'),
  vidra: require('../../../assets/3d/karte/vidra.jpg'),
  vuk: require('../../../assets/3d/karte/vuk.jpg'),
  zirafa: require('../../../assets/3d/karte/zirafa.jpg'),
};
