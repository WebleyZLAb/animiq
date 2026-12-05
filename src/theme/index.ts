// Animiq theme: Playrix-pastel card illustrations + Clash Royale-punchy chrome/UI.
export const colors = {
  ink: '#0E2A24',
  inkSoft: '#4A6B62',
  leaf: '#2FBF5E',
  leafDark: '#1E9147',
  leafPale: '#E6F8EC',
  sun: '#FFB223',
  sunDark: '#D98C00',
  coral: '#FF5A5F',
  coralDark: '#D93B40',
  sky: '#35A7FF',
  skyDark: '#1C7FD1',
  violet: '#A96BE0',
  violetDark: '#7C3FB8',
  paper: '#FFF8EC',
  card: '#FFFFFF',
  line: '#E7E0D2',
  gold: '#FFD66B',
  // Wood/pergament "novi izgled": pozadina ekrana, drveni rub kartica/plaketa, tekst na njima.
  bg: '#9FC9B4',
  wood: '#8A5A2B',
  plaque: '#4A2E12',
  woodText: '#2E4A40',
};

export const rarityColor: Record<string, string> = {
  common: '#9AA8A2',
  rare: colors.sky,
  epic: colors.violet,
  legendary: colors.sun,
};

export const radii = { lg: 28, md: 18, sm: 12, pill: 999 };

// Drveni rub oko kartica/plaketa/panela — jedno mjesto za izgled svih "pločica" u novom izgledu.
export const woodPanel = (size: 'lg' | 'md' | 'sm' = 'md') => ({
  borderRadius: radii[size],
  borderWidth: 3,
  borderColor: colors.wood,
});

export const shadow = (color: string, depth = 4) => ({
  // "chunky" 3D-button shadow, Clash Royale-style flat offset instead of blur
  shadowColor: color,
  shadowOffset: { width: 0, height: depth },
  shadowOpacity: 1,
  shadowRadius: 0,
  elevation: depth,
});

export const fonts = {
  display: 'Fredoka_600SemiBold',
  displayBold: 'Fredoka_700Bold',
  body: 'Nunito_700Bold',
  bodyBlack: 'Nunito_900Black',
};
