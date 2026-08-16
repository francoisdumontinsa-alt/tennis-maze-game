import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  View, Text, TouchableOpacity, Animated,
  StyleSheet, Pressable, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  SW, MAZE_COLS, MAZE_ROWS, HUD_H, NET_H, BTN_H, PAD_H,
  CS, WW, CORRIDOR, MAZE_W, MAZE_H, MAZE_X, OPP_Y, PLAYER_Y, BALL_R,
} from '../game/GameConfig';
import { generateMaze, bfsPath, cellDist } from '../game/MazeGenerator';
import { createScore, scorePoint, getPointStr, getGameStr } from '../game/TennisScore';

// ─── Canvas textures (identiques à Maze Runner) ───────────────────────────────
function buildTextures() {
  if (Platform.OS !== 'web' || typeof document === 'undefined') return null;

  // Pierre — même algo que Maze Runner
  function stoneCanvas(brightness) {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const ctx = c.getContext('2d');
    for (let row = 0; row < 4; row++) {
      for (let col = -1; col < 3; col++) {
        const x = col * 32 + (row % 2) * 16;
        const y = row * 16;
        const seed = ((row * 3 + col * 7 + 13) % 11) / 11;
        const base = Math.round((72 + seed * 28) * brightness);
        const hi   = Math.min(255, base + 60);
        const lo   = Math.max(0,   base - 38);
        const gr = ctx.createLinearGradient(x, y, x + 32, y + 16);
        gr.addColorStop(0,    `rgb(${hi},${hi},${hi})`);
        gr.addColorStop(0.45, `rgb(${base},${base},${base})`);
        gr.addColorStop(1,    `rgb(${lo},${lo},${lo})`);
        ctx.fillStyle = gr;
        ctx.fillRect(x + 1, y + 1, 30, 14);
        ctx.fillStyle = `rgba(255,255,255,${brightness > 1 ? 0.13 : 0.06})`;
        ctx.fillRect(x + 2, y + 2, 11, 2);
      }
    }
    ctx.fillStyle = '#1e1e1e';
    for (let y = 0; y <= 64; y += 16) ctx.fillRect(0, y, 64, 2);
    for (let row = 0; row < 4; row++) {
      const ox = (row % 2) * 16;
      for (let x = ox; x < 96; x += 32) ctx.fillRect(x, row * 16, 2, 16);
    }
    return c.toDataURL();
  }

  // Herbe — même algo que Maze Runner
  function grassCanvas() {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#4a9a40'; ctx.fillRect(0, 0, 32, 32);
    [[5,7,4,'#5caa4e'],[19,5,3,'#3a8830'],[3,21,4,'#62b052'],[23,19,3,'#428a30'],
     [13,13,5,'#52a244'],[27,27,3,'#388028'],[9,27,3,'#50a040']].forEach(([x,y,r,col]) => {
      ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    });
    ctx.strokeStyle = '#267018'; ctx.lineWidth = 0.9;
    [[4,31,6,24],[10,30,9,23],[17,31,18,24],[23,30,22,23],[29,31,30,24],
     [2,18,4,12],[12,20,11,13],[21,19,23,12],[30,18,28,11]].forEach(([x1,y1,x2,y2]) => {
      ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    });
    return c.toDataURL();
  }

  return { stone: stoneCanvas(1.15), grass: grassCanvas() };
}

// Textures chargées une seule fois (module-level)
let _textures = null;

// ─── MazeView — grille visuelle style Maze Runner ─────────────────────────────
const WALL_COLOR  = '#1a0e06';
const GRASS_COLOR = '#4a9a40';
const TARGET_COLOR = '#ff9500';
const TARGET_PULSE = '#ffcc00';

