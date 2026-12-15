import assert from "node:assert/strict";
import { test } from "node:test";
import { scoreAnswer } from "../lib/lessons/score-answer.ts";

test("revealed answers are saved without independent credit", () => {
  assert.deepEqual(scoreAnswer(-1, 2, 4), { selectedAnswer: -1, correctAnswer: 2, isCorrect: false });
  assert.equal(scoreAnswer(2, 2, 4).isCorrect, true);
  assert.equal(scoreAnswer(0, 2, 4).isCorrect, false);
});

test("invalid selection values cannot be scored", () => {
  for (const value of [-2, 4, 2.5, null, true, "", "-1", undefined]) {
    assert.equal(scoreAnswer(value, 2, 4), null);
  }
});
