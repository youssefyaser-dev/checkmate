// Squares are 0..63 with a8 = 0 and h1 = 63. Pieces are letters: uppercase white, lowercase black.
export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
export const sq = (name) => (8 - Number(name[1])) * 8 + (name.charCodeAt(0) - 97);
export const name = (s) => String.fromCharCode(97 + (s % 8)) + (8 - Math.floor(s / 8));
const isWhite = (p) => p === p.toUpperCase();

export function fromFen(fen) {
  const [placement, turn, castle, ep, half = '0', full = '1'] = fen.trim().split(/\s+/);
  const board = [];
  for (const ch of placement) { if (ch === '/') continue; if (/\d/.test(ch)) for (let i = 0; i < +ch; i++) board.push(null); else board.push(ch); }
  if (board.length !== 64) throw new Error('Bad FEN: need 64 squares');
  return { board, turn, castle: castle === '-' ? '' : castle, ep: ep === '-' ? null : sq(ep), half: +half, full: +full };
}
export function toFen(p) {
  const rows = []; for (let r = 0; r < 8; r++) { let s = '', n = 0; for (let f = 0; f < 8; f++) { const c = p.board[r * 8 + f]; if (!c) n++; else { if (n) s += n; n = 0; s += c; } } if (n) s += n; rows.push(s); }
  return `${rows.join('/')} ${p.turn} ${p.castle || '-'} ${p.ep === null ? '-' : name(p.ep)} ${p.half} ${p.full}`;
}

const KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
const KG = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
const DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]], ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const at = (r, f) => (r < 0 || r > 7 || f < 0 || f > 7 ? -1 : r * 8 + f);

export function attacked(p, target, byWhite) {
  const r = Math.floor(target / 8), f = target % 8, b = p.board, mine = (c) => c && isWhite(c) === byWhite;
  const pr = byWhite ? r + 1 : r - 1; for (const df of [-1, 1]) { const s = at(pr, f + df); if (s >= 0 && b[s] === (byWhite ? 'P' : 'p')) return true; }
  for (const [dr, df] of KN) { const s = at(r + dr, f + df); if (s >= 0 && b[s] === (byWhite ? 'N' : 'n')) return true; }
  for (const [dr, df] of KG) { const s = at(r + dr, f + df); if (s >= 0 && b[s] === (byWhite ? 'K' : 'k')) return true; }
  for (const [dirs, kinds] of [[DIAG, 'bq'], [ORTH, 'rq']]) for (const [dr, df] of dirs) {
    for (let rr = r + dr, ff = f + df; at(rr, ff) >= 0; rr += dr, ff += df) { const c = b[rr * 8 + ff]; if (!c) continue; if (mine(c) && kinds.includes(c.toLowerCase())) return true; break; }
  }
  return false;
}
export const kingSquare = (p, white) => p.board.indexOf(white ? 'K' : 'k');
export const inCheck = (p, white = p.turn === 'w') => attacked(p, kingSquare(p, white), !white);

