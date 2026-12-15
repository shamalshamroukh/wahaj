import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { z } from "zod";
import { useI18n } from "@/lib/i18n";
import {
  calculateGoldGoal,
  createGoldGoalFormSchema,
  getKaratPrice,
  type GoldGoalCalculation,
  type GoldGoalFormValues,
} from "@/lib/gold-goals";
import { safeZodResolver } from "@/lib/safe-zod-resolver";
import type { GoldPricingSnapshot, Karat } from "@/lib/gold-pricing";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { NumericStepper } from "@/components/ui/numeric-stepper";

type Copy = { [Key in keyof typeof import("@/lib/i18n").dict.ar.goldGoals]: string };

interface GoalFormProps {
  initialValues?: GoldGoalFormValues;
  pricing: GoldPricingSnapshot;
  totalSavedKwd: number;
  saving: boolean;
  onSubmit: (values: GoldGoalFormValues) => Promise<void>;
  onCancel?: () => void;
}

const DEFAULT_VALUES: GoldGoalFormValues = {
  monthlyIncomeKwd: "",
  monthlyObligationsKwd: "",
  targetWeightGrams: "",
  targetKarat: "24",
  durationMonths: "",
};

export function GoalForm({ initialValues, pricing, totalSavedKwd, saving, onSubmit, onCancel }: GoalFormProps) {
  const { t, lang } = useI18n();
  const copy = t.goldGoals as Copy;
  const schema = useMemo(
    () =>
      createGoldGoalFormSchema({
        requiredError: copy.requiredError,
        numberError: copy.numberError,
        precisionError: copy.precisionError,
        nonNegativeError: copy.nonNegativeError,
        positiveWeightError: copy.positiveWeightError,
        positiveDurationError: copy.positiveDurationError,
      }),
    [copy.requiredError, copy.numberError, copy.precisionError, copy.nonNegativeError, copy.positiveWeightError, copy.positiveDurationError],
  );
  const resolver = useMemo(() => safeZodResolver<z.infer<typeof schema>>(schema), [schema]);
  const form = useForm<GoldGoalFormValues>({
    resolver,
    mode: "onBlur",
    reValidateMode: "onChange",
    defaultValues: initialValues ?? DEFAULT_VALUES,
  });
  const watched = useWatch({ control: form.control });
  const parsed = schema.safeParse(watched);
  let preview: GoldGoalCalculation | null = null;
  let previewCalculationFailed = false;
  if (parsed.success) {
    try {
      const targetKarat = Number(parsed.data.targetKarat) as Karat;
      preview = calculateGoldGoal({
        monthlyIncomeKwd: Number(parsed.data.monthlyIncomeKwd),
        monthlyObligationsKwd: Number(parsed.data.monthlyObligationsKwd),
        targetWeightGrams: Number(parsed.data.targetWeightGrams),
        durationMonths: Number(parsed.data.durationMonths),
        totalSavedKwd,
        priceKwdPerGram: getKaratPrice(pricing.prices, targetKarat),
      });
    } catch {
      previewCalculationFailed = true;
    }
  }

  const textInputClass =
    "w-full rounded-xl border border-[#11241F]/20 bg-white px-4 py-3 text-sm text-[#222222] placeholder:text-[#222222]/40 focus:border-[#D9B971] focus:outline-none focus:ring-2 focus:ring-[#D9B971]/30";
  const formatKwd = (value: number) =>
    new Intl.NumberFormat(lang === "ar" ? "ar-KW" : "en-KW", {
      minimumFractionDigits: 3,
      maximumFractionDigits: 3,
    }).format(value);
  const previewStats = preview
    ? [
        { label: copy.targetCost, value: preview.targetCostKwd },
        { label: copy.availableIncome, value: preview.availableMonthlyIncomeKwd },
        { label: copy.monthlySavings, value: preview.requiredMonthlySavingsKwd },
        { label: copy.remainingBudget, value: preview.remainingMonthlyBudgetKwd },
      ]
    : [];

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2"
        noValidate
        data-testid="form-gold-goal"
      >
        <FormField
          control={form.control}
          name="monthlyIncomeKwd"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm font-medium text-[#11241F]">{copy.income}</FormLabel>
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
                  fieldLabel={copy.income}
                  data-testid="input-goal-income"
                  decrementTestId="button-goal-income-decrease"
                  incrementTestId="button-goal-income-increase"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="monthlyObligationsKwd"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm font-medium text-[#11241F]">{copy.obligations}</FormLabel>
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
                  fieldLabel={copy.obligations}
                  data-testid="input-goal-obligations"
                  decrementTestId="button-goal-obligations-decrease"
                  incrementTestId="button-goal-obligations-increase"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="targetWeightGrams"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm font-medium text-[#11241F]">{copy.targetWeight} ({t.goldBalance.grams})</FormLabel>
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
                  placeholder="10.000"
                  unit={t.goldBalance.grams}
                  fieldLabel={copy.targetWeight}
                  data-testid="input-goal-weight"
                  decrementTestId="button-goal-weight-decrease"
                  incrementTestId="button-goal-weight-increase"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="targetKarat"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-sm font-medium text-[#11241F]">{copy.targetKarat}</FormLabel>
              <FormControl>
                <select
                  {...field}
                  dir={lang === "ar" ? "rtl" : "ltr"}
                  className={textInputClass}
                  data-testid="select-goal-karat"
                >
                  {[24, 22, 21, 18].map((karat) => (
                    <option key={karat} value={String(karat)}>
                      {karat}K
                    </option>
                  ))}
                </select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="durationMonths"
          render={({ field }) => (
            <FormItem className="sm:col-span-2">
              <FormLabel className="text-sm font-medium text-[#11241F]">{copy.duration} ({copy.months})</FormLabel>
              <FormControl>
                <NumericStepper
                  ref={field.ref}
                  name={field.name}
                  value={field.value}
                  onValueChange={field.onChange}
                  onBlur={field.onBlur}
                  step={1}
                  min={1}
                  max={600}
                  maxDecimals={0}
                  inputMode="numeric"
                  placeholder="12"
                  unit={copy.months}
                  fieldLabel={copy.duration}
                  data-testid="input-goal-duration"
                  decrementTestId="button-goal-duration-decrease"
                  incrementTestId="button-goal-duration-increase"
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <section className="sm:col-span-2 rounded-2xl border border-[#D9B971]/35 bg-[#F7F4ED]/75 p-4" aria-labelledby="goal-form-preview-title" data-testid="panel-goal-live-preview">
          <h3 id="goal-form-preview-title" className="font-semibold text-[#11241F]">{copy.previewTitle}</h3>
          {!parsed.success ? (
            <p className="mt-2 text-sm leading-relaxed text-[#222222]/65">{copy.previewNeedsValidInputs}</p>
          ) : previewCalculationFailed ? (
            <p className="mt-2 text-sm leading-relaxed text-amber-950" role="alert">{copy.previewUnavailable}</p>
          ) : preview ? (
            <>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {previewStats.map((stat) => (
                  <div key={stat.label} className="rounded-xl border border-[#11241F]/10 bg-[#FCFBF7] px-3 py-2.5">
                    <p className="text-xs text-[#222222]/65">{stat.label}</p>
                    <p className="mt-1 flex items-baseline gap-1.5 font-semibold tabular-nums text-[#11241F]" dir="ltr">
                      <span>{stat.value === null ? t.prices.unavailable : formatKwd(stat.value)}</span>
                      <span className="text-xs font-medium text-[#8C6A24]">{t.goldBalance.currency}</span>
                    </p>
                  </div>
                ))}
              </div>
              {preview.targetCostKwd === null && (
                <p className="mt-3 text-xs leading-relaxed text-amber-900">{copy.priceUnavailable}</p>
              )}
              {preview.affordable === false && (
                <p className="mt-3 rounded-lg border border-amber-700/20 bg-amber-50 p-3 text-sm leading-relaxed text-amber-950" role="alert">
                  {copy.affordableWarning}
                </p>
              )}
            </>
          ) : null}
        </section>
        <div className="sm:col-span-2 flex flex-wrap gap-3 pt-1">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#11241F] px-6 py-3 text-sm font-semibold text-[#F7F4ED] transition-colors hover:bg-[#1a352e] hover:text-[#D9B971] disabled:cursor-not-allowed disabled:opacity-55"
            data-testid="button-save-goal"
          >
            {saving ? copy.saving : initialValues ? copy.saveChanges : copy.createGoal}
          </button>
          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              disabled={saving}
              className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#11241F]/20 px-6 py-3 text-sm font-semibold text-[#11241F] transition-colors hover:border-[#D9B971] disabled:opacity-55"
              data-testid="button-cancel-goal-edit"
            >
              {copy.cancel}
            </button>
          )}
        </div>
      </form>
    </Form>
  );
}
