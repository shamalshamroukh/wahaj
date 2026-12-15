import { forwardRef, type InputHTMLAttributes } from "react";
import { Minus, Plus } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import {
  canDecrementValue,
  canIncrementValue,
  stepNumericValue,
} from "@/lib/numeric-stepper";

export interface NumericStepperProps
  extends Omit<
    InputHTMLAttributes<HTMLInputElement>,
    "type" | "value" | "onChange" | "min" | "max" | "step"
  > {
  value: string;
  onValueChange: (next: string) => void;
  step?: number;
  min?: number;
  max?: number;
  maxDecimals?: number;
  unit?: string;
  fieldLabel?: string;
  containerClassName?: string;
  inputClassName?: string;
  decrementTestId?: string;
  incrementTestId?: string;
}

export const NumericStepper = forwardRef<HTMLInputElement, NumericStepperProps>(
  function NumericStepper(
    {
      value,
      onValueChange,
      step = 1,
      min = 0,
      max = Number.POSITIVE_INFINITY,
      maxDecimals = 3,
      unit,
      fieldLabel,
      disabled = false,
      inputMode = "decimal",
      placeholder = "0.000",
      containerClassName = "",
      inputClassName = "",
      decrementTestId,
      incrementTestId,
      onBlur,
      ...rest
    },
    ref,
  ) {
    const { lang } = useI18n();
    const canDec = canDecrementValue({ value, min, disabled });
    const canInc = canIncrementValue({ value, max, disabled });

    const decreaseLabel =
      lang === "ar"
        ? fieldLabel
          ? `إنقاص ${fieldLabel}`
          : "إنقاص القيمة"
        : fieldLabel
          ? `Decrease ${fieldLabel}`
          : "Decrease value";
    const increaseLabel =
      lang === "ar"
        ? fieldLabel
          ? `زيادة ${fieldLabel}`
          : "زيادة القيمة"
        : fieldLabel
          ? `Increase ${fieldLabel}`
          : "Increase value";

    function handleStep(delta: number) {
      if (disabled) return;
      const next = stepNumericValue({ value, delta, min, max, maxDecimals });
      onValueChange(next);
    }

    return (
      <div
        className={`flex min-h-[52px] w-full items-stretch overflow-hidden rounded-xl border border-[#11241F]/15 bg-[#F7F4ED] transition-colors focus-within:border-[#B8964A] focus-within:ring-2 focus-within:ring-[#D9B971]/25 ${
          disabled ? "opacity-60" : ""
        } ${containerClassName}`}
      >
        <input
          {...rest}
          ref={ref}
          type="text"
          inputMode={inputMode}
          value={value}
          onChange={(event) => onValueChange(event.target.value)}
          onBlur={onBlur}
          disabled={disabled}
          placeholder={placeholder}
          dir="ltr"
          className={`min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-sm font-medium tabular-nums text-[#222222] outline-none placeholder:text-[#52665E]/55 disabled:cursor-not-allowed ${inputClassName}`}
        />

        {unit && (
          <span className="shrink-0 select-none self-center pe-2 text-xs font-medium text-[#52665E]">
            {unit}
          </span>
        )}

        <div
          className="flex shrink-0 items-center gap-1 border-s border-[#11241F]/10 bg-[#EFEADD]/55 p-1"
          dir="ltr"
        >
          <button
            type="button"
            onClick={() => handleStep(-step)}
            disabled={!canDec}
            aria-label={decreaseLabel}
            data-testid={decrementTestId}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#11241F] text-[#D9B971] transition-all hover:bg-[#1a352e] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B971] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-[#11241F]/20 disabled:text-[#11241F]/40"
          >
            <Minus className="h-4 w-4" strokeWidth={2.4} />
          </button>
          <button
            type="button"
            onClick={() => handleStep(step)}
            disabled={!canInc}
            aria-label={increaseLabel}
            data-testid={incrementTestId}
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#11241F] text-[#D9B971] transition-all hover:bg-[#1a352e] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B971] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-[#11241F]/20 disabled:text-[#11241F]/40"
          >
            <Plus className="h-4 w-4" strokeWidth={2.4} />
          </button>
        </div>
      </div>
    );
  },
);

export interface SimulationStepperProps {
  value: number;
  onChange: (next: number) => void;
  min: number;
  max: number;
  step?: number;
  formattedValue: string;
  fieldLabel: string;
  decrementTestId?: string;
  incrementTestId?: string;
}

export function SimulationStepper({
  value,
  onChange,
  min,
  max,
  step = 1,
  formattedValue,
  fieldLabel,
  decrementTestId,
  incrementTestId,
}: SimulationStepperProps) {
  const { lang } = useI18n();
  const canDec = value > min;
  const canInc = value < max;

  const decreaseLabel =
    lang === "ar" ? `إنقاص ${fieldLabel}` : `Decrease ${fieldLabel}`;
  const increaseLabel =
    lang === "ar" ? `زيادة ${fieldLabel}` : `Increase ${fieldLabel}`;

  return (
    <div className="inline-flex min-h-[52px] items-stretch overflow-hidden rounded-xl border border-[#11241F]/15 bg-[#F7F4ED]">
      <span
        dir="ltr"
        className="flex min-w-[4.5rem] items-center justify-center px-3 text-sm font-semibold tabular-nums text-[#8C6A24]"
      >
        {formattedValue}
      </span>
      <div
        className="flex shrink-0 items-center gap-1 border-s border-[#11241F]/10 bg-[#EFEADD]/55 p-1"
        dir="ltr"
      >
        <button
          type="button"
          onClick={() => onChange(Math.max(min, value - step))}
          disabled={!canDec}
          aria-label={decreaseLabel}
          data-testid={decrementTestId}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#11241F] text-[#D9B971] transition-all hover:bg-[#1a352e] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B971] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-[#11241F]/20 disabled:text-[#11241F]/40"
        >
          <Minus className="h-4 w-4" strokeWidth={2.4} />
        </button>
        <button
          type="button"
          onClick={() => onChange(Math.min(max, value + step))}
          disabled={!canInc}
          aria-label={increaseLabel}
          data-testid={incrementTestId}
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#11241F] text-[#D9B971] transition-all hover:bg-[#1a352e] active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D9B971] focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-[#11241F]/20 disabled:text-[#11241F]/40"
        >
          <Plus className="h-4 w-4" strokeWidth={2.4} />
        </button>
      </div>
    </div>
  );
}
