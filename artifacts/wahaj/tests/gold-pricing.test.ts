import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateKaratPrices,
  createGoldPricingService,
  EXCHANGE_RATE_ENDPOINT,
  GOLD_PRICE_CACHE_MS,
  GOLD_PRICE_ENDPOINT,
} from "../src/lib/gold-pricing.ts";

class MemoryStorage {
  private values = new Map<string, string>();

  getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  setItem(key: string, value: string) {
    this.values.set(key, value);
  }

  removeItem(key: string) {
    this.values.delete(key);
  }
}

function jsonResponse(payload: unknown, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { "content-type": "application/json" },
  });
}

function makeProviderFetcher(now: () => number, options: { failGold?: () => boolean } = {}) {
  let calls = 0;
  const fetcher: typeof fetch = async (input) => {
    calls += 1;
    const url = String(input);
    if (url === GOLD_PRICE_ENDPOINT) {
      if (options.failGold?.()) throw new Error("Gold provider unavailable");
      return jsonResponse({ price: 3000, updatedAt: new Date(now()).toISOString() });
    }
    if (url === EXCHANGE_RATE_ENDPOINT) {
      return jsonResponse({
        result: "success",
        base_code: "USD",
        rates: { KWD: 0.3 },
        time_last_update_utc: new Date(now()).toUTCString(),
        time_next_update_unix: Math.floor(now() / 1000) + 86400,
      });
    }
    throw new Error(`Unexpected provider URL: ${url}`);
  };
  return { fetcher, get calls() { return calls; } };
}

test("calculates each karat from full-precision 24K KWD per gram", () => {
  const prices = calculateKaratPrices(3000, 0.3);
  const price24 = (3000 * 0.3) / 31.1034768;

  assert.equal(prices.length, 4);
  assert.equal(prices[0].karat, 24);
  assert.equal(prices[0].priceKwdPerGram, price24);
  assert.equal(prices[1].priceKwdPerGram, price24 * (22 / 24));
  assert.equal(prices[2].priceKwdPerGram, price24 * (21 / 24));
  assert.equal(prices[3].priceKwdPerGram, price24 * (18 / 24));
  assert.throws(() => calculateKaratPrices(Number.NaN, 0.3));
  assert.throws(() => calculateKaratPrices(3000, 0));
});

test("fetches both providers once, then reuses fresh cache", async () => {
  let nowValue = Date.parse("2026-12-14T12:00:00Z");
  const now = () => nowValue;
  const mock = makeProviderFetcher(now);
  const service = createGoldPricingService({ fetcher: mock.fetcher, storage: new MemoryStorage(), now });

  const first = await service.load();
  assert.equal(first.status, "updated");
  assert.equal(first.prices?.length, 4);
  assert.equal(first.prices?.[0].priceKwdPerGram.toFixed(3), "28.936");
  assert.equal(mock.calls, 2);

  nowValue += 60_000;
  const second = await service.load();
  assert.equal(second.status, "cached");
  assert.equal(mock.calls, 2);
});

test("refreshes gold on its five-minute schedule but keeps the daily exchange rate", async () => {
  let nowValue = Date.parse("2026-12-14T12:00:00Z");
  const now = () => nowValue;
  const mock = makeProviderFetcher(now);
  const service = createGoldPricingService({ fetcher: mock.fetcher, storage: new MemoryStorage(), now });

  await service.load();
  nowValue += GOLD_PRICE_CACHE_MS + 1;
  const refreshed = await service.load();

  assert.equal(refreshed.status, "updated");
  assert.equal(mock.calls, 3);
});

test("uses the last successful cached prices and marks them stale after a provider failure", async () => {
  let nowValue = Date.parse("2026-12-14T12:00:00Z");
  let shouldFailGold = false;
  const now = () => nowValue;
  const mock = makeProviderFetcher(now, { failGold: () => shouldFailGold });
  const service = createGoldPricingService({ fetcher: mock.fetcher, storage: new MemoryStorage(), now });

  const fresh = await service.load();
  nowValue += GOLD_PRICE_CACHE_MS + 1;
  shouldFailGold = true;
  const stale = await service.load();

  assert.equal(stale.status, "stale");
  assert.deepEqual(stale.prices, fresh.prices);
});

test("shows no fabricated prices when neither provider data is available", async () => {
  const service = createGoldPricingService({
    fetcher: async () => {
      throw new Error("network unavailable");
    },
    storage: new MemoryStorage(),
    now: () => Date.parse("2026-12-14T12:00:00Z"),
  });

  const result = await service.load();
  assert.equal(result.status, "unavailable");
  assert.equal(result.prices, null);
});

test("reuses valid cache stored by a prior service instance", async () => {
  let nowValue = Date.parse("2026-12-14T12:00:00Z");
  const now = () => nowValue;
  const storage = new MemoryStorage();
  const mock = makeProviderFetcher(now);

  await createGoldPricingService({ fetcher: mock.fetcher, storage, now }).load();
  nowValue += 2 * 60_000;
  const restored = await createGoldPricingService({ fetcher: mock.fetcher, storage, now }).load();

  assert.equal(restored.status, "cached");
  assert.equal(mock.calls, 2);
});

test("manual refresh bypasses both provider caches", async () => {
  const now = () => Date.parse("2026-12-14T12:00:00Z");
  const mock = makeProviderFetcher(now);
  const service = createGoldPricingService({ fetcher: mock.fetcher, storage: new MemoryStorage(), now });

  await service.load();
  const refreshed = await service.load(true);

  assert.equal(refreshed.status, "updated");
  assert.equal(mock.calls, 4);
});

test("rejects malformed provider payloads instead of fabricating a quote", async () => {
  const service = createGoldPricingService({
    fetcher: async (input) => String(input) === GOLD_PRICE_ENDPOINT
      ? jsonResponse({ price: -1, updatedAt: "not-a-date" })
      : jsonResponse({
          result: "success",
          base_code: "USD",
          rates: { KWD: "invalid" },
          time_last_update_utc: "not-a-date",
          time_next_update_unix: 1,
        }),
    storage: new MemoryStorage(),
    now: () => Date.parse("2026-12-14T12:00:00Z"),
  });

  const result = await service.load();
  assert.equal(result.status, "unavailable");
  assert.equal(result.prices, null);
});