function pseudo(p) {
  const out = [], b = p.board, white = p.turn === 'w', add = (from, to, extra = {}) => out.push({ from, to, ...extra });
  for (let s = 0; s < 64; s++) {
    const c = b[s]; if (!c || isWhite(c) !== white) continue; const t = c.toLowerCase(), r = Math.floor(s / 8), f = s % 8;
    if (t === 'p') {
      const d = white ? -1 : 1, start = white ? 6 : 1, last = white ? 0 : 7, one = at(r + d, f);
      const push = (to, extra) => { if (Math.floor(to / 8) === last) for (const pr of 'qrbn') add(s, to, { promo: pr, ...extra }); else add(s, to, extra); };
      if (one >= 0 && !b[one]) { push(one); const two = at(r + 2 * d, f); if (r === start && !b[two]) add(s, two, { double: true }); }
      for (const df of [-1, 1]) { const to = at(r + d, f + df); if (to < 0) continue; if (b[to] && isWhite(b[to]) !== white) push(to); else if (to === p.ep) add(s, to, { ep: true }); }
    } else if (t === 'n' || t === 'k') {
      for (const [dr, df] of t === 'n' ? KN : KG) { const to = at(r + dr, f + df); if (to >= 0 && (!b[to] || isWhite(b[to]) !== white)) add(s, to); }
      if (t === 'k') {
        const home = white ? 60 : 4, rank = white ? 'KQ' : 'kq';
        if (s === home && !attacked(p, home, !white)) {
          if (p.castle.includes(rank[0]) && b[home + 1] === null && b[home + 2] === null && b[home + 3] === (white ? 'R' : 'r') && !attacked(p, home + 1, !white) && !attacked(p, home + 2, !white)) add(s, home + 2, { castle: 'k' });
          if (p.castle.includes(rank[1]) && b[home - 1] === null && b[home - 2] === null && b[home - 3] === null && b[home - 4] === (white ? 'R' : 'r') && !attacked(p, home - 1, !white) && !attacked(p, home - 2, !white)) add(s, home - 2, { castle: 'q' });
        }
      }
    } else {
      const dirs = t === 'b' ? DIAG : t === 'r' ? ORTH : [...DIAG, ...ORTH];
      for (const [dr, df] of dirs) for (let rr = r + dr, ff = f + df; at(rr, ff) >= 0; rr += dr, ff += df) { const to = rr * 8 + ff; if (!b[to]) { add(s, to); continue; } if (isWhite(b[to]) !== white) add(s, to); break; }
    }
  }
  return out;
}

export function makeMove(p, m) {
  const b = [...p.board], white = p.turn === 'w', piece = b[m.from]; let castle = p.castle;
  const captured = m.ep ? b[m.to + (white ? 8 : -8)] : b[m.to];
  b[m.to] = m.promo ? (white ? m.promo.toUpperCase() : m.promo) : piece; b[m.from] = null;
  if (m.ep) b[m.to + (white ? 8 : -8)] = null;
  if (m.castle) { const home = m.from; if (m.castle === 'k') { b[home + 1] = b[home + 3]; b[home + 3] = null; } else { b[home - 1] = b[home - 4]; b[home - 4] = null; } }
  const strip = (cs) => { castle = [...castle].filter((x) => !cs.includes(x)).join(''); };
  if (piece === 'K') strip('KQ'); if (piece === 'k') strip('kq');
  for (const [s, c] of [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']]) if (m.from === s || m.to === s) strip(c);
  return { board: b, turn: white ? 'b' : 'w', castle, ep: m.double ? (m.from + m.to) / 2 : null, half: piece.toLowerCase() === 'p' || captured ? 0 : p.half + 1, full: p.full + (white ? 0 : 1) };
}

export function legalMoves(p) {
  const white = p.turn === 'w';
  return pseudo(p).filter((m) => !inCheck(makeMove(p, m), white));
}

export function status(p) {
  const moves = legalMoves(p), check = inCheck(p);
  if (!moves.length) return check ? 'checkmate' : 'stalemate';
  if (p.half >= 100) return 'draw';
  const left = p.board.filter(Boolean).map((c) => c.toLowerCase()).filter((c) => c !== 'k');
  if (!left.length || (left.length === 1 && 'bn'.includes(left[0]))) return 'draw';
  return check ? 'check' : 'playing';
}

export function perft(p, depth) {
  if (depth === 0) return 1; const ms = legalMoves(p); if (depth === 1) return ms.length;
  return ms.reduce((n, m) => n + perft(makeMove(p, m), depth - 1), 0);
}

export const moveName = (m) => name(m.from) + name(m.to) + (m.promo || '');
export const findMove = (p, from, to, promo = 'q') => legalMoves(p).find((m) => m.from === from && m.to === to && (!m.promo || m.promo === promo));
