import { AlertCircle, RefreshCw } from "lucide-react";
import type { GoldPricingSnapshot } from "@/lib/gold-pricing";
import { dict } from "@/lib/i18n";

type Copy = { [Key in keyof typeof dict.ar.goldWealth]: string };

function formatKwd(value: number, lang: "ar" | "en") {
  return new Intl.NumberFormat(lang === "ar" ? "ar-KW" : "en-KW", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(value);
}

function formatKuwaitTime(timestamp: string | null, lang: "ar" | "en") {
  if (!timestamp) return "—";
  const date = new Date(timestamp);
  if (!Number.isFinite(date.getTime())) return "—";
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-KW" : "en-KW", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kuwait",
  }).format(date);
}

export function GoldWealthPricingPanel({
  copy,
  lang,
  snapshot,
  refreshing,
  onRefresh,
}: {
  copy: Copy;
  lang: "ar" | "en";
  snapshot: GoldPricingSnapshot;
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const status = {
    loading: copy.statusLoading,
    updated: copy.statusUpdated,
    cached: copy.statusCached,
    stale: copy.statusStale,
    unavailable: copy.statusUnavailable,
  }[snapshot.status];
  const statusStyle = {
    loading: "border-[#F7F4ED]/15 bg-[#F7F4ED]/[0.06] text-[#F7F4ED]/75",
    updated: "border-[#D9B971]/30 bg-[#D9B971]/[0.10] text-[#D9B971]",
    cached: "border-[#F7F4ED]/15 bg-[#F7F4ED]/[0.06] text-[#F7F4ED]/75",
    stale: "border-amber-300/30 bg-amber-200/[0.08] text-amber-100",
    unavailable: "border-red-300/25 bg-red-200/[0.08] text-red-100",
  }[snapshot.status];

  return (
    <section
      className="overflow-hidden rounded-2xl border border-[#D9B971]/30 bg-[#11241F] p-5 text-[#F7F4ED] shadow-[0_18px_45px_-40px_rgba(17,36,31,0.65)] sm:p-6"
      aria-labelledby="gold-wealth-pricing-title"
      data-testid="panel-gold-wealth-pricing"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#D9B971]">{dict[lang].prices.eyebrow}</p>
          <h2 id="gold-wealth-pricing-title" className="mt-2 font-display text-xl">{dict[lang].goldBalance.reference}</h2>
          <p className="mt-1 text-sm leading-relaxed text-[#F7F4ED]/70">{dict[lang].prices.subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-semibold ${statusStyle}`}
            role="status"
            aria-live="polite"
            data-testid="badge-gold-wealth-price-status"
          >
            {status}
          </span>
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing || snapshot.status === "loading"}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#F7F4ED]/20 px-4 py-2 text-sm font-semibold text-[#F7F4ED] transition-colors hover:border-[#D9B971] hover:text-[#D9B971] disabled:cursor-not-allowed disabled:opacity-55"
            data-testid="button-refresh-gold-wealth-prices"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? copy.refreshingPrices : copy.refreshPrices}
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {([24, 22, 21, 18] as const).map((karat) => {
          const price = snapshot.prices?.find((entry) => entry.karat === karat)?.priceKwdPerGram;
          return (
            <div key={karat} className="rounded-xl border border-[#F7F4ED]/10 bg-[#F7F4ED]/[0.04] px-3 py-3">
              <p className="text-xs text-[#F7F4ED]/60">{karat}K · {copy.currentPriceLabel}</p>
              <p className="mt-1 font-semibold tabular-nums text-[#D9B971]" dir="ltr">
                {price && Number.isFinite(price) ? formatKwd(price, lang) : dict[lang].prices.unavailable}
                {price && Number.isFinite(price) && <span className="ms-1 text-xs text-[#F7F4ED]/65">{copy.currency}/{copy.gram}</span>}
              </p>
            </div>
          );
        })}
      </div>

      {(snapshot.status === "stale" || snapshot.status === "unavailable") && (
        <div
          className={`mt-4 flex items-start gap-2 rounded-xl border p-3 text-sm leading-relaxed ${
            snapshot.status === "stale"
              ? "border-amber-300/25 bg-amber-200/[0.06] text-amber-100"
              : "border-red-300/20 bg-red-200/[0.05] text-red-100"
          }`}
          role="alert"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{snapshot.status === "stale" ? copy.stalePriceMessage : copy.unavailablePriceMessage}</p>
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#F7F4ED]/10 pt-4 text-xs sm:grid-cols-2">
        <div className="flex items-start justify-between gap-3">
          <span className="text-[#F7F4ED]/60">{copy.priceSource}</span>
          <a href="https://www.gold-api.com/" target="_blank" rel="noreferrer" className="font-semibold text-[#F7F4ED] underline decoration-[#D9B971] underline-offset-4">
            gold-api.com
          </a>
        </div>
        <div className="flex items-start justify-between gap-3">
          <span className="text-[#F7F4ED]/60">{copy.priceUpdated}</span>
          <time dateTime={snapshot.goldUpdatedAt ?? undefined} dir="ltr" className="text-end tabular-nums text-[#F7F4ED]">
            {formatKuwaitTime(snapshot.goldUpdatedAt, lang)}
          </time>
        </div>
        <div className="flex items-start justify-between gap-3">
          <span className="text-[#F7F4ED]/60">{dict[lang].prices.exchangeSource}</span>
          <a href="https://www.exchangerate-api.com/" target="_blank" rel="noreferrer" className="font-semibold text-[#F7F4ED] underline decoration-[#D9B971] underline-offset-4">
            ExchangeRate-API
          </a>
        </div>
        <div className="flex items-start justify-between gap-3">
          <span className="text-[#F7F4ED]/60">{dict[lang].prices.exchangeUpdated}</span>
          <time dateTime={snapshot.exchangeRateUpdatedAt ?? undefined} dir="ltr" className="text-end tabular-nums text-[#F7F4ED]">
            {formatKuwaitTime(snapshot.exchangeRateUpdatedAt, lang)}
          </time>
        </div>
      </div>
      <p className="mt-4 border-t border-[#F7F4ED]/10 pt-4 text-xs leading-relaxed text-[#F7F4ED]/65">{copy.rawGoldNote}</p>
    </section>
  );
}
