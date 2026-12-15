export interface StepOptions {
  value: string;
  delta: number;
  min?: number;
  max?: number;
  maxDecimals?: number;
}

function parseFinite(value: string): number | null {
  const trimmed = value.trim();
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function countTypedDecimals(value: string, maxDecimals: number): number {
  const trimmed = value.trim();
  const dotIndex = trimmed.indexOf(".");
  if (dotIndex === -1) return 0;
  const fractional = trimmed.slice(dotIndex + 1).replace(/[^0-9]/g, "");
  return Math.min(fractional.length, maxDecimals);
}

function formatSteppedNumber(value: number, typedDecimals: number, maxDecimals: number): string {
  const factor = 10 ** maxDecimals;
  const rounded = Math.round(value * factor) / factor;
  const safe = Object.is(rounded, -0) ? 0 : rounded;
  if (maxDecimals === 0) return String(Math.round(safe));

  if (typedDecimals > 0) {
    const fixed = safe.toFixed(Math.max(typedDecimals, 0));
    const fixedNum = Number(fixed);
    if (Math.abs(fixedNum - safe) < 1e-12) return fixed;
  }

  return Number(safe.toFixed(maxDecimals)).toString();
}

export function stepNumericValue({
  value,
  delta,
  min = 0,
  max = Number.POSITIVE_INFINITY,
  maxDecimals = 3,
}: StepOptions): string {
  const parsed = parseFinite(value);
  const typedDecimals = countTypedDecimals(value, maxDecimals);

  let next: number;
  if (parsed === null) {
    if (delta > 0) {
      next = min > 0 ? Math.max(min, delta) : delta;
    } else {
      next = min < 0 ? Math.max(min, delta) : min;
    }
  } else {
    next = parsed + delta;
  }

  if (next < min) next = min;
  if (next > max) next = max;

  return formatSteppedNumber(next, typedDecimals, maxDecimals);
}

export function canDecrementValue({
  value,
  min = 0,
  disabled = false,
}: {
  value: string;
  min?: number;
  disabled?: boolean;
}): boolean {
  if (disabled) return false;
  const parsed = parseFinite(value);
  if (parsed === null) return min < 0;
  return parsed > min;
}

export function canIncrementValue({
  value,
  max = Number.POSITIVE_INFINITY,
  disabled = false,
}: {
  value: string;
  max?: number;
  disabled?: boolean;
}): boolean {
  if (disabled) return false;
  const parsed = parseFinite(value);
  if (parsed === null) return true;
  return parsed < max;
}
