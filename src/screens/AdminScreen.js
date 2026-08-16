import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { DEFAULT_CONFIG } from '../game/GameConfig';

function SliderRow({ label, value, min, max, step, format, onChange }) {
  const steps = Math.round((max - min) / step);
  const idx   = Math.round((value - min) / step);

  const dec = () => onChange(Math.max(min, value - step));
  const inc = () => onChange(Math.min(max, value + step));

  const pct = steps === 0 ? 0 : (idx / steps) * 100;

  return (
    <View style={s.sliderRow}>
      <View style={s.sliderHeader}>
        <Text style={s.sliderLabel}>{label}</Text>
        <Text style={s.sliderVal}>{format ? format(value) : value}</Text>
      </View>
      <View style={s.sliderTrack}>
        <View style={[s.sliderFill, { width: `${pct}%` }]} />
      </View>
      <View style={s.sliderBtns}>
        <TouchableOpacity style={s.adjBtn} onPress={dec}><Text style={s.adjTxt}>−</Text></TouchableOpacity>
        <TouchableOpacity style={s.adjBtn} onPress={inc}><Text style={s.adjTxt}>+</Text></TouchableOpacity>
      </View>
    </View>
  );
}

function ChipRow({ label, options, value, onChange }) {
  return (
    <View style={s.chipSection}>
      <Text style={s.sliderLabel}>{label}</Text>
      <View style={s.row}>
        {options.map(([val, lbl]) => (
          <TouchableOpacity key={val}
            style={[s.chip, value === val && s.chipActive]}
            onPress={() => onChange(val)}>
            <Text style={[s.chipTxt, value === val && s.chipActiveTxt]}>{lbl}</Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

export default function AdminScreen({ navigation, route }) {
  const initial = route.params?.config ?? DEFAULT_CONFIG;
  const [cfg, setCfg] = useState({ ...initial });

  const set = (key) => (val) => setCfg(c => ({ ...c, [key]: val }));

  const save = () => {
    // Pass config back to Home via navigate
    navigation.navigate('Home', { updatedConfig: cfg });
  };

  return (
    <SafeAreaView style={s.root}>
      <View style={s.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={s.backBtn}>
          <Text style={s.backTxt}>← Retour</Text>
        </TouchableOpacity>
        <Text style={s.title}>⚙️  Paramètres</Text>
        <TouchableOpacity onPress={save} style={s.saveBtn}>
          <Text style={s.saveTxt}>Sauver ✓</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={s.scroll} contentContainerStyle={s.scrollContent}>

        <Text style={s.section}>Vitesses</Text>
        <SliderRow label="Vitesse du joueur (ms/case)"
          value={cfg.playerSpeed} min={80} max={400} step={20}
          format={v => `${v} ms`} onChange={set('playerSpeed')} />
        <SliderRow label="Vitesse de la balle (ms traversée)"
          value={cfg.ballTravelMs} min={600} max={3000} step={100}
          format={v => `${v} ms`} onChange={set('ballTravelMs')} />

        <Text style={s.section}>Vue caméra</Text>
        <SliderRow label="Angle caméra (°)"
          value={cfg.cameraAngle} min={0} max={45} step={5}
          format={v => `${v}°`} onChange={set('cameraAngle')} />

        <Text style={s.section}>Labyrinthe</Text>
        <ChipRow label="Difficulté labyrinthe joueur"
          options={[['easy','Facile'],['medium','Moyen'],['hard','Difficile']]}
          value={cfg.mazeDifficulty} onChange={set('mazeDifficulty')} />
        <ChipRow label="Difficulté adversaire"
          options={[['easy','Facile'],['medium','Moyen'],['hard','Difficile']]}
          value={cfg.oppDifficulty} onChange={set('oppDifficulty')} />

        <Text style={s.section}>Format de match</Text>
        <ChipRow label="Mode"
          options={[['1game','1 Jeu'],['3games','3 Jeux'],['1set','1 Set']]}
          value={cfg.matchType} onChange={set('matchType')} />

        <TouchableOpacity style={s.resetBtn}
          onPress={() => setCfg({ ...DEFAULT_CONFIG })}>
          <Text style={s.resetTxt}>↺  Réinitialiser</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  root:   { flex:1, backgroundColor:'#0d2b0d' },
  header: { flexDirection:'row', alignItems:'center', justifyContent:'space-between',
            padding:14, borderBottomWidth:1, borderBottomColor:'#2a5a2a' },
  title:  { color:'#f0e84a', fontSize:18, fontWeight:'800' },
  backBtn: { padding:6 },
  backTxt: { color:'#aad4aa', fontSize:14 },
  saveBtn: { backgroundColor:'#4caf50', paddingVertical:6, paddingHorizontal:12, borderRadius:8 },
  saveTxt: { color:'#fff', fontWeight:'700', fontSize:14 },
  scroll:  { flex:1 },
  scrollContent: { padding:18, paddingBottom:40 },
  section: { color:'#f0e84a', fontSize:14, fontWeight:'800', marginTop:20, marginBottom:8,
             textTransform:'uppercase', letterSpacing:1 },

  sliderRow:    { marginBottom:16 },
  sliderHeader: { flexDirection:'row', justifyContent:'space-between', marginBottom:6 },
  sliderLabel:  { color:'#d0f0d0', fontSize:13 },
  sliderVal:    { color:'#f0e84a', fontSize:13, fontWeight:'700' },
  sliderTrack:  { height:6, backgroundColor:'#1e4a1e', borderRadius:3, marginBottom:6 },
  sliderFill:   { height:6, backgroundColor:'#4caf50', borderRadius:3 },
  sliderBtns:   { flexDirection:'row', gap:10 },
  adjBtn: { flex:1, paddingVertical:8, backgroundColor:'#1e4a1e', borderRadius:8, alignItems:'center',
            borderWidth:1, borderColor:'#3a7a3a' },
  adjTxt: { color:'#f0e84a', fontSize:18, fontWeight:'700', lineHeight:22 },

  chipSection: { marginBottom:14 },
  row:  { flexDirection:'row', gap:8, marginTop:6 },
  chip: { flex:1, paddingVertical:9, borderRadius:8, backgroundColor:'#1e4a1e',
          alignItems:'center', borderWidth:1, borderColor:'#3a7a3a' },
  chipActive:    { backgroundColor:'#4caf50', borderColor:'#4caf50' },
  chipTxt:       { color:'#aad4aa', fontSize:12, fontWeight:'600' },
  chipActiveTxt: { color:'#fff' },

  resetBtn: { marginTop:30, padding:14, borderRadius:10, borderWidth:1, borderColor:'#555', alignItems:'center' },
  resetTxt: { color:'#aaa', fontSize:14 },
});
