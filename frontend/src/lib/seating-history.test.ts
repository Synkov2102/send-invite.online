import assert from "node:assert/strict";
import { test } from "node:test";
import { createHistory, pushHistory, redoHistory, undoHistory } from "./seating-history";

test("undo and redo walk through edits", () => {
  let history = createHistory(1);

  history = pushHistory(history, 2, null, 0);
  history = pushHistory(history, 3, null, 10);
  history = undoHistory(history);
  assert.equal(history.present, 2);
  history = undoHistory(history);
  assert.equal(history.present, 1);
  history = undoHistory(history);
  assert.equal(history.present, 1);
  history = redoHistory(history);
  assert.equal(history.present, 2);
});

test("a new edit drops the redo branch", () => {
  let history = pushHistory(createHistory("a"), "b", null, 0);

  history = undoHistory(history);
  history = pushHistory(history, "c", null, 10);

  assert.deepEqual(history.future, []);
  assert.equal(redoHistory(history).present, "c");
});

test("typing a name undoes as one step, a pause splits it", () => {
  let history = createHistory("");

  history = pushHistory(history, "С", "name:t1", 0);
  history = pushHistory(history, "Ст", "name:t1", 300);
  history = pushHistory(history, "Сто", "name:t1", 600);
  assert.equal(undoHistory(history).present, "");

  history = pushHistory(history, "Стол", "name:t1", 2000);
  assert.equal(undoHistory(history).present, "Сто");
});

test("history keeps the last 100 steps", () => {
  let history = createHistory(0);

  for (let step = 1; step <= 150; step += 1) {
    history = pushHistory(history, step, null, step);
  }

  assert.equal(history.past.length, 100);
  assert.equal(history.past[0], 50);
});
