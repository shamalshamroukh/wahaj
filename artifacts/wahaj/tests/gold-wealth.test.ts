import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import {
  classifyGoldWealthSaveError,
  calculateGoldWealthPortfolio,
  calculateGoldWealthValuation,
  createGoldWealthObjectPath,
  createGoldWealthFormSchema,
  getGoldWealthPrice,
  sumWeightByCategory,
  sumWeightByKarat,
  validateGoldWealthFile,
} from "../src/lib/gold-wealth.ts";
import { safeZodResolver } from "../src/lib/safe-zod-resolver.ts";

const formMessages = {
  requiredError: "Required.",
  numberError: "Enter a valid number.",
  precisionError: "Use at most three decimal places.",
  maximumError: "Value is too large.",
  positiveWeightError: "Weight must be positive.",
  nonNegativePriceError: "Purchase price must be zero or greater.",
  dateError: "Enter a valid date.",
  choiceError: "Select one of the available options.",
  nameTooLongError: "Name is too long.",
  shopTooLongError: "Shop name is too long.",
  notesTooLongError: "Notes are too long.",
};

const validItem = {
  name: "Gold bar",
  category: "bar" as const,
  netWeightGrams: "10.000",
  karat: "24" as const,
  purchasePriceKwd: "300.000",
  purchaseDate: "2026-12-14",
  shopName: "",
  notes: "",
};

const prices = [
  { karat: 24 as const, purity: "999.9", priceKwdPerGram: 35 },
  { karat: 22 as const, purity: "916.7", priceKwdPerGram: 32 },
  { karat: 21 as const, purity: "875", priceKwdPerGram: 30 },
  { karat: 18 as const, purity: "750", priceKwdPerGram: 25 },
];

test("migration scopes private attachment reads to the current storage object", () => {
  const migration = readFileSync(
    new URL("../supabase/migrations/20261214_gold_wealth.sql", import.meta.url),
    "utf8",
  );

  assert.doesNotMatch(migration, /alter table storage\.objects enable row level security/i);
  assert.match(migration, /item\.id::text = \(storage\.foldername\(objects\.name\)\)\[2\]/);
  assert.match(migration, /item\.photo_path = objects\.name/);
  assert.match(migration, /item\.receipt_path = objects\.name/);
  assert.match(migration, /gold_wealth_photos_owner_upload[\s\S]*?storage\.foldername\(objects\.name\)[\s\S]*?item\.id::text = \(storage\.foldername\(objects\.name\)\)\[2\]/);
  assert.match(migration, /gold_wealth_receipts_owner_upload[\s\S]*?storage\.foldername\(objects\.name\)[\s\S]*?item\.id::text = \(storage\.foldername\(objects\.name\)\)\[2\]/);
});

test("builds owner/item scoped paths with safe MIME-derived extensions", () => {
  assert.equal(createGoldWealthObjectPath("user-id", "item-id", "image/png", "file-id"), "user-id/item-id/file-id.png");
  assert.equal(createGoldWealthObjectPath("user-id", "item-id", "image/jpeg", "file-id"), "user-id/item-id/file-id.jpg");
  assert.equal(createGoldWealthObjectPath("user-id", "item-id", "image/webp", "file-id"), "user-id/item-id/file-id.webp");
  assert.equal(createGoldWealthObjectPath("user-id", "item-id", "application/pdf", "file-id"), "user-id/item-id/file-id.pdf");
  assert.throws(() => createGoldWealthObjectPath("user-id", "item-id", "text/plain", "file-id"));
});

test("classifies Supabase Storage policy, file, and network errors", () => {
  assert.equal(classifyGoldWealthSaveError({
    name: "StorageApiError",
    statusCode: "403",
    error: "AccessDenied",
    message: "new row violates row-level security policy",
  }), "storagePolicy");
  assert.equal(classifyGoldWealthSaveError({ message: "mime type application/pdf is not allowed" }), "fileType");
  assert.equal(classifyGoldWealthSaveError({ statusCode: "413", message: "Payload too large" }), "fileSize");
  assert.equal(classifyGoldWealthSaveError(new TypeError("Failed to fetch")), "network");
  assert.equal(classifyGoldWealthSaveError({ message: "Database unavailable" }), "save");
});

test("validates required portfolio fields and safely rejects invalid amounts", () => {
  const schema = createGoldWealthFormSchema(formMessages);

  assert.equal(schema.safeParse(validItem).success, true);
  assert.equal(schema.safeParse({ ...validItem, netWeightGrams: "" }).success, false);
  assert.equal(schema.safeParse({ ...validItem, netWeightGrams: "abc" }).success, false);
  assert.equal(schema.safeParse({ ...validItem, netWeightGrams: "0" }).success, false);
  assert.equal(schema.safeParse({ ...validItem, netWeightGrams: "-1" }).success, false);
  assert.equal(schema.safeParse({ ...validItem, netWeightGrams: "1.0001" }).success, false);
  assert.equal(schema.safeParse({ ...validItem, netWeightGrams: "1000000000" }).success, false);
  assert.equal(schema.safeParse({ ...validItem, purchasePriceKwd: "abc" }).success, false);
  assert.equal(schema.safeParse({ ...validItem, purchasePriceKwd: "-0.001" }).success, false);
  assert.equal(schema.safeParse({ ...validItem, purchasePriceKwd: "0" }).success, true);
  assert.equal(schema.safeParse({ ...validItem, purchaseDate: "2026-02-30" }).success, false);
  assert.equal(schema.safeParse({ ...validItem, category: "unknown" }).success, false);
  assert.equal(schema.safeParse({ ...validItem, karat: "23" }).success, false);
});

