import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, Loader2, RefreshCw } from "lucide-react";
import { Link, useLocation } from "wouter";
import { GoalCard } from "@/components/gold-goals/goal-card";
import { GoalForm } from "@/components/gold-goals/goal-form";
import { Logo } from "@/components/home/shared";
import { useAuth } from "@/lib/auth";
import { dict, useI18n } from "@/lib/i18n";
import {
  addGoldGoalContribution,
  createGoldGoal,
  deleteGoldGoal,
  listGoldGoalContributions,
  listGoldGoals,
  updateGoldGoal,
} from "@/lib/gold-goals-store";
import type { GoldGoalFormValues } from "@/lib/gold-goals";
import { useGoldPricing } from "@/lib/use-gold-pricing";
import type { GoldGoalContributionRow, GoldGoalRow } from "@/lib/supabase";

type Copy = { [Key in keyof typeof dict.ar.goldGoals]: string };
type DataError = "load" | "save" | "migration" | null;

function formatKwd(value: number, lang: "ar" | "en") {
  return new Intl.NumberFormat(lang === "ar" ? "ar-KW" : "en-KW", {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  }).format(value);
}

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

function isMissingGoalMigration(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const dbError = error as { code?: string; message?: string };
  return dbError.code === "42P01" || (
    typeof dbError.message === "string" &&
    /gold_goals|gold_goal_contributions/i.test(dbError.message) &&
    /relation|table|schema cache|does not exist|not found/i.test(dbError.message)
  );
}

