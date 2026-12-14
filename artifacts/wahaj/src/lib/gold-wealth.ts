import { z } from "zod";
import type { GoldKaratPrice, Karat } from "./gold-pricing";

export const GOLD_WEALTH_CATEGORIES = [
  "bar",
  "coin",
  "necklace",
  "bracelet",
  "ring",
  "earrings",
  "other",
] as const;

export type GoldWealthCategory = (typeof GOLD_WEALTH_CATEGORIES)[number];

export type GoldWealthFormValues = {
  name: string;
  category: GoldWealthCategory;
  netWeightGrams: string;
  karat: "24" | "22" | "21" | "18";
  purchasePriceKwd: string;
  purchaseDate: string;
  shopName: string;
  notes: string;
};

export interface GoldWealthFormMessages {
  requiredError: string;
  numberError: string;
  precisionError: string;
  maximumError: string;
  positiveWeightError: string;
  nonNegativePriceError: string;
  dateError: string;
  choiceError: string;
  nameTooLongError: string;
  shopTooLongError: string;
  notesTooLongError: string;
}

export interface GoldWealthValuation {
  estimatedValueKwd: number | null;
  profitLossKwd: number | null;
  returnPercent: number | null;
}

export interface GoldWealthPortfolioSummary {
  totalCurrentValueKwd: number | null;
  totalPurchaseCostKwd: number;
  totalProfitLossKwd: number | null;
  totalReturnPercent: number | null;
  totalWeightGrams: number;
  itemCount: number;
  completePricing: boolean;
}

export type GoldWealthSaveErrorKind =
  | "storagePolicy"
  | "fileType"
  | "fileSize"
  | "network"
  | "save";

const THREE_DECIMAL_PATTERN = /^(?:\d+|\d*\.\d{1,3})$/;

function amountField(messages: GoldWealthFormMessages, minimum: number, rangeError: string) {
  return z
    .string()
    .trim()
    .min(1, messages.requiredError)
    .refine((value) => Number.isFinite(Number(value)), messages.numberError)
    .refine((value) => Number(value) >= minimum, rangeError)
    .refine((value) => Number(value) <= 999_999_999.999, messages.maximumError)
    .refine((value) => THREE_DECIMAL_PATTERN.test(value), messages.precisionError);
}

export function createGoldWealthFormSchema(messages: GoldWealthFormMessages) {
  return z.object({
    name: z
      .string()
      .trim()
      .min(1, messages.requiredError)
      .max(120, messages.nameTooLongError),
    category: z.enum(GOLD_WEALTH_CATEGORIES, { error: messages.choiceError }),
    netWeightGrams: amountField(messages, Number.MIN_VALUE, messages.positiveWeightError),
    karat: z.enum(["24", "22", "21", "18"], { error: messages.choiceError }),
    purchasePriceKwd: amountField(messages, 0, messages.nonNegativePriceError),
    purchaseDate: z
      .string()
      .trim()
      .min(1, messages.requiredError)
      .refine((value) => {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
        const parsed = new Date(`${value}T00:00:00.000Z`);
        return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
      }, messages.dateError),
    shopName: z.string().trim().max(120, messages.shopTooLongError),
    notes: z.string().trim().max(2000, messages.notesTooLongError),
  });
}

export function validateGoldWealthFile(
  file: File,
  kind: "photo" | "receipt",
  messages: {
    fileTypeError: string;
    fileSizeError: string;
    fileEmptyError: string;
  },
): string | null {
  if (file.size <= 0) return messages.fileEmptyError;

  const allowedTypes = kind === "photo"
    ? new Set(["image/jpeg", "image/png", "image/webp"])
    : new Set(["application/pdf", "image/jpeg", "image/png", "image/webp"]);
  const maxSize = kind === "photo" ? 8 * 1024 * 1024 : 15 * 1024 * 1024;

  if (!allowedTypes.has(file.type)) return messages.fileTypeError;
  if (file.size > maxSize) return messages.fileSizeError;
  return null;
}

const MIME_EXTENSION: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export function createGoldWealthObjectPath(
  userId: string,
  itemId: string,
  mimeType: string,
  fileId = crypto.randomUUID(),
) {
  const extension = MIME_EXTENSION[mimeType];
  if (!extension) throw new Error("Unsupported file type.");
  return `${userId}/${itemId}/${fileId}.${extension}`;
}

export function classifyGoldWealthSaveError(error: unknown): GoldWealthSaveErrorKind {
  const fragments: string[] = [];
  const visited = new Set<object>();

  function collect(value: unknown, depth = 0) {
    if (depth > 3 || value == null) return;
    if (typeof value === "string" || typeof value === "number") {
      fragments.push(String(value));
      return;
    }
    if (typeof value !== "object" || visited.has(value)) return;
    visited.add(value);
    for (const key of ["name", "message", "error", "code", "errorCode", "status", "statusCode", "cause"]) {
      collect((value as Record<string, unknown>)[key], depth + 1);
    }
  }

  collect(error);
  const details = fragments.join(" ").toLowerCase();

  if (/row.level security|row level security|accessdenied|\b42501\b|(?:status|statuscode)?\s*[:=]?\s*403\b/.test(details)) {
    return "storagePolicy";
  }
  if (/mime|content.?type|file.?type|unsupported media/.test(details)) return "fileType";
  if (/file.?size|too large|entity too large|payload too large|\b413\b/.test(details)) return "fileSize";
  if (/failed to fetch|network|timeout|offline/.test(details)) return "network";
  return "save";
}

