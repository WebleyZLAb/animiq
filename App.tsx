import React, { useEffect, useRef, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet, ImageBackground, Image } from 'react-native';
import { Lik } from './src/components/Lik';
import Animated, { FadeIn } from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CloudTransition, type CloudsHandle } from './src/components/CloudTransition';
import { useFonts } from '@expo-google-fonts/fredoka';
import { Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black } from '@expo-google-fonts/nunito';
import { colors } from './src/theme';
import { HomeScreen } from './src/screens/HomeScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { PlayerScreen } from './src/screens/PlayerScreen';
import { MAP_BG, ICON } from './src/components/ui';
import { startCloudSync } from './src/services/cloudSync';
import { SplashScreen, SPLASH_MS } from './src/screens/SplashScreen';
import { AdventureScreen } from './src/screens/AdventureScreen';
import { BattleScreen } from './src/screens/BattleScreen';
import { QuizScreen } from './src/screens/QuizScreen';
import { TrickScreen } from './src/screens/TrickScreen';
import { MeetScreen } from './src/screens/MeetScreen';
import { BossScreen } from './src/screens/BossScreen';
import { ComicScreen } from './src/screens/ComicScreen';
import { IntroScreen } from './src/screens/IntroScreen';
import { NameModal } from './src/components/NameModal';
import { ResultScreen } from './src/screens/ResultScreen';
import { AlbumScreen } from './src/screens/AlbumScreen';
import { HabitatScreen } from './src/screens/HabitatScreen';
import { PlayroomScreen, MemoryGame, NameGame, SortGame, PLAY_QUIZ, PLAY_GAMES } from './src/screens/PlayroomScreen';
import type { PlayGame } from './src/engine/playroom';
import { useGame, type LevelUp } from './src/state/game';
import { EPISODES, type EpisodeDef, type LevelDef } from './src/engine/levels';
import { LEVEL_INTRO, EP_END, BOSS_LINES, REACT, COMIC, withName, type Line } from './src/game/script';
import { CARDS, duelPool } from './src/game/display';
import { RewardFlow, type Reward } from './src/components/three/RewardFlow';
import { LevelUpOverlay } from './src/components/LevelUpOverlay';

type Result = { level: LevelDef; won: boolean; stars: 0 | 1 | 2 | 3; xp: number; shells: number; newCards: number; title: string; line: string };

type Screen =
  | { name: 'home' }
  | { name: 'album' }
  | { name: 'settings' }
  | { name: 'player' }
  | { name: 'habitat' }
  | { name: 'map'; message?: string }
  | { name: 'level'; level: LevelDef; key: number }
  | { name: 'result'; result: Result }
  | { name: 'comic'; title: string; lines: Line[]; then: Screen; bg?: number }
  | { name: 'chest'; ep: EpisodeDef; shells: number; gift: number }
  | { name: 'playroom' }
  | { name: 'play'; game: PlayGame; key: number }
  | { name: 'playResult'; game: PlayGame; stars: 0 | 1 | 2 | 3; shells: number; xp: number; line: string };