function PriceStatusPanel({
  copy,
  lang,
  snapshot,
  refreshing,
  onRefresh,
}: {
  copy: Copy;
  lang: "ar" | "en";
  snapshot: ReturnType<typeof useGoldPricing>["snapshot"];
  refreshing: boolean;
  onRefresh: () => void;
}) {
  const { t } = useI18n();
  const status = {
    loading: copy.statusLoading,
    updated: copy.statusUpdated,
    cached: copy.statusCached,
    stale: copy.statusStale,
    unavailable: copy.statusUnavailable,
  }[snapshot.status];
  const statusStyle = {
    loading: "border-[#11241F]/15 bg-[#11241F]/5 text-[#11241F]/75",
    updated: "border-emerald-800/20 bg-emerald-50 text-emerald-900",
    cached: "border-[#11241F]/15 bg-[#11241F]/5 text-[#11241F]/75",
    stale: "border-amber-700/25 bg-amber-50 text-amber-900",
    unavailable: "border-red-700/20 bg-red-50 text-red-900",
  }[snapshot.status];

  return (
    <section className="rounded-2xl border border-[#D9B971]/35 bg-[#FCFBF7] p-5 shadow-[0_18px_45px_-40px_rgba(17,36,31,0.65)] sm:p-6" aria-labelledby="gold-goals-pricing-title" data-testid="panel-goal-pricing">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#8C6A24]">{t.prices.eyebrow}</p>
          <h2 id="gold-goals-pricing-title" className="mt-2 font-display text-xl text-[#11241F]">{t.prices.title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-[#222222]/70">{copy.currentReference}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className={`inline-flex items-center rounded-full border px-3 py-1.5 text-xs font-semibold ${statusStyle}`} role="status" aria-live="polite" data-testid="badge-goal-price-status">
            {status}
          </span>
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing || snapshot.status === "loading"}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[#11241F]/25 bg-[#FCFBF7] px-4 py-2 text-sm font-semibold text-[#11241F] transition-colors hover:border-[#D9B971] hover:bg-[#D9B971]/15 disabled:cursor-not-allowed disabled:opacity-55"
            data-testid="button-refresh-goal-prices"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
            {refreshing ? copy.refreshingPrices : copy.refreshPrices}
          </button>
        </div>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {[24, 22, 21, 18].map((karat) => {
          const price = snapshot.prices?.find((item) => item.karat === karat)?.priceKwdPerGram;
          return (
            <div key={karat} className="rounded-xl border border-[#11241F]/10 bg-white px-3 py-3">
              <p className="text-xs text-[#222222]/60">{karat}K · {t.goldBalance.pricePerGram}</p>
              <p className="mt-1 font-semibold tabular-nums text-[#11241F]" dir="ltr">
                {price && Number.isFinite(price) ? formatKwd(price, lang) : t.prices.unavailable}
              </p>
            </div>
          );
        })}
      </div>

      {(snapshot.status === "stale" || snapshot.status === "unavailable") && (
        <div className={`mt-4 flex items-start gap-2 rounded-xl border p-3 text-sm leading-relaxed ${snapshot.status === "stale" ? "border-amber-700/25 bg-amber-50 text-amber-950" : "border-red-700/20 bg-red-50 text-red-950"}`} role="alert">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{snapshot.status === "stale" ? t.prices.staleMessage : t.prices.unavailableMessage}</p>
        </div>
      )}

      <div className="mt-5 grid grid-cols-1 gap-3 border-t border-[#11241F]/10 pt-4 text-xs sm:grid-cols-2">
        <div className="flex items-start justify-between gap-3">
          <span className="text-[#222222]/65">{t.prices.goldSource}</span>
          <a href="https://www.gold-api.com/" target="_blank" rel="noreferrer" className="font-semibold text-[#11241F] underline decoration-[#D9B971] underline-offset-4">
            gold-api.com
          </a>
        </div>
        <div className="flex items-start justify-between gap-3">
          <span className="text-[#222222]/65">{copy.updatedAt}</span>
          <time dateTime={snapshot.goldUpdatedAt ?? undefined} dir="ltr" className="text-end tabular-nums text-[#11241F]">
            {formatKuwaitTime(snapshot.goldUpdatedAt, lang)}
          </time>
        </div>
        <div className="flex items-start justify-between gap-3">
          <span className="text-[#222222]/65">{t.prices.exchangeSource}</span>
          <a href="https://www.exchangerate-api.com/" target="_blank" rel="noreferrer" className="font-semibold text-[#11241F] underline decoration-[#D9B971] underline-offset-4">
            ExchangeRate-API
          </a>
        </div>
        <div className="flex items-start justify-between gap-3">
          <span className="text-[#222222]/65">{t.prices.exchangeUpdated}</span>
          <time dateTime={snapshot.exchangeRateUpdatedAt ?? undefined} dir="ltr" className="text-end tabular-nums text-[#11241F]">
            {formatKuwaitTime(snapshot.exchangeRateUpdatedAt, lang)}
          </time>
        </div>
      </div>
      <p className="mt-4 text-xs leading-relaxed text-[#222222]/65">{t.prices.disclaimer}</p>
    </section>
  );
}

export default function GoldGoalsPage() {
  const { t, lang, toggle } = useI18n();
  const copy = t.goldGoals as Copy;
  const { user, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const userId = user?.id ?? null;
  const { snapshot, refreshing, refresh } = useGoldPricing();
  const [goals, setGoals] = useState<GoldGoalRow[]>([]);
  const [contributions, setContributions] = useState<GoldGoalContributionRow[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [mutating, setMutating] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoldGoalRow | null>(null);
  const [dataError, setDataError] = useState<DataError>(null);
  const [priceRefreshError, setPriceRefreshError] = useState(false);
  const requestIdRef = useRef(0);
  const mutationIdRef = useRef(0);
  const activeUserIdRef = useRef(userId);
  activeUserIdRef.current = userId;

  const loadData = useCallback(async () => {
    if (!userId) return;
    const requestId = ++requestIdRef.current;
    setLoadingData(true);
    setDataError(null);
    try {
      const nextGoals = await listGoldGoals(userId);
      const nextContributions = await listGoldGoalContributions(
        userId,
        nextGoals.map((goal) => goal.id),
      );
      if (requestId !== requestIdRef.current || activeUserIdRef.current !== userId) return;
      setGoals(nextGoals);
      setContributions(nextContributions);
    } catch (error) {
      if (requestId !== requestIdRef.current || activeUserIdRef.current !== userId) return;
      setDataError(isMissingGoalMigration(error) ? "migration" : "load");
    } finally {
      if (requestId === requestIdRef.current && activeUserIdRef.current === userId) {
        setLoadingData(false);
      }
    }
  }, [userId]);

  useEffect(() => {
    if (authLoading) return;
    if (!userId) {
      requestIdRef.current += 1;
      mutationIdRef.current += 1;
      setGoals([]);
      setContributions([]);
      setLoadingData(false);
      setMutating(false);
      setEditingGoal(null);
      setDataError(null);
      setLocation("/login");
      return;
    }
    mutationIdRef.current += 1;
    setMutating(false);
    setEditingGoal(null);
    setGoals([]);
    setContributions([]);
    void loadData();
  }, [authLoading, userId, loadData, setLocation]);

  async function handleSaveGoal(values: GoldGoalFormValues) {
    if (!userId) return;
    const ownerId = userId;
    const mutationId = ++mutationIdRef.current;
    setMutating(true);
    setDataError(null);
    try {
      if (editingGoal) {
        const updated = await updateGoldGoal(editingGoal.id, values);
        if (activeUserIdRef.current !== ownerId || mutationIdRef.current !== mutationId) return;
        setGoals((current) => current.map((goal) => goal.id === updated.id ? updated : goal));
      } else {
        const created = await createGoldGoal(values);
        if (activeUserIdRef.current !== ownerId || mutationIdRef.current !== mutationId) return;
        setGoals((current) => [created, ...current]);
      }
      setEditingGoal(null);
    } catch (error) {
      if (activeUserIdRef.current !== ownerId || mutationIdRef.current !== mutationId) return;
      setDataError(isMissingGoalMigration(error) ? "migration" : "save");
    } finally {
      if (mutationIdRef.current === mutationId) setMutating(false);
    }
  }

  async function handleDeleteGoal(goal: GoldGoalRow) {
    if (!window.confirm(copy.confirmDelete)) return;
    const ownerId = userId;
    if (!ownerId) return;
    const mutationId = ++mutationIdRef.current;
    setMutating(true);
    setDataError(null);
    try {
      await deleteGoldGoal(goal.id);
      if (activeUserIdRef.current !== ownerId || mutationIdRef.current !== mutationId) return;
      setGoals((current) => current.filter((item) => item.id !== goal.id));
      setContributions((current) => current.filter((item) => item.goal_id !== goal.id));
      if (editingGoal?.id === goal.id) setEditingGoal(null);
    } catch (error) {
      if (activeUserIdRef.current !== ownerId || mutationIdRef.current !== mutationId) return;
      setDataError(isMissingGoalMigration(error) ? "migration" : "save");
    } finally {
      if (mutationIdRef.current === mutationId) setMutating(false);
    }
  }

  async function handleAddContribution(goalId: string, amountKwd: number) {
    const ownerId = userId;
    if (!ownerId) return;
    const mutationId = ++mutationIdRef.current;
    setMutating(true);
    setDataError(null);
    try {
      const created = await addGoldGoalContribution(goalId, amountKwd);
      if (activeUserIdRef.current !== ownerId || mutationIdRef.current !== mutationId) return;
      setContributions((current) => [created, ...current]);
    } catch (error) {
      if (activeUserIdRef.current !== ownerId || mutationIdRef.current !== mutationId) throw error;
      setDataError(isMissingGoalMigration(error) ? "migration" : "save");
      throw error;
    } finally {
      if (mutationIdRef.current === mutationId) setMutating(false);
    }
  }

  async function handleRefreshPrices() {
    setPriceRefreshError(false);
    try {
      await refresh();
    } catch {
      setPriceRefreshError(true);
    }
  }

  const errorMessage = dataError === "migration"
    ? copy.migrationRequired
    : dataError === "load"
      ? copy.loadError
      : dataError === "save"
        ? copy.saveError
        : null;

  if (authLoading || !user) {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-3 bg-[#11241F] px-5 text-[#F7F4ED]">
        <Loader2 className="h-7 w-7 animate-spin text-[#D9B971]" />
        <p className="text-sm text-[#F7F4ED]/75">{t.dashboard.loadingSession}</p>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#F7F4ED] text-[#222222]" dir={lang === "ar" ? "rtl" : "ltr"}>
      <header className="border-b border-[#D9B971]/20 bg-[#11241F] text-[#F7F4ED]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <Link href="/" aria-label={copy.backHome} className="shrink-0">
            <Logo className="h-9 sm:h-10" />
          </Link>
          <nav className="flex items-center gap-2 sm:gap-3">
            <Link href="/dashboard" className="hidden rounded-full border border-[#F7F4ED]/20 px-4 py-2 text-sm text-[#F7F4ED] hover:border-[#D9B971] hover:text-[#D9B971] sm:inline-flex" data-testid="link-goal-dashboard">
              {copy.dashboard}
            </Link>
            <button
              type="button"
              onClick={toggle}
              className="rounded-full border border-[#F7F4ED]/20 px-4 py-2 text-sm text-[#F7F4ED] transition-colors hover:border-[#D9B971] hover:text-[#D9B971]"
              data-testid="button-goal-language"
            >
              {t.nav.switchTo}
            </button>
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-5 py-8 sm:px-8 sm:py-10" aria-busy={loadingData}>
        <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-[#11241F]/70 hover:text-[#8C6A24]" data-testid="link-goal-back-home">
              <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
              {copy.backHome}
            </Link>
            <p className="mt-6 text-xs font-semibold uppercase tracking-[0.17em] text-[#8C6A24]">{copy.eyebrow}</p>
            <h1 className="mt-2 font-display text-4xl leading-tight text-[#11241F] sm:text-5xl">{copy.title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#222222]/75 sm:text-base">{copy.subtitle}</p>
          </div>
          <span className="inline-flex w-fit items-center rounded-full border border-[#D9B971]/50 bg-[#F4EBD3] px-4 py-2 text-xs font-semibold text-[#765A20]">
            {copy.available}
          </span>
        </div>

        <PriceStatusPanel
          copy={copy}
          lang={lang}
          snapshot={snapshot}
          refreshing={refreshing}
          onRefresh={() => void handleRefreshPrices()}
        />
        {priceRefreshError && (
          <p className="rounded-xl border border-red-700/20 bg-red-50 p-3 text-sm text-red-900" role="alert">
            {t.prices.unavailableMessage}
          </p>
        )}

        <section className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
          <div className="h-fit rounded-2xl border border-[#11241F]/12 border-t-2 border-t-[#D9B971] bg-[#FCFBF7] p-5 sm:p-6">
            <h2 className="font-display text-2xl text-[#11241F]">
              {editingGoal ? copy.saveChanges : copy.createGoal}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#222222]/70">
              {copy.formHint}
            </p>
            {errorMessage && (
              <div className="mt-4 flex items-start gap-2 rounded-xl border border-red-700/20 bg-red-50 p-3 text-sm leading-relaxed text-red-900" role="alert">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}
            <div className="mt-5">
              <GoalForm
                key={editingGoal?.id ?? "new-goal"}
                pricing={snapshot}
                totalSavedKwd={editingGoal
                  ? contributions
                      .filter((item) => item.goal_id === editingGoal.id)
                      .reduce((sum, item) => sum + Number(item.amount_kwd), 0)
                  : 0}
                initialValues={editingGoal ? {
                  monthlyIncomeKwd: String(editingGoal.monthly_income_kwd),
                  monthlyObligationsKwd: String(editingGoal.monthly_obligations_kwd),
                  targetWeightGrams: String(editingGoal.target_weight_grams),
                  targetKarat: String(editingGoal.target_karat) as GoldGoalFormValues["targetKarat"],
                  durationMonths: String(editingGoal.duration_months),
                } : undefined}
                saving={mutating}
                onSubmit={handleSaveGoal}
                onCancel={editingGoal ? () => setEditingGoal(null) : undefined}
              />
            </div>
          </div>

          <section aria-labelledby="gold-goals-list-title">
            <div className="mb-4 flex items-center justify-between gap-3">
              <h2 id="gold-goals-list-title" className="font-display text-2xl text-[#11241F]">{copy.goalsTitle}</h2>
              {loadingData && <Loader2 className="h-5 w-5 animate-spin text-[#8C6A24]" aria-label={copy.loading} />}
            </div>
            {loadingData ? (
              <div className="rounded-2xl border border-[#11241F]/10 bg-[#FCFBF7] p-6 text-sm text-[#222222]/70">{copy.loading}</div>
            ) : goals.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#11241F]/20 bg-[#FCFBF7] p-7 sm:p-9">
                <h3 className="font-display text-2xl text-[#11241F]">{copy.emptyTitle}</h3>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#222222]/70">{copy.emptyBody}</p>
              </div>
            ) : (
              <div className="space-y-5">
                {goals.map((goal) => (
                  <GoalCard
                    key={goal.id}
                    goal={goal}
                    contributions={contributions.filter((item) => item.goal_id === goal.id)}
                    pricing={snapshot}
                    saving={mutating}
                    onEdit={setEditingGoal}
                    onDelete={(item) => void handleDeleteGoal(item)}
                    onAddContribution={handleAddContribution}
                  />
                ))}
              </div>
            )}
            {dataError === "load" && !loadingData && (
              <button
                type="button"
                onClick={() => void loadData()}
                className="mt-4 rounded-full border border-[#11241F]/20 px-5 py-2.5 text-sm font-semibold text-[#11241F] hover:border-[#D9B971]"
                data-testid="button-retry-goals"
              >
                {copy.retry}
              </button>
            )}
          </section>
        </section>

        <aside className="rounded-2xl border border-[#11241F]/12 bg-[#11241F] p-5 text-sm leading-relaxed text-[#F7F4ED]/90 sm:p-6" data-testid="text-goals-disclosure">
          <p className="font-semibold text-[#D9B971]">{copy.disclosure}</p>
          <p className="mt-2 text-[#F7F4ED]/70">{t.prices.disclaimer}</p>
        </aside>
      </main>
    </div>
  );
}
