import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Loader2,
  Sparkles,
  WandSparkles,
} from "lucide-react";
import { Link } from "wouter";
import {
  GenerateBaseeraReportBody,
  GenerateBaseeraReportResponse,
  type BaseeraOfferInput,
  type BaseeraReport,
  type BaseeraReportInput,
} from "@workspace/api-zod";
import { generateBaseeraReport } from "@workspace/api-client-react";
import { analyzeBaseeraOffer, simulateResale } from "@workspace/baseera";
import type { GoldKaratPrice, Karat } from "@/lib/gold-pricing";
import { useAuth } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

const KARATS = [24, 22, 21, 18] as const;
const PURPOSES = [
  "investment",
  "personal_jewelry",
  "gift",
  "investment_and_personal",
] as const satisfies readonly BaseeraReportInput["purchasePurpose"][];

type Props = {
  primaryOffer: BaseeraOfferInput | null;
  prices: GoldKaratPrice[] | null;
  pricingStatus: BaseeraReportInput["pricingStatus"];
  goldPriceUpdatedAt: string | null;
  exchangeRateUpdatedAt: string | null;
};

function readHttpStatus(error: unknown): number | null {
  if (!error || typeof error !== "object" || !("status" in error)) return null;
  const status = (error as { status?: unknown }).status;
  return typeof status === "number" ? status : null;
}

