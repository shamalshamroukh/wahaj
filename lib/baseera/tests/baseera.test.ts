import assert from "node:assert/strict";
import test from "node:test";
import type { BaseeraReportInput } from "@workspace/api-zod";
import { analyzeBaseeraOffer, analyzeBaseeraReport, simulateResale } from "../src/analysis.ts";
import { handleBaseeraReport, type BaseeraServerEnv } from "../src/service.ts";

const primaryOffer = {
  karat: 22 as const,
  weightGrams: 10,
  offeredPriceKwd: 390,
  resaleDeductionPercent: 2,
  referencePriceKwdPerGram: 36.979,
};

const reportInput: BaseeraReportInput = {
  language: "en",
  purchasePurpose: "investment",
  pricingStatus: "updated",
  goldPriceUpdatedAt: null,
  exchangeRateUpdatedAt: null,
  primaryOffer,
};

const report = {
  executiveSummary: "This offer can be reviewed using the stated price assumptions.",
  priceTransparency: "The difference separates the raw reference value from the full offer.",
  strengths: ["The weight and karat are clearly stated."],
  potentialRisks: ["Ask how the seller calculated workmanship and other charges."],
  purposeAlignment: "For savings, compare how easily the item can be valued and resold.",
  breakEvenExplanation: "Break-even is the reference price needed after the selected resale deduction.",
  sellerQuestions: [
    "Can you itemize workmanship and other charges?",
    "What resale deduction would apply to this item?",
  ],
  balancedAssessment: "The figures clarify the trade-offs but do not establish a fair market price.",
};

const env: BaseeraServerEnv = {
  OPENROUTER_API_KEY: "server-only-openrouter-key",
  VITE_SUPABASE_URL: "https://example.supabase.co",
  VITE_SUPABASE_PUBLISHABLE_KEY: "public-test-key",
};
const userId = "123e4567-e89b-42d3-a456-426614174000";
const authToken = "test-access-token-abcdefghijklmnopqrstuvwxyz";
const fixedNow = Date.parse("2026-06-30T12:34:25.000Z");

