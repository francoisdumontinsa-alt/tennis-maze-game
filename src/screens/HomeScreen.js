import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DEFAULT_CONFIG, MATCH_TYPE_LABELS } from '../game/GameConfig';

export default function HomeScreen({ navigation, route }) {
  const [config, setConfig] = useState({ ...DEFAULT_CONFIG });

  // Receive updated config from AdminScreen
  useEffect(() => {
    if (route.params?.updatedConfig) {
      setConfig(route.params.updatedConfig);
      navigation.setParams({ updatedConfig: undefined });
    }
  }, [route.params?.updatedConfig]);

  const matchTypes = ['1game', '3games', '1set'];
  const diffs = ['easy', 'medium', 'hard'];
  const diffLabel = { easy:'Facile', medium:'Moyen', hard:'Difficile' };

  const chip = (key, options, value, labelFn) => (
    <View style={s.row}>
      {options.map(o => (
        <TouchableOpacity key={o} style={[s.chip, config[key] === o && s.chipOn]}
          onPress={() => setConfig(c => ({ ...c, [key]: o }))}>
          <Text style={[s.chipT, config[key] === o && s.chipOnT]}>{labelFn(o)}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={s.root}>
      <Text style={s.title}>🎾 Tennis Maze</Text>
      <Text style={s.sub}>Navigue dans le labyrinthe pour renvoyer la balle !</Text>

      <View style={s.card}>
        <Text style={s.label}>Format de match</Text>
        {chip('matchType', matchTypes, config.matchType, t => MATCH_TYPE_LABELS[t])}
      </View>

      <View style={s.card}>
        <Text style={s.label}>Difficulté labyrinthe</Text>
        {chip('mazeDifficulty', diffs, config.mazeDifficulty, d => diffLabel[d])}
      </View>

      <View style={s.card}>
        <Text style={s.label}>Difficulté adversaire</Text>
        {chip('oppDifficulty', diffs, config.oppDifficulty, d => diffLabel[d])}
      </View>

      <TouchableOpacity style={s.btnAdmin}
        onPress={() => navigation.navigate('Admin', { config })}>
        <Text style={s.btnAdminT}>⚙️  Paramètres avancés</Text>
      </TouchableOpacity>

      <TouchableOpacity style={s.btnStart}
        onPress={() => navigation.navigate('Game', { config })}>
        <Text style={s.btnStartT}>▶  JOUER</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root:   {flex:1, backgroundColor:'#0d2b0d', alignItems:'center', justifyContent:'center', padding:22},
  title:  {fontSize:36, fontWeight:'900', color:'#f0e84a', marginBottom:6},
  sub:    {fontSize:13, color:'#aad4aa', textAlign:'center', marginBottom:22},
  card:   {width:'100%', backgroundColor:'#1e4a1e', borderRadius:14, padding:14, marginBottom:12},
  label:  {color:'#d0f0d0', fontSize:12, fontWeight:'700', marginBottom:8, textTransform:'uppercase'},
  row:    {flexDirection:'row', gap:8},
  chip:   {flex:1, paddingVertical:9, borderRadius:8, backgroundColor:'#0d2b0d',
           alignItems:'center', borderWidth:1, borderColor:'#3a7a3a'},
  chipOn: {backgroundColor:'#4caf50', borderColor:'#4caf50'},
  chipT:  {color:'#aad4aa', fontWeight:'600', fontSize:12},
  chipOnT:{color:'#fff'},
  btnAdmin:{marginTop:8, paddingVertical:12, paddingHorizontal:24, borderRadius:12,
            borderWidth:1, borderColor:'#444', marginBottom:14},
  btnAdminT:{color:'#888', fontSize:13},
  btnStart:{backgroundColor:'#f0e84a', paddingVertical:18, paddingHorizontal:64,
            borderRadius:16},
  btnStartT:{color:'#0d2b0d', fontSize:22, fontWeight:'900', letterSpacing:2},
});
