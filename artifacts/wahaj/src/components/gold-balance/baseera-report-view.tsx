import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  HelpCircle,
  Info,
  Scale,
  TrendingUp,
} from "lucide-react";
import type { BaseeraReport, BaseeraReportInput } from "@workspace/api-zod";
import type { BaseeraOfferAnalysis } from "@workspace/baseera";
import { useI18n } from "@/lib/i18n";

type Props = {
  report: BaseeraReport;
  primaryAnalysis: BaseeraOfferAnalysis;
  comparisonAnalysis: BaseeraOfferAnalysis | null;
  purposeLabel: string;
  pricingStatus: BaseeraReportInput["pricingStatus"];
  number: (value: number) => string;
  percent: (value: number) => string;
  signedMoney: (value: number) => string;
  signedPercent: (value: number) => string;
};

export function BaseeraReportView({
  report,
  primaryAnalysis,
  comparisonAnalysis,
  purposeLabel,
  pricingStatus,
  number,
  percent,
  signedMoney,
  signedPercent,
}: Props) {
  const { t } = useI18n();

  const pricingNotice =
    pricingStatus === "stale"
      ? t.baseera.pricingStaleNote
      : pricingStatus === "cached"
        ? t.baseera.pricingCachedNote
        : null;

  return (
    <div
      className="mt-6 overflow-hidden rounded-2xl border border-[#11241F]/15 bg-[#FCFBF7] text-[#222222] shadow-[0_18px_40px_-30px_rgba(17,36,31,0.35)]"
      data-testid="panel-baseera-report"
      aria-live="polite"
    >
      {/* Editorial Masthead + Executive Summary */}
      <header className="bg-[#11241F] px-5 py-6 text-[#F7F4ED] md:px-8 md:py-7">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="font-semibold uppercase tracking-[0.14em] text-[#D9B971]">
            {t.baseera.reportEyebrow}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-[#D9B971]/35 bg-[#D9B971]/10 px-3 py-1 font-medium text-[#F7F4ED]">
              {purposeLabel}
            </span>
            {comparisonAnalysis && (
              <span className="rounded-full border border-[#F7F4ED]/20 bg-[#F7F4ED]/10 px-3 py-1 font-medium text-[#F7F4ED]">
                {t.baseera.comparingTwoOffers} · {primaryAnalysis.karat}K / {comparisonAnalysis.karat}K
              </span>
            )}
          </div>
        </div>

        <div className="mt-5 border-s-2 border-[#D9B971] ps-4 md:ps-5">
          <h4 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#D9B971]">
            {t.baseera.executiveSummary}
          </h4>
          <p className="mt-2 font-display text-lg leading-relaxed text-[#F7F4ED] md:text-xl md:leading-8">
            {report.executiveSummary}
          </p>
        </div>

        {pricingNotice && (
          <p className="mt-4 inline-flex items-center gap-2 text-xs text-[#D9B971]/90">
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span>{pricingNotice}</span>
          </p>
        )}
      </header>

      {/* Application-Rendered Verified Figures Strip */}
      <div className="border-b border-[#11241F]/10 bg-[#F7F4ED] px-5 py-4 md:px-8">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#52665E]">
            {t.baseera.verifiedFiguresLabel} · {primaryAnalysis.karat}K
          </span>
          {comparisonAnalysis && (
            <span className="text-[11px] font-medium text-[#52665E]">
              {t.baseera.comparisonName}: {comparisonAnalysis.karat}K ({number(comparisonAnalysis.effectivePriceKwdPerGram)} {t.goldBalance.pricePerGram})
            </span>
          )}
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
          <VerifiedFigure
            label={t.baseera.rawShare}
            value={`${percent(primaryAnalysis.rawGoldSharePercent)}%`}
          />
          <VerifiedFigure
            label={t.baseera.additionalCost}
            value={signedMoney(primaryAnalysis.additionalCostKwd)}
            tone={primaryAnalysis.additionalCostKwd < 0 ? "negative" : "accent"}
          />
          <VerifiedFigure
            label={t.baseera.effectivePrice}
            value={`${number(primaryAnalysis.effectivePriceKwdPerGram)} ${t.goldBalance.pricePerGram}`}
          />
          <VerifiedFigure
            label={t.baseera.breakEvenIncrease}
            value={signedPercent(primaryAnalysis.requiredGoldPriceChangePercent)}
            tone={primaryAnalysis.requiredGoldPriceChangePercent <= 0 ? "positive" : "default"}
          />
        </dl>
      </div>

      {/* Flowing Editorial Sections */}
      <div className="divide-y divide-[#11241F]/10 px-5 md:px-8">
        {/* Price Transparency + Purchase Purpose Alignment */}
        <div className="grid gap-6 py-6 md:grid-cols-2 md:gap-10">
          <section>
            <SectionHeading icon={<Scale className="h-4 w-4 text-[#8C6A24]" />} title={t.baseera.priceTransparency} />
            <p className="mt-2.5 text-[15px] leading-7 text-[#2B3D36]">
              {report.priceTransparency}
            </p>
          </section>
          <section className="md:border-s md:border-[#11241F]/10 md:ps-8">
            <SectionHeading icon={<Compass className="h-4 w-4 text-[#8C6A24]" />} title={t.baseera.purposeAlignment} />
            <p className="mt-2.5 text-[15px] leading-7 text-[#2B3D36]">
              {report.purposeAlignment}
            </p>
          </section>
        </div>

        {/* Strengths + Risks and Considerations */}
        <div className="grid gap-6 py-6 md:grid-cols-2 md:gap-10">
          <section>
            <SectionHeading
              icon={<CheckCircle2 className="h-4 w-4 text-[#2B5B46]" />}
              title={t.baseera.strengths}
            />
            <ul className="mt-3 space-y-2.5 text-[15px] leading-7 text-[#2B3D36]">
              {report.strengths.map((item, index) => (
                <li key={`${index}-${item}`} className="flex items-start gap-2.5">
                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#2B5B46]" aria-hidden />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="md:border-s md:border-[#11241F]/10 md:ps-8">
            <SectionHeading
              icon={<AlertTriangle className="h-4 w-4 text-[#9A453C]" />}
              title={t.baseera.potentialRisks}
            />
            <ul className="mt-3 space-y-2.5 text-[15px] leading-7 text-[#2B3D36]">
              {report.potentialRisks.map((item, index) => (
                <li key={`${index}-${item}`} className="flex items-start gap-2.5">
                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#9A453C]" aria-hidden />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {/* Break-even Outlook */}
        <section className="py-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <SectionHeading
              icon={<TrendingUp className="h-4 w-4 text-[#8C6A24]" />}
              title={t.baseera.breakEvenExplanation}
            />
            <span
              className="rounded-full border border-[#11241F]/12 bg-[#F7F4ED] px-3 py-1 text-xs font-semibold text-[#11241F]"
              dir="auto"
            >
              {number(primaryAnalysis.breakEvenPriceKwdPerGram)} {t.goldBalance.pricePerGram}
            </span>
          </div>
          <p className="mt-2.5 max-w-3xl text-[15px] leading-7 text-[#2B3D36]">
            {report.breakEvenExplanation}
          </p>
        </section>

        {/* Questions for the Seller */}
        <section className="py-6">
          <SectionHeading
            icon={<HelpCircle className="h-4 w-4 text-[#8C6A24]" />}
            title={t.baseera.sellerQuestions}
          />
          <ol className="mt-3.5 grid gap-3 sm:grid-cols-2">
            {report.sellerQuestions.map((question, index) => (
              <li
                key={`${index}-${question}`}
                className="flex items-start gap-3 border-s-2 border-[#D9B971]/60 bg-[#F7F4ED]/65 py-2.5 pe-3 ps-3.5 text-[14.5px] leading-6 text-[#1E312B]"
              >
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#11241F] text-[11px] font-semibold text-[#D9B971]">
                  {index + 1}
                </span>
                <span>{question}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {/* Final Assessment + Concise Disclaimer */}
      <footer className="border-t border-[#D9B971]/35 bg-[#F7F4ED] px-5 py-5 md:px-8 md:py-6">
        <div className="border-s-2 border-[#8C6A24] ps-4">
          <h4 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8C6A24]">
            {t.baseera.balancedAssessment}
          </h4>
          <p className="mt-2 text-[15px] font-medium leading-7 text-[#11241F]">
            {report.balancedAssessment}
          </p>
        </div>
        <p className="mt-4 flex items-start gap-2 border-t border-[#11241F]/10 pt-3.5 text-xs leading-relaxed text-[#52665E]">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8C6A24]" />
          <span>{t.baseera.reportDisclaimer}</span>
        </p>
      </footer>
    </div>
  );
}

function SectionHeading({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <h4 className="inline-flex items-center gap-2 text-sm font-semibold tracking-tight text-[#11241F]">
      {icon}
      <span>{title}</span>
    </h4>
  );
}

function VerifiedFigure({
  label,
  value,
  tone = "default",
}: {
  label: string;
  value: string;
  tone?: "default" | "accent" | "positive" | "negative";
}) {
  const toneClass =
    tone === "negative"
      ? "text-[#9A453C]"
      : tone === "positive"
        ? "text-[#2B5B46]"
        : tone === "accent"
          ? "text-[#8C6A24]"
          : "text-[#11241F]";
  return (
    <div>
      <dt className="text-[11px] leading-snug text-[#52665E]">{label}</dt>
      <dd className={`mt-1 text-sm font-semibold md:text-[15px] ${toneClass}`} dir="auto">
        {value}
      </dd>
    </div>
  );
}
