import { useMemo, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { NumericStepper, SimulationStepper } from "@/components/ui/numeric-stepper";
import { useI18n } from "@/lib/i18n";
import {
  calculateGoldGoal,
  createContributionSchema,
  getKaratPrice,
  type GoldGoalCalculation,
} from "@/lib/gold-goals";
import { safeZodResolver } from "@/lib/safe-zod-resolver";
import type { GoldPricingSnapshot, Karat } from "@/lib/gold-pricing";
import type { GoldGoalContributionRow, GoldGoalRow } from "@/lib/supabase";

type Copy = { [Key in keyof typeof import("@/lib/i18n").dict.ar.goldGoals]: string };

interface GoalCardProps {
  goal: GoldGoalRow;
  contributions: GoldGoalContributionRow[];
  pricing: GoldPricingSnapshot;
  saving: boolean;
  onEdit: (goal: GoldGoalRow) => void;
  onDelete: (goal: GoldGoalRow) => void;
  onAddContribution: (goalId: string, amountKwd: number) => Promise<void>;
}

function formatKwd(value: number, lang: "ar" | "en") {
  return new Intl.NumberFormat(lang === "ar" ? "ar-KW" : "en-KW", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(value);
}

function formatContributionDate(value: string, lang: "ar" | "en") {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-KW" : "en-KW", {
    dateStyle: "medium",
    timeZone: "Asia/Kuwait",
  }).format(date);
}

function StatCard({
  label,
  value,
  currency,
  emphasis = false,
}: {
  label: string;
  value: string;
  currency: string;
  emphasis?: boolean;
}) {
  return (
    <div className={`rounded-xl border p-4 ${emphasis ? "border-[#D9B971]/60 bg-[#F4EBD3]/55" : "border-[#11241F]/10 bg-white"}`}>
      <p className="text-xs leading-relaxed text-[#222222]/65">{label}</p>
      <p className="mt-2 flex flex-wrap items-baseline gap-1.5 font-semibold tabular-nums text-[#11241F]" dir="ltr">
        <span className="text-lg">{value}</span>
        <span className="text-xs font-medium text-[#8C6A24]">{currency}</span>
      </p>
    </div>
  );
}

function CalculationSummary({
  plan,
  copy,
  currency,
  lang,
  unavailableText,
}: {
  plan: GoldGoalCalculation;
  copy: Copy;
  currency: string;
  lang: "ar" | "en";
  unavailableText: string;
}) {
  const show = (value: number | null) => value === null ? unavailableText : formatKwd(value, lang);
  const affordabilityStyle = plan.affordable
    ? "border-emerald-800/20 bg-emerald-50 text-emerald-900"
    : plan.affordable === false
      ? "border-amber-700/25 bg-amber-50 text-amber-950"
      : "border-[#11241F]/10 bg-[#11241F]/[0.04] text-[#11241F]";

  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label={copy.targetCost} value={show(plan.targetCostKwd)} currency={currency} emphasis />
        <StatCard label={copy.availableIncome} value={formatKwd(plan.availableMonthlyIncomeKwd, lang)} currency={currency} />
        <StatCard label={copy.monthlySavings} value={show(plan.requiredMonthlySavingsKwd)} currency={currency} />
        <StatCard label={copy.remainingBudget} value={show(plan.remainingMonthlyBudgetKwd)} currency={currency} />
        <StatCard label={copy.totalSaved} value={formatKwd(plan.totalSavedKwd, lang)} currency={currency} />
        <StatCard label={copy.remainingAmount} value={show(plan.remainingAmountKwd)} currency={currency} />
      </div>

      {plan.affordable !== null && (
        <div className={`mt-4 rounded-xl border p-3.5 text-sm font-medium ${affordabilityStyle}`} role={plan.affordable ? "status" : "alert"}>
          <p>{plan.affordable ? copy.affordable : copy.notAffordable}</p>
          {!plan.affordable && <p className="mt-1 font-normal leading-relaxed">{copy.affordableWarning}</p>}
        </div>
      )}
    </>
  );
}

