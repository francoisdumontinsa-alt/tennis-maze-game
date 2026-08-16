// Tennis scoring logic

export function createScore(matchType) {
  return {
    pPts: 0,        // raw point count in current game (grows through deuce)
    oPts: 0,
    pGames: 0,
    oGames: 0,
    matchType,      // '1game' | '3games' | '1set'
    server: 'player',
    matchOver: false,
    matchWinner: null, // 'player' | 'opponent'
  };
}

const PL = ['0', '15', '30', '40'];

export function getPointStr(pPts, oPts) {
  if (pPts < 3 && oPts < 3) return `${PL[pPts]} - ${PL[oPts]}`;
  if (pPts === oPts) return 'Égalité';
  return pPts > oPts ? 'Avantage Joueur' : 'Avantage Adversaire';
}

export function getGameStr(pGames, oGames) {
  return `${pGames} - ${oGames}`;
}

// winner: 'p' | 'o'
// Returns { score, gameWon: bool, matchWon: bool }
export function scorePoint(score, winner) {
  let s = { ...score };

  if (winner === 'p') s.pPts++;
  else s.oPts++;

  // Check game win: 4+ points with 2-point lead (handles deuce naturally)
  const pWins = s.pPts >= 4 && s.pPts - s.oPts >= 2;
  const oWins = s.oPts >= 4 && s.oPts - s.pPts >= 2;

  if (!pWins && !oWins) return { score: s, gameWon: false, matchWon: false };

  // Game won — reset points, increment games, switch server
  const gameWinner = pWins ? 'p' : 'o';
  s = { ...s, pPts: 0, oPts: 0 };
  if (gameWinner === 'p') s.pGames++;
  else s.oGames++;
  s.server = s.server === 'player' ? 'opponent' : 'player';

  const matchWon = checkMatchWon(s);
  if (matchWon) {
    s.matchOver = true;
    s.matchWinner = gameWinner === 'p' ? 'player' : 'opponent';
  }

  return { score: s, gameWon: true, matchWon };
}

function checkMatchWon({ pGames, oGames, matchType }) {
  if (matchType === '1game')  return pGames >= 1 || oGames >= 1;
  if (matchType === '3games') return pGames >= 3 || oGames >= 3;
  // '1set': first to 6 with 2-game lead; at 6-6 first to 7 wins
  if (pGames >= 6 && pGames - oGames >= 2) return true;
  if (oGames >= 6 && oGames - pGames >= 2) return true;
  if (pGames >= 7 || oGames >= 7)          return true;
  return false;
}
