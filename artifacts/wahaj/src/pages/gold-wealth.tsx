import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ArrowLeft, Boxes, Coins, Loader2, Plus, Receipt, RefreshCw, Search, TrendingDown, TrendingUp, Weight } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Logo } from "@/components/home/shared";
import { PortfolioCharts } from "@/components/gold-wealth/portfolio-charts";
import { PortfolioItemCard } from "@/components/gold-wealth/portfolio-item-card";
import { PortfolioItemForm } from "@/components/gold-wealth/portfolio-item-form";
import { GoldWealthPricingPanel } from "@/components/gold-wealth/gold-wealth-pricing-panel";
import { useAuth } from "@/lib/auth";
import { dict, useI18n } from "@/lib/i18n";
import {
  calculateGoldWealthPortfolio,
  classifyGoldWealthSaveError,
  GOLD_WEALTH_CATEGORIES,
  type GoldWealthCategory,
  type GoldWealthFormValues,
  type GoldWealthSaveErrorKind,
} from "@/lib/gold-wealth";
import {
  createGoldWealthItem,
  deleteGoldWealthItem,
  listGoldWealthItems,
  updateGoldWealthItem,
  type GoldWealthAttachments,
  type GoldWealthItemView,
} from "@/lib/gold-wealth-store";
import { useGoldPricing } from "@/lib/use-gold-pricing";

type Copy = { [Key in keyof typeof dict.ar.goldWealth]: string };
type DataError = "load" | "migration" | GoldWealthSaveErrorKind | null;
type Notice = "cleanup" | "rollback" | null;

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

function isMissingWealthSetup(error: unknown) {
  if (!error || typeof error !== "object") return false;
  const dbError = error as { code?: string; message?: string };
  if (dbError.code === "42P01") return true;
  const message = typeof dbError.message === "string" ? dbError.message : "";
  if (/bucket not found/i.test(message)) return true;
  return (
    /gold_wealth_items|wahaj-gold-wealth-(photos|receipts)/i.test(message) &&
    /relation|table|schema cache|does not exist|not found|bucket/i.test(message)
  );
}

function errorDescription(error: unknown) {
  if (!error || typeof error !== "object" || !("message" in error)) return "";
  return String((error as { message?: unknown }).message ?? "");
}

function MetricCard({
  label,
  value,
  suffix,
  icon: Icon,
  tone = "forest",
  secondary,
}: {
  label: string;
  value: string;
  suffix?: string;
  icon: typeof Weight;
  tone?: "forest" | "gold" | "green" | "red";
  secondary?: string;
}) {
  const toneClasses = {
    forest: "border-[#11241F]/10 bg-[#FCFBF7] text-[#11241F]",
    gold: "border-[#D9B971]/35 bg-[#F4EBD3]/55 text-[#765A20]",
    green: "border-emerald-800/15 bg-emerald-50/75 text-emerald-950",
    red: "border-red-800/15 bg-red-50/75 text-red-950",
  }[tone];

  return (
    <article className={`rounded-2xl border p-4 sm:p-5 ${toneClasses}`}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium leading-relaxed opacity-70">{label}</p>
        <Icon className="h-4 w-4 shrink-0 text-[#8C6A24]" strokeWidth={1.7} />
      </div>
      <p className="mt-3 break-words font-display text-2xl tabular-nums sm:text-[1.7rem]" dir="ltr">
        {value}
        {suffix && <span className="ms-1.5 text-xs font-sans font-medium opacity-65">{suffix}</span>}
      </p>
      {secondary && <p className="mt-1 text-xs leading-relaxed opacity-65">{secondary}</p>}
    </article>
  );
}

