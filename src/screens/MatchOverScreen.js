import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function MatchOverScreen({ navigation, route }) {
  const { winner, score, config } = route.params;
  const isPlayer = winner === 'player';

  return (
    <SafeAreaView style={s.root}>
      <Text style={s.emoji}>{isPlayer ? '🏆' : '😢'}</Text>
      <Text style={s.title}>{isPlayer ? 'Victoire !' : 'Défaite...'}</Text>
      <Text style={s.result}>
        {isPlayer ? 'Tu as gagné le match !' : "L'adversaire a gagné le match."}
      </Text>

      <View style={s.scoreBox}>
        <Text style={s.scoreLabel}>Score des jeux</Text>
        <Text style={s.scoreVal}>{score.pGames} - {score.oGames}</Text>
      </View>

      <TouchableOpacity style={s.btnPlay}
        onPress={() => navigation.replace('Game', { config })}>
        <Text style={s.btnPlayTxt}>▶  Rejouer</Text>
      </TouchableOpacity>

      <TouchableOpacity style={s.btnHome}
        onPress={() => navigation.navigate('Home')}>
        <Text style={s.btnHomeTxt}>🏠  Accueil</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root:      { flex:1, backgroundColor:'#0d2b0d', alignItems:'center', justifyContent:'center', padding:32 },
  emoji:     { fontSize:72, marginBottom:12 },
  title:     { fontSize:36, fontWeight:'900', color:'#f0e84a', marginBottom:8 },
  result:    { fontSize:16, color:'#aad4aa', textAlign:'center', marginBottom:32 },
  scoreBox:  { backgroundColor:'#1e4a1e', padding:20, borderRadius:16, alignItems:'center', marginBottom:36,
               minWidth:160 },
  scoreLabel: { color:'#aad4aa', fontSize:13, marginBottom:6 },
  scoreVal:   { color:'#f0e84a', fontSize:32, fontWeight:'900' },
  btnPlay:   { backgroundColor:'#f0e84a', paddingVertical:16, paddingHorizontal:56, borderRadius:14, marginBottom:14 },
  btnPlayTxt:{ color:'#0d2b0d', fontSize:18, fontWeight:'900', letterSpacing:1 },
  btnHome:   { paddingVertical:12, paddingHorizontal:32 },
  btnHomeTxt:{ color:'#aad4aa', fontSize:15 },
});