function MazeView({ maze, playerPos, oppPos, targetCell, textures }) {
  if (!maze) return null;

  const elements = [];
  const bsS = `${Math.round(WW * 5)}px ${Math.round(WW * 5)}px`;
  const bsG = '32px 32px';

  for (let vr = 0; vr < 2 * MAZE_ROWS + 1; vr++) {
    const isWallRow = vr % 2 === 0;
    const h = isWallRow ? WW : CORRIDOR;
    const r = Math.floor(vr / 2);
    const y = r * CS + (isWallRow ? 0 : WW);

    for (let vc = 0; vc < 2 * MAZE_COLS + 1; vc++) {
      const isWallCol = vc % 2 === 0;
      const w = isWallCol ? WW : CORRIDOR;
      const c = Math.floor(vc / 2);
      const x = c * CS + (isWallCol ? 0 : WW);

      let isOpen = false;
      if (!isWallRow && !isWallCol) {
        isOpen = true; // corridor cell always open
      } else if (isWallRow && !isWallCol && r > 0 && r <= MAZE_ROWS) {
        // Horizontal passage between rows r-1 and r, column c
        isOpen = !!(maze[r - 1]?.[c]?.s);
      } else if (!isWallRow && isWallCol && c > 0 && c <= MAZE_COLS) {
        // Vertical passage between cols c-1 and c, row r
        isOpen = !!(maze[r]?.[c - 1]?.e);
      }

      const isTgt = !isWallRow && !isWallCol &&
        targetCell && targetCell.r === r && targetCell.c === c;

      let style;
      if (isTgt) {
        style = { backgroundColor: TARGET_COLOR };
      } else if (isOpen) {
        style = textures?.grass
          ? { backgroundImage: `url("${textures.grass}")`, backgroundSize: bsG, backgroundRepeat: 'repeat' }
          : { backgroundColor: GRASS_COLOR };
      } else {
        style = textures?.stone
          ? { backgroundImage: `url("${textures.stone}")`, backgroundSize: bsS, backgroundRepeat: 'repeat' }
          : { backgroundColor: WALL_COLOR };
      }

      elements.push(
        <View key={`${vr}-${vc}`} style={[{
          position: 'absolute', left: x, top: y, width: w, height: h,
        }, style]} />
      );
    }
  }

  const charStyle = (pos) => ({
    position: 'absolute',
    left: pos.c * CS + WW,
    top:  pos.r * CS + WW,
    width: CORRIDOR, height: CORRIDOR,
    fontSize: Math.round(CORRIDOR * 0.78),
    textAlign: 'center', lineHeight: CORRIDOR,
    zIndex: 10,
  });

  return (
    <View style={{ width: MAZE_W, height: MAZE_H, position: 'relative', overflow: 'hidden' }}>
      {elements}
      {oppPos    && <Text style={charStyle(oppPos)}>👹</Text>}
      {playerPos && <Text style={charStyle(playerPos)}>🦸‍♂️</Text>}
    </View>
  );
}

// ─── D-Pad ────────────────────────────────────────────────────────────────────
const PB = Math.min(54, Math.floor(SW * 0.138));

function DPad({ onDir }) {
  return (
    <View style={dp.root}>
      <Pressable style={dp.btn} onPressIn={() => onDir('n')} onPressOut={() => onDir(null)}>
        <Text style={dp.a}>▲</Text>
      </Pressable>
      <View style={dp.mid}>
        <Pressable style={dp.btn} onPressIn={() => onDir('w')} onPressOut={() => onDir(null)}>
          <Text style={dp.a}>◀</Text>
        </Pressable>
        <View style={[dp.btn, { backgroundColor: '#1a3d1a' }]} />
        <Pressable style={dp.btn} onPressIn={() => onDir('e')} onPressOut={() => onDir(null)}>
          <Text style={dp.a}>▶</Text>
        </Pressable>
      </View>
      <Pressable style={dp.btn} onPressIn={() => onDir('s')} onPressOut={() => onDir(null)}>
        <Text style={dp.a}>▼</Text>
      </Pressable>
    </View>
  );
}
const dp = StyleSheet.create({
  root: { alignItems: 'center', justifyContent: 'center', height: PAD_H },
  mid:  { flexDirection: 'row' },
  btn:  { width: PB, height: PB, backgroundColor: '#2a5a2a', borderRadius: 8,
          alignItems: 'center', justifyContent: 'center', margin: 3,
          borderWidth: 1, borderColor: '#3a7a3a' },
  a:    { color: '#d0f0d0', fontSize: Math.round(PB * 0.42), fontWeight: '700' },
});

