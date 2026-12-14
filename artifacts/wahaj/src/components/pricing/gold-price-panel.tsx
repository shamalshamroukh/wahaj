import { AlertCircle, ExternalLink, Info, RefreshCw } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useGoldPricing } from "@/lib/use-gold-pricing";

const KARATS = [24, 22, 21, 18] as const;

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

export function GoldPricePanel({ large = false }: { large?: boolean }) {
  const { t, lang } = useI18n();
  const { snapshot, refreshing, refresh } = useGoldPricing();
  const statusText = {
    loading: t.prices.statusLoading,
    updated: t.prices.statusUpdated,
    cached: t.prices.statusCached,
    stale: t.prices.statusStale,
    unavailable: t.prices.statusUnavailable,
  }[snapshot.status];

  const statusStyle = {
    loading: "border-[#11241F]/15 bg-[#11241F]/5 text-[#11241F]/75",
    updated: "border-emerald-800/20 bg-emerald-50 text-emerald-900",
    cached: "border-[#11241F]/15 bg-[#11241F]/5 text-[#11241F]/75",
    stale: "border-amber-700/25 bg-amber-50 text-amber-900",
    unavailable: "border-red-700/20 bg-red-50 text-red-900",
  }[snapshot.status];

  return (
    <div>
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div className="max-w-3xl">
          <p className="text-xs sm:text-sm uppercase tracking-[0.18em] font-semibold text-[#8C6A24]">
            {t.prices.eyebrow}
          </p>
          <h2 className={`font-display text-[#11241F] mt-3 leading-tight ${large ? "text-4xl md:text-5xl lg:text-6xl" : "text-2xl sm:text-3xl"}`}>
            {t.prices.title}
          </h2>
          <p className="mt-3 max-w-2xl text-sm md:text-base leading-relaxed text-[#222222]/75">
            {t.prices.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center rounded-full border px-3.5 py-2 text-xs font-semibold ${statusStyle}`}
            role="status"
            aria-live="polite"
            data-testid="badge-price-status"
          >
            {statusText}
          </span>
          <button
            type="button"
            onClick={() => void refresh()}
            disabled={refreshing || snapshot.status === "loading"}
            className="inline-flex items-center justify-center gap-2 rounded-full border border-[#11241F]/25 bg-[#FCFBF7] px-4 py-2 text-sm font-semibold text-[#11241F] transition-colors hover:border-[#D9B971] hover:bg-[#D9B971]/15 disabled:cursor-not-allowed disabled:opacity-55"
            data-testid="button-refresh-prices"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? t.prices.refreshing : t.prices.refresh}
          </button>
        </div>
      </div>

      {snapshot.status === "stale" && (
        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-amber-700/25 bg-amber-50 p-4 text-sm leading-relaxed text-amber-950" role="alert" data-testid="alert-price-stale">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>{t.prices.staleMessage}</p>
        </div>
      )}

      {snapshot.status === "unavailable" && (
        <div className="mt-6 flex items-start gap-2.5 rounded-xl border border-red-700/20 bg-red-50 p-4 text-sm leading-relaxed text-red-950" role="alert" data-testid="alert-price-unavailable">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>{t.prices.unavailableMessage}</p>
        </div>
      )}

      <div className={`mt-8 grid grid-cols-1 sm:grid-cols-2 ${large ? "lg:grid-cols-4" : "xl:grid-cols-4"} gap-4 md:gap-5`}>
        {KARATS.map((karat) => {
          const price = snapshot.prices?.find((item) => item.karat === karat);
          return (
            <article
              key={karat}
              className="group relative rounded-2xl bg-[#FCFBF7] border border-[#11241F]/12 border-t-2 border-t-[#D9B971] p-5 md:p-6 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:bg-[#11241F] hover:border-[#D9B971]/60 hover:shadow-[0_20px_45px_-20px_rgba(17,36,31,0.35)]"
              data-testid={`card-price-${karat}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="inline-flex items-baseline gap-1.5">
                    <span className="font-display text-4xl md:text-5xl font-bold text-[#11241F] group-hover:text-[#D9B971] transition-colors">
                      {karat}
                    </span>
                    <span className="text-base font-semibold text-[#8C6A24] group-hover:text-[#D9B971]/90 transition-colors">
                      {lang === "ar" ? t.prices.karat : "K"}
                    </span>
                  </div>
                  <div className="text-sm text-[#222222]/75 group-hover:text-[#F7F4ED]/80 mt-1.5 font-medium">
                    {t.prices.purity}{" "}
                    <span dir="ltr" className="tabular-nums">{price?.purity ?? (karat === 24 ? "999.9" : karat === 22 ? "916.7" : karat === 21 ? "875" : "750")}</span>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-[#B8964A]/60 bg-[#D9B971]/15 group-hover:bg-[#D9B971]/20 group-hover:border-[#D9B971]/50 text-[#6F5219] group-hover:text-[#D9B971] px-2.5 py-1 text-xs font-semibold">
                  {t.prices.perGram}
                </span>
              </div>

              <div className="mt-6 pt-5 border-t border-[#11241F]/10 group-hover:border-[#D9B971]/20 transition-colors">
                <div className="flex items-baseline gap-2.5">
                  <span
                    className="text-3xl md:text-[2.05rem] font-bold tracking-tight tabular-nums text-[#11241F] group-hover:text-[#F7F4ED] transition-colors"
                    dir="ltr"
                    data-testid={`text-price-${karat}`}
                  >
                    {price ? price.priceKwdPerGram.toFixed(3) : t.prices.unavailable}
                  </span>
                  <span className="text-base font-semibold text-[#8C6A24] group-hover:text-[#D9B971] transition-colors">
                    {t.prices.currency}
                  </span>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-4 text-sm">
        <div className="rounded-xl border border-[#11241F]/10 bg-[#FCFBF7] p-4 md:p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <span className="text-[#222222]/75">{t.prices.goldSource}</span>
            <a
              href="https://www.gold-api.com/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#11241F] underline decoration-[#D9B971] underline-offset-4 hover:text-[#8C6A24]"
            >
              gold-api.com <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
            <span className="text-[#222222]/65">{t.prices.goldUpdated}</span>
            <time dateTime={snapshot.goldUpdatedAt ?? undefined} dir="ltr" className="text-end tabular-nums text-[#11241F]">
              {formatKuwaitTime(snapshot.goldUpdatedAt, lang)}
            </time>
          </div>
          <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
            <span className="text-[#222222]/65">{t.prices.goldUsdPerOunce}</span>
            <span dir="ltr" className="tabular-nums text-[#11241F]">
              {snapshot.goldUsdPerOunce === null ? t.prices.unavailable : `$${snapshot.goldUsdPerOunce.toFixed(2)}`}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-[#11241F]/10 bg-[#FCFBF7] p-4 md:p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <span className="text-[#222222]/75">{t.prices.exchangeSource}</span>
            <a
              href="https://www.exchangerate-api.com/"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-[#11241F] underline decoration-[#D9B971] underline-offset-4 hover:text-[#8C6A24]"
            >
              ExchangeRate-API <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
            <span className="text-[#222222]/65">{t.prices.exchangeUpdated}</span>
            <time dateTime={snapshot.exchangeRateUpdatedAt ?? undefined} dir="ltr" className="text-end tabular-nums text-[#11241F]">
              {formatKuwaitTime(snapshot.exchangeRateUpdatedAt, lang)}
            </time>
          </div>
          <div className="flex items-center justify-between gap-3 text-xs sm:text-sm">
            <span className="text-[#222222]/65">{t.prices.exchangeRateLabel}</span>
            <span dir="ltr" className="tabular-nums text-[#11241F]">
              {snapshot.usdToKwd === null ? t.prices.unavailable : `1 USD = ${snapshot.usdToKwd.toFixed(6)} KWD`}
            </span>
          </div>
        </div>
      </div>

      <div
        className="mt-6 flex items-start gap-3.5 rounded-xl bg-[#11241F]/[0.05] border border-[#11241F]/15 p-4 md:p-5 text-sm md:text-base text-[#222222]/85 leading-relaxed"
        data-testid="text-price-disclaimer"
      >
        <Info className="h-5 w-5 shrink-0 text-[#8C6A24] mt-0.5" strokeWidth={1.75} />
        <p>{t.prices.disclaimer}</p>
      </div>
    </div>
  );
}
