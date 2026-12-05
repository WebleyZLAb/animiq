// Iskače pri prvom ulasku: igrač upiše ime (Vaske ga onda zove po imenu u pričama).
// Nalog se ne traži ovdje — povezuje se po želji u Podešavanjima.

import React, { useState } from 'react';
import { View, StyleSheet, KeyboardAvoidingView, Platform } from 'react-native';
import { Text } from './AppText';
import { PlankCard, PlankButton, ParchmentInput, PLANK } from './Plank';
import { Lik } from './Lik';
import { fonts, colors } from '../theme';
import { useGame } from '../state/game';

export function NameModal() {
  const setNickname = useGame((s) => s.setNickname);
  const [name, setName] = useState('');
  const ok = name.trim().length >= 2;
  const save = () => ok && setNickname(name);

  return (
    <View style={styles.dim}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.center}>
        <View style={styles.vaske} pointerEvents="none">
          <Lik who="vaske" pose="vaske-sretan" size={120} />
        </View>
        <PlankCard style={styles.card} innerStyle={styles.inner}>
          <Text style={styles.title}>Kako se zoveš?</Text>
          <Text style={styles.sub}>Vaske želi da zna s kim kreće u avanturu!</Text>
          <ParchmentInput
            value={name}
            onChangeText={setName}
            placeholder="Tvoje ime"
            maxLength={16}
            autoFocus
            autoCapitalize="words"
            autoCorrect={false}
            returnKeyType="done"
            onSubmitEditing={save}
          />
          <PlankButton label="KRENI!" fill="parchment" labelColor={colors.plaque} onPress={save} disabled={!ok} />
        </PlankCard>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  dim: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(20,10,0,0.55)', zIndex: 50 },
  center: { flex: 1, justifyContent: 'center', padding: 22 },
  vaske: { alignItems: 'center', marginBottom: -26, zIndex: 2 },
  card: { width: '100%', maxWidth: 420, alignSelf: 'center' },
  inner: { padding: 16, paddingTop: 22, gap: 12 },
  title: { fontFamily: fonts.displayBold, fontSize: 26, color: PLANK.edge, textAlign: 'center' },
  sub: { fontFamily: fonts.bodyBlack, fontSize: 14, color: '#7A5A3A', textAlign: 'center', marginTop: -6 },
});