// ─── Shot buttons ─────────────────────────────────────────────────────────────
function ShotButtons({ onHit, activeShot }) {
  return (
    <View style={{ flexDirection: 'row', gap: 14, paddingHorizontal: 20, height: BTN_H,
                   alignItems: 'center', justifyContent: 'center' }}>
      {[['deep', '🎾 FOND'], ['net', '↗ FILET']].map(([type, label]) => (
        <TouchableOpacity key={type}
          style={[sb.btn, type === 'deep' ? sb.deep : sb.net,
                  activeShot === type && sb.active]}
          onPress={() => onHit(type)} activeOpacity={0.7}>
          <Text style={sb.txt}>{label}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}
const sb = StyleSheet.create({
  btn:    { flex: 1, paddingVertical: 10, borderRadius: 12, alignItems: 'center',
            borderWidth: 1.5, borderColor: '#4a8a3a' },
  deep:   { backgroundColor: '#1e5a3a' },
  net:    { backgroundColor: '#3a5a1e' },
  active: { borderColor: '#f0e84a', borderWidth: 2.5 },
  txt:    { color: '#d0f0d0', fontWeight: '800', fontSize: 14, letterSpacing: 1 },
});

// ─── Cell absolute position helper ───────────────────────────────────────────
function cellAbs(r, c, mazeAbsY) {
  return {
    x: MAZE_X + c * CS + WW + CORRIDOR / 2,
    y: mazeAbsY + r * CS + WW + CORRIDOR / 2,
  };
}

function pickLanding(type) {
  const c = Math.floor(Math.random() * MAZE_COLS);
  let r;
  if (type === 'deep') r = Math.floor(MAZE_ROWS * 0.55) + Math.floor(Math.random() * Math.ceil(MAZE_ROWS * 0.45));
  else if (type === 'net') r = Math.floor(Math.random() * Math.floor(MAZE_ROWS * 0.4));
  else r = Math.floor(Math.random() * MAZE_ROWS);
  return { r: Math.min(r, MAZE_ROWS - 1), c };
}

// ─── GameScreen ───────────────────────────────────────────────────────────────
export default function GameScreen({ navigation, route }) {
  const config       = route.params?.config ?? {};
  const playerSpeed  = config.playerSpeed   ?? 160;
  const ballTravelMs = config.ballTravelMs  ?? 1400;
  const mazeDiff     = config.mazeDifficulty ?? 'medium';
  const oppDiff      = config.oppDifficulty  ?? 'medium';
  const matchType    = config.matchType ?? '1set';
  const cameraAngle  = config.cameraAngle ?? 0;

  const oppSpeedMs = oppDiff === 'easy'   ? playerSpeed * 1.7
                   : oppDiff === 'medium' ? playerSpeed * 1.05
                   :                        playerSpeed * 0.65;

  // ── Textures (chargées une fois) ──
  const [textures, setTextures] = useState(_textures);
  useEffect(() => {
    if (!_textures) { _textures = buildTextures(); }
    setTextures(_textures);
  }, []);

  // ── Labyrinthes — générés UNE SEULE FOIS, jamais régénérés ──
  const [playerMaze] = useState(() => generateMaze(MAZE_ROWS, MAZE_COLS, mazeDiff));
  const [oppMaze]    = useState(() => generateMaze(MAZE_ROWS, MAZE_COLS, oppDiff === 'easy' ? 'easy' : mazeDiff));
  const playerMazeRef = useRef(playerMaze);
  const oppMazeRef    = useRef(oppMaze);

  // ── Positions ──
  const initPos = { r: MAZE_ROWS - 1, c: Math.floor(MAZE_COLS / 2) };
  const playerPosRef = useRef({ ...initPos });
  const oppPosRef    = useRef({ ...initPos });
  const [playerPos, setPlayerPos] = useState({ ...initPos });
  const [oppPos,    setOppPos]    = useState({ ...initPos });

  // ── Score ──
  const scoreRef = useRef(createScore(matchType));
  const [score, setScore] = useState(scoreRef.current);

  // ── Phase ──
  const phaseRef = useRef('serving');
  const [phase,   setPhase]   = useState('serving');
  const setP = useCallback((p) => { phaseRef.current = p; setPhase(p); }, []);

  // ── Ball animation ──
  const ballX   = useRef(new Animated.Value(SW / 2)).current;
  const ballY   = useRef(new Animated.Value(OPP_Y + MAZE_H / 2)).current;
  const [ballVis, setBallVis] = useState(false);
  const ballAnimRef = useRef(null);

  // ── Landing cell highlights ──
  const landingRef     = useRef(null);
  const [playerLanding, setPlayerLanding] = useState(null);
  const [oppLanding,    setOppLanding]    = useState(null);

  // ── Shot queue — le joueur presse FOND/FILET pendant le vol ──
  const queuedShotRef = useRef('deep');
  const [activeShot, setActiveShot] = useState('deep');

  // ── Hit quality ──
  const qualityRef = useRef('perfect');

  // ── Message ──
  const [msg, setMsg] = useState('');
  const msgTimer = useRef(null);

  // ── Movement ──
  const dirRef    = useRef(null);
  const moveTimer = useRef(null);

  // ── Opponent AI ──
  const oppPathRef  = useRef([]);
  const oppAiTimer  = useRef(null);

  const showMsg = useCallback((text, ms = 1800) => {
    setMsg(text);
    clearTimeout(msgTimer.current);
    msgTimer.current = setTimeout(() => setMsg(''), ms);
  }, []);

  // ── Player movement ──
  const moveStep = useCallback((dir) => {
    if (phaseRef.current === 'flying_to_opp' || phaseRef.current === 'point_over') return;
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

  // ── Opponent AI ──
  const startOppAI = useCallback((targetR, targetC) => {
    clearTimeout(oppAiTimer.current);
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
    if (ballAnimRef.current) { ballAnimRef.current.stop(); ballAnimRef.current = null; }
    setBallVis(true);
    ballX.setValue(fx); ballY.setValue(fy);
    const anim = Animated.parallel([
      Animated.timing(ballX, { toValue: tx, duration: dur, useNativeDriver: false }),
      Animated.timing(ballY, { toValue: ty, duration: dur, useNativeDriver: false }),
    ]);
    ballAnimRef.current = anim;
    anim.start(({ finished }) => { if (finished && onEnd) onEnd(); });
  }, [ballX, ballY]);

  // ── Resolve point ──
  const resolvePoint = useCallback((winner) => {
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
  }, [navigation, config, showMsg, setP]);

  // ── Reset point — remet les joueurs en place, labyrinthe inchangé ──
  const resetPoint = useCallback(() => {
    setBallVis(false);
    oppPathRef.current = [];
    qualityRef.current = 'perfect';
    playerPosRef.current = { ...initPos };
    oppPosRef.current    = { ...initPos };
    setPlayerPos({ ...initPos });
    setOppPos({ ...initPos });
    setP('serving');
  }, [setP]);

  // ── Ball arrives at player's side — FRAPPE AUTOMATIQUE ──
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
    const shotType = queuedShotRef.current;

    // Vérif faute selon qualité
    if (qualityRef.current === 'good') {
      if (shotType === 'net'  && Math.random() < 0.28) {
        showMsg('🚫 Faute au filet !', 2000);
        setP('point_over');
        setTimeout(() => resolvePoint('opponent'), 1800);
        return;
      }
      if (shotType === 'deep' && Math.random() < 0.10) {
        showMsg('🚫 Balle hors jeu !', 2000);
        setP('point_over');
        setTimeout(() => resolvePoint('opponent'), 1800);
        return;
      }
    }

    // Frappe automatique — échange continu
    const quality = qualityRef.current;
    showMsg(quality === 'perfect' ? '✨ Parfait !' : '👍 Coup joué !', 900);
    sendToOpp(shotType);
  }, [resolvePoint, showMsg, setP]);

  // ── Ball arrives at opponent's side ──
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

    const quality = dist === 0 ? 'perfect' : 'good';
    if (quality === 'good' && Math.random() < 0.22) {
      showMsg('🚫 Faute adversaire !', 2000);
      setP('point_over');
      setTimeout(() => resolvePoint('player'), 1800);
      return;
    }

    // L'adversaire renvoie automatiquement
    const shotType = Math.random() < 0.5 ? 'deep' : 'net';
    setTimeout(() => sendToPlayer(shotType), 300);
  }, [resolvePoint, showMsg, setP]);

  // ── Envoyer la balle vers l'adversaire ──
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
  }, [startOppAI, animBall, ballTravelMs, onBallAtOpp, setP]);

  // ── Envoyer la balle vers le joueur ──
  const sendToPlayer = useCallback((shotType) => {
    const landing = pickLanding(shotType);
    landingRef.current = landing;
    setPlayerLanding({ ...landing });
    setOppLanding(null);
    setP('flying_to_player');
    const from = cellAbs(oppPosRef.current.r, oppPosRef.current.c, OPP_Y);
    const to   = cellAbs(landing.r, landing.c, PLAYER_Y);
    animBall(from.x, from.y, to.x, to.y, ballTravelMs, onBallAtPlayer);
  }, [animBall, ballTravelMs, onBallAtPlayer, setP]);

  // ── Boutons FOND / FILET ──
  const handleBtn = useCallback((shotType) => {
    queuedShotRef.current = shotType;
    setActiveShot(shotType);
    const ph = phaseRef.current;
    if (ph === 'serving' && scoreRef.current.server === 'player') {
      // Service joueur
      sendToOpp(shotType);
    }
    // Pendant le vol → le coup est juste mis en file, appliqué à l'arrivée
  }, [sendToOpp]);

  // ── Service automatique adversaire ──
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
    clearTimeout(msgTimer.current);
    if (ballAnimRef.current) ballAnimRef.current.stop();
  }, []);

  // ── HUD ──
  const pointStr = getPointStr(score.pPts, score.oPts);
  const gamesStr = getGameStr(score.pGames, score.oGames);

  // ── Perspective caméra ──
  const perspStyle = cameraAngle > 0
    ? { transform: [{ perspective: 600 }, { rotateX: `${cameraAngle}deg` }], transformOrigin: 'center top' }
    : {};

  const isPlayerServing = phase === 'serving' && score.server === 'player';

  return (
    <SafeAreaView style={gs.root}>
      {/* HUD */}
      <View style={gs.hud}>
        <TouchableOpacity style={gs.back} onPress={() => navigation.navigate('Home')}>
          <Text style={gs.backT}>✕</Text>
        </TouchableOpacity>
        <View style={gs.hudCenter}>
          <Text style={gs.pts}>{pointStr}</Text>
          <Text style={gs.games}>Jeux : {gamesStr}  •  {score.server === 'player' ? '🎾 Ton service' : '🎾 Service adv.'}</Text>
        </View>
        <View style={{ width: 40 }} />
      </View>

      {/* Court */}
      <View style={[gs.court, perspStyle]}>
        {/* Côté adversaire */}
        <View style={{ height: MAZE_H, alignItems: 'center', justifyContent: 'center' }}>
          <MazeView maze={oppMaze} playerPos={null} oppPos={oppPos}
            targetCell={oppLanding} textures={textures} />
        </View>

        {/* Filet */}
        <View style={gs.net}>
          <View style={gs.netLine} />
          <Text style={gs.netTxt}>🎾 FILET</Text>
          <View style={gs.netLine} />
        </View>

        {/* Côté joueur */}
        <View style={{ height: MAZE_H, alignItems: 'center', justifyContent: 'center' }}>
          <MazeView maze={playerMaze} playerPos={playerPos} oppPos={null}
            targetCell={playerLanding} textures={textures} />
        </View>
      </View>

      {/* Balle animée */}
      {ballVis && (
        <Animated.View style={[gs.ball, {
          left: Animated.subtract(ballX, BALL_R),
          top:  Animated.subtract(ballY, BALL_R),
          position: 'absolute',
        }]} />
      )}

      {/* Message */}
      {!!msg && (
        <View style={gs.msgWrap} pointerEvents="none">
          <Text style={gs.msgT}>{msg}</Text>
        </View>
      )}

      {/* Indication service */}
      {phase === 'serving' && (
        <View style={gs.hintWrap} pointerEvents="none">
          <Text style={gs.hintT}>
            {score.server === 'player'
              ? '🎾 Ton service — appuie sur FOND ou FILET'
              : '⏳ Service adversaire…'}
          </Text>
        </View>
      )}

      {/* Indication coup en vol */}
      {(phase === 'flying_to_player') && (
        <View style={gs.hintWrap} pointerEvents="none">
          <Text style={gs.hintT}>🏃 Rejoins la case orange ! Coup préparé : {activeShot === 'deep' ? 'FOND' : 'FILET'}</Text>
        </View>
      )}

      {/* Contrôles */}
      <View style={gs.controls}>
        <ShotButtons onHit={handleBtn} activeShot={activeShot} />
        <DPad onDir={handleDir} />
      </View>
    </SafeAreaView>
  );
}