export function getGoldWealthPrice(
  prices: GoldKaratPrice[] | null,
  karat: Karat,
): number | null {
  const price = prices?.find((entry) => entry.karat === karat)?.priceKwdPerGram ?? null;
  return price !== null && Number.isFinite(price) && price > 0 ? price : null;
}

export function calculateGoldWealthValuation(
  netWeightGrams: number,
  purchasePriceKwd: number,
  priceKwdPerGram: number | null,
): GoldWealthValuation {
  if (
    !Number.isFinite(netWeightGrams) ||
    netWeightGrams <= 0 ||
    !Number.isFinite(purchasePriceKwd) ||
    purchasePriceKwd < 0
  ) {
    throw new RangeError("Gold Wealth item values are invalid.");
  }

  if (priceKwdPerGram === null) {
    return { estimatedValueKwd: null, profitLossKwd: null, returnPercent: null };
  }
  if (!Number.isFinite(priceKwdPerGram) || priceKwdPerGram <= 0) {
    throw new RangeError("Gold reference price must be a positive finite number.");
  }

  const estimatedValueKwd = netWeightGrams * priceKwdPerGram;
  const profitLossKwd = estimatedValueKwd - purchasePriceKwd;
  if (!Number.isFinite(estimatedValueKwd) || !Number.isFinite(profitLossKwd)) {
    throw new RangeError("Gold Wealth valuation exceeds the supported numeric range.");
  }

  return {
    estimatedValueKwd,
    profitLossKwd,
    returnPercent: purchasePriceKwd > 0 ? (profitLossKwd / purchasePriceKwd) * 100 : null,
  };
}

export function calculateGoldWealthPortfolio(
  items: Array<{
    net_weight_grams: number;
    purchase_price_kwd: number;
    karat: Karat;
  }>,
  prices: GoldKaratPrice[] | null,
): GoldWealthPortfolioSummary {
  let totalPurchaseCostKwd = 0;
  let totalWeightGrams = 0;
  let totalCurrentValueKwd = 0;
  let completePricing = true;

  for (const item of items) {
    const weight = Number(item.net_weight_grams);
    const purchaseCost = Number(item.purchase_price_kwd);
    const price = getGoldWealthPrice(prices, item.karat);
    const valuation = calculateGoldWealthValuation(weight, purchaseCost, price);

    totalPurchaseCostKwd += purchaseCost;
    totalWeightGrams += weight;
    if (valuation.estimatedValueKwd === null) {
      completePricing = false;
    } else {
      totalCurrentValueKwd += valuation.estimatedValueKwd;
    }
  }

  if (
    !Number.isFinite(totalPurchaseCostKwd) ||
    !Number.isFinite(totalWeightGrams) ||
    !Number.isFinite(totalCurrentValueKwd)
  ) {
    throw new RangeError("Gold Wealth portfolio exceeds the supported numeric range.");
  }

  const currentValue = items.length === 0
    ? 0
    : completePricing
      ? totalCurrentValueKwd
      : null;
  const totalProfitLossKwd = currentValue === null ? null : currentValue - totalPurchaseCostKwd;
  return {
    totalCurrentValueKwd: currentValue,
    totalPurchaseCostKwd,
    totalProfitLossKwd,
    totalReturnPercent:
      totalProfitLossKwd !== null && totalPurchaseCostKwd > 0
        ? (totalProfitLossKwd / totalPurchaseCostKwd) * 100
        : null,
    totalWeightGrams,
    itemCount: items.length,
    completePricing: items.length === 0 || completePricing,
  };
}

export function sumWeightByCategory(
  items: Array<{ category: GoldWealthCategory; net_weight_grams: number }>,
) {
  return GOLD_WEALTH_CATEGORIES.map((category) => ({
    category,
    weightGrams: items
      .filter((item) => item.category === category)
      .reduce((sum, item) => sum + Number(item.net_weight_grams), 0),
    itemCount: items.filter((item) => item.category === category).length,
  })).filter((entry) => entry.itemCount > 0);
}

export function sumWeightByKarat(
  items: Array<{ karat: Karat; net_weight_grams: number }>,
) {
  return ([24, 22, 21, 18] as const)
    .map((karat) => ({
      karat,
      weightGrams: items
        .filter((item) => item.karat === karat)
        .reduce((sum, item) => sum + Number(item.net_weight_grams), 0),
      itemCount: items.filter((item) => item.karat === karat).length,
    }))
    .filter((entry) => entry.itemCount > 0);
}