export function BaseeraAnalysis({
  primaryOffer,
  prices,
  pricingStatus,
  goldPriceUpdatedAt,
  exchangeRateUpdatedAt,
}: Props) {
  const { t, lang } = useI18n();
  const { user, session } = useAuth();
  const [purpose, setPurpose] = useState<BaseeraReportInput["purchasePurpose"]>("investment");
  const [simulationPercent, setSimulationPercent] = useState(0);
  const [comparisonEnabled, setComparisonEnabled] = useState(false);
  const [comparisonKarat, setComparisonKarat] = useState<Karat>(24);
  const [comparisonWeight, setComparisonWeight] = useState("");
  const [comparisonTotal, setComparisonTotal] = useState("");
  const [report, setReport] = useState<BaseeraReport | null>(null);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);

  const comparisonPrice =
    prices?.find((price) => price.karat === comparisonKarat)?.priceKwdPerGram ?? null;
  const comparisonOffer = useMemo<BaseeraOfferInput | null>(() => {
    if (!comparisonEnabled || !primaryOffer || comparisonPrice === null) return null;
    const weight = Number(comparisonWeight);
    const offeredPrice = Number(comparisonTotal);
    if (
      !Number.isFinite(weight) ||
      weight <= 0 ||
      weight > 100_000 ||
      !Number.isFinite(offeredPrice) ||
      offeredPrice <= 0 ||
      offeredPrice > 1_000_000_000
    ) {
      return null;
    }
    return {
      karat: comparisonKarat,
      weightGrams: weight,
      offeredPriceKwd: offeredPrice,
      resaleDeductionPercent: primaryOffer.resaleDeductionPercent,
      referencePriceKwdPerGram: comparisonPrice,
    };
  }, [
    comparisonEnabled,
    comparisonKarat,
    comparisonPrice,
    comparisonTotal,
    comparisonWeight,
    primaryOffer,
  ]);

  const primaryAnalysis = useMemo(
    () => (primaryOffer ? analyzeBaseeraOffer(primaryOffer) : null),
    [primaryOffer],
  );
  const comparisonAnalysis = useMemo(
    () => (comparisonOffer ? analyzeBaseeraOffer(comparisonOffer) : null),
    [comparisonOffer],
  );
  const simulation = useMemo(
    () => (primaryOffer ? simulateResale(primaryOffer, simulationPercent) : null),
    [primaryOffer, simulationPercent],
  );

  const requestBody = useMemo<BaseeraReportInput | null>(() => {
    if (!primaryOffer || (comparisonEnabled && !comparisonOffer)) return null;
    return {
      language: lang,
      purchasePurpose: purpose,
      pricingStatus,
      goldPriceUpdatedAt,
      exchangeRateUpdatedAt,
      primaryOffer,
      comparisonOffer: comparisonEnabled ? comparisonOffer : null,
    };
  }, [
    comparisonEnabled,
    comparisonOffer,
    exchangeRateUpdatedAt,
    goldPriceUpdatedAt,
    lang,
    primaryOffer,
    purpose,
    pricingStatus,
  ]);
  const requestKey = requestBody ? JSON.stringify(requestBody) : "";

  useEffect(() => {
    setReport(null);
    setReportError(null);
  }, [requestKey]);

  const number = (value: number) =>
    new Intl.NumberFormat(lang === "ar" ? "ar-KW" : "en-KW", {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    }).format(value);
  const percent = (value: number) =>
    new Intl.NumberFormat(lang === "ar" ? "ar-KW" : "en-KW", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
    }).format(value);
  const signedMoney = (value: number) =>
    `${value > 0 ? "+" : value < 0 ? "−" : ""}${number(Math.abs(value))} ${t.goldBalance.currency}`;
  const signedPercent = (value: number) =>
    `${value > 0 ? "+" : value < 0 ? "−" : ""}${percent(Math.abs(value))}%`;

  async function handleGenerateReport() {
    if (!requestBody || !session?.access_token || reportLoading) return;

    const validatedRequest = GenerateBaseeraReportBody.safeParse(requestBody);
    if (!validatedRequest.success) {
      setReportError(t.baseera.aiUnavailable);
      return;
    }

    setReport(null);
    setReportError(null);
    setReportLoading(true);
    try {
      const response = await generateBaseeraReport(validatedRequest.data, {
        headers: { Authorization: `Bearer ${session.access_token}` },
        signal: AbortSignal.timeout(35_000),
      });
      const validatedResponse = GenerateBaseeraReportResponse.safeParse(response);
      if (!validatedResponse.success) {
        setReportError(t.baseera.invalidReport);
        return;
      }
      setReport(validatedResponse.data.report);
    } catch (error) {
      const status = readHttpStatus(error);
      setReportError(
        status === 401
          ? t.baseera.authRequired
          : status === 429
            ? t.baseera.rateLimited
            : status === 502
              ? t.baseera.invalidReport
              : status === 503
                ? t.baseera.serviceUnavailable
                : t.baseera.aiUnavailable,
      );
    } finally {
      setReportLoading(false);
    }
  }

  const reportSections = report
    ? [
        [t.baseera.executiveSummary, report.executiveSummary],
        [t.baseera.priceTransparency, report.priceTransparency],
        [t.baseera.purposeAlignment, report.purposeAlignment],
        [t.baseera.breakEvenExplanation, report.breakEvenExplanation],
        [t.baseera.balancedAssessment, report.balancedAssessment],
      ]
    : [];

  return (
    <section
      className="relative mt-8 overflow-hidden rounded-[1.75rem] border border-[#D9B971]/35 bg-[#11241F] p-5 text-[#F7F4ED] shadow-[0_22px_55px_-34px_rgba(17,36,31,0.7)] md:p-8"
      data-testid="section-baseera-analysis"
    >
      <div className="pointer-events-none absolute -end-12 -top-20 h-64 w-64 rounded-full border border-[#D9B971]/15" aria-hidden />
      <div className="pointer-events-none absolute end-7 top-5 h-40 w-40 rounded-full border border-[#D9B971]/10" aria-hidden />

      <div className="relative">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#D9B971]">
              <Sparkles className="h-4 w-4" />
              {t.baseera.name} · {t.baseera.tagline}
            </p>
            <h2 className="mt-3 font-display text-3xl leading-tight text-[#F7F4ED] md:text-4xl">
              {t.baseera.sectionTitle}
            </h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#F7F4ED]/75">
              {t.baseera.sectionSubtitle}
            </p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#D9B971]/30 bg-[#D9B971]/[0.08] px-3 py-1.5 text-xs font-medium text-[#E8D6A9]">
            <Sparkles className="h-3.5 w-3.5" />
            {t.baseera.poweredBy}
          </span>
        </div>

        <div className="mt-7 rounded-2xl border border-[#D9B971]/20 bg-[#F7F4ED]/[0.05] p-4 md:p-5">
          <p className="text-sm font-semibold text-[#F7F4ED]">{t.baseera.purposeLabel}</p>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-4">
            {PURPOSES.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={purpose === item}
                onClick={() => setPurpose(item)}
                className={`min-h-11 rounded-xl border px-3 py-2.5 text-start text-sm transition-colors ${
                  purpose === item
                    ? "border-[#D9B971] bg-[#D9B971]/15 text-[#F7F4ED]"
                    : "border-[#F7F4ED]/15 bg-transparent text-[#F7F4ED]/75 hover:border-[#D9B971]/50"
                }`}
                data-testid={`button-baseera-purpose-${item}`}
              >
                {t.baseera.purposes[item]}
              </button>
            ))}
          </div>
        </div>

        {!primaryOffer || !primaryAnalysis || !simulation ? (
          <p className="mt-5 rounded-xl border border-[#D9B971]/20 bg-[#F7F4ED]/[0.05] px-4 py-3 text-sm text-[#F7F4ED]/75">
            {t.baseera.fillPrimaryOffer}
          </p>
        ) : (
          <>
            <div className="mt-6 grid gap-4 lg:grid-cols-2">
              <article className="rounded-2xl border border-[#D9B971]/25 bg-[#FCFBF7] p-5 text-[#222222] md:p-6">
                <h3 className="font-display text-xl text-[#11241F]">{t.baseera.transparencyTitle}</h3>
                <div className="mt-4 space-y-4">
                  <div>
                    <div className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="text-[#52665E]">{t.baseera.rawShare}</span>
                      <strong className="text-[#11241F]" dir="ltr">{percent(primaryAnalysis.rawGoldSharePercent)}%</strong>
                    </div>
                    <p className="mt-3 text-xs font-medium text-[#11241F]">{t.baseera.breakdownTitle}</p>
                    <div
                      className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-[#D9B971]/35"
                      role="img"
                      aria-label={`${t.baseera.rawGold}: ${percent(primaryAnalysis.rawGoldSharePercent)}%`}
                    >
                      <span
                        className="h-full rounded-full bg-[#11241F]"
                        style={{ width: `${Math.max(0, Math.min(100, primaryAnalysis.rawGoldSharePercent))}%` }}
                      />
                    </div>
                    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[#52665E]">
                      <span className="inline-flex items-center gap-1.5">
                        <i className="h-2 w-2 rounded-full bg-[#11241F]" aria-hidden />
                        {t.baseera.rawGold}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <i className="h-2 w-2 rounded-full bg-[#D9B971]" aria-hidden />
                        {t.baseera.otherCosts}
                      </span>
                    </div>
                  </div>
                  <Metric label={t.baseera.rawGold} value={`${number(primaryAnalysis.rawGoldValueKwd)} ${t.goldBalance.currency}`} />
                  <Metric
                    label={t.baseera.additionalCost}
                    value={signedMoney(primaryAnalysis.additionalCostKwd)}
                    accent
                  />
                  <Metric label={t.baseera.additionalCostPercent} value={signedPercent(primaryAnalysis.additionalCostPercent)} />
                  <Metric
                    label={t.baseera.effectivePrice}
                    value={`${number(primaryAnalysis.effectivePriceKwdPerGram)} ${t.goldBalance.pricePerGram}`}
                  />
                </div>
                <p className="mt-4 border-t border-[#11241F]/10 pt-3 text-xs leading-relaxed text-[#52665E]">
                  {t.baseera.costExplanation}
                </p>
              </article>

              <article className="rounded-2xl border border-[#D9B971]/25 bg-[#FCFBF7] p-5 text-[#222222] md:p-6">
                <h3 className="font-display text-xl text-[#11241F]">{t.baseera.breakEvenTitle}</h3>
                <Metric
                  className="mt-4"
                  label={t.baseera.breakEvenIncrease}
                  value={
                    primaryAnalysis.requiredGoldPriceChangePercent < 0
                      ? t.baseera.alreadyAboveBreakEven.replace(
                          "{value}",
                          `${percent(Math.abs(primaryAnalysis.requiredGoldPriceChangePercent))}%`,
                        )
                      : signedPercent(primaryAnalysis.requiredGoldPriceChangePercent)
                  }
                  accent
                />
                <Metric
                  className="mt-4"
                  label={t.baseera.immediateGainLoss}
                  value={signedMoney(primaryAnalysis.immediateResaleGainLossKwd)}
                  negative={primaryAnalysis.immediateResaleGainLossKwd < 0}
                />

                <div className="mt-5 border-t border-[#11241F]/10 pt-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h4 className="text-sm font-semibold text-[#11241F]">{t.baseera.simulationTitle}</h4>
                    <span className="rounded-full bg-[#11241F]/[0.06] px-2.5 py-1 text-xs font-semibold text-[#8C6A24]" dir="ltr">
                      {signedPercent(simulationPercent)}
                    </span>
                  </div>
                  <label className="mt-3 block text-xs text-[#52665E]" htmlFor="baseera-price-simulation">
                    {t.baseera.simulationLabel}
                  </label>
                  <input
                    id="baseera-price-simulation"
                    type="range"
                    min="-30"
                    max="30"
                    step="1"
                    value={simulationPercent}
                    onChange={(event) => setSimulationPercent(Number(event.target.value))}
                    className="mt-3 w-full accent-[#8C6A24]"
                    dir="ltr"
                    data-testid="slider-baseera-price-simulation"
                  />
                  <div className="flex justify-between text-[11px] text-[#52665E]" dir="ltr">
                    <span>-30%</span><span>0%</span><span>+30%</span>
                  </div>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    <Metric label={t.baseera.simulatedResale} value={`${number(simulation.resaleValueKwd)} ${t.goldBalance.currency}`} compact />
                    <Metric
                      label={t.baseera.simulatedProfitLoss}
                      value={signedMoney(simulation.profitLossKwd)}
                      accent
                      negative={simulation.profitLossKwd < 0}
                      compact
                    />
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-[#52665E]">{t.baseera.simulationDisclaimer}</p>
                </div>
              </article>
            </div>

            <article className="mt-4 rounded-2xl border border-[#D9B971]/25 bg-[#FCFBF7] p-5 text-[#222222] md:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-display text-xl text-[#11241F]">{t.baseera.compareTitle}</h3>
                <label className="inline-flex cursor-pointer items-center gap-2 text-sm text-[#11241F]">
                  <input
                    type="checkbox"
                    checked={comparisonEnabled}
                    onChange={(event) => setComparisonEnabled(event.target.checked)}
                    className="h-4 w-4 accent-[#11241F]"
                    data-testid="checkbox-baseera-compare"
                  />
                  {t.baseera.compareToggle}
                </label>
              </div>

              {comparisonEnabled && (
                <>
                  <div className="mt-4 grid gap-3 sm:grid-cols-3">
                    <label className="text-xs font-medium text-[#52665E]">
                      {t.baseera.offerKarat}
                      <select
                        value={comparisonKarat}
                        onChange={(event) => setComparisonKarat(Number(event.target.value) as Karat)}
                        className="mt-1.5 w-full rounded-xl border border-[#11241F]/15 bg-[#F7F4ED] px-3 py-2.5 text-sm text-[#222222] outline-none focus:border-[#B8964A]"
                        dir="ltr"
                        data-testid="select-baseera-comparison-karat"
                      >
                        {KARATS.map((karat) => <option key={karat} value={karat}>{karat}K</option>)}
                      </select>
                    </label>
                    <label className="text-xs font-medium text-[#52665E]">
                      {t.baseera.offerWeight}
                      <span className="relative mt-1.5 block">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={comparisonWeight}
                          onChange={(event) => setComparisonWeight(event.target.value)}
                          placeholder="0.000"
                          className="w-full rounded-xl border border-[#11241F]/15 bg-[#F7F4ED] px-3 py-2.5 pe-14 text-sm text-[#222222] outline-none focus:border-[#B8964A]"
                          dir="ltr"
                          data-testid="input-baseera-comparison-weight"
                        />
                        <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-xs">{t.goldBalance.grams}</span>
                      </span>
                    </label>
                    <label className="text-xs font-medium text-[#52665E]">
                      {t.baseera.offerTotal}
                      <span className="relative mt-1.5 block">
                        <input
                          type="number"
                          min="0"
                          step="any"
                          inputMode="decimal"
                          value={comparisonTotal}
                          onChange={(event) => setComparisonTotal(event.target.value)}
                          placeholder="0.000"
                          className="w-full rounded-xl border border-[#11241F]/15 bg-[#F7F4ED] px-3 py-2.5 pe-12 text-sm text-[#222222] outline-none focus:border-[#B8964A]"
                          dir="ltr"
                          data-testid="input-baseera-comparison-total"
                        />
                        <span className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-xs">{t.goldBalance.currency}</span>
                      </span>
                    </label>
                  </div>

                  {!comparisonOffer ? (
                    <p className="mt-3 text-xs text-[#52665E]">{t.baseera.comparisonIncomplete}</p>
                  ) : comparisonAnalysis ? (
                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      <OfferSummary
                        title={t.baseera.offerName}
                        analysis={primaryAnalysis}
                        labels={t.baseera}
                        currency={t.goldBalance.currency}
                        pricePerGram={t.goldBalance.pricePerGram}
                        number={number}
                        signedMoney={signedMoney}
                        signedPercent={signedPercent}
                        resaleLabel={t.goldBalance.resale}
                      />
                      <OfferSummary
                        title={t.baseera.comparisonName}
                        analysis={comparisonAnalysis}
                        labels={t.baseera}
                        currency={t.goldBalance.currency}
                        pricePerGram={t.goldBalance.pricePerGram}
                        number={number}
                        signedMoney={signedMoney}
                        signedPercent={signedPercent}
                        resaleLabel={t.goldBalance.resale}
                      />
                    </div>
                  ) : null}
                  <p className="mt-3 text-xs text-[#52665E]">{t.baseera.comparisonAssumption}</p>
                  <p className="mt-3 text-xs leading-relaxed text-[#52665E]">{t.baseera.comparisonDisclaimer}</p>
                </>
              )}
            </article>

            <article className="mt-4 rounded-2xl border border-[#D9B971]/30 bg-[#F7F4ED] p-5 text-[#222222] md:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h3 className="inline-flex items-center gap-2 font-display text-xl text-[#11241F]">
                    <WandSparkles className="h-5 w-5 text-[#8C6A24]" />
                    {t.baseera.aiTitle}
                  </h3>
                  <p className="mt-1 max-w-2xl text-sm leading-relaxed text-[#52665E]">{t.baseera.aiDescription}</p>
                </div>
                {user ? (
                  <button
                    type="button"
                    onClick={() => void handleGenerateReport()}
                    disabled={!requestBody || reportLoading || !session?.access_token}
                    className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#11241F] px-5 py-2.5 text-sm font-semibold text-[#F7F4ED] transition-colors hover:bg-[#1a352e] hover:text-[#D9B971] disabled:cursor-not-allowed disabled:opacity-50"
                    data-testid="button-baseera-generate-report"
                  >
                    {reportLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                    {reportLoading ? t.baseera.generatingReport : report ? t.baseera.retryReport : t.baseera.generateReport}
                  </button>
                ) : (
                  <Link
                    href="/login"
                    className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#11241F] px-5 py-2.5 text-sm font-semibold text-[#F7F4ED] transition-colors hover:text-[#D9B971]"
                    data-testid="link-baseera-sign-in"
                  >
                    {t.baseera.signInForReport}
                  </Link>
                )}
              </div>

              {!requestBody && (
                <p className="mt-3 text-xs text-[#52665E]">{t.baseera.fillPrimaryOffer}</p>
              )}
              <p className="mt-4 border-t border-[#11241F]/10 pt-3 text-xs leading-relaxed text-[#52665E]">
                {t.baseera.reportPrivacy}
              </p>
              {reportError && (
                <p
                  role="alert"
                  className="mt-4 rounded-xl border border-[#9A453C]/25 bg-[#9A453C]/[0.06] px-4 py-3 text-sm text-[#8A3E35]"
                  data-testid="text-baseera-report-error"
                >
                  {reportError}
                </p>
              )}
              {reportLoading && (
                <div className="mt-4 flex items-center gap-3 rounded-xl bg-white px-4 py-5 text-sm text-[#52665E]" aria-live="polite">
                  <Loader2 className="h-4 w-4 animate-spin text-[#8C6A24]" />
                  {t.baseera.generatingReport}
                </div>
              )}
              {report && (
                <div className="mt-5 space-y-3" data-testid="panel-baseera-report" aria-live="polite">
                  {reportSections.map(([heading, content]) => (
                    <ReportBlock key={heading} title={heading} content={content} />
                  ))}
                  {[
                    [t.baseera.strengths, report.strengths],
                    [t.baseera.potentialRisks, report.potentialRisks],
                    [t.baseera.sellerQuestions, report.sellerQuestions],
                  ].map(([heading, content]) => (
                    <ReportList key={heading as string} title={heading as string} items={content as string[]} />
                  ))}
                  <p className="pt-1 text-xs leading-relaxed text-[#52665E]">{t.baseera.reportDisclaimer}</p>
                </div>
              )}
            </article>
          </>
        )}
      </div>
    </section>
  );
}

function Metric({
  label,
  value,
  accent = false,
  negative = false,
  compact = false,
  className = "",
}: {
  label: string;
  value: string;
  accent?: boolean;
  negative?: boolean;
  compact?: boolean;
  className?: string;
}) {
  return (
    <div className={`flex items-start justify-between gap-3 ${className}`}>
      <span className={`${compact ? "text-[11px]" : "text-xs"} leading-relaxed text-[#52665E]`}>{label}</span>
      <strong
        className={`${compact ? "text-sm" : "text-sm md:text-base"} text-end font-semibold ${
          negative ? "text-[#9A453C]" : accent ? "text-[#8C6A24]" : "text-[#11241F]"
        }`}
        dir="auto"
      >
        {value}
      </strong>
    </div>
  );
}

function OfferSummary({
  title,
  analysis,
  labels,
  currency,
  pricePerGram,
  number,
  signedMoney,
  signedPercent,
  resaleLabel,
}: {
  title: string;
  analysis: ReturnType<typeof analyzeBaseeraOffer>;
  labels: ReturnType<typeof useI18n>["t"]["baseera"];
  currency: string;
  pricePerGram: string;
  number: (value: number) => string;
  signedMoney: (value: number) => string;
  signedPercent: (value: number) => string;
  resaleLabel: string;
}) {
  return (
    <div className="rounded-xl border border-[#11241F]/10 bg-[#F7F4ED] p-4">
      <h4 className="mb-3 flex items-center gap-2 text-sm font-semibold text-[#11241F]">
        {analysis.immediateResaleGainLossKwd < 0
          ? <ArrowDownRight className="h-4 w-4 text-[#9A453C]" />
          : <ArrowUpRight className="h-4 w-4 text-[#31634E]" />}
        {title} · {analysis.karat}K
      </h4>
      <div className="space-y-2.5">
        <Metric label={labels.effectivePrice} value={`${number(analysis.effectivePriceKwdPerGram)} ${pricePerGram}`} compact />
        <Metric label={labels.additionalCost} value={signedMoney(analysis.additionalCostKwd)} compact accent />
        <Metric label={resaleLabel} value={`${number(analysis.resaleValueKwd)} ${currency}`} compact />
        <Metric label={labels.immediateGainLoss} value={signedMoney(analysis.immediateResaleGainLossKwd)} compact negative={analysis.immediateResaleGainLossKwd < 0} />
        <Metric label={labels.breakEvenIncrease} value={signedPercent(analysis.requiredGoldPriceChangePercent)} compact />
      </div>
    </div>
  );
}

function ReportBlock({ title, content }: { title: string; content: string }) {
  return (
    <section className="rounded-xl border border-[#11241F]/10 bg-white px-4 py-3.5">
      <h4 className="text-sm font-semibold text-[#11241F]">{title}</h4>
      <p className="mt-1.5 text-sm leading-relaxed text-[#3F514A]">{content}</p>
    </section>
  );
}

function ReportList({ title, items }: { title: string; items: string[] }) {
  return (
    <section className="rounded-xl border border-[#11241F]/10 bg-white px-4 py-3.5">
      <h4 className="text-sm font-semibold text-[#11241F]">{title}</h4>
      <ul className="mt-2 space-y-2 text-sm leading-relaxed text-[#3F514A]">
        {items.map((item, index) => (
          <li key={`${index}-${item}`} className="flex items-start gap-2">
            <Sparkles className="mt-1 h-3.5 w-3.5 shrink-0 text-[#8C6A24]" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