export default function GoldWealthPage() {
  const { t, lang, toggle } = useI18n();
  const copy = t.goldWealth as Copy;
  const { user, loading: authLoading } = useAuth();
  const [, setLocation] = useLocation();
  const { snapshot, refreshing, refresh } = useGoldPricing();
  const userId = user?.id ?? null;
  const [items, setItems] = useState<GoldWealthItemView[]>([]);
  const [loadingData, setLoadingData] = useState(true);
  const [mutating, setMutating] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<GoldWealthItemView | null>(null);
  const [dataError, setDataError] = useState<DataError>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [priceRefreshError, setPriceRefreshError] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<GoldWealthCategory | null>(null);
  const [selectedKarat, setSelectedKarat] = useState<24 | 22 | 21 | 18 | null>(null);
  const requestIdRef = useRef(0);
  const mutationIdRef = useRef(0);
  const formSectionRef = useRef<HTMLDivElement | null>(null);
  const activeUserIdRef = useRef(userId);
  activeUserIdRef.current = userId;

  const loadData = useCallback(async () => {
    if (!userId) return;
    const requestId = ++requestIdRef.current;
    setLoadingData(true);
    setDataError(null);
    try {
      const nextItems = await listGoldWealthItems(userId);
      if (requestId !== requestIdRef.current || activeUserIdRef.current !== userId) return;
      setItems(nextItems);
    } catch (error) {
      if (requestId !== requestIdRef.current || activeUserIdRef.current !== userId) return;
      setDataError(isMissingWealthSetup(error) ? "migration" : "load");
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
      setItems([]);
      setLoadingData(false);
      setMutating(false);
      setFormOpen(false);
      setEditingItem(null);
      setDataError(null);
      setLocation("/login");
      return;
    }
    requestIdRef.current += 1;
    mutationIdRef.current += 1;
    setItems([]);
    setMutating(false);
    setFormOpen(false);
    setEditingItem(null);
    setDataError(null);
    setNotice(null);
    setSearch("");
    setSelectedCategory(null);
    setSelectedKarat(null);
    void loadData();
  }, [authLoading, userId, loadData, setLocation]);

  useEffect(() => {
    function refreshPrivateLinks() {
      if (document.visibilityState === "visible" && userId) void loadData();
    }
    document.addEventListener("visibilitychange", refreshPrivateLinks);
    return () => document.removeEventListener("visibilitychange", refreshPrivateLinks);
  }, [loadData, userId]);

  useEffect(() => {
    if (formOpen) formSectionRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, [formOpen, editingItem?.id]);

  async function handleSave(values: GoldWealthFormValues, attachments: GoldWealthAttachments) {
    if (!userId) return;
    const ownerId = userId;
    requestIdRef.current += 1;
    const mutationId = ++mutationIdRef.current;
    setMutating(true);
    setDataError(null);
    setNotice(null);
    try {
      const result = editingItem
        ? await updateGoldWealthItem(ownerId, editingItem, values, attachments)
        : await createGoldWealthItem(ownerId, values, attachments);
      if (activeUserIdRef.current !== ownerId || mutationIdRef.current !== mutationId) return;
      setItems((current) => {
        const withoutUpdated = current.filter((item) => item.id !== result.item.id);
        return [result.item, ...withoutUpdated].sort((a, b) =>
          b.purchase_date.localeCompare(a.purchase_date) || b.created_at.localeCompare(a.created_at),
        );
      });
      setNotice(result.cleanupWarning ? "cleanup" : null);
      setEditingItem(null);
      setFormOpen(false);
    } catch (error) {
      if (activeUserIdRef.current !== ownerId || mutationIdRef.current !== mutationId) return;
      setDataError(isMissingWealthSetup(error) ? "migration" : classifyGoldWealthSaveError(error));
      if (/fully rolled back|could not be cleaned up/i.test(errorDescription(error))) {
        setNotice("rollback");
      }
    } finally {
      if (mutationIdRef.current === mutationId) setMutating(false);
    }
  }

  async function handleDelete(item: GoldWealthItemView) {
    if (!window.confirm(`${copy.confirmDelete}\n\n${item.name}`)) return;
    const ownerId = userId;
    if (!ownerId) return;
    requestIdRef.current += 1;
    const mutationId = ++mutationIdRef.current;
    setMutating(true);
    setDataError(null);
    setNotice(null);
    try {
      const result = await deleteGoldWealthItem(ownerId, item);
      if (activeUserIdRef.current !== ownerId || mutationIdRef.current !== mutationId) return;
      setItems((current) => current.filter((entry) => entry.id !== item.id));
      if (editingItem?.id === item.id) {
        setEditingItem(null);
        setFormOpen(false);
      }
      setNotice(result.cleanupWarning ? "cleanup" : null);
    } catch (error) {
      if (activeUserIdRef.current !== ownerId || mutationIdRef.current !== mutationId) return;
      setDataError(isMissingWealthSetup(error) ? "migration" : "save");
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

  function startCreate() {
    setEditingItem(null);
    setFormOpen(true);
    setDataError(null);
  }

  function startEdit(item: GoldWealthItemView) {
    setEditingItem(item);
    setFormOpen(true);
    setDataError(null);
  }

  function closeForm() {
    setFormOpen(false);
    setEditingItem(null);
  }

  const portfolio = useMemo(() => {
    if (loadingData || (dataError && items.length === 0)) return null;
    try {
      return calculateGoldWealthPortfolio(items, snapshot.prices);
    } catch {
      return null;
    }
  }, [items, snapshot.prices, loadingData, dataError]);

  const categoryLabels: Record<GoldWealthCategory, string> = {
    bar: copy.categoryBar,
    coin: copy.categoryCoin,
    necklace: copy.categoryNecklace,
    bracelet: copy.categoryBracelet,
    ring: copy.categoryRing,
    earrings: copy.categoryEarrings,
    other: copy.categoryOther,
  };

  const filteredItems = useMemo(() => {
    const normalizedSearch = search.trim().toLocaleLowerCase(lang === "ar" ? "ar-KW" : "en-KW");
    return items.filter((item) => {
      if (selectedCategory && item.category !== selectedCategory) return false;
      if (selectedKarat && item.karat !== selectedKarat) return false;
      if (!normalizedSearch) return true;
      const searchable = [item.name, item.shop_name ?? "", item.notes ?? ""]
        .join(" ")
        .toLocaleLowerCase(lang === "ar" ? "ar-KW" : "en-KW");
      return searchable.includes(normalizedSearch);
    });
  }, [items, search, selectedCategory, selectedKarat, lang]);

  const hasFilters = Boolean(search || selectedCategory || selectedKarat);
  const dataErrorMessages: Record<Exclude<DataError, null>, string> = {
    load: copy.loadError,
    migration: copy.migrationRequired,
    save: copy.saveError,
    storagePolicy: copy.storagePolicyError,
    fileType: copy.fileTypeSaveError,
    fileSize: copy.fileSizeError,
    network: copy.connectionError,
  };
  const dataErrorMessage = dataError ? dataErrorMessages[dataError] : null;

  const profitTone = portfolio?.totalProfitLossKwd === null || portfolio?.totalProfitLossKwd === undefined
    ? "forest"
    : portfolio.totalProfitLossKwd >= 0
      ? "green"
      : "red";
  const profitIcon = profitTone === "red" ? TrendingDown : TrendingUp;
  const profitValue = portfolio?.totalProfitLossKwd === null || portfolio?.totalProfitLossKwd === undefined
    ? "—"
    : `${portfolio.totalProfitLossKwd >= 0 ? "+" : "−"}${formatKwd(Math.abs(portfolio.totalProfitLossKwd), lang)}`;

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
        <nav className="mx-auto flex min-h-[76px] max-w-7xl items-center justify-between gap-4 px-5 py-3 md:px-10">
          <Link href="/" aria-label={copy.backHome} className="shrink-0" data-testid="link-gold-wealth-home">
            <Logo className="h-10 sm:h-11" />
          </Link>
          <div className="flex items-center gap-2 sm:gap-4">
            <Link href="/dashboard" className="rounded-full border border-[#F7F4ED]/20 px-3 py-2 text-xs text-[#F7F4ED] transition-colors hover:border-[#D9B971] hover:text-[#D9B971] sm:px-4 sm:text-sm" data-testid="link-gold-wealth-dashboard">
              {copy.dashboard}
            </Link>
            <button
              type="button"
              onClick={toggle}
              className="rounded-full border border-[#F7F4ED]/20 px-3 py-2 text-xs text-[#F7F4ED] transition-colors hover:border-[#D9B971] hover:text-[#D9B971] sm:px-4 sm:text-sm"
              data-testid="button-gold-wealth-language"
            >
              {t.nav.switchTo}
            </button>
          </div>
        </nav>
      </header>

      <main className="mx-auto max-w-7xl space-y-7 px-5 py-7 sm:px-8 sm:py-9" aria-busy={loadingData}>
        <section className="relative overflow-hidden rounded-[1.75rem] border border-[#D9B971]/25 bg-[#11241F] px-6 py-8 text-[#F7F4ED] sm:px-9 sm:py-10">
          <div className="pointer-events-none absolute inset-y-0 end-0 w-1/2 opacity-30" aria-hidden>
            <div className="absolute -top-28 end-[-3rem] h-80 w-80 rounded-full border border-[#D9B971]/25" />
            <div className="absolute -top-12 end-12 h-56 w-56 rounded-full border border-[#D9B971]/15" />
            <div className="absolute bottom-0 end-0 h-px w-full bg-gradient-to-l from-[#D9B971]/50 to-transparent" />
          </div>
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <Link href="/" className="inline-flex items-center gap-2 text-sm font-medium text-[#F7F4ED]/70 transition-colors hover:text-[#D9B971]" data-testid="link-gold-wealth-back-home">
                <ArrowLeft className="h-4 w-4 rtl:rotate-180" />{copy.backHome}
              </Link>
              <div className="mt-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.16em] text-[#D9B971]">
                <span className="h-px w-8 bg-[#D9B971]" />
                {copy.eyebrow}
              </div>
              <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl" data-testid="text-gold-wealth-title">{copy.title}</h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#F7F4ED]/75 sm:text-base">{copy.subtitle}</p>
            </div>
            <div className="relative flex flex-wrap items-center gap-3">
              <span className="inline-flex w-fit items-center rounded-full border border-[#D9B971]/45 bg-[#D9B971]/[0.08] px-4 py-2 text-xs font-semibold text-[#D9B971]">{copy.available}</span>
              <button
                type="button"
                onClick={() => void loadData()}
                disabled={loadingData || mutating}
                className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#F7F4ED]/20 px-4 py-2 text-sm font-medium text-[#F7F4ED] hover:border-[#D9B971] hover:text-[#D9B971] disabled:opacity-50"
                data-testid="button-refresh-gold-wealth"
              >
                <RefreshCw className={`h-4 w-4 ${loadingData ? "animate-spin" : ""}`} />
                {copy.refreshPortfolio}
              </button>
            </div>
          </div>
        </section>

        <GoldWealthPricingPanel
          copy={copy}
          lang={lang}
          snapshot={snapshot}
          refreshing={refreshing}
          onRefresh={() => void handleRefreshPrices()}
        />
        {priceRefreshError && (
          <p className="rounded-xl border border-red-700/20 bg-red-50 p-3 text-sm text-red-900" role="alert">
            {copy.unavailablePriceMessage}
          </p>
        )}

        {dataErrorMessage && (
          <div className="flex items-start gap-2 rounded-xl border border-red-700/20 bg-red-50 p-4 text-sm leading-relaxed text-red-900" role="alert" data-testid="alert-gold-wealth-data">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <div className="flex-1">
              <p>{dataErrorMessage}</p>
              {dataError === "load" && (
                <button type="button" onClick={() => void loadData()} className="mt-2 font-semibold underline underline-offset-4" data-testid="button-retry-gold-wealth">
                  {copy.retry}
                </button>
              )}
            </div>
          </div>
        )}
        {notice === "cleanup" && <p className="rounded-xl border border-amber-700/20 bg-amber-50 p-3 text-sm text-amber-950" role="status">{copy.cleanupWarning}</p>}
        {notice === "rollback" && <p className="rounded-xl border border-red-700/20 bg-red-50 p-3 text-sm text-red-900" role="alert">{copy.rollbackWarning}</p>}

        <section className="space-y-4" aria-label={copy.title}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <MetricCard
              label={copy.currentValue}
              value={portfolio?.totalCurrentValueKwd === null || portfolio?.totalCurrentValueKwd === undefined ? "—" : formatKwd(portfolio.totalCurrentValueKwd, lang)}
              suffix={portfolio?.totalCurrentValueKwd === null || portfolio?.totalCurrentValueKwd === undefined ? undefined : copy.currency}
              icon={Coins}
              tone="gold"
              secondary={portfolio && !portfolio.completePricing ? copy.partialPricing : undefined}
            />
            <MetricCard
              label={copy.purchaseCost}
              value={portfolio ? formatKwd(portfolio.totalPurchaseCostKwd, lang) : "—"}
              suffix={portfolio ? copy.currency : undefined}
              icon={Receipt}
            />
            <MetricCard
              label={copy.profitLoss}
              value={profitValue}
              suffix={portfolio?.totalProfitLossKwd === null || portfolio?.totalProfitLossKwd === undefined ? undefined : copy.currency}
              icon={profitIcon}
              tone={profitTone}
              secondary={!portfolio
                ? undefined
                : portfolio.totalProfitLossKwd === null
                  ? copy.priceUnavailable
                  : portfolio.totalReturnPercent === null
                    ? copy.noReturn
                    : `${copy.returnPercent}: ${new Intl.NumberFormat(lang === "ar" ? "ar-KW" : "en-KW", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(portfolio.totalReturnPercent)}${copy.percent}`}
            />
            <MetricCard
              label={copy.totalWeight}
              value={portfolio ? formatWeight(portfolio.totalWeightGrams, lang) : "—"}
              suffix={portfolio ? copy.gram : undefined}
              icon={Weight}
            />
            <MetricCard
              label={copy.itemCount}
              value={portfolio ? new Intl.NumberFormat(lang === "ar" ? "ar-KW" : "en-KW").format(portfolio.itemCount) : "—"}
              icon={Boxes}
            />
          </div>
          <p className="rounded-xl border border-[#D9B971]/25 bg-[#F4EBD3]/35 px-4 py-3 text-xs leading-relaxed text-[#11241F]/75">{copy.rawGoldNote}</p>
          <p className="text-xs leading-relaxed text-[#222222]/60">{copy.trackingDisclosure}</p>
        </section>

        {!loadingData && (!dataError || items.length > 0) && (
          <PortfolioCharts
            items={items}
            copy={copy}
            lang={lang}
            selectedCategory={selectedCategory}
            selectedKarat={selectedKarat}
            onSelectCategory={(category) => setSelectedCategory((current) => current === category ? null : category)}
            onSelectKarat={(karat) => setSelectedKarat((current) => current === karat ? null : karat)}
          />
        )}

        <section className="space-y-4" aria-labelledby="gold-wealth-items-title">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="gold-wealth-items-title" className="font-display text-2xl text-[#11241F]">{copy.itemsTitle}</h2>
            </div>
            <button
              type="button"
              onClick={startCreate}
              disabled={mutating || formOpen}
              className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-full bg-[#11241F] px-5 py-2.5 text-sm font-semibold text-[#F7F4ED] transition-colors hover:bg-[#1a352e] hover:text-[#D9B971] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
              data-testid="button-add-gold-wealth-item"
            >
              <Plus className="h-4 w-4" />{copy.addItem}
            </button>
          </div>

          <div ref={formSectionRef}>
            <PortfolioItemForm
              open={formOpen}
              copy={copy}
              item={editingItem}
              mutating={mutating}
              onClose={closeForm}
              onSave={handleSave}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#11241F]/10 bg-[#FCFBF7] p-4 md:grid-cols-[minmax(0,1fr)_minmax(180px,0.35fr)_minmax(150px,0.3fr)_auto] md:items-end">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-[#11241F]">{copy.search}</span>
              <span className="relative block">
                <Search className="pointer-events-none absolute start-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#52665E]" />
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={copy.searchPlaceholder}
                  className="h-10 w-full rounded-md border border-input bg-background ps-10 pe-3 text-sm text-foreground outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-[#D9B971]"
                  data-testid="input-search-wealth-items"
                />
              </span>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-[#11241F]">{copy.filterCategory}</span>
              <select
                value={selectedCategory ?? ""}
                onChange={(event) => setSelectedCategory((event.target.value || null) as GoldWealthCategory | null)}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-[#D9B971]"
                data-testid="select-filter-wealth-category"
              >
                <option value="">{copy.allCategories}</option>
                {GOLD_WEALTH_CATEGORIES.map((category) => <option key={category} value={category}>{categoryLabels[category]}</option>)}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-[#11241F]">{copy.filterKarat}</span>
              <select
                value={selectedKarat ?? ""}
                onChange={(event) => {
                  const value = event.target.value;
                  setSelectedKarat(value ? Number(value) as 24 | 22 | 21 | 18 : null);
                }}
                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm text-foreground outline-none focus-visible:ring-2 focus-visible:ring-[#D9B971]"
                data-testid="select-filter-wealth-karat"
              >
                <option value="">{copy.allKarats}</option>
                <option value="24">24K</option>
                <option value="22">22K</option>
                <option value="21">21K</option>
                <option value="18">18K</option>
              </select>
            </label>
            <button
              type="button"
              disabled={!hasFilters}
              onClick={() => { setSearch(""); setSelectedCategory(null); setSelectedKarat(null); }}
              className="h-10 rounded-full border border-[#11241F]/15 px-4 text-xs font-semibold text-[#11241F] transition-colors hover:border-[#D9B971] disabled:cursor-not-allowed disabled:opacity-40"
              data-testid="button-clear-wealth-filters"
            >
              {copy.clearFilters}
            </button>
          </div>

          {loadingData ? (
            <div className="flex items-center justify-center gap-3 rounded-2xl border border-[#11241F]/10 bg-[#FCFBF7] px-6 py-12 text-sm text-[#11241F]/70" role="status">
              <Loader2 className="h-5 w-5 animate-spin text-[#8C6A24]" />{copy.loadingItems}
            </div>
          ) : items.length === 0 && !dataError ? (
            <div className="rounded-2xl border border-dashed border-[#11241F]/20 bg-[#FCFBF7] px-6 py-12 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#11241F] text-[#D9B971]">
                <Weight className="h-6 w-6" strokeWidth={1.5} />
              </div>
              <h3 className="mt-4 font-display text-xl text-[#11241F]">{copy.emptyTitle}</h3>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-relaxed text-[#222222]/65">{copy.emptyBody}</p>
              <button
                type="button"
                onClick={startCreate}
                disabled={mutating || formOpen}
                className="mt-5 inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#11241F] px-5 py-2.5 text-sm font-semibold text-[#F7F4ED] hover:text-[#D9B971] disabled:opacity-50"
                data-testid="button-add-first-wealth-item"
              >
                <Plus className="h-4 w-4" />{copy.addItem}
              </button>
            </div>
          ) : filteredItems.length === 0 && !dataError ? (
            <div className="rounded-2xl border border-[#11241F]/10 bg-[#FCFBF7] px-6 py-10 text-center text-sm text-[#222222]/65">
              {copy.noSearchResults}
            </div>
          ) : (
            <div className="space-y-4">
              {filteredItems.map((item) => (
                <PortfolioItemCard
                  key={item.id}
                  item={item}
                  snapshot={snapshot}
                  copy={copy}
                  lang={lang}
                  categoryLabels={categoryLabels}
                  onEdit={() => startEdit(item)}
                  onDelete={() => void handleDelete(item)}
                  disabled={mutating}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
