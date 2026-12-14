import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateGoldGoal,
  createContributionSchema,
  createGoldGoalFormSchema,
  getKaratPrice,
} from "../src/lib/gold-goals.ts";
import { safeZodResolver } from "../src/lib/safe-zod-resolver.ts";

const formMessages = {
  requiredError: "Required.",
  numberError: "Enter a valid number.",
  precisionError: "Use at most three decimal places.",
  nonNegativeError: "Enter zero or a positive number.",
  positiveWeightError: "Weight must be positive.",
  positiveDurationError: "Months must be a positive integer.",
};

const validGoal = {
  monthlyIncomeKwd: "600.000",
  monthlyObligationsKwd: "200.000",
  targetWeightGrams: "10.000",
  targetKarat: "24",
  durationMonths: "10",
};

test("validates Gold Goals inputs, including empty, numeric, range, and precision cases", () => {
  const schema = createGoldGoalFormSchema(formMessages);

  assert.equal(schema.safeParse(validGoal).success, true);
  assert.equal(schema.safeParse({ ...validGoal, monthlyIncomeKwd: "" }).success, false);
  assert.equal(schema.safeParse({ ...validGoal, monthlyIncomeKwd: "not-a-number" }).success, false);
  assert.equal(schema.safeParse({ ...validGoal, monthlyIncomeKwd: "-1" }).success, false);
  assert.equal(schema.safeParse({ ...validGoal, monthlyIncomeKwd: "-1" }).error?.issues[0]?.message, formMessages.nonNegativeError);
  assert.equal(schema.safeParse({ ...validGoal, monthlyIncomeKwd: "0" }).success, true);
  assert.equal(schema.safeParse({ ...validGoal, targetWeightGrams: "0" }).success, false);
  assert.equal(schema.safeParse({ ...validGoal, targetWeightGrams: "-2" }).success, false);
  assert.equal(schema.safeParse({ ...validGoal, targetWeightGrams: "Infinity" }).success, false);
  assert.equal(schema.safeParse({ ...validGoal, targetWeightGrams: "1.0001" }).success, false);
  assert.equal(schema.safeParse({ ...validGoal, targetKarat: "23" }).success, false);
  assert.equal(schema.safeParse({ ...validGoal, durationMonths: "1.5" }).success, false);
  assert.equal(schema.safeParse({ ...validGoal, durationMonths: "0" }).success, false);
});

test("maps Zod 4 validation issues to inline resolver errors without throwing", async () => {
  const schema = createGoldGoalFormSchema(formMessages);
  const resolver = safeZodResolver(schema);
  const result = await resolver(
    { ...validGoal, monthlyIncomeKwd: "", targetWeightGrams: "" },
    undefined,
    {} as never,
  );

  assert.deepEqual(result.values, {});
  assert.equal(result.errors.monthlyIncomeKwd?.message, "Required.");
  assert.equal(result.errors.targetWeightGrams?.message, "Required.");
});

test("calculates target cost, savings, budget, progress, and affordability", () => {
  const result = calculateGoldGoal({
    monthlyIncomeKwd: 600,
    monthlyObligationsKwd: 200,
    targetWeightGrams: 10,
    durationMonths: 10,
    totalSavedKwd: 100,
    priceKwdPerGram: 30,
  });

  assert.equal(result.targetCostKwd, 300);
  assert.equal(result.availableMonthlyIncomeKwd, 400);
  assert.equal(result.requiredMonthlySavingsKwd, 20);
  assert.equal(result.remainingMonthlyBudgetKwd, 380);
  assert.equal(result.remainingAmountKwd, 200);
  assert.ok(Math.abs((result.progressPercent ?? 0) - 100 / 3) < 1e-10);
  assert.equal(result.affordable, true);
});

test("warns when the required saving exceeds the budget and caps completed progress", () => {
  const unaffordable = calculateGoldGoal({
    monthlyIncomeKwd: 300,
    monthlyObligationsKwd: 200,
    targetWeightGrams: 20,
    durationMonths: 3,
    totalSavedKwd: 0,
    priceKwdPerGram: 30,
  });
  const completed = calculateGoldGoal({
    monthlyIncomeKwd: 300,
    monthlyObligationsKwd: 200,
    targetWeightGrams: 1,
    durationMonths: 3,
    totalSavedKwd: 100,
    priceKwdPerGram: 30,
  });

  assert.equal(unaffordable.affordable, false);
  assert.equal(unaffordable.requiredMonthlySavingsKwd, 200);
  assert.equal(completed.remainingAmountKwd, 0);
  assert.equal(completed.requiredMonthlySavingsKwd, 0);
  assert.equal(completed.progressPercent, 100);
});

test("updates target cost and required monthly savings for price simulations", () => {
  const input = {
    monthlyIncomeKwd: 500,
    monthlyObligationsKwd: 100,
    targetWeightGrams: 10,
    durationMonths: 10,
    totalSavedKwd: 0,
    priceKwdPerGram: 30,
  };
  const current = calculateGoldGoal(input);
  const increased = calculateGoldGoal({ ...input, priceChangePercent: 20 });
  const decreased = calculateGoldGoal({ ...input, priceChangePercent: -20 });

  assert.equal(current.targetCostKwd, 300);
  assert.equal(increased.targetCostKwd, 360);
  assert.equal(increased.requiredMonthlySavingsKwd, 36);
  assert.equal(decreased.targetCostKwd, 240);
  assert.equal(decreased.requiredMonthlySavingsKwd, 24);
});

test("keeps budget calculations available when shared pricing is unavailable", () => {
  const result = calculateGoldGoal({
    monthlyIncomeKwd: 500,
    monthlyObligationsKwd: 125,
    targetWeightGrams: 5,
    durationMonths: 12,
    totalSavedKwd: 0,
    priceKwdPerGram: null,
  });

  assert.equal(result.availableMonthlyIncomeKwd, 375);
  assert.equal(result.targetCostKwd, null);
  assert.equal(result.requiredMonthlySavingsKwd, null);
  assert.equal(result.affordable, null);
});

test("validates contribution entries and rejects unsafe calculation values", () => {
  const schema = createContributionSchema({
    requiredError: "Required.",
    numberError: "Enter a valid number.",
    precisionError: "Use at most three decimal places.",
    positiveContributionError: "Contribution must be positive.",
  });

  assert.equal(schema.safeParse("10.250").success, true);
  assert.equal(schema.safeParse("").success, false);
  assert.equal(schema.safeParse("0").success, false);
  assert.equal(schema.safeParse("-1").success, false);
  assert.equal(schema.safeParse("-1").error?.issues[0]?.message, "Contribution must be positive.");
  assert.equal(schema.safeParse("abc").success, false);
  assert.equal(schema.safeParse("1.0001").success, false);
  assert.throws(() => calculateGoldGoal({
    monthlyIncomeKwd: 1e308,
    monthlyObligationsKwd: 0,
    targetWeightGrams: 1e308,
    durationMonths: 1,
    totalSavedKwd: 0,
    priceKwdPerGram: 1e308,
  }));
});

test("selects only a finite positive price for the goal's karat", () => {
  const prices = [
    { karat: 24 as const, priceKwdPerGram: 30 },
    { karat: 22 as const, priceKwdPerGram: Number.NaN },
  ];

  assert.equal(getKaratPrice(prices, 24), 30);
  assert.equal(getKaratPrice(prices, 22), null);
  assert.equal(getKaratPrice(null, 21), null);
});
