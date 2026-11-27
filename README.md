# Checkmate

Chess in plain JavaScript with no libraries: the rules, a search engine and a board you can play on.

![Board](docs/screenshots/board.png)

## Rules (`src/board.js`)
Position is a 64 element array plus side to move, castling rights, en passant square and move counters. `fromFen` and `toFen` read and write standard FEN.

Move generation covers castling (not out of, through or into check), en passant, promotion to all four pieces and pins. `legalMoves` generates every move and drops the ones that leave the own king attacked. `status` reports check, checkmate, stalemate and the fifty move or bare king draws.

## How the rules are checked
`perft` counts every position reachable in N moves. The tests compare it with the published numbers:

| Position | Depths checked |
| --- | --- |
| Start | 1 to 3 (20, 400, 8902) |
| Kiwipete (castling and pins) | 1, 2 (48, 2039) |
| Rook endgame (en passant) | 1 to 3 (14, 191, 2812) |
| Promotions | 1, 2 (6, 264) |

## Engine (`src/engine.js`)
Negamax with alpha-beta pruning, captures searched first, and an evaluation made of material, a small centre bonus for knights and bishops and a push bonus for pawns. It finds mates and takes free pieces. It is not strong, and depth 3 answers in well under a second.

## Run
```
npm test
npm start   # http://localhost:8797
```
Click a white piece, then a highlighted square. Black answers.
