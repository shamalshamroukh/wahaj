export const GOLD_PRICE_ENDPOINT = "https://api.gold-api.com/price/XAU";
export const EXCHANGE_RATE_ENDPOINT = "https://open.er-api.com/v6/latest/USD";
export const GOLD_PRICE_CACHE_MS = 5 * 60 * 1000;
export const EXCHANGE_RATE_FALLBACK_CACHE_MS = 24 * 60 * 60 * 1000;
export const GRAMS_PER_TROY_OUNCE = 31.1034768;

export type Karat = 24 | 22 | 21 | 18;
export type PricingStatus = "loading" | "updated" | "cached" | "stale" | "unavailable";

export interface GoldKaratPrice {
  karat: Karat;
  purity: string;
  priceKwdPerGram: number;
}

export interface GoldPricingSnapshot {
  status: PricingStatus;
  prices: GoldKaratPrice[] | null;
  goldUsdPerOunce: number | null;
  usdToKwd: number | null;
  goldUpdatedAt: string | null;
  exchangeRateUpdatedAt: string | null;
}

interface GoldCacheEntry {
  priceUsdPerOunce: number;
  updatedAt: string;
  fetchedAt: number;
}

interface ExchangeCacheEntry {
  usdToKwd: number;
  updatedAt: string;
  refreshAfter: number;
}

interface PricingCache {
  gold: GoldCacheEntry | null;
  exchange: ExchangeCacheEntry | null;
}

interface PricingStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

interface GoldPricingServiceOptions {
  fetcher?: typeof fetch;
  storage?: PricingStorage | null;
  now?: () => number;
}