export default function App() {
  const [fontsLoaded] = useFonts({
    // Fredoka dopunjena slovima Č Ć Đ č ć đ (originalna ih nema) — tools/patch-fredoka.py
    Fredoka_500Medium: require('./assets/fonts/Fredoka_500Medium.ttf'),
    Fredoka_600SemiBold: require('./assets/fonts/Fredoka_600SemiBold.ttf'),
    Fredoka_700Bold: require('./assets/fonts/Fredoka_700Bold.ttf'),
    Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black,
  });
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  // oblaci preko ekrana pri ulasku u Avanturu i povratku na mapu
  const clouds = useRef<CloudsHandle>(null);
  // 3D otvaranje škrinje (i otkrivanje karata) preko ekrana; `then` ide kad se zatvori
  // novi nivo čeka ekran rezultata (kod šefa se prvo vidi strip), pa tek tada iskoči medalja
  const [levelUp, setLevelUp] = useState<LevelUp>(null);
  // upravo pređen nivo: mapa mu animira zvjezdice / pečat pri prvom sljedećem prikazu
  const [justDone, setJustDone] = useState<string | null>(null);
  // upravo otvorena epizoda (segment mape): mapa digne maglu i pređe kamerom na nju
  const [justOpened, setJustOpened] = useState<number | null>(null);
  const [reward, setReward] = useState<(Reward & { then: () => void }) | null>(null);
  const game = useGame();
  const [hydrated, setHydrated] = useState(() => useGame.persist.hasHydrated());
  const [minTimeDone, setMinTimeDone] = useState(false);
  const [introDone, setIntroDone] = useState(false);
  useEffect(() => {
    if (hydrated) return;
    return useGame.persist.onFinishHydration(() => setHydrated(true));
  }, [hydrated]);
  useEffect(() => startCloudSync(), []);
  useEffect(() => {
    const t = setTimeout(() => setMinTimeDone(true), SPLASH_MS);
    return () => clearTimeout(t);
  }, []);

  // Stvarna spremnost: fontovi I učitan sačuvani napredak iz uređaja (svježa ili stara igra —
  // u oba slučaja se čeka pravo stanje), a ekran se ne mijenja prije minimalnog trajanja loadera.
  const realReady = fontsLoaded && hydrated;
  if (!realReady || !minTimeDone) {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <SplashScreen ready={realReady} />
      </SafeAreaProvider>
    );
  }

  // Uvodni video ide svaki put poslije loadera. Prvi put iza njega ide razgovor iz prve epizode
  // (ime se upiše preko razgovora ako ga još nema), pa početna.
  if (!introDone) {
    const first = EPISODES[0];
    return (
      <SafeAreaProvider>
        <StatusBar style="light" hidden />
        <IntroScreen
          onDone={() => {
            setIntroDone(true);
            if (!game.seenComics?.includes(first.id)) {
              game.markComicSeen(first.id);
              setScreen({
                name: 'comic',
                title: `Epizoda ${first.number} — ${first.title.bs}`,
                lines: COMIC[first.id],
                bg: 0,
                then: { name: 'home' },
              });
            }
          }}
        />
      </SafeAreaProvider>
    );
  }

  const play = (level: LevelDef) => {
    if (!game.startLevel(level.fish)) {
      setScreen({ name: 'map', message: 'Nema više ribica! Ribice se same vraćaju — jedna na 30 minuta.' });
      return;
    }
    setScreen({ name: 'level', level, key: Date.now() });
  };

  // Na mapu se dolazi kroz oblake (osim kad smo već na njoj, npr. poruka poslije škrinje).
  const toMap = (message?: string) => {
    const next: Screen = { name: 'map', message };
    if (screen.name === 'map' || !clouds.current) setScreen(next);
    else clouds.current.cover(() => setScreen(next), { waitReady: true });
  };
  // sa mape nazad na početni ekran, isto kroz oblake
  const toHome = () => (clouds.current ? clouds.current.cover(() => setScreen({ name: 'home' })) : setScreen({ name: 'home' }));

  const owned = Object.entries(game.cards)
    .filter(([, c]) => c.status === 'imam')
    .map(([id]) => id);

  const finish = (level: LevelDef, stars: 0 | 1 | 2 | 3, won: boolean, title: string, line: string, newCards = 0) => {
    const reward = game.finishLevel(level.id, stars, true);
    setScreen({
      name: 'result',
      result: { level, won, stars, newCards, xp: reward.xp, shells: reward.shells, title, line },
    });
    setLevelUp(reward.levelUp);
    if (won) setJustDone(level.id);
  };

  let content: React.ReactNode = null;
  if (screen.name === 'home') {
    content = (
      <HomeScreen
        onAdventure={() => toMap()}
        onAlbum={() => setScreen({ name: 'album' })}
        onHabitat={() => setScreen({ name: 'habitat' })}
        onPlayroom={() => setScreen({ name: 'playroom' })}
        onSettings={() => setScreen({ name: 'settings' })}
        onProfile={() => setScreen({ name: 'player' })}
      />
    );
  } else if (screen.name === 'player') {
    content = <PlayerScreen onBack={() => setScreen({ name: 'home' })} />;
  } else if (screen.name === 'settings') {
    content = <SettingsScreen onBack={() => setScreen({ name: 'home' })} />;
  } else if (screen.name === 'album') {
    content = <AlbumScreen onBack={() => setScreen({ name: 'home' })} />;
  } else if (screen.name === 'habitat') {
    content = <HabitatScreen onBack={() => setScreen({ name: 'home' })} />;
  } else if (screen.name === 'playroom') {
    content = (
      <PlayroomScreen
        onBack={() => setScreen({ name: 'home' })}
        onPlay={(g) => setScreen({ name: 'play', game: g, key: Date.now() })}
      />
    );
  } else if (screen.name === 'play') {
    const g = screen.game;
    const back = () => setScreen({ name: 'playroom' });
    const done = (stars: 0 | 1 | 2 | 3) => {
      const r = game.finishPlay(g, stars);
      const line = r.shells
        ? 'Sjajno odigrano!' // nagrade se vide na daščicama ispod
        : stars
          ? 'Za danas su nagradne igre potrošene — ali svaka igra i dalje uči!'
          : 'Hajde još jednom, ide ti sve bolje!';
      setScreen({ name: 'playResult', game: g, stars, shells: r.shells, xp: r.xp, line });
      setLevelUp(r.levelUp);
    };
    if (g === 'memorija') content = <MemoryGame key={screen.key} owned={owned} onExit={back} onFinish={done} />;
    else if (g === 'ime') content = <NameGame key={screen.key} owned={owned} onExit={back} onFinish={done} />;
    else if (g === 'razvrstaj') content = <SortGame key={screen.key} owned={owned} onExit={back} onFinish={done} />;
    else
      content = (
        <QuizScreen
          key={screen.key}
          owned={owned}
          slots={PLAY_QUIZ}
          title="Brzi kviz — 10 pitanja o tvojim kartama"
          onExit={back}
          onFinish={(stars) => done(stars)}
        />
      );
  } else if (screen.name === 'playResult') {
    const r = screen;
    const info = PLAY_GAMES.find((x) => x.id === r.game)!;
    content = (
      <ResultScreen
        title={info.name}
        line={withName(r.line, game.nickname)}
        won={r.stars > 0}
        stars={r.stars}
        xp={r.xp}
        shells={r.shells}
        newCards={0}
        backLabel="Nazad u Igraonicu"
        onAgain={() => setScreen({ name: 'play', game: r.game, key: Date.now() })}
        onMap={() => setScreen({ name: 'playroom' })}
      />
    );
  } else if (screen.name === 'map') {
    content = (
      <AdventureScreen
        message={screen.message}
        justDone={justDone}
        onJustDoneSeen={() => setJustDone(null)}
        justOpened={justOpened}
        onJustOpenedSeen={() => setJustOpened(null)}
        onBack={toHome}
        onPlay={play}
        onChest={(ep) => {
          const r = game.openEpisodeChest(ep.id, ep.rewardAnimal, ep.habitatGift, ep.pipHints);
          if (!r) return;
          setJustOpened(EPISODES.findIndex((e) => e.id === ep.id) + 1);
          setReward({
            kind: 'srebrna',
            title: 'Srebrna škrinja!',
            items: [{ n: r.shells + r.gift, icon: 'skoljka' }], // Katin poklon za stanište ide u iste školjke
            cards: [ep.rewardAnimal],
            then: () => setScreen({ name: 'chest', ep, shells: r.shells, gift: r.gift }),
          });
        }}
        onBossChest={() => {
          const r = game.openBossChest();
          if (!r) return;
          const names = r.cards.map((id) => CARDS[id].ime.bs).join(', ');
          setReward({
            kind: 'zlatna',
            title: 'Zlatna škrinja!',
            items: [{ n: r.shells, icon: 'skoljka' }, { n: r.pearls, icon: 'biser' }],
            cards: r.cards,
            fresh: r.newCard ? [r.newCard] : [],
            then: () => toMap(`Zlatna škrinja: ${names}${r.newCard ? ` (nova: ${CARDS[r.newCard].ime.bs}!)` : ''} · +${r.shells} 🐚 · +${r.pearls} ⚪`),
          });
        }}
      />
    );
  } else if (screen.name === 'level') {
    const level = screen.level;
    const intro = LEVEL_INTRO[level.id];
    if (level.type === 'duel' || level.type === 'izazov') {
      const goal = level.type === 'izazov' ? level.goal : undefined;
      content = (
        <BattleScreen
          key={screen.key}
          level={{ ...level, goal }}
          pool={duelPool(owned)}
          onExit={() => toMap()}
          onFinish={(o, seen) => {
            const newCards = game.seeCards(seen);
            const streak = goal === '3-zaredom';
            finish(
              level,
              o.stars,
              o.won,
              o.won ? (streak ? 'Kavez je otvoren!' : 'Pobjeda!') : streak ? 'Niz nije uspio' : 'Riki je bio jači',
              o.won
                ? REACT.duelWon()
                : streak
                  ? 'Cilj su 3 osvojene runde zaredom. Idemo opet — sad znaš Rikijeve karte!'
                  : `${REACT.duelLost()} Pogledaj u čemu je tvoja životinja najjača.`,
              newCards,
            );
          }}
        />
      );
    } else if (level.type === 'kviz') {
      content = (
        <QuizScreen
          key={screen.key}
          owned={owned}
          slots={level.slots}
          intro={intro}
          onExit={() => toMap()}
          onFinish={(stars, correct, total) =>
            finish(level, stars, stars > 0, `${correct} od ${total} tačno`, stars > 0 ? 'Sofija je zadovoljna!' : 'Treba bar pola tačnih. Hajde još jednom!')
          }
        />
      );
    } else if (level.type === 'varka') {
      content = (
        <TrickScreen
          key={screen.key}
          statements={level.statements}
          pipHint={level.pipHint}
          intro={intro}
          onExit={() => toMap()}
          onFinish={(stars, mistakes) =>
            finish(
              level,
              stars,
              stars > 0,
              mistakes === 0 ? 'Nijedna varka nije prošla!' : `Riki te prevario ${mistakes}×`,
              stars > 0 ? 'Riki je ostao bez riječi!' : 'Riki je bio lukav. Hajde još jednom — sad znaš istinu!',
            )
          }
        />
      );
    } else if (level.type === 'upoznaj') {
      content = (
        <MeetScreen
          key={screen.key}
          animal={level.animal}
          question={level.question}
          intro={intro}
          onExit={() => toMap()}
          onDone={() => {
            game.gainCard(level.animal);
            game.finishLevel(level.id, 0, false);
            setJustDone(level.id);
            toMap();
          }}
        />
      );
    } else {
      content = (
        <BossScreen
          key={screen.key}
          owned={owned}
          onExit={() => toMap()}
          onWin={(stars) => {
            const reward = game.finishLevel(level.id, stars, true);
            setLevelUp(reward.levelUp);
            setJustDone(level.id);
            setScreen({
              name: 'comic',
              title: 'Brana je pala!',
              bg: 3,
              lines: BOSS_LINES.win,
              then: {
                name: 'result',
                result: {
                  level, won: true, stars, newCards: 0, xp: reward.xp, shells: reward.shells,
                  title: 'Balkan je spašen!',
                  line: `Brana-matik 3000 je srušen. Čeka te zlatna škrinja!`,
                },
              },
            });
          }}
        />
      );
    }
  } else if (screen.name === 'result') {
    const r = screen.result;
    content = (
      <ResultScreen
        title={r.title}
        line={withName(r.line, game.nickname)}
        won={r.won}
        stars={r.stars}
        xp={r.xp}
        shells={r.shells}
        newCards={r.newCards}
        onAgain={() => play(r.level)}
        onMap={() => toMap()}
      />
    );
  } else if (screen.name === 'comic') {
    const next = screen.then;
    // Razgovor kreće tek kad igrač upiše ime; do tada samo zamućena pozadina i unos imena.
    content = game.nickname ? (
      <ComicScreen title={screen.title} lines={screen.lines} bg={MAP_BG[screen.bg ?? 0]} doneLabel="Dalje" onDone={() => (next.name === 'map' ? toMap(next.message) : setScreen(next))} />
    ) : (
      <View style={{ flex: 1 }}>
        <ImageBackground source={MAP_BG[screen.bg ?? 0]} style={StyleSheet.absoluteFill} resizeMode="cover" blurRadius={10} />
        <NameModal />
      </View>
    );
  } else if (screen.name === 'chest') {
    const { ep, shells, gift } = screen;
    const end = EP_END[ep.id];
    const shellIcon = <Image source={ICON.skoljka} style={{ width: 24, height: 24 }} resizeMode="contain" />;
    const gifts = [
      { icon: shellIcon, text: `Srebrna škrinja +${shells}` },
      ...(gift ? [{ icon: shellIcon, text: `Katin poklon +${gift}` }] : []),
      ...(ep.pipHints ? [{ icon: <Lik who="pip" size={28} />, text: `+${ep.pipHints} Perina savjeta` }] : []),
    ];
    content = (
      <MeetScreen
        animal={ep.rewardAnimal}
        question={ep.rewardQuestion}
        intro={end.meet}
        gifts={gifts}
        doneLabel="Završi epizodu"
        onExit={() => toMap()}
        onDone={() =>
          setScreen({
            name: 'comic',
            title: `Kraj epizode ${ep.number}`,
            bg: Math.max(0, EPISODES.findIndex((e) => e.id === ep.id)),
            lines: end.after,
            then: { name: 'map', message: 'Nova faza staništa je otvorena — uredi je na početnom ekranu!' },
          })
        }
      />
    );
  }

  return (
    <SafeAreaProvider>
      {/* poslije uvodnog videa igra polako izroni iz crnog (animacija samo pri prvom prikazu) */}
      <View style={styles.black}>
        <Animated.View style={styles.root} entering={FadeIn.duration(900)}>
          {content}
          <RewardFlow
            reward={reward}
            onDone={() => {
              const then = reward?.then;
              setReward(null);
              then?.();
            }}
          />
          {levelUp && (screen.name === 'result' || screen.name === 'playResult') ? (
            <LevelUpOverlay up={levelUp} onDone={() => setLevelUp(null)} />
          ) : null}
          <CloudTransition ref={clouds} />
          <StatusBar style="dark" />
        </Animated.View>
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
  black: { flex: 1, backgroundColor: '#000' },
});
