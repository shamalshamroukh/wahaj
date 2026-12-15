import assert from "node:assert/strict";
import test from "node:test";
import {
  canDecrementValue,
  canIncrementValue,
  stepNumericValue,
} from "../src/lib/numeric-stepper.ts";

test("steps empty fields safely without NaN or negative drift", () => {
  assert.equal(stepNumericValue({ value: "", delta: 1, min: 0, max: 1000 }), "1");
  assert.equal(stepNumericValue({ value: "", delta: 1, min: 1, max: 600, maxDecimals: 0 }), "1");
  assert.equal(stepNumericValue({ value: "", delta: -1, min: 0, max: 1000 }), "0");
  assert.equal(stepNumericValue({ value: "", delta: -1, min: -30, max: 30, maxDecimals: 0 }), "-1");
});

test("preserves three-decimal precision when stepping monetary and weight values", () => {
  assert.equal(stepNumericValue({ value: "375.250", delta: 1, min: 0, maxDecimals: 3 }), "376.250");
  assert.equal(stepNumericValue({ value: "10.125", delta: -1, min: 0, maxDecimals: 3 }), "9.125");
  assert.equal(stepNumericValue({ value: "10.5", delta: 1, min: 0, maxDecimals: 3 }), "11.5");
  assert.equal(stepNumericValue({ value: "10", delta: 1, min: 0, maxDecimals: 3 }), "11");
});

test("clamps strictly to min and max bounds and computes disabled states", () => {
  assert.equal(stepNumericValue({ value: "0.400", delta: -1, min: 0, maxDecimals: 3 }), "0.000");
  assert.equal(stepNumericValue({ value: "99.500", delta: 1, min: 0, max: 99.999, maxDecimals: 3 }), "99.999");
  assert.equal(stepNumericValue({ value: "1", delta: -1, min: 1, max: 600, maxDecimals: 0 }), "1");

  assert.equal(canDecrementValue({ value: "", min: 0 }), false);
  assert.equal(canDecrementValue({ value: "0", min: 0 }), false);
  assert.equal(canDecrementValue({ value: "1", min: 1 }), false);
  assert.equal(canDecrementValue({ value: "2", min: 1 }), true);
  assert.equal(canIncrementValue({ value: "99.999", max: 99.999 }), false);
  assert.equal(canIncrementValue({ value: "99", max: 99.999 }), true);
  assert.equal(canIncrementValue({ value: "10", max: 100, disabled: true }), false);
});
