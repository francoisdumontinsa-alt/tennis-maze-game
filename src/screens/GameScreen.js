import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View, Text, TouchableOpacity, Animated,
  StyleSheet, Pressable,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  SW, MAZE_COLS, MAZE_ROWS, HUD_H, NET_H, BTN_H, PAD_H,
  CS, WW, MAZE_W, MAZE_H, MAZE_X, OPP_Y, PLAYER_Y, BALL_R,
} from '../game/GameConfig';
import { generateMaze, bfsPath, cellDist } from '../game/MazeGenerator';
import { createScore, scorePoint, getPointStr, getGameStr } from '../game/TennisScore';

// ─── MazeView ────────────────────────────────────────────────────────────────
function MazeView({ maze, playerPos, oppPos, targetCell }) {
  if (!maze) return null;
  const WALL  = '#1a3d00';
  const OPEN  = '#3d8c30';
  const TARGET= '#ff9500';

  const cells = [], walls = [];

  for (let r = 0; r < MAZE_ROWS; r++) {
    for (let c = 0; c < MAZE_COLS; c++) {
      const isTarget = targetCell && targetCell.r === r && targetCell.c === c;
      cells.push(
        <View key={`c${r}${c}`} style={{
          position:'absolute', left:c*CS, top:r*CS, width:CS, height:CS,
          backgroundColor: isTarget ? TARGET : OPEN,
        }} />
      );
      if (c < MAZE_COLS - 1 && !maze[r][c].e) {
        walls.push(<View key={`ve${r}${c}`} style={{
          position:'absolute', left:(c+1)*CS - Math.ceil(WW/2), top:r*CS,
          width:WW, height:CS, backgroundColor:WALL,
        }} />);
      }
      if (r < MAZE_ROWS - 1 && !maze[r][c].s) {
        walls.push(<View key={`hs${r}${c}`} style={{
          position:'absolute', left:c*CS, top:(r+1)*CS - Math.ceil(WW/2),
          width:CS, height:WW, backgroundColor:WALL,
        }} />);
      }
    }
  }

  return (
    <View style={{ width:MAZE_W, height:MAZE_H, position:'relative', overflow:'hidden' }}>
      {cells}{walls}
      {/* Outer border */}
      <View style={{position:'absolute',top:0,left:0,right:0,height:WW,backgroundColor:WALL}} />
      <View style={{position:'absolute',bottom:0,left:0,right:0,height:WW,backgroundColor:WALL}} />
      <View style={{position:'absolute',top:0,left:0,bottom:0,width:WW,backgroundColor:WALL}} />
      <View style={{position:'absolute',top:0,right:0,bottom:0,width:WW,backgroundColor:WALL}} />
      {/* Characters */}
      {oppPos && (
        <Text style={[ch, {left:oppPos.c*CS, top:oppPos.r*CS}]}>👹</Text>
      )}
      {playerPos && (
        <Text style={[ch, {left:playerPos.c*CS, top:playerPos.r*CS}]}>🦸‍♂️</Text>
      )}
    </View>
  );
}
const ch = {
  position:'absolute', width:CS, height:CS,
  fontSize:Math.round(CS*0.6), textAlign:'center', lineHeight:CS, zIndex:10,
};

// ─── D-Pad ────────────────────────────────────────────────────────────────────
const PB = Math.min(52, Math.floor(SW * 0.13));
function DPad({ onDir }) {
  return (
    <View style={dp.root}>
      <Pressable style={dp.btn} onPressIn={()=>onDir('n')} onPressOut={()=>onDir(null)}>
        <Text style={dp.a}>▲</Text>
      </Pressable>
      <View style={dp.mid}>
        <Pressable style={dp.btn} onPressIn={()=>onDir('w')} onPressOut={()=>onDir(null)}>
          <Text style={dp.a}>◀</Text>
        </Pressable>
        <View style={[dp.btn,{backgroundColor:'#1a3d1a'}]} />
        <Pressable style={dp.btn} onPressIn={()=>onDir('e')} onPressOut={()=>onDir(null)}>
          <Text style={dp.a}>▶</Text>
        </Pressable>
      </View>
      <Pressable style={dp.btn} onPressIn={()=>onDir('s')} onPressOut={()=>onDir(null)}>
        <Text style={dp.a}>▼</Text>
      </Pressable>
    </View>
  );
}
const dp = StyleSheet.create({
  root: {alignItems:'center', justifyContent:'center', height:PAD_H},
  mid:  {flexDirection:'row'},
  btn:  {width:PB, height:PB, backgroundColor:'#2a5a2a', borderRadius:8,
         alignItems:'center', justifyContent:'center', margin:3,
         borderWidth:1, borderColor:'#3a7a3a'},
  a:    {color:'#d0f0d0', fontSize:Math.round(PB*0.42), fontWeight:'700'},
});