test("maps Zod validation issues to friendly field errors without throwing", async () => {
  const schema = createGoldWealthFormSchema(formMessages);
  const result = await safeZodResolver(schema)(
    { ...validItem, name: "", netWeightGrams: "", purchasePriceKwd: "" },
    undefined,
    {} as never,
  );

  assert.deepEqual(result.values, {});
  assert.equal(result.errors.name?.message, "Required.");
  assert.equal(result.errors.netWeightGrams?.message, "Required.");
  assert.equal(result.errors.purchasePriceKwd?.message, "Required.");
});

test("calculates item value, unrealized gain, and safe return percentages", () => {
  assert.deepEqual(calculateGoldWealthValuation(10, 300, 35), {
    estimatedValueKwd: 350,
    profitLossKwd: 50,
    returnPercent: (50 / 300) * 100,
  });
  assert.deepEqual(calculateGoldWealthValuation(10, 0, 35), {
    estimatedValueKwd: 350,
    profitLossKwd: 350,
    returnPercent: null,
  });
  assert.deepEqual(calculateGoldWealthValuation(10, 300, null), {
    estimatedValueKwd: null,
    profitLossKwd: null,
    returnPercent: null,
  });
  assert.throws(() => calculateGoldWealthValuation(0, 300, 35));
  assert.throws(() => calculateGoldWealthValuation(-1, 300, 35));
  assert.throws(() => calculateGoldWealthValuation(1, -1, 35));
});

test("does not show a partial portfolio total when any item's price is unavailable", () => {
  const summary = calculateGoldWealthPortfolio([
    { net_weight_grams: 10, purchase_price_kwd: 300, karat: 24 },
    { net_weight_grams: 5, purchase_price_kwd: 100, karat: 22 },
  ], null);

  assert.equal(summary.totalCurrentValueKwd, null);
  assert.equal(summary.totalProfitLossKwd, null);
  assert.equal(summary.totalReturnPercent, null);
  assert.equal(summary.totalPurchaseCostKwd, 400);
  assert.equal(summary.totalWeightGrams, 15);
  assert.equal(summary.itemCount, 2);
  assert.equal(summary.completePricing, false);
});

test("aggregates portfolio totals and supports an empty portfolio without invented holdings", () => {
  const summary = calculateGoldWealthPortfolio([
    { net_weight_grams: 10, purchase_price_kwd: 300, karat: 24 },
    { net_weight_grams: 5, purchase_price_kwd: 100, karat: 22 },
  ], prices);
  const empty = calculateGoldWealthPortfolio([], null);

  assert.equal(summary.totalCurrentValueKwd, 510);
  assert.equal(summary.totalPurchaseCostKwd, 400);
  assert.equal(summary.totalProfitLossKwd, 110);
  assert.ok(Math.abs((summary.totalReturnPercent ?? 0) - 27.5) < Number.EPSILON * 128);
  assert.equal(summary.totalWeightGrams, 15);
  assert.equal(summary.itemCount, 2);
  assert.equal(empty.totalCurrentValueKwd, 0);
  assert.equal(empty.totalWeightGrams, 0);
  assert.equal(empty.itemCount, 0);
});

test("selects only finite positive shared prices and builds real chart breakdowns", () => {
  assert.equal(getGoldWealthPrice(prices, 24), 35);
  assert.equal(getGoldWealthPrice(null, 24), null);
  assert.equal(getGoldWealthPrice([{ karat: 18, priceKwdPerGram: 0, purity: "750" }], 18), null);

  const items = [
    { category: "bar" as const, karat: 24 as const, net_weight_grams: 10 },
    { category: "coin" as const, karat: 22 as const, net_weight_grams: 2 },
    { category: "bar" as const, karat: 22 as const, net_weight_grams: 3 },
  ];
  assert.deepEqual(sumWeightByCategory(items), [
    { category: "bar", weightGrams: 13, itemCount: 2 },
    { category: "coin", weightGrams: 2, itemCount: 1 },
  ]);
  assert.deepEqual(sumWeightByKarat(items), [
    { karat: 24, weightGrams: 10, itemCount: 1 },
    { karat: 22, weightGrams: 5, itemCount: 2 },
  ]);
});

test("validates private attachment MIME types, empty files, and size limits", () => {
  const messages = {
    fileTypeError: "Unsupported type.",
    fileSizeError: "File too large.",
    fileEmptyError: "File is empty.",
  };
  const photo = (type: string, size: number) => ({ type, size }) as File;

  for (const type of ["image/jpeg", "image/png", "image/webp"]) {
    assert.equal(validateGoldWealthFile(photo(type, 1024), "photo", messages), null);
    assert.equal(validateGoldWealthFile(photo(type, 1024), "receipt", messages), null);
  }
  assert.equal(validateGoldWealthFile(photo("application/pdf", 1024), "photo", messages), messages.fileTypeError);
  assert.equal(validateGoldWealthFile(photo("application/pdf", 1024), "receipt", messages), null);
  assert.equal(validateGoldWealthFile(photo("text/plain", 1024), "receipt", messages), messages.fileTypeError);
  assert.equal(validateGoldWealthFile(photo("image/png", 0), "photo", messages), messages.fileEmptyError);
  assert.equal(validateGoldWealthFile(photo("image/png", 8 * 1024 * 1024 + 1), "photo", messages), messages.fileSizeError);
  assert.equal(validateGoldWealthFile(photo("application/pdf", 15 * 1024 * 1024 + 1), "receipt", messages), messages.fileSizeError);
});