export function GoalCard({
  goal,
  contributions,
  pricing,
  saving,
  onEdit,
  onDelete,
  onAddContribution,
}: GoalCardProps) {
  const { t, lang } = useI18n();
  const copy = t.goldGoals as Copy;
  const [priceChangePercent, setPriceChangePercent] = useState(0);
  const [contributionError, setContributionError] = useState<string | null>(null);
  const totalSavedKwd = contributions.reduce((sum, item) => sum + Number(item.amount_kwd), 0);
  const price = getKaratPrice(pricing.prices, goal.target_karat as Karat);
  const calcInput = {
    monthlyIncomeKwd: Number(goal.monthly_income_kwd),
    monthlyObligationsKwd: Number(goal.monthly_obligations_kwd),
    targetWeightGrams: Number(goal.target_weight_grams),
    durationMonths: Number(goal.duration_months),
    totalSavedKwd,
    priceKwdPerGram: price,
  };

  const plan = calculateGoldGoal(calcInput);
  const hypotheticalPlan = calculateGoldGoal({ ...calcInput, priceChangePercent });
  const contributionSchema = useMemo(
    () => z.object({
      amount: createContributionSchema({
        requiredError: copy.requiredError,
        numberError: copy.numberError,
        precisionError: copy.precisionError,
        positiveContributionError: copy.positiveContributionError,
      }),
    }),
    [copy.requiredError, copy.numberError, copy.precisionError, copy.positiveContributionError],
  );
  const contributionResolver = useMemo(
    () => safeZodResolver<z.infer<typeof contributionSchema>>(contributionSchema),
    [contributionSchema],
  );
  const form = useForm<{ amount: string }>({
    resolver: contributionResolver,
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: { amount: "" },
  });

  async function submitContribution(values: { amount: string }) {
    setContributionError(null);
    try {
      await onAddContribution(goal.id, Number(values.amount));
      form.reset({ amount: "" });
    } catch {
      setContributionError(copy.saveError);
    }
  }

  const textInputClass =
    "w-full rounded-xl border border-[#11241F]/20 bg-white px-4 py-3 text-sm text-[#222222] placeholder:text-[#222222]/40 focus:border-[#D9B971] focus:outline-none focus:ring-2 focus:ring-[#D9B971]/30";
  const hypotheticalChangeLabel = `${priceChangePercent > 0 ? "+" : ""}${priceChangePercent}%`;

  return (
    <article className="rounded-2xl border border-[#11241F]/12 border-t-2 border-t-[#D9B971] bg-[#FCFBF7] p-5 shadow-[0_16px_40px_-32px_rgba(17,36,31,0.5)] sm:p-6" data-testid={`card-gold-goal-${goal.id}`}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h3 className="font-display text-2xl text-[#11241F]">
              {goal.target_weight_grams} {t.goldBalance.grams} · {goal.target_karat}K
            </h3>
            <span className="text-sm text-[#222222]/65">
              {goal.duration_months} {copy.months}
            </span>
          </div>
          {price !== null && (
            <p className="mt-2 text-xs leading-relaxed text-[#222222]/65">
              {copy.currentReference}: <span dir="ltr" className="font-semibold tabular-nums text-[#11241F]">{formatKwd(price, lang)} {t.goldBalance.pricePerGram}</span>
            </p>
          )}
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => onEdit(goal)}
            disabled={saving}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#11241F]/20 px-4 text-sm font-medium text-[#11241F] hover:border-[#D9B971] disabled:opacity-55"
            data-testid={`button-edit-goal-${goal.id}`}
          >
            <Pencil className="h-4 w-4" />
            {copy.edit}
          </button>
          <button
            type="button"
            onClick={() => onDelete(goal)}
            disabled={saving}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-red-700/20 px-4 text-sm font-medium text-red-800 hover:bg-red-50 disabled:opacity-55"
            data-testid={`button-delete-goal-${goal.id}`}
          >
            <Trash2 className="h-4 w-4" />
            {copy.delete}
          </button>
        </div>
      </div>

      <div className="mt-5 rounded-2xl border border-[#11241F]/10 bg-[#F7F4ED]/65 p-4 sm:p-5">
        <CalculationSummary
          plan={plan}
          copy={copy}
          currency={t.goldBalance.currency}
          lang={lang}
          unavailableText={t.prices.unavailable}
        />
        {plan.progressPercent !== null && (
          <div className="mt-5">
            <div className="mb-2 flex items-center justify-between gap-3 text-sm">
              <span className="font-medium text-[#11241F]">{copy.progress}</span>
              <span dir="ltr" className="tabular-nums text-[#11241F]">{plan.progressPercent.toFixed(1)}%</span>
            </div>
            <div
              className="h-3 overflow-hidden rounded-full bg-[#11241F]/10"
              role="progressbar"
              aria-label={copy.progress}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={plan.progressPercent}
              data-testid={`progress-goal-${goal.id}`}
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#B8964A] to-[#D9B971] transition-[width] duration-500"
                style={{ width: `${plan.progressPercent}%` }}
              />
            </div>
          </div>
        )}
        {plan.targetCostKwd === null && (
          <p className="mt-4 rounded-xl border border-amber-700/20 bg-amber-50 p-3 text-sm leading-relaxed text-amber-950" role="status">
            {copy.priceUnavailable}
          </p>
        )}
        <p className="mt-4 text-xs leading-relaxed text-[#222222]/65">{copy.estimateNote}</p>
      </div>

      <section className="mt-5 rounded-2xl border border-[#11241F]/10 p-4 sm:p-5" aria-labelledby={`simulation-title-${goal.id}`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h4 id={`simulation-title-${goal.id}`} className="font-semibold text-[#11241F]">{copy.simulation}</h4>
          <SimulationStepper
            value={priceChangePercent}
            onChange={setPriceChangePercent}
            min={-50}
            max={50}
            step={1}
            formattedValue={hypotheticalChangeLabel}
            fieldLabel={copy.priceChange}
            decrementTestId={`button-goal-simulation-decrease-${goal.id}`}
            incrementTestId={`button-goal-simulation-increase-${goal.id}`}
          />
        </div>
        <label htmlFor={`simulation-${goal.id}`} className="mt-4 block text-sm text-[#222222]/75">
          {copy.priceChange}
        </label>
        <input
          id={`simulation-${goal.id}`}
          type="range"
          min="-50"
          max="50"
          step="1"
          value={priceChangePercent}
          onChange={(event) => setPriceChangePercent(Number(event.target.value))}
          className="mt-2 h-2 w-full cursor-pointer accent-[#B8964A]"
          data-testid={`slider-price-simulation-${goal.id}`}
        />
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <StatCard label={copy.hypotheticalCost} value={hypotheticalPlan.targetCostKwd === null ? t.prices.unavailable : formatKwd(hypotheticalPlan.targetCostKwd, lang)} currency={t.goldBalance.currency} />
          <StatCard label={copy.hypotheticalSavings} value={hypotheticalPlan.requiredMonthlySavingsKwd === null ? t.prices.unavailable : formatKwd(hypotheticalPlan.requiredMonthlySavingsKwd, lang)} currency={t.goldBalance.currency} />
        </div>
      </section>

      <section className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="rounded-2xl border border-[#11241F]/10 bg-white p-4 sm:p-5">
          <h4 className="font-semibold text-[#11241F]">{copy.contributionTitle}</h4>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(submitContribution)} className="mt-4 space-y-3" noValidate data-testid={`form-contribution-${goal.id}`}>
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-sm text-[#222222]/75">{copy.contributionAmount}</FormLabel>
                    <FormControl>
                      <NumericStepper
                        ref={field.ref}
                        name={field.name}
                        value={field.value}
                        onValueChange={field.onChange}
                        onBlur={field.onBlur}
                        step={1}
                        min={0}
                        max={999_999_999.999}
                        maxDecimals={3}
                        inputMode="decimal"
                        placeholder="0.000"
                        unit={t.goldBalance.currency}
                        fieldLabel={copy.contributionAmount}
                        disabled={saving}
                        data-testid={`input-contribution-${goal.id}`}
                        decrementTestId={`button-contribution-decrease-${goal.id}`}
                        incrementTestId={`button-contribution-increase-${goal.id}`}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              {contributionError && <p className="text-sm text-red-800" role="alert">{contributionError}</p>}
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-10 items-center justify-center rounded-full bg-[#11241F] px-5 py-2.5 text-sm font-semibold text-[#F7F4ED] hover:text-[#D9B971] disabled:opacity-55"
                data-testid={`button-add-contribution-${goal.id}`}
              >
                {copy.addContribution}
              </button>
            </form>
          </Form>
        </div>

        <div className="rounded-2xl border border-[#11241F]/10 bg-white p-4 sm:p-5">
          <h4 className="font-semibold text-[#11241F]">{copy.contributions}</h4>
          {contributions.length === 0 ? (
            <p className="mt-3 text-sm text-[#222222]/65">{copy.noContributions}</p>
          ) : (
            <ul className="mt-3 max-h-52 space-y-2 overflow-y-auto">
              {contributions.map((contribution) => (
                <li key={contribution.id} className="flex items-center justify-between gap-3 rounded-lg border border-[#11241F]/8 px-3 py-2.5 text-sm">
                  <time dateTime={contribution.created_at} className="text-xs text-[#222222]/65">
                    {copy.contributionDate}: {formatContributionDate(contribution.created_at, lang)}
                  </time>
                  <span dir="ltr" className="shrink-0 font-semibold tabular-nums text-[#11241F]">
                    {formatKwd(Number(contribution.amount_kwd), lang)} {t.goldBalance.currency}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>
    </article>
  );
}