function jsonResponse(value: unknown, status = 200): Response {
  return new Response(JSON.stringify(value), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function reportProviderResponse(content: unknown): Response {
  return jsonResponse({ choices: [{ message: { content: JSON.stringify(content) } }] });
}

function createFetchSequence(responses: Response[], calls: Array<{ url: string; init?: RequestInit }> = []) {
  const fetcher: typeof fetch = async (input, init) => {
    calls.push({ url: String(input), init });
    const response = responses.shift();
    if (!response) throw new Error("Unexpected network request");
    return response;
  };
  return { fetcher, calls };
}

function successfulFetchSequence(content: unknown = report) {
  return createFetchSequence([
    jsonResponse({ id: userId }),
    new Response(null, { status: 204 }),
    jsonResponse([]),
    new Response(null, { status: 201 }),
    reportProviderResponse(content),
  ]);
}

test("calculates transparent price shares and resale break-even deterministically", () => {
  const result = analyzeBaseeraOffer(primaryOffer);

  assert.ok(Math.abs(result.rawGoldValueKwd - 369.79) < 1e-10);
  assert.ok(Math.abs(result.additionalCostKwd - 20.21) < 1e-10);
  assert.ok(Math.abs(result.rawGoldSharePercent - (369.79 / 390) * 100) < 1e-10);
  assert.equal(result.effectivePriceKwdPerGram, 39);
  assert.ok(Math.abs(result.immediateResaleGainLossKwd - (369.79 * 0.98 - 390)) < 1e-10);
  assert.ok(Math.abs(result.requiredGoldPriceChangePercent - ((390 / 9.8 / 36.979 - 1) * 100)) < 1e-10);
});

test("analyzes a second offer independently without judging fairness", () => {
  const analysis = analyzeBaseeraReport({
    ...reportInput,
    comparisonOffer: {
      karat: 24,
      weightGrams: 5,
      offeredPriceKwd: 205,
      resaleDeductionPercent: 2,
      referencePriceKwdPerGram: 40,
    },
  });

  assert.ok(analysis.comparison);
  assert.equal(analysis.primary.effectivePriceKwdPerGram, 39);
  assert.equal(analysis.comparison.effectivePriceKwdPerGram, 41);
  assert.equal(analysis.comparison.rawGoldValueKwd, 200);
});

test("simulates resale outcomes only within the requested range", () => {
  const down = simulateResale(primaryOffer, -30);
  const flat = simulateResale(primaryOffer, 0);
  const up = simulateResale(primaryOffer, 30);

  assert.ok(down.resaleValueKwd < flat.resaleValueKwd);
  assert.ok(Math.abs(flat.resaleValueKwd - (369.79 * 0.98)) < 1e-10);
  assert.ok(up.resaleValueKwd > flat.resaleValueKwd);
  assert.throws(() => simulateResale(primaryOffer, 31), RangeError);
});

test("requires a bearer session before calling Supabase or OpenRouter", async () => {
  const { fetcher, calls } = successfulFetchSequence();
  const result = await handleBaseeraReport({
    body: reportInput,
    env,
    fetcher,
    now: () => fixedNow,
  });

  assert.equal(result.status, 401);
  assert.equal(calls.length, 0);
});

test("rejects invalid input before making network requests", async () => {
  const { fetcher, calls } = successfulFetchSequence();
  const result = await handleBaseeraReport({
    body: { ...reportInput, primaryOffer: { ...primaryOffer, weightGrams: -1 } },
    authorization: `Bearer ${authToken}`,
    env,
    fetcher,
    now: () => fixedNow,
  });

  assert.equal(result.status, 400);
  assert.equal(calls.length, 0);
});

test("rejects undeclared fields at both request and offer levels", async () => {
  const root = await handleBaseeraReport({
    body: { ...reportInput, unexpected: "ignored data" },
    authorization: `Bearer ${authToken}`,
    env,
    fetcher: async () => {
      throw new Error("Network must not be called");
    },
    now: () => fixedNow,
  });
  const nested = await handleBaseeraReport({
    body: {
      ...reportInput,
      primaryOffer: { ...primaryOffer, unexpected: "ignored data" },
    },
    authorization: `Bearer ${authToken}`,
    env,
    fetcher: async () => {
      throw new Error("Network must not be called");
    },
    now: () => fixedNow,
  });

  assert.equal(root.status, 400);
  assert.equal(nested.status, 400);
});

test("validates the user, reserves a bounded usage slot, and validates the AI report", async () => {
  const { fetcher, calls } = successfulFetchSequence();
  const result = await handleBaseeraReport({
    body: reportInput,
    authorization: `Bearer ${authToken}`,
    env,
    fetcher,
    now: () => fixedNow,
  });

  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { report });
  assert.equal(calls.length, 5);
  assert.match(calls[0].url, /\/auth\/v1\/user$/);
  assert.equal(new Headers(calls[0].init?.headers).get("authorization"), `Bearer ${authToken}`);
  assert.equal(calls[1].init?.method, "DELETE");
  assert.equal(calls[2].init?.method, "GET");
  assert.equal(calls[3].init?.method, "POST");
  assert.match(calls[4].url, /openrouter\.ai\/api\/v1\/chat\/completions$/);
  assert.equal(new Headers(calls[4].init?.headers).get("authorization"), `Bearer ${env.OPENROUTER_API_KEY}`);
  assert.equal(JSON.stringify(calls[4].init?.body).includes(authToken), false);
});

test("enforces the per-minute report limit before contacting OpenRouter", async () => {
  const { fetcher, calls } = createFetchSequence([
    jsonResponse({ id: userId }),
    new Response(null, { status: 204 }),
    jsonResponse([1, 2, 3].map((slot) => ({
      minute_bucket: "2026-06-30T12:34:00.000Z",
      minute_slot: slot,
      day_slot: slot,
    }))),
  ]);
  const result = await handleBaseeraReport({
    body: reportInput,
    authorization: `Bearer ${authToken}`,
    env,
    fetcher,
    now: () => fixedNow,
  });

  assert.equal(result.status, 429);
  assert.equal(result.headers?.["retry-after"], "35");
  assert.equal(calls.length, 3);
});

test("fails closed when the Supabase usage limiter is unavailable", async () => {
  const { fetcher, calls } = createFetchSequence([
    jsonResponse({ id: userId }),
    new Response(null, { status: 204 }),
    jsonResponse({ message: "not available" }, 500),
  ]);
  const result = await handleBaseeraReport({
    body: reportInput,
    authorization: `Bearer ${authToken}`,
    env,
    fetcher,
    now: () => fixedNow,
  });

  assert.equal(result.status, 503);
  assert.equal(calls.length, 3);
});

test("rejects malformed AI output and does not return fabricated report content", async () => {
  const { fetcher } = successfulFetchSequence({ executiveSummary: "Only one field." });
  const result = await handleBaseeraReport({
    body: reportInput,
    authorization: `Bearer ${authToken}`,
    env,
    fetcher,
    now: () => fixedNow,
  });

  assert.equal(result.status, 502);
  assert.deepEqual(result.body, { error: "BASEERA returned an invalid report. Please retry." });
});

test("allows referencing the offer karat while rejecting financial numbers in AI narrative", async () => {
  const { fetcher } = successfulFetchSequence({
    ...report,
    executiveSummary: "This 22-karat gold offer can be reviewed using the stated reference assumptions.",
  });
  const result = await handleBaseeraReport({
    body: reportInput,
    authorization: `Bearer ${authToken}`,
    env,
    fetcher,
    now: () => fixedNow,
  });

  assert.equal(result.status, 200);
});

test("rejects numeric claims in AI narrative so app calculations remain authoritative", async () => {
  const { fetcher } = successfulFetchSequence({
    ...report,
    executiveSummary: "This offer costs 390 KWD before any resale.",
  });
  const result = await handleBaseeraReport({
    body: reportInput,
    authorization: `Bearer ${authToken}`,
    env,
    fetcher,
    now: () => fixedNow,
  });

  assert.equal(result.status, 502);
});

test("returns a recoverable error when the AI provider fails", async () => {
  const { fetcher, calls } = createFetchSequence([
    jsonResponse({ id: userId }),
    new Response(null, { status: 204 }),
    jsonResponse([]),
    new Response(null, { status: 201 }),
    jsonResponse({ error: { message: "provider unavailable" } }, 503),
  ]);
  const result = await handleBaseeraReport({
    body: reportInput,
    authorization: `Bearer ${authToken}`,
    env,
    fetcher,
    now: () => fixedNow,
  });

  assert.equal(result.status, 503);
  assert.equal(calls.length, 5);
  assert.equal("report" in result.body, false);
});

test("does not attempt AI calls when the server-side key is missing", async () => {
  const { fetcher, calls } = successfulFetchSequence();
  const result = await handleBaseeraReport({
    body: reportInput,
    authorization: `Bearer ${authToken}`,
    env: { ...env, OPENROUTER_API_KEY: undefined },
    fetcher,
    now: () => fixedNow,
  });

  assert.equal(result.status, 503);
  assert.equal(calls.length, 0);
});
