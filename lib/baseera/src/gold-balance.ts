import { z } from "zod";

export interface GoldBalanceInputs {
  weightGrams: number;
  offeredPriceKwd: number;
  resaleDeductionPercent: number;
}

export interface GoldBalanceValidation {
  weightValid: boolean;
  offerValid: boolean;
  deductionValid: boolean;
  valid: boolean;
}

export interface GoldBalanceResult {
  rawGoldValueKwd: number;
  priceDifferenceKwd: number;
  priceDifferencePercent: number;
  estimatedResaleValueKwd: number;
  estimatedBreakEvenKwdPerGram: number;
}

export function createGoldBalanceFormSchema(copy: {
  requiredError: string;
  numberError: string;
  weightError: string;
  offerError: string;
  deductionError: string;
}) {
  const positiveNumberText = (rangeError: string) =>
    z
      .string()
      .trim()
      .min(1, copy.requiredError)
      .refine((value) => Number.isFinite(Number(value)), copy.numberError)
      .refine((value) => Number(value) > 0, rangeError);

  const deductionText = z
    .string()
    .trim()
    .min(1, copy.requiredError)
    .refine((value) => Number.isFinite(Number(value)), copy.numberError)
    .refine((value) => Number(value) >= 0 && Number(value) < 100, copy.deductionError);

  return z.object({
    karat: z.enum(["24", "22", "21", "18"]),
    weight: positiveNumberText(copy.weightError),
    offer: positiveNumberText(copy.offerError),
    deduction: deductionText,
  });
}

export function validateGoldBalanceInputs(inputs: GoldBalanceInputs): GoldBalanceValidation {
  const weightValid = Number.isFinite(inputs.weightGrams) && inputs.weightGrams > 0;
  const offerValid = Number.isFinite(inputs.offeredPriceKwd) && inputs.offeredPriceKwd > 0;
  const deductionValid =
    Number.isFinite(inputs.resaleDeductionPercent) &&
    inputs.resaleDeductionPercent >= 0 &&
    inputs.resaleDeductionPercent < 100;

  return {
    weightValid,
    offerValid,
    deductionValid,
    valid: weightValid && offerValid && deductionValid,
  };
}

export function calculateGoldBalance(
  inputs: GoldBalanceInputs & { referencePriceKwdPerGram: number },
): GoldBalanceResult {
  if (!validateGoldBalanceInputs(inputs).valid) {
    throw new RangeError("Gold Balance inputs are invalid.");
  }
  if (!Number.isFinite(inputs.referencePriceKwdPerGram) || inputs.referencePriceKwdPerGram <= 0) {
    throw new RangeError("Reference price must be a positive finite number.");
  }

  const rawGoldValueKwd = inputs.weightGrams * inputs.referencePriceKwdPerGram;
  const priceDifferenceKwd = inputs.offeredPriceKwd - rawGoldValueKwd;
  const resaleFactor = 1 - inputs.resaleDeductionPercent / 100;
  const priceDifferencePercent = (priceDifferenceKwd / rawGoldValueKwd) * 100;
  const estimatedResaleValueKwd = rawGoldValueKwd * resaleFactor;
  const estimatedBreakEvenKwdPerGram =
    inputs.offeredPriceKwd / (inputs.weightGrams * resaleFactor);

  if (
    ![
      rawGoldValueKwd,
      priceDifferenceKwd,
      priceDifferencePercent,
      estimatedResaleValueKwd,
      estimatedBreakEvenKwdPerGram,
    ].every(Number.isFinite)
  ) {
    throw new RangeError("Calculated values exceed the supported numeric range.");
  }

  return {
    rawGoldValueKwd,
    priceDifferenceKwd,
    priceDifferencePercent,
    estimatedResaleValueKwd,
    estimatedBreakEvenKwdPerGram,
  };
}
