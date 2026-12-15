import type { infer as Infer } from "zod";
import type { GenerateBaseeraReportBody } from "@workspace/api-zod/runtime";
type BaseeraReportInput = Infer<typeof GenerateBaseeraReportBody>;
type BaseeraOfferInput = BaseeraReportInput["primaryOffer"];
import { calculateGoldBalance } from "./gold-balance.ts";

export interface BaseeraOfferAnalysis {
  karat: number;
  weightGrams: number;
  offeredPriceKwd: number;
  referencePriceKwdPerGram: number;
  rawGoldValueKwd: number;
  rawGoldSharePercent: number;
  additionalCostKwd: number;
  additionalCostPercent: number;
  effectivePriceKwdPerGram: number;
  resaleValueKwd: number;
  immediateResaleGainLossKwd: number;
  breakEvenPriceKwdPerGram: number;
  requiredGoldPriceChangePercent: number;
  resaleDeductionPercent: number;
}

export interface BaseeraDeterministicAnalysis {
  purchasePurpose: BaseeraReportInput["purchasePurpose"];
  primary: BaseeraOfferAnalysis;
  comparison: BaseeraOfferAnalysis | null;
}

export function analyzeBaseeraOffer(offer: BaseeraOfferInput): BaseeraOfferAnalysis {
  const calculated = calculateGoldBalance({
    weightGrams: offer.weightGrams,
    offeredPriceKwd: offer.offeredPriceKwd,
    resaleDeductionPercent: offer.resaleDeductionPercent,
    referencePriceKwdPerGram: offer.referencePriceKwdPerGram,
  });

  return {
    karat: offer.karat,
    weightGrams: offer.weightGrams,
    offeredPriceKwd: offer.offeredPriceKwd,
    referencePriceKwdPerGram: offer.referencePriceKwdPerGram,
    rawGoldValueKwd: calculated.rawGoldValueKwd,
    rawGoldSharePercent: (calculated.rawGoldValueKwd / offer.offeredPriceKwd) * 100,
    additionalCostKwd: calculated.priceDifferenceKwd,
    additionalCostPercent: (calculated.priceDifferenceKwd / offer.offeredPriceKwd) * 100,
    effectivePriceKwdPerGram: offer.offeredPriceKwd / offer.weightGrams,
    resaleValueKwd: calculated.estimatedResaleValueKwd,
    immediateResaleGainLossKwd: calculated.estimatedResaleValueKwd - offer.offeredPriceKwd,
    breakEvenPriceKwdPerGram: calculated.estimatedBreakEvenKwdPerGram,
    requiredGoldPriceChangePercent:
      ((calculated.estimatedBreakEvenKwdPerGram / offer.referencePriceKwdPerGram) - 1) * 100,
    resaleDeductionPercent: offer.resaleDeductionPercent,
  };
}

export function analyzeBaseeraReport(input: BaseeraReportInput): BaseeraDeterministicAnalysis {
  return {
    purchasePurpose: input.purchasePurpose,
    primary: analyzeBaseeraOffer(input.primaryOffer),
    comparison: input.comparisonOffer ? analyzeBaseeraOffer(input.comparisonOffer) : null,
  };
}

export function simulateResale(
  offer: BaseeraOfferInput,
  marketChangePercent: number,
): { resaleValueKwd: number; profitLossKwd: number; simulatedPriceKwdPerGram: number } {
  if (!Number.isFinite(marketChangePercent) || marketChangePercent < -30 || marketChangePercent > 30) {
    throw new RangeError("Price simulation must be between -30% and +30%.");
  }

  const simulatedPriceKwdPerGram =
    offer.referencePriceKwdPerGram * (1 + marketChangePercent / 100);
  const resaleValueKwd =
    offer.weightGrams *
    simulatedPriceKwdPerGram *
    (1 - offer.resaleDeductionPercent / 100);

  if (![simulatedPriceKwdPerGram, resaleValueKwd].every(Number.isFinite)) {
    throw new RangeError("Simulated values exceed the supported numeric range.");
  }

  return {
    resaleValueKwd,
    profitLossKwd: resaleValueKwd - offer.offeredPriceKwd,
    simulatedPriceKwdPerGram,
  };
}
