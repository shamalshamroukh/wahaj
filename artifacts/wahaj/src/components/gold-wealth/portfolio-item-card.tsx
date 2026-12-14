import { CalendarDays, FileText, Pencil, Trash2, Weight } from "lucide-react";
import { dict } from "@/lib/i18n";
import {
  calculateGoldWealthValuation,
  getGoldWealthPrice,
  type GoldWealthCategory,
  type GoldWealthValuation,
} from "@/lib/gold-wealth";
import type { GoldPricingSnapshot } from "@/lib/gold-pricing";
import type { GoldWealthItemView } from "@/lib/gold-wealth-store";

type Copy = { [Key in keyof typeof dict.ar.goldWealth]: string };

function formatKwd(value: number, lang: "ar" | "en") {
  return new Intl.NumberFormat(lang === "ar" ? "ar-KW" : "en-KW", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(value);
}

function formatWeight(value: number, lang: "ar" | "en") {
  return new Intl.NumberFormat(lang === "ar" ? "ar-KW" : "en-KW", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(value);
}

function formatDate(value: string, lang: "ar" | "en") {
  const date = new Date(`${value}T00:00:00`);
  return Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat(lang === "ar" ? "ar-KW" : "en-KW", { dateStyle: "medium" }).format(date)
    : "—";
}

export function PortfolioItemCard({
  item,
  snapshot,
  copy,
  lang,
  categoryLabels,
  onEdit,
  onDelete,
  disabled,
}: {
  item: GoldWealthItemView;
  snapshot: GoldPricingSnapshot;
  copy: Copy;
  lang: "ar" | "en";
  categoryLabels: Record<GoldWealthCategory, string>;
  onEdit: () => void;
  onDelete: () => void;
  disabled: boolean;
}) {
  const price = getGoldWealthPrice(snapshot.prices, item.karat);
  let valuation: GoldWealthValuation = {
    estimatedValueKwd: null,
    profitLossKwd: null,
    returnPercent: null,
  };
  try {
    valuation = calculateGoldWealthValuation(
      Number(item.net_weight_grams),
      Number(item.purchase_price_kwd),
      price,
    );
  } catch {
    // Keep malformed persisted values from breaking the complete portfolio view.
  }
  const positive = valuation.profitLossKwd !== null && valuation.profitLossKwd >= 0;

  return (
    <article className="overflow-hidden rounded-2xl border border-[#11241F]/10 bg-[#FCFBF7] shadow-[0_18px_45px_-42px_rgba(17,36,31,0.75)]" data-testid={`card-wealth-item-${item.id}`}>
      <div className="grid grid-cols-1 md:grid-cols-[180px_minmax(0,1fr)]">
        <div className="relative min-h-48 overflow-hidden bg-[#11241F] md:min-h-full">
          {item.photoUrl ? (
            <img src={item.photoUrl} alt={item.name} className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[radial-gradient(circle_at_top_right,rgba(217,185,113,0.22),transparent_55%),linear-gradient(145deg,#11241F,#1A352E)] px-4 text-center text-[#F7F4ED]/65">
              <Weight className="h-8 w-8 text-[#D9B971]" strokeWidth={1.4} />
              <span className="text-xs">{copy.noPhoto}</span>
            </div>
          )}
          <span className="absolute start-3 top-3 rounded-full border border-[#D9B971]/40 bg-[#11241F]/85 px-3 py-1 text-xs font-semibold text-[#D9B971] backdrop-blur-sm">
            {item.karat}K
          </span>
        </div>

        <div className="min-w-0 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full border border-[#D9B971]/40 bg-[#F4EBD3] px-3 py-1 text-xs font-medium text-[#765A20]">{categoryLabels[item.category]}</span>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#222222]/60"><Weight className="h-3.5 w-3.5" />{formatWeight(Number(item.net_weight_grams), lang)} {copy.gram}</span>
              </div>
              <h3 className="mt-3 break-words font-display text-2xl text-[#11241F]">{item.name}</h3>
              <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#222222]/60">
                <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />{copy.purchaseDateLabel}: {formatDate(item.purchase_date, lang)}</span>
                {item.shop_name && <span>{copy.shopLabel}: {item.shop_name}</span>}
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={onEdit}
                disabled={disabled}
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#11241F]/15 px-3.5 py-2 text-xs font-semibold text-[#11241F] transition-colors hover:border-[#D9B971] disabled:opacity-50"
                data-testid={`button-edit-wealth-item-${item.id}`}
              >
                <Pencil className="h-3.5 w-3.5" />{copy.editItem}
              </button>
              <button
                type="button"
                onClick={onDelete}
                disabled={disabled}
                aria-label={`${copy.deleteItem}: ${item.name}`}
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-red-800/15 text-red-800 transition-colors hover:border-red-800/40 hover:bg-red-50 disabled:opacity-50"
                data-testid={`button-delete-wealth-item-${item.id}`}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#11241F]/8 bg-white p-3">
              <p className="text-xs text-[#222222]/60">{copy.purchaseCost}</p>
              <p className="mt-1 font-semibold tabular-nums text-[#11241F]" dir="ltr">{formatKwd(Number(item.purchase_price_kwd), lang)} <span className="text-xs font-normal text-[#222222]/55">{copy.currency}</span></p>
            </div>
            <div className="rounded-xl border border-[#D9B971]/30 bg-[#F4EBD3]/35 p-3">
              <p className="text-xs text-[#222222]/60">{copy.currentItemValue}</p>
              <p className="mt-1 font-semibold tabular-nums text-[#11241F]" dir="ltr">
                {valuation.estimatedValueKwd === null ? "—" : formatKwd(valuation.estimatedValueKwd, lang)}
                {valuation.estimatedValueKwd !== null && <span className="text-xs font-normal text-[#222222]/55"> {copy.currency}</span>}
              </p>
            </div>
            <div className={`rounded-xl border p-3 ${valuation.profitLossKwd === null ? "border-[#11241F]/8 bg-white" : positive ? "border-emerald-800/15 bg-emerald-50/65" : "border-red-800/15 bg-red-50/65"}`}>
              <p className="text-xs text-[#222222]/60">{copy.itemProfitLoss}</p>
              <p className={`mt-1 font-semibold tabular-nums ${valuation.profitLossKwd === null ? "text-[#11241F]" : positive ? "text-emerald-900" : "text-red-900"}`} dir="ltr">
                {valuation.profitLossKwd === null ? "—" : `${positive ? "+" : "−"}${formatKwd(Math.abs(valuation.profitLossKwd), lang)}`}
                {valuation.profitLossKwd !== null && <span className="text-xs font-normal"> {copy.currency}</span>}
              </p>
              <p className="mt-1 text-xs text-[#222222]/60">
                {valuation.returnPercent === null
                  ? copy.noReturn
                  : `${copy.returnPercent}: ${new Intl.NumberFormat(lang === "ar" ? "ar-KW" : "en-KW", { maximumFractionDigits: 2, minimumFractionDigits: 2 }).format(valuation.returnPercent)}${copy.percent}`}
              </p>
            </div>
          </div>

          {item.notes && <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-relaxed text-[#222222]/75">{item.notes}</p>}
          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#11241F]/8 pt-3 text-xs">
            {item.receiptUrl ? (
              <a href={item.receiptUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-[#765A20] underline decoration-[#D9B971] underline-offset-4">
                <FileText className="h-3.5 w-3.5" />{copy.receiptLink}
              </a>
            ) : null}
            {item.fileAccessIssue && <span className="text-red-800" role="alert">{copy.fileAccessError}</span>}
            {valuation.estimatedValueKwd === null && <span className="text-[#222222]/60">{copy.priceUnavailable}</span>}
          </div>
        </div>
      </div>
    </article>
  );
}
