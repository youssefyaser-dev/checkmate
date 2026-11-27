import { legalMoves, makeMove, inCheck } from './board.js';

const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
// small bonus for pieces near the centre, pawns for advancing
const centre = (s) => { const r = Math.floor(s / 8), f = s % 8; return 6 - (Math.abs(3.5 - r) + Math.abs(3.5 - f)); };

export function evaluate(p) {
  let score = 0;
  for (let s = 0; s < 64; s++) {
    const c = p.board[s]; if (!c) continue; const white = c === c.toUpperCase(), t = c.toLowerCase();
    let v = VAL[t]; if (t === 'p') v += (white ? 7 - Math.floor(s / 8) : Math.floor(s / 8)) * 6; else if (t === 'n' || t === 'b') v += centre(s) * 5; else if (t === 'q') v += centre(s) * 1;
    score += white ? v : -v;
  }
  return p.turn === 'w' ? score : -score; // from the side to move
}

const order = (p, ms) => ms.map((m) => ({ m, k: (p.board[m.to] ? 10 * VAL[p.board[m.to].toLowerCase()] - VAL[p.board[m.from].toLowerCase()] : 0) + (m.promo ? 800 : 0) })).sort((a, b) => b.k - a.k).map((x) => x.m);

function search(p, depth, alpha, beta, ply, stats) {
  stats.nodes++;
  const ms = legalMoves(p);
  if (!ms.length) return inCheck(p) ? -100000 + ply : 0;
  if (depth === 0) return evaluate(p);
  let best = -Infinity;
  for (const m of order(p, ms)) {
    const v = -search(makeMove(p, m), depth - 1, -beta, -alpha, ply + 1, stats);
    if (v > best) best = v; if (best > alpha) alpha = best; if (alpha >= beta) break;
  }
  return best;
}

// Returns { move, score, nodes } for the side to move. Score is in centipawns, mates are near +-100000.
export function bestMove(p, depth = 3) {
  const stats = { nodes: 0 }, ms = order(p, legalMoves(p)); if (!ms.length) return null;
  let best = null, alpha = -Infinity;
  for (const m of ms) { const v = -search(makeMove(p, m), depth - 1, -Infinity, -alpha, 1, stats); if (best === null || v > alpha) { alpha = v; best = m; } }
  return { move: best, score: alpha, nodes: stats.nodes };
}
