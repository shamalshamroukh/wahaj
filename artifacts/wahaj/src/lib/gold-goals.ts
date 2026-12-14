import { z } from "zod";
import type { Karat } from "./gold-pricing";

export type GoldGoalFormValues = {
  monthlyIncomeKwd: string;
  monthlyObligationsKwd: string;
  targetWeightGrams: string;
  targetKarat: "24" | "22" | "21" | "18";
  durationMonths: string;
};

export interface GoldGoalFormMessages {
  requiredError: string;
  numberError: string;
  precisionError: string;
  nonNegativeError: string;
  positiveWeightError: string;
  positiveDurationError: string;
}

export interface GoldGoalCalculationInput {
  monthlyIncomeKwd: number;
  monthlyObligationsKwd: number;
  targetWeightGrams: number;
  durationMonths: number;
  totalSavedKwd: number;
  priceKwdPerGram: number | null;
  priceChangePercent?: number;
}

export interface GoldGoalCalculation {
  targetCostKwd: number | null;
  availableMonthlyIncomeKwd: number;
  requiredMonthlySavingsKwd: number | null;
  remainingMonthlyBudgetKwd: number | null;
  totalSavedKwd: number;
  remainingAmountKwd: number | null;
  progressPercent: number | null;
  affordable: boolean | null;
}

const KWD_DECIMAL_PATTERN = /^(?:\d+|\d*\.\d{1,3})$/;

function numericText(messages: GoldGoalFormMessages, error: string, min: number) {
  return z
    .string()
    .trim()
    .min(1, messages.requiredError)
    .refine((value) => Number.isFinite(Number(value)), messages.numberError)
    .refine((value) => Number(value) >= min, error)
    .refine((value) => KWD_DECIMAL_PATTERN.test(value), messages.precisionError);
}

export function createGoldGoalFormSchema(messages: GoldGoalFormMessages) {
  return z.object({
    monthlyIncomeKwd: numericText(messages, messages.nonNegativeError, 0),
    monthlyObligationsKwd: numericText(messages, messages.nonNegativeError, 0),
    targetWeightGrams: numericText(messages, messages.positiveWeightError, Number.MIN_VALUE),
    targetKarat: z.enum(["24", "22", "21", "18"]),
    durationMonths: z
      .string()
      .trim()
      .min(1, messages.requiredError)
      .refine((value) => Number.isFinite(Number(value)), messages.numberError)
      .refine((value) => Number.isSafeInteger(Number(value)) && Number(value) > 0, messages.positiveDurationError),
  });
}

export function createContributionSchema(messages: {
  requiredError: string;
  numberError: string;
  precisionError: string;
  positiveContributionError: string;
}) {
  return z
    .string()
    .trim()
    .min(1, messages.requiredError)
    .refine((value) => Number.isFinite(Number(value)), messages.numberError)
    .refine((value) => Number(value) > 0, messages.positiveContributionError)
    .refine((value) => KWD_DECIMAL_PATTERN.test(value), messages.precisionError);
}

export function calculateGoldGoal(
  input: GoldGoalCalculationInput,
): GoldGoalCalculation {
  const {
    monthlyIncomeKwd,
    monthlyObligationsKwd,
    targetWeightGrams,
    durationMonths,
    totalSavedKwd,
    priceKwdPerGram,
    priceChangePercent = 0,
  } = input;

  if (
    !Number.isFinite(monthlyIncomeKwd) ||
    monthlyIncomeKwd < 0 ||
    !Number.isFinite(monthlyObligationsKwd) ||
    monthlyObligationsKwd < 0 ||
    !Number.isFinite(targetWeightGrams) ||
    targetWeightGrams <= 0 ||
    !Number.isSafeInteger(durationMonths) ||
    durationMonths <= 0 ||
    !Number.isFinite(totalSavedKwd) ||
    totalSavedKwd < 0 ||
    !Number.isFinite(priceChangePercent) ||
    priceChangePercent < -50 ||
    priceChangePercent > 50
  ) {
    throw new RangeError("Gold Goals calculation inputs are invalid.");
  }

  const availableMonthlyIncomeKwd = monthlyIncomeKwd - monthlyObligationsKwd;
  if (priceKwdPerGram === null) {
    return {
      targetCostKwd: null,
      availableMonthlyIncomeKwd,
      requiredMonthlySavingsKwd: null,
      remainingMonthlyBudgetKwd: null,
      totalSavedKwd,
      remainingAmountKwd: null,
      progressPercent: null,
      affordable: null,
    };
  }
  if (!Number.isFinite(priceKwdPerGram) || priceKwdPerGram <= 0) {
    throw new RangeError("Gold price must be a positive finite number.");
  }

  const hypotheticalPrice = priceKwdPerGram * (1 + priceChangePercent / 100);
  const targetCostKwd = targetWeightGrams * hypotheticalPrice;
  const remainingAmountKwd = Math.max(targetCostKwd - totalSavedKwd, 0);
  const requiredMonthlySavingsKwd = remainingAmountKwd / durationMonths;
  const remainingMonthlyBudgetKwd = availableMonthlyIncomeKwd - requiredMonthlySavingsKwd;
  const progressPercent = Math.min((totalSavedKwd / targetCostKwd) * 100, 100);

  if (
    ![
      hypotheticalPrice,
      targetCostKwd,
      remainingAmountKwd,
      requiredMonthlySavingsKwd,
      remainingMonthlyBudgetKwd,
      progressPercent,
    ].every(Number.isFinite)
  ) {
    throw new RangeError("Gold Goals calculation exceeds the supported numeric range.");
  }

  return {
    targetCostKwd,
    availableMonthlyIncomeKwd,
    requiredMonthlySavingsKwd,
    remainingMonthlyBudgetKwd,
    totalSavedKwd,
    remainingAmountKwd,
    progressPercent,
    affordable: requiredMonthlySavingsKwd === 0 || requiredMonthlySavingsKwd <= availableMonthlyIncomeKwd,
  };
}

export function getKaratPrice(
  prices: Array<{ karat: Karat; priceKwdPerGram: number }> | null,
  karat: Karat,
) {
  const price = prices?.find((item) => item.karat === karat)?.priceKwdPerGram ?? null;
  return price !== null && Number.isFinite(price) && price > 0 ? price : null;
}
