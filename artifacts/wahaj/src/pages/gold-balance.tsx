import { useMemo } from "react";
import { useForm, useWatch, type FieldErrors, type Resolver } from "react-hook-form";
import { z } from "zod";
import { Link } from "wouter";
import { ArrowLeft, ArrowUpRight, RefreshCw, Scale, ShieldAlert } from "lucide-react";
import type { BaseeraOfferInput } from "@workspace/api-zod";
import { Logo } from "@/components/home/shared";
import { BaseeraAnalysis } from "@/components/gold-balance/baseera-analysis";
import { useI18n } from "@/lib/i18n";
import { useGoldPricing } from "@/lib/use-gold-pricing";
import type { Karat } from "@/lib/gold-pricing";
import {
  calculateGoldBalance,
  createGoldBalanceFormSchema,
  type GoldBalanceResult,
} from "@/lib/gold-balance";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { NumericStepper } from "@/components/ui/numeric-stepper";

const KARATS = [24, 22, 21, 18] as const;

export default function GoldBalancePage() {
  const { t, lang, toggle } = useI18n();
  const { snapshot, refreshing, refresh } = useGoldPricing();
  const calculatorSchema = useMemo(
    () =>
      createGoldBalanceFormSchema({
        requiredError: t.goldBalance.requiredError,
        numberError: t.goldBalance.numberError,
        weightError: t.goldBalance.weightError,
        offerError: t.goldBalance.offerError,
        deductionError: t.goldBalance.deductionError,
      }),
    [
      t.goldBalance.requiredError,
      t.goldBalance.numberError,
      t.goldBalance.weightError,
      t.goldBalance.offerError,
      t.goldBalance.deductionError,
    ],
  );
  const safeResolver = useMemo<Resolver<z.infer<typeof calculatorSchema>>>(
    () => async (values) => {
      const parsed = calculatorSchema.safeParse(values);
      if (parsed.success) return { values: parsed.data, errors: {} };

      const errors: FieldErrors<z.infer<typeof calculatorSchema>> = {};
      const formFields = new Set(["karat", "weight", "offer", "deduction"]);
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field !== "string" || !formFields.has(field) || field in errors) continue;
        Object.assign(errors, {
          [field]: { type: issue.code, message: issue.message },
        });
      }
      return { values: {}, errors };
    },
    [calculatorSchema],
  );
  const form = useForm<z.infer<typeof calculatorSchema>>({
    resolver: safeResolver,
    mode: "onChange",
    defaultValues: { karat: "24", weight: "", offer: "", deduction: "2" },
  });
  const watched = useWatch({ control: form.control });
  const parsedInput = calculatorSchema.safeParse(watched);
  const selectedKarat = Number(watched.karat ?? "24") as Karat;
  const selectedPrice = snapshot.prices?.find((price) => price.karat === selectedKarat)?.priceKwdPerGram ?? null;
  const hasPricing = selectedPrice !== null && Number.isFinite(selectedPrice) && selectedPrice > 0;
  const result = useMemo<GoldBalanceResult | null>(() => {
    if (!parsedInput.success || !hasPricing || selectedPrice === null) return null;
    try {
      return calculateGoldBalance({
        weightGrams: Number(parsedInput.data.weight),
        offeredPriceKwd: Number(parsedInput.data.offer),
        resaleDeductionPercent: Number(parsedInput.data.deduction),
        referencePriceKwdPerGram: selectedPrice,
      });
    } catch {
      return null;
    }
  }, [parsedInput, hasPricing, selectedPrice]);
  const calculationError = parsedInput.success && hasPricing && result === null;
  const baseeraOffer: BaseeraOfferInput | null =
    parsedInput.success && hasPricing && selectedPrice !== null && result !== null
      ? {
          karat: selectedKarat,
          weightGrams: Number(parsedInput.data.weight),
          offeredPriceKwd: Number(parsedInput.data.offer),
          resaleDeductionPercent: Number(parsedInput.data.deduction),
          referencePriceKwdPerGram: selectedPrice,
        }
      : null;

  const number = (value: number) =>
    new Intl.NumberFormat(lang === "ar" ? "ar-KW" : "en-KW", {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    }).format(value);
  const statusCopy = {
    loading: t.goldBalance.statusLoading,
    updated: t.goldBalance.statusUpdated,
    cached: t.goldBalance.statusCached,
    stale: t.goldBalance.statusStale,
    unavailable: t.goldBalance.statusUnavailable,
  }[snapshot.status];
  const formatUpdatedAt = (value: string | null) =>
    value
      ? new Intl.DateTimeFormat(lang === "ar" ? "ar-KW" : "en-KW", {
          dateStyle: "medium",
          timeStyle: "short",
          timeZone: "Asia/Kuwait",
        }).format(new Date(value))
      : null;
  const goldUpdatedAt = formatUpdatedAt(snapshot.goldUpdatedAt);
  const exchangeUpdatedAt = formatUpdatedAt(snapshot.exchangeRateUpdatedAt);

  return (
    <div className="min-h-[100dvh] bg-[#F7F4ED] text-[#222222]">
      <header className="bg-[#11241F] text-[#F7F4ED] border-b border-[#D9B971]/20">
        <nav className="mx-auto flex h-[76px] max-w-7xl items-center justify-between gap-4 px-5 md:px-10">
          <Link href="/" className="inline-flex items-center" data-testid="link-gold-balance-home">
            <Logo className="h-11" />
          </Link>
          <div className="flex items-center gap-3 sm:gap-5">
            <Link href="/dashboard" className="hidden sm:inline text-sm text-[#F7F4ED]/80 hover:text-[#D9B971] transition-colors" data-testid="link-gold-balance-dashboard">
              {t.goldBalance.dashboard}
            </Link>
            <button
              type="button"
              onClick={toggle}
              className="rounded-full border border-[#F7F4ED]/25 px-3.5 py-2 text-sm text-[#F7F4ED] hover:border-[#D9B971] hover:text-[#D9B971] transition-colors"
              data-testid="button-gold-balance-language"
            >
              {t.nav.switchTo}
            </button>
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-7xl px-5 pb-16 pt-8 md:px-10 md:pb-24 md:pt-12">
        <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-[#52665E] hover:text-[#8C6A24] transition-colors" data-testid="link-gold-balance-back">
          <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
          {t.goldBalance.backHome}
        </Link>

        <section className="relative mt-6 overflow-hidden rounded-[1.75rem] border border-[#D9B971]/25 bg-[#11241F] px-6 py-8 text-[#F7F4ED] md:px-10 md:py-10">
          <div className="pointer-events-none absolute inset-y-0 end-0 w-1/2 opacity-30" aria-hidden>
            <div className="absolute -top-28 end-[-3rem] h-80 w-80 rounded-full border border-[#D9B971]/25" />
            <div className="absolute -top-12 end-12 h-56 w-56 rounded-full border border-[#D9B971]/15" />
            <div className="absolute bottom-0 end-0 h-px w-full bg-gradient-to-l from-[#D9B971]/50 to-transparent" />
          </div>
          <div className="relative max-w-3xl">
            <div className="flex items-center gap-3 text-sm font-medium uppercase tracking-[0.14em] text-[#D9B971]">
              <span className="h-px w-8 bg-[#D9B971]" />
              {t.goldBalance.eyebrow}
            </div>
            <h1 className="mt-4 font-display text-4xl leading-tight md:text-5xl" data-testid="text-gold-balance-title">
              {t.goldBalance.title}
            </h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#F7F4ED]/75 md:text-base">
              {t.goldBalance.subtitle}
            </p>
          </div>
          <div className="relative mt-8 flex items-center gap-3 border-t border-[#D9B971]/20 pt-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#D9B971]/30 bg-[#F7F4ED]/[0.06] text-[#D9B971]">
              <Scale className="h-5 w-5" strokeWidth={1.6} />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-[#F7F4ED]/60">{t.goldBalance.reference}</p>
              {snapshot.status === "loading" ? (
                <div className="mt-1.5 h-5 w-36 animate-pulse rounded bg-[#F7F4ED]/15" data-testid="skeleton-gold-reference" />
              ) : hasPricing ? (
                <p className="mt-0.5 font-display text-xl text-[#D9B971]" dir="ltr" data-testid="text-gold-reference-price">
                  {number(selectedPrice!)} <span className="font-sans text-xs text-[#F7F4ED]/65">{t.goldBalance.pricePerGram}</span>
                </p>
              ) : (
                <p className="mt-0.5 text-sm text-[#F7F4ED]/65" data-testid="text-gold-reference-price">
                  {t.prices.unavailable}
                </p>
              )}
            </div>
            <div className="ms-auto flex flex-col items-end gap-2">
              <span className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs ${
                snapshot.status === "stale" ? "border-amber-300/35 bg-amber-200/10 text-amber-100"
                  : snapshot.status === "unavailable" ? "border-[#F7F4ED]/15 bg-[#F7F4ED]/[0.06] text-[#F7F4ED]/70"
                    : "border-[#D9B971]/25 bg-[#D9B971]/[0.08] text-[#D9B971]"
              }`} data-testid="status-gold-pricing">
                <span className={`h-1.5 w-1.5 rounded-full ${snapshot.status === "unavailable" ? "bg-[#F7F4ED]/40" : snapshot.status === "stale" ? "bg-amber-300" : "bg-[#D9B971]"}`} />
                {statusCopy}
              </span>
              <button
                type="button"
                onClick={() => void refresh()}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 text-xs text-[#F7F4ED]/70 hover:text-[#D9B971] disabled:opacity-50 transition-colors"
                data-testid="button-refresh-gold-pricing"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
                {refreshing ? t.goldBalance.refreshing : t.goldBalance.refresh}
              </button>
            </div>
          </div>
          {snapshot.status === "stale" && (
            <p className="relative mt-4 rounded-xl border border-amber-200/20 bg-amber-100/[0.06] px-4 py-3 text-xs leading-relaxed text-[#F7F4ED]/75" data-testid="notice-pricing-stale">
              {t.goldBalance.staleMessage}
            </p>
          )}
          {snapshot.status === "unavailable" && (
            <p className="relative mt-4 rounded-xl border border-[#F7F4ED]/15 bg-[#F7F4ED]/[0.05] px-4 py-3 text-xs leading-relaxed text-[#F7F4ED]/75" data-testid="notice-pricing-unavailable">
              {t.goldBalance.unavailableMessage}
            </p>
          )}
          <div className="relative mt-3 flex flex-col gap-1.5 text-[11px] text-[#F7F4ED]/55 sm:flex-row sm:items-center sm:justify-between">
            <p className="flex flex-wrap items-center gap-x-2" data-testid="text-gold-pricing-source">
              <span>{t.goldBalance.sources}:</span>
              <a href="https://www.gold-api.com/" target="_blank" rel="noreferrer" className="underline decoration-[#D9B971]/60 underline-offset-2 hover:text-[#D9B971]">gold-api.com</a>
              <span aria-hidden>·</span>
              <a href="https://www.exchangerate-api.com/" target="_blank" rel="noreferrer" className="underline decoration-[#D9B971]/60 underline-offset-2 hover:text-[#D9B971]">ExchangeRate-API</a>
            </p>
            <div className="flex flex-col gap-0.5 sm:items-end" data-testid="text-pricing-updated">
              {goldUpdatedAt && (
                <p>
                  {t.goldBalance.goldUpdatedAt}: <time dateTime={snapshot.goldUpdatedAt ?? undefined}>{goldUpdatedAt}</time>
                </p>
              )}
              {exchangeUpdatedAt && (
                <p>
                  {t.goldBalance.exchangeUpdatedAt}: <time dateTime={snapshot.exchangeRateUpdatedAt ?? undefined}>{exchangeUpdatedAt}</time>
                </p>
              )}
            </div>
          </div>
        </section>

        <div className="mt-7 grid gap-6 lg:grid-cols-[0.9fr_1.1fr] lg:gap-8">
          <section className="rounded-2xl border border-[#11241F]/10 border-t-2 border-t-[#D9B971] bg-[#FCFBF7] p-6 md:p-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8C6A24]">{t.goldBalance.karat} · 01</p>
                <h2 className="mt-1 font-display text-2xl text-[#11241F]">{t.goldBalance.title}</h2>
              </div>
              <span className="text-xs text-[#52665E]">KWD</span>
            </div>

            <Form {...form}>
              <form onSubmit={(event) => event.preventDefault()}>
                <FormField
                  control={form.control}
                  name="karat"
                  render={({ field }) => (
                    <FormItem className="mt-7">
                      <FormLabel className="mb-2.5 block text-sm font-medium text-[#11241F]">{t.goldBalance.karat}</FormLabel>
                      <FormControl>
                        <div className="grid grid-cols-4 gap-2" role="radiogroup" aria-label={t.goldBalance.karat} dir="ltr">
                          {KARATS.map((value) => {
                            const active = Number(field.value) === value;
                            return (
                              <button
                                type="button"
                                key={value}
                                onClick={() => field.onChange(String(value))}
                                aria-checked={active}
                                role="radio"
                                className={`rounded-xl border px-2 py-3 text-sm font-semibold transition-colors ${
                                  active
                                    ? "border-[#11241F] bg-[#11241F] text-[#D9B971]"
                                    : "border-[#11241F]/15 bg-[#F7F4ED] text-[#11241F] hover:border-[#D9B971]"
                                }`}
                                data-testid={`button-karat-${value}`}
                              >
                                {value}K
                              </button>
                            );
                          })}
                        </div>
                      </FormControl>
                    </FormItem>
                  )}
                />

                <div className="mt-6 grid gap-5 sm:grid-cols-2">
                  <FormField
                    control={form.control}
                    name="weight"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="mb-2 block text-sm font-medium text-[#11241F]">{t.goldBalance.weight}</FormLabel>
                        <FormControl>
                          <NumericStepper
                            ref={field.ref}
                            name={field.name}
                            value={field.value}
                            onValueChange={field.onChange}
                            onBlur={field.onBlur}
                            step={1}
                            min={0}
                            max={100_000}
                            maxDecimals={3}
                            inputMode="decimal"
                            placeholder="0.000"
                            unit={t.goldBalance.grams}
                            fieldLabel={t.goldBalance.weight}
                            data-testid="input-gold-weight"
                            decrementTestId="button-gold-weight-decrease"
                            incrementTestId="button-gold-weight-increase"
                          />
                        </FormControl>
                        <FormMessage className="text-xs text-[#9A453C]" data-testid="error-gold-weight" />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="offer"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel className="mb-2 block text-sm font-medium text-[#11241F]">{t.goldBalance.offer}</FormLabel>
                        <FormControl>
                          <NumericStepper
                            ref={field.ref}
                            name={field.name}
                            value={field.value}
                            onValueChange={field.onChange}
                            onBlur={field.onBlur}
                            step={1}
                            min={0}
                            max={1_000_000_000}
                            maxDecimals={3}
                            inputMode="decimal"
                            placeholder="0.000"
                            unit={t.goldBalance.currency}
                            fieldLabel={t.goldBalance.offer}
                            data-testid="input-gold-offer"
                            decrementTestId="button-gold-offer-decrease"
                            incrementTestId="button-gold-offer-increase"
                          />
                        </FormControl>
                        <FormMessage className="text-xs text-[#9A453C]" data-testid="error-gold-offer" />
                      </FormItem>
                    )}
                  />
                </div>

                <FormField
                  control={form.control}
                  name="deduction"
                  render={({ field }) => (
                    <FormItem className="mt-6">
                      <div className="mb-2 flex items-center justify-between gap-3">
                        <FormLabel className="text-sm font-medium text-[#11241F]">{t.goldBalance.deduction}</FormLabel>
                        <span className="text-xs text-[#8C6A24]">{t.goldBalance.defaultDeduction}</span>
                      </div>
                      <div className="max-w-[16rem]">
                        <FormControl>
                          <NumericStepper
                            ref={field.ref}
                            name={field.name}
                            value={field.value}
                            onValueChange={field.onChange}
                            onBlur={field.onBlur}
                            step={1}
                            min={0}
                            max={99.999}
                            maxDecimals={3}
                            inputMode="decimal"
                            placeholder="2"
                            unit={t.goldBalance.percent}
                            fieldLabel={t.goldBalance.deduction}
                            data-testid="input-resale-deduction"
                            decrementTestId="button-resale-deduction-decrease"
                            incrementTestId="button-resale-deduction-increase"
                          />
                        </FormControl>
                      </div>
                      <FormMessage className="text-xs text-[#9A453C]" data-testid="error-resale-deduction" />
                    </FormItem>
                  )}
                />
              </form>
            </Form>
          </section>

          <section className="rounded-2xl border border-[#11241F]/10 bg-[#EFEADD] p-6 md:p-8" aria-live="polite">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8C6A24]">{t.goldBalance.resultsEyebrow} · 02</p>
                <h2 className="mt-1 font-display text-2xl text-[#11241F]">{t.goldBalance.resultsTitle}</h2>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#11241F] text-[#D9B971]">
                <ArrowUpRight className="h-5 w-5 rtl:-scale-x-100" />
              </div>
            </div>

            {result ? (
              <div className="mt-6">
                <div className="rounded-xl border border-[#11241F]/10 bg-[#FCFBF7] p-4 md:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-medium text-[#11241F]">{t.goldBalance.rawValue}</span>
                    <span className="font-display text-2xl text-[#11241F]" dir="ltr" data-testid="text-gold-raw-value">
                      {number(result.rawGoldValueKwd)} <span className="font-sans text-xs text-[#52665E]">{t.goldBalance.currency}</span>
                    </span>
                  </div>
                  <div className="mt-4 border-t border-[#11241F]/10 pt-4">
                    <p className="text-xs text-[#52665E]">{t.goldBalance.difference}</p>
                    <div className="mt-1 flex flex-wrap items-baseline justify-between gap-2">
                      <span className={`font-display text-2xl ${result.priceDifferenceKwd > 0 ? "text-[#8C6A24]" : result.priceDifferenceKwd < 0 ? "text-[#31634E]" : "text-[#11241F]"}`} dir="ltr" data-testid="text-gold-difference">
                        {result.priceDifferenceKwd > 0 ? "+" : ""}{number(result.priceDifferenceKwd)} <span className="font-sans text-xs">{t.goldBalance.currency}</span>
                      </span>
                      <span className="text-end text-sm text-[#52665E]" dir="ltr">
                        <span className="block text-[11px]">{t.goldBalance.differencePercent}</span>
                        <span data-testid="text-gold-difference-percent">
                          {result.priceDifferencePercent > 0 ? "+" : ""}{number(result.priceDifferencePercent)}%
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#11241F]/10 bg-[#FCFBF7]/75 p-4">
                    <p className="text-xs leading-relaxed text-[#52665E]">{t.goldBalance.resale}</p>
                    <p className="mt-2 font-display text-xl text-[#11241F]" dir="ltr" data-testid="text-gold-resale">
                      {number(result.estimatedResaleValueKwd)} <span className="font-sans text-xs text-[#52665E]">{t.goldBalance.currency}</span>
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#11241F]/10 bg-[#FCFBF7]/75 p-4">
                    <p className="text-xs leading-relaxed text-[#52665E]">{t.goldBalance.breakeven}</p>
                    <p className="mt-2 font-display text-xl text-[#11241F]" dir="ltr" data-testid="text-gold-breakeven">
                      {number(result.estimatedBreakEvenKwdPerGram)} <span className="font-sans text-xs text-[#52665E]">{t.goldBalance.pricePerGram}</span>
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-6 flex min-h-36 items-center gap-3 rounded-xl border border-dashed border-[#11241F]/20 bg-[#FCFBF7]/55 px-5 py-6" data-testid="empty-gold-results">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#11241F]/[0.06] text-[#8C6A24]">
                  <ShieldAlert className="h-4 w-4" />
                </span>
                <p className="text-sm leading-relaxed text-[#52665E]">
                  {calculationError
                    ? t.goldBalance.calculationError
                    : !hasPricing && snapshot.status !== "loading"
                      ? t.goldBalance.unavailableMessage
                      : t.goldBalance.noResults}
                </p>
              </div>
            )}
            <p className="mt-5 flex items-start gap-2 border-t border-[#11241F]/10 pt-4 text-xs leading-relaxed text-[#52665E]" data-testid="text-gold-balance-disclaimer">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#8C6A24]" />
              {t.goldBalance.explain}
            </p>
          </section>
        </div>

        <BaseeraAnalysis
          primaryOffer={baseeraOffer}
          prices={snapshot.prices}
          pricingStatus={
            snapshot.status === "stale"
              ? "stale"
              : snapshot.status === "cached"
                ? "cached"
                : "updated"
          }
          goldPriceUpdatedAt={snapshot.goldUpdatedAt}
          exchangeRateUpdatedAt={snapshot.exchangeRateUpdatedAt}
        />
      </main>
    </div>
  );
}