const gs = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0a1a0a' },

  hud: { height: HUD_H, flexDirection: 'row', alignItems: 'center',
         backgroundColor: '#0d2b0d', borderBottomWidth: 1, borderBottomColor: '#2a5a2a',
         paddingHorizontal: 12 },
  hudCenter: { flex: 1, alignItems: 'center' },
  pts:   { color: '#f0e84a', fontSize: 16, fontWeight: '800' },
  games: { color: '#aad4aa', fontSize: 10, marginTop: 2 },
  back:  { width: 40, padding: 6 },
  backT: { color: '#666', fontSize: 18 },

  court: { width: SW },

  net: { height: NET_H, flexDirection: 'row', alignItems: 'center',
         paddingHorizontal: MAZE_X + WW, backgroundColor: '#0a1a0a' },
  netLine: { flex: 1, height: 3, backgroundColor: '#d4aa30', borderRadius: 2 },
  netTxt:  { color: '#d4aa30', fontSize: 11, fontWeight: '700', marginHorizontal: 8 },

  ball: { width: BALL_R * 2, height: BALL_R * 2, borderRadius: BALL_R,
          backgroundColor: '#f0e84a', borderWidth: 2, borderColor: '#b88000' },

  msgWrap: { position: 'absolute', left: 0, right: 0,
             top: HUD_H + MAZE_H + NET_H + 6, alignItems: 'center', zIndex: 50 },
  msgT:    { color: '#fff', fontSize: 14, fontWeight: '800',
             backgroundColor: 'rgba(0,0,0,0.78)', paddingHorizontal: 16, paddingVertical: 7,
             borderRadius: 20, overflow: 'hidden' },

  hintWrap: { position: 'absolute', left: 0, right: 0,
              top: HUD_H + MAZE_H * 0.38, alignItems: 'center', zIndex: 40 },
  hintT:    { color: '#f0e84a', fontSize: 12, fontWeight: '700',
              backgroundColor: 'rgba(0,0,0,0.70)', paddingHorizontal: 14, paddingVertical: 7,
              borderRadius: 16, overflow: 'hidden', textAlign: 'center', maxWidth: '90%' },

  controls: { flex: 1, backgroundColor: '#0d2b0d',
              borderTopWidth: 1, borderTopColor: '#2a5a2a' },
});
