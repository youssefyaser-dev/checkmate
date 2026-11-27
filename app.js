import { START, fromFen, legalMoves, makeMove, status, inCheck, findMove, moveName, name, sq } from './src/board.js';
import { bestMove } from './src/engine.js';

const $ = (id) => document.getElementById(id);
const G = { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' };
let pos, history, sel = null, last = null, busy = false, thinking = '';

function reset() { pos = fromFen(START); history = []; sel = null; last = null; busy = false; thinking = ''; draw(); }
function draw() {
  const st = status(pos), moves = legalMoves(pos), targets = sel === null ? [] : moves.filter((m) => m.from === sel).map((m) => m.to);
  const kingSq = inCheck(pos) ? pos.board.indexOf(pos.turn === 'w' ? 'K' : 'k') : -1;
  $('board').innerHTML = pos.board.map((c, s) => {
    const r = Math.floor(s / 8), f = s % 8, cls = ['sq', (r + f) % 2 ? 'd' : 'l', s === sel ? 'sel' : '', last && (s === last.from || s === last.to) ? 'last' : '', targets.includes(s) ? (c || (s === pos.ep && pos.board[sel]?.toLowerCase() === 'p') ? 'hint cap' : 'hint') : '', s === kingSq ? 'chk' : ''].join(' ');
    const label = f === 0 ? `<small>${8 - r}</small>` : '';
    return `<div class="${cls}" data-s="${s}">${label}${c ? `<i class="${c === c.toUpperCase() ? 'w' : 'b'}">${G[c.toUpperCase()]}</i>` : ''}</div>`;
  }).join('');
  $('state').textContent = { checkmate: pos.turn === 'w' ? 'Checkmate, black wins' : 'Checkmate, you win', stalemate: 'Stalemate', draw: 'Draw', check: pos.turn === 'w' ? 'Check' : 'Check on black', playing: pos.turn === 'w' ? 'Your move' : 'Black is thinking' }[st];
  $('meta').textContent = thinking || `${moves.length} legal moves`;
  let html = ''; history.forEach((h, i) => { if (i % 2 === 0) html += `<span>${i / 2 + 1}.</span>`; html += `<span>${h}</span>`; });
  $('moves').innerHTML = html || '<span></span><span>No moves yet</span>'; $('moves').scrollTop = 1e6; $('do').textContent = $('depth').value;
}
function play(m) { history.push(moveName(m)); last = m; pos = makeMove(pos, m); sel = null; }
$('board').addEventListener('click', (e) => {
  const el = e.target.closest('.sq'); if (!el || busy || pos.turn !== 'w' || ['checkmate', 'stalemate', 'draw'].includes(status(pos))) return;
  const s = +el.dataset.s, c = pos.board[s];
  if (sel !== null) { const m = findMove(pos, sel, s); if (m) { play(m); draw(); return reply(); } }
  sel = c && c === c.toUpperCase() ? s : null; draw();
});
function reply() {
  if (['checkmate', 'stalemate', 'draw'].includes(status(pos))) return;
  busy = true; setTimeout(() => {
    const t = performance.now(), r = bestMove(pos, +$('depth').value); play(r.move); busy = false;
    thinking = `${r.nodes.toLocaleString()} positions, ${Math.round(performance.now() - t)} ms`; draw();
  }, 60);
}
$('new').onclick = reset;
$('undo').onclick = () => { if (busy || history.length < 2) return; const keep = history.slice(0, -2); pos = fromFen(START); last = null; history = []; for (const n of keep) { const m = findMove(pos, sq(n.slice(0, 2)), sq(n.slice(2, 4)), n[4]); play(m); } thinking = ''; draw(); };
$('depth').oninput = draw;
$('theme').onclick = () => { const d = document.documentElement; d.dataset.theme = d.dataset.theme === 'dark' ? '' : 'dark'; };
reset(); window.__ready = true; window.__click = (n) => document.querySelector(`[data-s="${sq(n)}"]`).click();