// ─── Shot buttons ──────────────────────────────────────────────────────────────
function ShotButtons({ onHit, enabled }) {
  return (
    <View style={{flexDirection:'row', gap:14, paddingHorizontal:20, height:BTN_H,
                  alignItems:'center', justifyContent:'center'}}>
      {[['deep','🎾 FOND'],['net','↗ FILET']].map(([type, label]) => (
        <TouchableOpacity key={type}
          style={[sb.btn, type==='deep' ? sb.deep : sb.net, {opacity: enabled ? 1 : 0.35}]}
          onPress={() => enabled && onHit(type)} activeOpacity={0.7}>
          <Text style={sb.txt}>{label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}
const sb = StyleSheet.create({
  btn:  {flex:1, paddingVertical:10, borderRadius:12, alignItems:'center',
         borderWidth:1.5, borderColor:'#4a8a3a'},
  deep: {backgroundColor:'#1e5a3a'},
  net:  {backgroundColor:'#3a5a1e'},
  txt:  {color:'#d0f0d0', fontWeight:'800', fontSize:14, letterSpacing:1},
});

// ─── Helpers ──────────────────────────────────────────────────────────────────
function cellAbs(r, c, mazeAbsY) {
  return { x: MAZE_X + c*CS + CS/2, y: mazeAbsY + r*CS + CS/2 };
}

const MID_R = Math.floor(MAZE_ROWS / 2);
const MID_C = Math.floor(MAZE_COLS / 2);

function pickLanding(type) {
  const c = Math.floor(Math.random() * MAZE_COLS);
  let r;
  if (type === 'deep') r = Math.floor(MAZE_ROWS * 0.55) + Math.floor(Math.random() * Math.floor(MAZE_ROWS * 0.45));
  else if (type === 'net') r = Math.floor(Math.random() * Math.floor(MAZE_ROWS * 0.40));
  else r = Math.floor(Math.random() * MAZE_ROWS);
  return { r: Math.min(r, MAZE_ROWS - 1), c };
}

// ─── GameScreen ───────────────────────────────────────────────────────────────
export default function GameScreen({ navigation, route }) {
  const config       = route.params?.config ?? {};
  const playerSpeed  = config.playerSpeed   ?? 180;
  const ballTravelMs = config.ballTravelMs  ?? 1400;
  const mazeDiff     = config.mazeDifficulty ?? 'medium';
  const oppDiff      = config.oppDifficulty  ?? 'medium';
  const matchType    = config.matchType ?? '1set';
  const cameraAngle  = config.cameraAngle ?? 0;

  const oppSpeedMs = oppDiff === 'easy'   ? playerSpeed * 1.7
                   : oppDiff === 'medium' ? playerSpeed * 1.05
                   :                        playerSpeed * 0.65;

  // ── Mazes ──
  const [playerMaze, setPlayerMaze] = useState(() => generateMaze(MAZE_ROWS, MAZE_COLS, mazeDiff));
  const [oppMaze,    setOppMaze]    = useState(() => generateMaze(MAZE_ROWS, MAZE_COLS, oppDiff === 'easy' ? 'easy' : mazeDiff));
  const playerMazeRef = useRef(playerMaze);
  const oppMazeRef    = useRef(oppMaze);
  playerMazeRef.current = playerMaze;
  oppMazeRef.current    = oppMaze;

  // ── Positions ──
  const initPos = { r: MAZE_ROWS - 1, c: MID_C };
  const playerPosRef = useRef({ ...initPos });
  const oppPosRef    = useRef({ ...initPos });
  const [playerPos, setPlayerPos] = useState({ ...initPos });
  const [oppPos,    setOppPos]    = useState({ ...initPos });

  // ── Score ──
  const scoreRef = useRef(createScore(matchType));
  const [score, setScore] = useState(scoreRef.current);

  // ── Phase ──
  // 'serving' | 'flying_to_opp' | 'flying_to_player' | 'await_hit' | 'point_over'
  const phaseRef = useRef('serving');
  const [phase, setPhase] = useState('serving');
  const setP = (p) => { phaseRef.current = p; setPhase(p); };

  // ── Ball animation ──
  const ballX = useRef(new Animated.Value(SW / 2)).current;
  const ballY = useRef(new Animated.Value(OPP_Y + MAZE_H / 2)).current;
  const [ballVis, setBallVis] = useState(false);
  const ballAnim = useRef(null);

  // ── Landing cell for highlight ──
  const landingRef = useRef(null);
  const [playerLanding, setPlayerLanding] = useState(null); // highlight in player's maze
  const [oppLanding,    setOppLanding]    = useState(null); // highlight in opp's maze

  // ── Hit quality ──
  const qualityRef = useRef('perfect');
  const [canHit, setCanHit] = useState(false);
  const hitTimerRef = useRef(null);

  // ── Message ──
  const [msg, setMsg] = useState('');
  const msgTimer = useRef(null);

  // ── Movement ──
  const dirRef      = useRef(null);
  const moveTimer   = useRef(null);

  // ── Opponent AI ──
  const oppPathRef  = useRef([]);
  const oppAiTimer  = useRef(null);

  // ── Helpers ──
  const showMsg = useCallback((text, ms = 1800) => {
    setMsg(text);
    clearTimeout(msgTimer.current);
    msgTimer.current = setTimeout(() => setMsg(''), ms);
  }, []);

  // ── Player movement ──
  const moveStep = useCallback((dir) => {
    const ph = phaseRef.current;
    if (ph === 'flying_to_opp' || ph === 'point_over') return;
    const { r, c } = playerPosRef.current;
    const cell = playerMazeRef.current?.[r]?.[c];
    if (!cell) return;
    let nr = r, nc = c;
    if (dir === 'n' && cell.n) nr--;
    else if (dir === 's' && cell.s) nr++;
    else if (dir === 'w' && cell.w) nc--;
    else if (dir === 'e' && cell.e) nc++;
    if (nr !== r || nc !== c) {
      playerPosRef.current = { r: nr, c: nc };
      setPlayerPos({ r: nr, c: nc });
    }
  }, []);

  const handleDir = useCallback((dir) => {
    dirRef.current = dir;
    clearInterval(moveTimer.current);
    moveTimer.current = null;
    if (!dir) return;
    moveStep(dir);
    moveTimer.current = setInterval(() => {
      if (dirRef.current) moveStep(dirRef.current);
    }, playerSpeed);
  }, [moveStep, playerSpeed]);

  // ── Opponent AI movement ──
  const startOppAI = useCallback((targetR, targetC) => {
    clearTimeout(oppAiTimer.current);
    oppAiTimer.current = null;
    const path = bfsPath(oppMazeRef.current, MAZE_ROWS, MAZE_COLS,
      oppPosRef.current.r, oppPosRef.current.c, targetR, targetC);
    oppPathRef.current = path;
    const step = () => {
      if (!oppPathRef.current.length) return;
      const next = oppPathRef.current.shift();
      oppPosRef.current = next;
      setOppPos({ ...next });
      if (oppPathRef.current.length) oppAiTimer.current = setTimeout(step, oppSpeedMs);
    };
    if (path.length) oppAiTimer.current = setTimeout(step, oppSpeedMs);
  }, [oppSpeedMs]);

  // ── Animate ball ──
  const animBall = useCallback((fx, fy, tx, ty, dur, onEnd) => {
    if (ballAnim.current) { ballAnim.current.stop(); ballAnim.current = null; }
    setBallVis(true);
    ballX.setValue(fx); ballY.setValue(fy);
    const anim = Animated.parallel([
      Animated.timing(ballX, {toValue: tx, duration: dur, useNativeDriver: false}),
      Animated.timing(ballY, {toValue: ty, duration: dur, useNativeDriver: false}),
    ]);
    ballAnim.current = anim;
    anim.start(({finished}) => { if (finished && onEnd) onEnd(); });
  }, [ballX, ballY]);

  // ── Point resolution ──
  const resolvePoint = useCallback((winner) => {
    setCanHit(false);
    clearTimeout(hitTimerRef.current);
    clearTimeout(oppAiTimer.current);
    clearInterval(moveTimer.current);
    dirRef.current = null;
    setPlayerLanding(null);
    setOppLanding(null);
    landingRef.current = null;

    const code = winner === 'player' ? 'p' : 'o';
    const { score: ns, gameWon, matchWon } = scorePoint(scoreRef.current, code);
    scoreRef.current = ns;
    setScore({ ...ns });

    if (matchWon) {
      setP('point_over');
      setTimeout(() => navigation.replace('MatchOver', {
        winner: ns.matchWinner, score: ns, config,
      }), 1200);
      return;
    }

    if (gameWon) showMsg(winner === 'player' ? '🎮 Jeu Joueur !' : '🤖 Jeu Adversaire !', 2200);
    setP('point_over');
    setTimeout(() => resetPoint(), gameWon ? 2600 : 2200);
  }, [navigation, config, showMsg]);

  // ── Reset for next point ──
  const resetPoint = useCallback(() => {
    setBallVis(false);
    oppPathRef.current = [];
    qualityRef.current = 'perfect';
    playerPosRef.current = { ...initPos };
    oppPosRef.current    = { ...initPos };
    setPlayerPos({ ...initPos });
    setOppPos({ ...initPos });
    setPlayerMaze(generateMaze(MAZE_ROWS, MAZE_COLS, mazeDiff));
    setOppMaze(generateMaze(MAZE_ROWS, MAZE_COLS, oppDiff === 'easy' ? 'easy' : mazeDiff));
    setP('serving');
  }, [mazeDiff, oppDiff]);

  // ── Ball arrives at player ──
  const onBallAtPlayer = useCallback(() => {
    setBallVis(false);
    const landing = landingRef.current;
    if (!landing || phaseRef.current === 'point_over') return;
    const dist = cellDist(playerPosRef.current.r, playerPosRef.current.c, landing.r, landing.c);

    if (dist >= 2) {
      showMsg('💨 Balle manquée !', 2000);
      setP('point_over');
      setTimeout(() => resolvePoint('opponent'), 1800);
      return;
    }
    qualityRef.current = dist === 0 ? 'perfect' : 'good';
    setCanHit(true);
    setP('await_hit');
    showMsg(dist === 0 ? '✨ Frappe parfaite !' : '👍 Frappe possible (1 case)', 1500);
    // Auto-hit after 2s
    hitTimerRef.current = setTimeout(() => {
      if (phaseRef.current === 'await_hit') doPlayerHit('deep');
    }, 2000);
  }, [showMsg, resolvePoint]);

  // ── Ball arrives at opponent ──
  const onBallAtOpp = useCallback(() => {
    setBallVis(false);
    const landing = landingRef.current;
    if (!landing || phaseRef.current === 'point_over') return;
    const dist = cellDist(oppPosRef.current.r, oppPosRef.current.c, landing.r, landing.c);

    if (dist >= 2) {
      showMsg("💨 L'adversaire rate !", 2000);
      setP('point_over');
      setTimeout(() => resolvePoint('player'), 1800);
      return;
    }
    // Fault check
    const quality = dist === 0 ? 'perfect' : 'good';
    if (quality === 'good' && Math.random() < 0.22) {
      showMsg("🚫 Faute adversaire !", 2000);
      setP('point_over');
      setTimeout(() => resolvePoint('player'), 1800);
      return;
    }
    // Opponent returns
    const shotType = Math.random() < 0.5 ? 'deep' : 'net';
    setTimeout(() => sendToPlayer(shotType), 350);
  }, [showMsg, resolvePoint]);

  // ── Send ball to opponent's maze ──
  const sendToOpp = useCallback((shotType) => {
    const landing = pickLanding(shotType);
    landingRef.current = landing;
    setOppLanding({ ...landing });
    setPlayerLanding(null);
    setP('flying_to_opp');
    const from = cellAbs(playerPosRef.current.r, playerPosRef.current.c, PLAYER_Y);
    const to   = cellAbs(landing.r, landing.c, OPP_Y);
    startOppAI(landing.r, landing.c);
    animBall(from.x, from.y, to.x, to.y, ballTravelMs, onBallAtOpp);
  }, [startOppAI, animBall, ballTravelMs, onBallAtOpp]);

  // ── Send ball to player's maze ──
  const sendToPlayer = useCallback((shotType) => {
    const landing = pickLanding(shotType);
    landingRef.current = landing;
    setPlayerLanding({ ...landing });
    setOppLanding(null);
    setP('flying_to_player');
    const from = cellAbs(oppPosRef.current.r, oppPosRef.current.c, OPP_Y);
    const to   = cellAbs(landing.r, landing.c, PLAYER_Y);
    animBall(from.x, from.y, to.x, to.y, ballTravelMs, onBallAtPlayer);
  }, [animBall, ballTravelMs, onBallAtPlayer]);

  // ── Player hit ──
  const doPlayerHit = useCallback((shotType) => {
    clearTimeout(hitTimerRef.current);
    setCanHit(false);
    const q = qualityRef.current;
    if (q === 'good' && shotType === 'net'  && Math.random() < 0.28) {
      showMsg('🚫 Faute au filet !', 2000);
      setP('point_over');
      setTimeout(() => resolvePoint('opponent'), 1800);
      return;
    }
    if (q === 'good' && shotType === 'deep' && Math.random() < 0.10) {
      showMsg('🚫 Balle hors jeu !', 2000);
      setP('point_over');
      setTimeout(() => resolvePoint('opponent'), 1800);
      return;
    }
    sendToOpp(shotType);
  }, [sendToOpp, showMsg, resolvePoint]);

  // ── Serve (player) ──
  const serve = useCallback((shotType) => {
    if (phaseRef.current !== 'serving') return;
    qualityRef.current = 'perfect';
    sendToOpp(shotType);
  }, [sendToOpp]);

  // ── Button press ──
  const handleBtn = useCallback((shotType) => {
    const ph = phaseRef.current;
    const server = scoreRef.current.server;
    if (ph === 'serving' && server === 'player') serve(shotType);
    else if (ph === 'await_hit') doPlayerHit(shotType);
  }, [serve, doPlayerHit]);

  // ── Auto opponent serve ──
  useEffect(() => {
    if (phase === 'serving' && scoreRef.current.server === 'opponent') {
      const t = setTimeout(() => {
        if (phaseRef.current === 'serving') {
          const type = Math.random() < 0.5 ? 'deep' : 'net';
          sendToPlayer(type);
        }
      }, 1300);
      return () => clearTimeout(t);
    }
  }, [phase, sendToPlayer]);

  // ── Cleanup ──
  useEffect(() => () => {
    clearInterval(moveTimer.current);
    clearTimeout(oppAiTimer.current);
    clearTimeout(hitTimerRef.current);
    clearTimeout(msgTimer.current);
    if (ballAnim.current) ballAnim.current.stop();
  }, []);

  // ── Button enabled state ──
  const isPlayerServing = phase === 'serving' && score.server === 'player';
  const btnEnabled = isPlayerServing || phase === 'await_hit';

  // ── HUD strings ──
  const pointStr = getPointStr(score.pPts, score.oPts);
  const gamesStr = getGameStr(score.pGames, score.oGames);

  // ── Perspective ──
  const perspStyle = cameraAngle > 0
    ? { transform: [{perspective: 600}, {rotateX: `${cameraAngle}deg`}], transformOrigin:'center top' }
    : {};

  return (
    <SafeAreaView style={gs.root}>
      {/* HUD */}
      <View style={gs.hud}>
        <TouchableOpacity style={gs.back} onPress={() => navigation.navigate('Home')}>
          <Text style={gs.backT}>✕</Text>
        </TouchableOpacity>
        <View style={gs.hudCenter}>
          <Text style={gs.pts}>{pointStr}</Text>
          <Text style={gs.games}>Jeux : {gamesStr}</Text>
        </View>
        <View style={{width:40}} />
      </View>

      {/* Court */}
      <View style={[gs.court, perspStyle]}>
        {/* Opponent's maze */}
        <View style={{height: MAZE_H, alignItems:'center'}}>
          <MazeView maze={oppMaze} playerPos={null} oppPos={oppPos}
            targetCell={oppLanding} />
        </View>

        {/* Net */}
        <View style={gs.net}>
          <View style={gs.netLine}/>
          <Text style={gs.netTxt}>FILET</Text>
          <View style={gs.netLine}/>
        </View>

        {/* Player's maze */}
        <View style={{height: MAZE_H, alignItems:'center'}}>
          <MazeView maze={playerMaze} playerPos={playerPos} oppPos={null}
            targetCell={playerLanding} />
        </View>
      </View>

      {/* Flying ball */}
      {ballVis && (
        <Animated.View style={[gs.ball, {
          left: Animated.subtract(ballX, BALL_R),
          top:  Animated.subtract(ballY, BALL_R),
          position:'absolute',
        }]} />
      )}

      {/* Message */}
      {!!msg && (
        <View style={gs.msgWrap} pointerEvents="none">
          <Text style={gs.msgT}>{msg}</Text>
        </View>
      )}

      {/* Serve hint */}
      {phase === 'serving' && (
        <View style={gs.hintWrap} pointerEvents="none">
          <Text style={gs.hintT}>
            {score.server === 'player'
              ? '🎾 Ton service — choisis FOND ou FILET'
              : '⏳ Service adversaire…'}
          </Text>
        </View>
      )}

      {/* Controls */}
      <View style={gs.controls}>
        <ShotButtons onHit={handleBtn} enabled={btnEnabled} />
        <DPad onDir={handleDir} />
      </View>
    </SafeAreaView>
  );
}

const gs = StyleSheet.create({
  root:    {flex:1, backgroundColor:'#0a1e0a'},
  hud:     {height:HUD_H, flexDirection:'row', alignItems:'center',
            backgroundColor:'#0d2b0d', borderBottomWidth:1, borderBottomColor:'#2a5a2a',
            paddingHorizontal:12},
  hudCenter:{flex:1, alignItems:'center'},
  pts:     {color:'#f0e84a', fontSize:16, fontWeight:'800'},
  games:   {color:'#aad4aa', fontSize:11, marginTop:2},
  back:    {width:40, padding:6},
  backT:   {color:'#666', fontSize:18},

  court:   {width: SW},

  net:     {height:NET_H, flexDirection:'row', alignItems:'center',
            paddingHorizontal:MAZE_X, backgroundColor:'#0a1e0a'},
  netLine: {flex:1, height:3, backgroundColor:'#d4aa30', borderRadius:2},
  netTxt:  {color:'#d4aa30', fontSize:11, fontWeight:'700', marginHorizontal:8},

  ball:    {width:BALL_R*2, height:BALL_R*2, borderRadius:BALL_R,
            backgroundColor:'#f0e84a', borderWidth:2, borderColor:'#b88000'},

  msgWrap: {position:'absolute', left:0, right:0, top: HUD_H + MAZE_H + NET_H + 8,
            alignItems:'center', zIndex:50},
  msgT:    {color:'#fff', fontSize:15, fontWeight:'800',
            backgroundColor:'rgba(0,0,0,0.75)', paddingHorizontal:16, paddingVertical:8,
            borderRadius:20, overflow:'hidden'},

  hintWrap:{position:'absolute', left:0, right:0, top: HUD_H + MAZE_H * 0.35,
            alignItems:'center', zIndex:40},
  hintT:   {color:'#f0e84a', fontSize:13, fontWeight:'700',
            backgroundColor:'rgba(0,0,0,0.68)', paddingHorizontal:14, paddingVertical:7,
            borderRadius:16, overflow:'hidden'},

  controls:{flex:1, backgroundColor:'#0d2b0d', borderTopWidth:1, borderTopColor:'#2a5a2a'},
});