const CACHE_KEY = "wahaj:gold-pricing:v1";
const FETCH_TIMEOUT_MS = 12_000;
const PURITIES: Record<Karat, string> = {
  24: "999.9",
  22: "916.7",
  21: "875",
  18: "750",
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseFinitePositive(value: unknown): number | null {
  const parsed = typeof value === "number" ? value : Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

function isValidTimestamp(value: unknown): value is string {
  return typeof value === "string" && Number.isFinite(Date.parse(value));
}

function browserStorage(): PricingStorage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function readCache(storage: PricingStorage | null): PricingCache {
  if (!storage) return { gold: null, exchange: null };

  try {
    const raw = storage.getItem(CACHE_KEY);
    if (!raw) return { gold: null, exchange: null };
    const saved: unknown = JSON.parse(raw);
    if (!isRecord(saved)) return { gold: null, exchange: null };

    const goldValue = saved.gold;
    const gold =
      isRecord(goldValue) &&
      parseFinitePositive(goldValue.priceUsdPerOunce) !== null &&
      isValidTimestamp(goldValue.updatedAt) &&
      typeof goldValue.fetchedAt === "number" &&
      Number.isFinite(goldValue.fetchedAt)
        ? {
            priceUsdPerOunce: Number(goldValue.priceUsdPerOunce),
            updatedAt: goldValue.updatedAt,
            fetchedAt: goldValue.fetchedAt,
          }
        : null;

    const exchangeValue = saved.exchange;
    const exchange =
      isRecord(exchangeValue) &&
      parseFinitePositive(exchangeValue.usdToKwd) !== null &&
      isValidTimestamp(exchangeValue.updatedAt) &&
      typeof exchangeValue.refreshAfter === "number" &&
      Number.isFinite(exchangeValue.refreshAfter)
        ? {
            usdToKwd: Number(exchangeValue.usdToKwd),
            updatedAt: exchangeValue.updatedAt,
            refreshAfter: exchangeValue.refreshAfter,
          }
        : null;

    return { gold, exchange };
  } catch {
    try {
      storage.removeItem(CACHE_KEY);
    } catch {
      // Storage can be unavailable in restricted browser contexts.
    }
    return { gold: null, exchange: null };
  }
}

export function calculateKaratPrices(goldUsdPerOunce: number, usdToKwd: number): GoldKaratPrice[] {
  if (!Number.isFinite(goldUsdPerOunce) || goldUsdPerOunce <= 0) {
    throw new Error("Gold spot price must be a positive finite number.");
  }
  if (!Number.isFinite(usdToKwd) || usdToKwd <= 0) {
    throw new Error("USD-to-KWD exchange rate must be a positive finite number.");
  }

  const price24K = (goldUsdPerOunce * usdToKwd) / GRAMS_PER_TROY_OUNCE;
  return ([24, 22, 21, 18] as const).map((karat) => ({
    karat,
    purity: PURITIES[karat],
    priceKwdPerGram: price24K * (karat / 24),
  }));
}

function parseGoldResponse(payload: unknown, fetchedAt: number): GoldCacheEntry {
  if (!isRecord(payload)) throw new Error("Gold price response is not an object.");
  const priceUsdPerOunce = parseFinitePositive(payload.price);
  if (priceUsdPerOunce === null || !isValidTimestamp(payload.updatedAt)) {
    throw new Error("Gold price response is missing a valid price or update time.");
  }
  return { priceUsdPerOunce, updatedAt: payload.updatedAt, fetchedAt };
}

function parseExchangeResponse(payload: unknown, now: number): ExchangeCacheEntry {
  if (!isRecord(payload) || payload.result !== "success" || payload.base_code !== "USD" || !isRecord(payload.rates)) {
    throw new Error("Exchange rate response is invalid.");
  }

  const usdToKwd = parseFinitePositive(payload.rates.KWD);
  if (usdToKwd === null || !isValidTimestamp(payload.time_last_update_utc)) {
    throw new Error("Exchange rate response is missing a valid KWD rate or update time.");
  }

  const nextUpdate = Number(payload.time_next_update_unix) * 1000;
  const lastUpdate = Date.parse(payload.time_last_update_utc);
  const candidate = Number.isFinite(nextUpdate) && nextUpdate > now
    ? nextUpdate
    : lastUpdate + EXCHANGE_RATE_FALLBACK_CACHE_MS;
  const refreshAfter = Number.isFinite(candidate) && candidate > now
    ? candidate
    : now + EXCHANGE_RATE_FALLBACK_CACHE_MS;

  return { usdToKwd, updatedAt: payload.time_last_update_utc, refreshAfter };
}

function createSnapshot(cache: PricingCache, status: PricingStatus): GoldPricingSnapshot {
  if (!cache.gold || !cache.exchange) {
    return {
      status: "unavailable",
      prices: null,
      goldUsdPerOunce: cache.gold?.priceUsdPerOunce ?? null,
      usdToKwd: cache.exchange?.usdToKwd ?? null,
      goldUpdatedAt: cache.gold?.updatedAt ?? null,
      exchangeRateUpdatedAt: cache.exchange?.updatedAt ?? null,
    };
  }

  return {
    status,
    prices: calculateKaratPrices(cache.gold.priceUsdPerOunce, cache.exchange.usdToKwd),
    goldUsdPerOunce: cache.gold.priceUsdPerOunce,
    usdToKwd: cache.exchange.usdToKwd,
    goldUpdatedAt: cache.gold.updatedAt,
    exchangeRateUpdatedAt: cache.exchange.updatedAt,
  };
}

async function fetchJson(fetcher: typeof fetch, url: string): Promise<unknown> {
  const response = await fetcher(url, {
    method: "GET",
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Pricing provider returned HTTP ${response.status}.`);
  return response.json() as Promise<unknown>;
}

export function createGoldPricingService(options: GoldPricingServiceOptions = {}) {
  const fetcher = options.fetcher ?? fetch;
  const storage = options.storage === undefined ? browserStorage() : options.storage;
  const now = options.now ?? Date.now;
  let cache = readCache(storage);
  let inFlight: Promise<GoldPricingSnapshot> | null = null;

  function saveCache() {
    if (!storage) return;
    try {
      storage.setItem(CACHE_KEY, JSON.stringify(cache));
    } catch {
      // In-memory caching still works when browser storage is blocked or full.
    }
  }

  async function load(forceRefresh = false): Promise<GoldPricingSnapshot> {
    if (inFlight) return inFlight;
    inFlight = loadInternal(forceRefresh);
    try {
      return await inFlight;
    } finally {
      inFlight = null;
    }
  }

  async function loadInternal(forceRefresh: boolean): Promise<GoldPricingSnapshot> {
    const requestTime = now();
    const refreshGold = forceRefresh || !cache.gold || requestTime - cache.gold.fetchedAt >= GOLD_PRICE_CACHE_MS;
    const refreshExchange = forceRefresh || !cache.exchange || requestTime >= cache.exchange.refreshAfter;

    if (!refreshGold && !refreshExchange) return createSnapshot(cache, "cached");

    let requestFailed = false;
    const requests: Promise<void>[] = [];

    if (refreshGold) {
      requests.push(
        (async () => {
          try {
            cache.gold = parseGoldResponse(await fetchJson(fetcher, GOLD_PRICE_ENDPOINT), now());
          } catch {
            requestFailed = true;
          }
        })(),
      );
    }

    if (refreshExchange) {
      requests.push(
        (async () => {
          try {
            cache.exchange = parseExchangeResponse(await fetchJson(fetcher, EXCHANGE_RATE_ENDPOINT), now());
          } catch {
            requestFailed = true;
          }
        })(),
      );
    }

    await Promise.all(requests);
    saveCache();

    const status: PricingStatus = requestFailed
      ? cache.gold && cache.exchange
        ? "stale"
        : "unavailable"
      : "updated";
    return createSnapshot(cache, status);
  }

  return { load };
}

const sharedGoldPricingService = createGoldPricingService();

export function getGoldPricing(forceRefresh = false) {
  return sharedGoldPricingService.load(forceRefresh);
}
