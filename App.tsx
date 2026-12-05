import React, { useEffect, useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { View, StyleSheet } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts, Fredoka_500Medium, Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import { Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black } from '@expo-google-fonts/nunito';
import { colors } from './src/theme';
import { HomeScreen } from './src/screens/HomeScreen';
import { SplashScreen, SPLASH_MS } from './src/screens/SplashScreen';
import { AdventureScreen } from './src/screens/AdventureScreen';
import { BattleScreen } from './src/screens/BattleScreen';
import { QuizScreen } from './src/screens/QuizScreen';
import { TrickScreen } from './src/screens/TrickScreen';
import { MeetScreen } from './src/screens/MeetScreen';
import { BossScreen } from './src/screens/BossScreen';
import { ComicScreen } from './src/screens/ComicScreen';
import { ResultScreen } from './src/screens/ResultScreen';
import { AlbumScreen } from './src/screens/AlbumScreen';
import { HabitatScreen } from './src/screens/HabitatScreen';
import { PlayroomScreen, MemoryGame, NameGame, SortGame, PLAY_QUIZ, PLAY_GAMES } from './src/screens/PlayroomScreen';
import type { PlayGame } from './src/engine/playroom';
import { useGame, type LevelUp } from './src/state/game';
import { type EpisodeDef, type LevelDef } from './src/engine/levels';
import { LEVEL_INTRO, EP_END, BOSS_LINES, REACT, withName, type Line } from './src/game/script';
import { CARDS, duelPool } from './src/game/display';

type Result = { level: LevelDef; won: boolean; stars: 0 | 1 | 2 | 3; xp: number; shells: number; newCards: number; title: string; line: string };

type Screen =
  | { name: 'home' }
  | { name: 'album' }
  | { name: 'habitat' }
  | { name: 'map'; message?: string }
  | { name: 'level'; level: LevelDef; key: number }
  | { name: 'result'; result: Result }
  | { name: 'comic'; title: string; lines: Line[]; then: Screen }
  | { name: 'chest'; ep: EpisodeDef; shells: number; gift: number }
  | { name: 'playroom' }
  | { name: 'play'; game: PlayGame; key: number }
  | { name: 'playResult'; game: PlayGame; stars: 0 | 1 | 2 | 3; shells: number; xp: number; line: string };

function levelUpText(up: LevelUp) {
  if (!up) return '';
  return ` 🎉 Novi nivo ${up.level}! +${up.shells} 🐚${up.pearls ? ` i ${up.pearls} ⚪` : ''}, ribice su pune.`;
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Fredoka_500Medium, Fredoka_600SemiBold, Fredoka_700Bold,
    Nunito_600SemiBold, Nunito_700Bold, Nunito_800ExtraBold, Nunito_900Black,
  });
  const [screen, setScreen] = useState<Screen>({ name: 'home' });
  const game = useGame();
  const [hydrated, setHydrated] = useState(() => useGame.persist.hasHydrated());
  const [minTimeDone, setMinTimeDone] = useState(false);
  useEffect(() => {
    if (hydrated) return;
    return useGame.persist.onFinishHydration(() => setHydrated(true));
  }, [hydrated]);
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

  const play = (level: LevelDef) => {
    if (!game.startLevel(level.fish)) {
      setScreen({ name: 'map', message: 'Nema više ribica! Ribice se same vraćaju — jedna na 30 minuta.' });
      return;
    }
    setScreen({ name: 'level', level, key: Date.now() });
  };

  const toMap = (message?: string) => setScreen({ name: 'map', message });

  const owned = Object.entries(game.cards)
    .filter(([, c]) => c.status === 'imam')
    .map(([id]) => id);

  const finish = (level: LevelDef, stars: 0 | 1 | 2 | 3, won: boolean, title: string, line: string, newCards = 0) => {
    const reward = game.finishLevel(level.id, stars, true);
    setScreen({
      name: 'result',
      result: { level, won, stars, newCards, xp: reward.xp, shells: reward.shells, title, line: line + levelUpText(reward.levelUp) },
    });
  };

  let content: React.ReactNode = null;
  if (screen.name === 'home') {
    content = (
      <HomeScreen
        onAdventure={() => toMap()}
        onAlbum={() => setScreen({ name: 'album' })}
        onHabitat={() => setScreen({ name: 'habitat' })}
        onPlayroom={() => setScreen({ name: 'playroom' })}
      />
    );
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
        ? `Nagradna igra: +${r.shells} 🐚 i +${r.xp} ⭐.${levelUpText(r.levelUp)}`
        : stars
          ? 'Za danas su nagradne igre potrošene — ali svaka igra i dalje uči!'
          : 'Hajde još jednom, ide ti sve bolje!';
      setScreen({ name: 'playResult', game: g, stars, shells: r.shells, xp: r.xp, line });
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
        title={`${info.icon} ${info.name}`}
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
        onBack={() => setScreen({ name: 'home' })}
        onPlay={play}
        onChest={(ep) => {
          const r = game.openEpisodeChest(ep.id, ep.rewardAnimal, ep.habitatGift, ep.pipHints);
          if (r) setScreen({ name: 'chest', ep, shells: r.shells, gift: r.gift });
        }}
        onBossChest={() => {
          const r = game.openBossChest();
          if (!r) return;
          const names = r.cards.map((id) => CARDS[id].ime.bs).join(', ');
          toMap(`Zlatna škrinja: ${names}${r.newCard ? ` (nova: ${CARDS[r.newCard].ime.bs}!)` : ''} · +${r.shells} 🐚 · +${r.pearls} ⚪`);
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
            setScreen({
              name: 'comic',
              title: 'Brana je pala!',
              lines: BOSS_LINES.win,
              then: {
                name: 'result',
                result: {
                  level, won: true, stars, newCards: 0, xp: reward.xp, shells: reward.shells,
                  title: 'Balkan je spašen!',
                  line: `Brana-matik 3000 je srušen. Otvori zlatnu škrinju na mapi!${levelUpText(reward.levelUp)}`,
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
    content = <ComicScreen title={screen.title} lines={screen.lines} doneLabel="Dalje" onDone={() => setScreen(next)} />;
  } else if (screen.name === 'chest') {
    const { ep, shells, gift } = screen;
    const end = EP_END[ep.id];
    const extra = [
      `Srebrna škrinja: +${shells} 🐚`,
      gift ? `Katin poklon za stanište: +${gift} 🐚` : '',
      ep.pipHints ? `+${ep.pipHints} Pipova savjeta` : '',
    ].filter(Boolean);
    content = (
      <MeetScreen
        animal={ep.rewardAnimal}
        question={ep.rewardQuestion}
        intro={{ who: end.meet.who, text: `${end.meet.text} (${extra.join(' · ')})` }}
        doneLabel="Završi epizodu"
        onExit={() => toMap()}
        onDone={() =>
          setScreen({
            name: 'comic',
            title: `Kraj epizode ${ep.number}`,
            lines: end.after,
            then: { name: 'map', message: 'Nova faza staništa je otvorena — uredi je na početnom ekranu!' },
          })
        }
      />
    );
  }

  return (
    <SafeAreaProvider>
      <View style={styles.root}>
        {content}
        <StatusBar style="dark" />
      </View>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.paper },
});
