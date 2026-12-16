import test from "node:test";
import assert from "node:assert/strict";
import { Chess } from "chess.js";
import { DRAW_PUZZLES } from "../src/draw-lab-data.js";

test("every draw-lab answer is legal and creates stalemate", () => {
  assert.equal(DRAW_PUZZLES.length, 3);
  for (const puzzle of DRAW_PUZZLES) {
    const game = new Chess(puzzle.fen);
    assert.equal(game.turn(), "b", `${puzzle.id} should be Black to move`);
    assert.equal(game.isCheck(), false, `${puzzle.id} starts without check`);
    assert.equal(game.isDraw(), false, `${puzzle.id} should be a live drawing challenge`);

    const move = game.moves({ verbose: true }).find((candidate) => `${candidate.from}${candidate.to}${candidate.promotion || ""}` === puzzle.answer);
    assert.ok(move, `${puzzle.id} answer should be legal`);
    game.move(move);
    assert.equal(game.isStalemate(), true, `${puzzle.id} answer should draw by stalemate`);
    assert.equal(game.isCheck(), false, `${puzzle.id} answer must not give check`);
  }
});

test("draw-lab positions offer at least one tempting non-solution", () => {
  for (const puzzle of DRAW_PUZZLES) {
    const game = new Chess(puzzle.fen);
    const moves = game.moves({ verbose: true });
    assert.ok(moves.length > 1, `${puzzle.id} should require a choice`);
    assert.ok(moves.some((move) => `${move.from}${move.to}` !== puzzle.answer));
  }
});
