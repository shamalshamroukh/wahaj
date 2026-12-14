import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateGoldBalance,
  createGoldBalanceFormSchema,
  validateGoldBalanceInputs,
} from "../src/lib/gold-balance.ts";

test("validates the same text inputs used by the live form", () => {
  const schema = createGoldBalanceFormSchema({
    requiredError: "Required.",
    numberError: "Enter a valid number.",
    weightError: "Weight must be positive.",
    offerError: "Offer must be positive.",
    deductionError: "Deduction must be between 0 and 100.",
  });
  const validInput = { karat: "24", weight: "10.5", offer: "390", deduction: "0" };

  assert.equal(schema.safeParse(validInput).success, true);
  assert.equal(schema.safeParse({ ...validInput, karat: "23" }).success, false);
  assert.equal(schema.safeParse({ ...validInput, weight: "0" }).success, false);
  assert.equal(schema.safeParse({ ...validInput, weight: "Infinity" }).success, false);
  assert.equal(schema.safeParse({ ...validInput, offer: "-1" }).success, false);
  assert.equal(schema.safeParse({ ...validInput, deduction: "100" }).success, false);
  assert.equal(schema.safeParse({ ...validInput, deduction: "invalid" }).success, false);
});

test("calculates raw value, offer difference, estimated resale, and break-even", () => {
  const result = calculateGoldBalance({
    weightGrams: 10,
    offeredPriceKwd: 390,
    resaleDeductionPercent: 2,
    referencePriceKwdPerGram: 36.979,
  });

  assert.ok(Math.abs(result.rawGoldValueKwd - 369.79) < 1e-10);
  assert.ok(Math.abs(result.priceDifferenceKwd - 20.21) < 1e-10);
  assert.ok(Math.abs(result.priceDifferencePercent - (20.21 / 369.79) * 100) < 1e-10);
  assert.ok(Math.abs(result.estimatedResaleValueKwd - 362.3942) < 1e-10);
  assert.ok(Math.abs(result.estimatedBreakEvenKwdPerGram - 390 / 9.8) < 1e-10);
});

test("supports a zero resale deduction and a negative price difference", () => {
  const result = calculateGoldBalance({
    weightGrams: 5,
    offeredPriceKwd: 100,
    resaleDeductionPercent: 0,
    referencePriceKwdPerGram: 30,
  });

  assert.equal(result.rawGoldValueKwd, 150);
  assert.equal(result.priceDifferenceKwd, -50);
  assert.equal(result.estimatedResaleValueKwd, 150);
  assert.equal(result.estimatedBreakEvenKwdPerGram, 20);
});

test("rejects invalid weight, offered price, deduction, and reference price", () => {
  assert.equal(validateGoldBalanceInputs({ weightGrams: 0, offeredPriceKwd: 10, resaleDeductionPercent: 2 }).valid, false);
  assert.equal(validateGoldBalanceInputs({ weightGrams: 1, offeredPriceKwd: -1, resaleDeductionPercent: 2 }).valid, false);
  assert.equal(validateGoldBalanceInputs({ weightGrams: 1, offeredPriceKwd: 10, resaleDeductionPercent: 100 }).valid, false);
  assert.equal(validateGoldBalanceInputs({ weightGrams: Number.NaN, offeredPriceKwd: 10, resaleDeductionPercent: 2 }).weightValid, false);
  assert.throws(() => calculateGoldBalance({
    weightGrams: 1,
    offeredPriceKwd: 10,
    resaleDeductionPercent: 2,
    referencePriceKwdPerGram: Number.NaN,
  }));
  assert.throws(() => calculateGoldBalance({
    weightGrams: 1e308,
    offeredPriceKwd: 10,
    resaleDeductionPercent: 2,
    referencePriceKwdPerGram: 1e308,
  }));
});
