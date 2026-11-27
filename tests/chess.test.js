import test from 'node:test';
import assert from 'node:assert/strict';
import { START, fromFen, toFen, sq, name, legalMoves, makeMove, perft, status, findMove, moveName, inCheck } from '../src/board.js';
import { bestMove, evaluate } from '../src/engine.js';

const KIWI = 'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1';
const POS3 = '8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1';
const POS4 = 'r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1';

test('square names', () => { assert.equal(sq('a8'), 0); assert.equal(sq('h1'), 63); assert.equal(name(sq('e4')), 'e4'); });
test('FEN round trip', () => { for (const f of [START, KIWI, POS3, POS4]) assert.equal(toFen(fromFen(f)), f); });
test('bad FEN is rejected', () => assert.throws(() => fromFen('8/8 w - - 0 1')));
test('perft from the start position', () => {
  const p = fromFen(START); assert.equal(perft(p, 1), 20); assert.equal(perft(p, 2), 400); assert.equal(perft(p, 3), 8902);
});
test('perft on kiwipete (castling, pins, promotions, en passant)', () => {
  const p = fromFen(KIWI); assert.equal(perft(p, 1), 48); assert.equal(perft(p, 2), 2039);
});
test('perft on the rook endgame (en passant discovered check)', () => {
  const p = fromFen(POS3); assert.equal(perft(p, 1), 14); assert.equal(perft(p, 2), 191); assert.equal(perft(p, 3), 2812);
});
test('perft on the promotion-heavy position', () => {
  const p = fromFen(POS4); assert.equal(perft(p, 1), 6); assert.equal(perft(p, 2), 264);
});
test('castling moves the rook and drops the rights', () => {
  let p = fromFen('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
  const m = findMove(p, sq('e1'), sq('g1')); assert.ok(m && m.castle === 'k');
  p = makeMove(p, m); assert.equal(p.board[sq('f1')], 'R'); assert.equal(p.board[sq('h1')], null); assert.equal(p.castle, 'kq');
});
test('cannot castle through check', () => {
  const p = fromFen('r3k2r/8/8/8/8/5r2/8/R3K2R w KQkq - 0 1'); assert.equal(findMove(p, sq('e1'), sq('g1')), undefined);
});
test('en passant capture removes the pawn', () => {
  let p = fromFen('4k3/8/8/8/3p4/8/4P3/4K3 w - - 0 1'); p = makeMove(p, findMove(p, sq('e2'), sq('e4')));
  assert.equal(p.ep, sq('e3')); p = makeMove(p, findMove(p, sq('d4'), sq('e3')));
  assert.equal(p.board[sq('e4')], null); assert.equal(p.board[sq('e3')], 'p');
});
test('promotion offers four pieces and builds the right one', () => {
  const p = fromFen('8/P6k/8/8/8/8/8/K7 w - - 0 1'); assert.equal(legalMoves(p).filter((m) => m.from === sq('a7')).length, 4);
  assert.equal(makeMove(p, findMove(p, sq('a7'), sq('a8'), 'n')).board[0], 'N');
});
test('a pinned piece cannot leave the line', () => {
  const p = fromFen('4k3/4r3/8/8/8/8/4N3/4K3 w - - 0 1'); assert.equal(legalMoves(p).filter((m) => m.from === sq('e2')).length, 0);
});
test('status: mate, stalemate, check, playing', () => {
  assert.equal(status(fromFen('7k/6Q1/6K1/8/8/8/8/8 b - - 0 1')), 'checkmate');
  assert.equal(status(fromFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1')), 'stalemate');
  assert.equal(status(fromFen('4k3/8/8/8/8/8/4R3/4K3 b - - 0 1')), 'check');
  assert.equal(status(fromFen(START)), 'playing'); assert.equal(status(fromFen('8/8/8/4k3/8/3K4/8/8 w - - 0 1')), 'draw');
});
test('engine finds mate in one', () => {
  const p = fromFen('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1'); const r = bestMove(p, 2);
  assert.equal(moveName(r.move), 'a1a8'); assert.ok(r.score > 90000);
});
test('engine takes a free queen and avoids losing its own', () => {
  assert.equal(moveName(bestMove(fromFen('4k3/8/8/3q4/8/8/8/3RK3 w - - 0 1'), 2).move), 'd1d5');
  const p = fromFen('3qk3/8/8/8/8/8/8/3RK3 b - - 0 1'); const m = bestMove(p, 3).move; assert.notEqual(moveName(m), 'd8d1');
});
test('evaluation is symmetric', () => {
  const w = fromFen('4k3/8/8/8/8/8/4P3/4K3 w - - 0 1'), b = fromFen('4k3/4p3/8/8/8/8/8/4K3 b - - 0 1'); assert.equal(evaluate(w), evaluate(b));
});
test('engine gives a legal move from the start', () => {
  const p = fromFen(START), r = bestMove(p, 2); assert.ok(legalMoves(p).some((m) => moveName(m) === moveName(r.move))); assert.ok(!inCheck(makeMove(p, r.move), true));
});
