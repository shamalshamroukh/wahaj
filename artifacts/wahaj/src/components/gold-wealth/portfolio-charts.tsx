import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { dict } from "@/lib/i18n";
import {
  sumWeightByCategory,
  sumWeightByKarat,
  type GoldWealthCategory,
} from "@/lib/gold-wealth";
import type { GoldWealthItemRow } from "@/lib/supabase";

type Copy = { [Key in keyof typeof dict.ar.goldWealth]: string };

const CHART_COLORS = ["#D9B971", "#11241F", "#9D7B39", "#7A8B82", "#C8B785", "#52665E", "#E7D9B3"];

function formatWeight(value: number, lang: "ar" | "en", unit: string) {
  return `${new Intl.NumberFormat(lang === "ar" ? "ar-KW" : "en-KW", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(value)} ${unit}`;
}

export function PortfolioCharts({
  items,
  copy,
  lang,
  selectedCategory,
  selectedKarat,
  onSelectCategory,
  onSelectKarat,
}: {
  items: GoldWealthItemRow[];
  copy: Copy;
  lang: "ar" | "en";
  selectedCategory: GoldWealthCategory | null;
  selectedKarat: 24 | 22 | 21 | 18 | null;
  onSelectCategory: (category: GoldWealthCategory) => void;
  onSelectKarat: (karat: 24 | 22 | 21 | 18) => void;
}) {
  const categoryLabels: Record<GoldWealthCategory, string> = {
    bar: copy.categoryBar,
    coin: copy.categoryCoin,
    necklace: copy.categoryNecklace,
    bracelet: copy.categoryBracelet,
    ring: copy.categoryRing,
    earrings: copy.categoryEarrings,
    other: copy.categoryOther,
  };
  const categoryData = sumWeightByCategory(items).map((entry) => ({
    ...entry,
    label: categoryLabels[entry.category],
  }));
  const karatData = sumWeightByKarat(items).map((entry) => ({
    ...entry,
    label: `${entry.karat}K`,
  }));

  function chartPayload(event: unknown): Record<string, unknown> | null {
    if (!event || typeof event !== "object") return null;
    const record = event as Record<string, unknown>;
    const payload = record.payload;
    return payload && typeof payload === "object"
      ? payload as Record<string, unknown>
      : record;
  }

  function selectKarat(event: unknown) {
    const payload = chartPayload(event);
    const karat = Number(payload?.karat);
    if (karat === 24 || karat === 22 || karat === 21 || karat === 18) onSelectKarat(karat);
  }

  function selectCategory(event: unknown) {
    const payload = chartPayload(event);
    const category = payload?.category;
    if (typeof category === "string" && Object.keys(categoryLabels).includes(category)) {
      onSelectCategory(category as GoldWealthCategory);
    }
  }

  const tooltipFormatter = (value: unknown): [string, string] => [
    formatWeight(Number(value), lang, copy.gram),
    copy.netWeight,
  ];

  return (
    <section className="space-y-4" aria-labelledby="gold-wealth-breakdown-title">
      <div>
        <h2 id="gold-wealth-breakdown-title" className="font-display text-2xl text-[#11241F]">{copy.breakdownTitle}</h2>
        <p className="mt-1 text-sm text-[#222222]/65">{copy.chartFilterHint}</p>
      </div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <article className="rounded-2xl border border-[#11241F]/10 border-t-2 border-t-[#D9B971] bg-[#FCFBF7] p-5" data-testid="chart-gold-wealth-karat">
          <h3 className="font-semibold text-[#11241F]">{copy.breakdownByKarat}</h3>
          {karatData.length === 0 ? (
            <div className="flex min-h-56 items-center justify-center px-6 text-center text-sm text-[#222222]/60">{copy.chartEmpty}</div>
          ) : (
            <>
              <div className="mt-3 h-56 w-full" role="img" aria-label={copy.breakdownByKarat}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={karatData}
                      dataKey="weightGrams"
                      nameKey="label"
                      innerRadius={54}
                      outerRadius={82}
                      paddingAngle={3}
                      stroke="#FCFBF7"
                      strokeWidth={2}
                      onClick={selectKarat}
                      style={{ cursor: "pointer" }}
                    >
                      {karatData.map((entry, index) => (
                        <Cell
                          key={entry.karat}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                          opacity={selectedKarat && selectedKarat !== entry.karat ? 0.45 : 1}
                        />
                      ))}
                    </Pie>
                    <Tooltip formatter={tooltipFormatter} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {karatData.map((entry, index) => (
                  <button
                    type="button"
                    key={entry.karat}
                    onClick={() => onSelectKarat(entry.karat)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      selectedKarat === entry.karat
                        ? "border-[#D9B971] bg-[#F4EBD3] text-[#765A20]"
                        : "border-[#11241F]/10 text-[#11241F]/75 hover:border-[#D9B971]/70"
                    }`}
                  >
                    <span className="me-1.5 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }} />
                    {entry.label} · {formatWeight(entry.weightGrams, lang, copy.gram)}
                  </button>
                ))}
              </div>
            </>
          )}
        </article>

        <article className="rounded-2xl border border-[#11241F]/10 border-t-2 border-t-[#D9B971] bg-[#FCFBF7] p-5" data-testid="chart-gold-wealth-category">
          <h3 className="font-semibold text-[#11241F]">{copy.breakdownByCategory}</h3>
          {categoryData.length === 0 ? (
            <div className="flex min-h-56 items-center justify-center px-6 text-center text-sm text-[#222222]/60">{copy.chartEmpty}</div>
          ) : (
            <>
              <div className="mt-3 w-full" style={{ height: Math.max(224, categoryData.length * 42) }} role="img" aria-label={copy.breakdownByCategory}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryData} layout="vertical" margin={{ top: 8, right: 8, bottom: 8, left: 6 }}>
                    <CartesianGrid stroke="#11241F" strokeOpacity={0.1} horizontal={false} />
                    <XAxis
                      type="number"
                      tick={{ fill: "#52665E", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      tickFormatter={(value: number) => formatWeight(value, lang, copy.gram)}
                    />
                    <YAxis
                      type="category"
                      dataKey="label"
                      width={lang === "ar" ? 82 : 95}
                      tick={{ fill: "#222222", fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip formatter={tooltipFormatter} />
                    <Bar
                      dataKey="weightGrams"
                      name={copy.netWeight}
                      radius={6}
                      onClick={selectCategory}
                      style={{ cursor: "pointer" }}
                    >
                      {categoryData.map((entry, index) => (
                        <Cell
                          key={entry.category}
                          fill={CHART_COLORS[index % CHART_COLORS.length]}
                          opacity={selectedCategory && selectedCategory !== entry.category ? 0.45 : 1}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {categoryData.map((entry, index) => (
                  <button
                    type="button"
                    key={entry.category}
                    onClick={() => onSelectCategory(entry.category)}
                    className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                      selectedCategory === entry.category
                        ? "border-[#D9B971] bg-[#F4EBD3] text-[#765A20]"
                        : "border-[#11241F]/10 text-[#11241F]/75 hover:border-[#D9B971]/70"
                    }`}
                  >
                    <span className="me-1.5 inline-block h-2 w-2 rounded-full" style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }} />
                    {entry.label} · {formatWeight(entry.weightGrams, lang, copy.gram)}
                  </button>
                ))}
              </div>
            </>
          )}
        </article>
      </div>
    </section>
  );
}
