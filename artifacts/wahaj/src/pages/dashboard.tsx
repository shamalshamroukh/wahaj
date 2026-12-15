import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import {
  AlertCircle,
  CheckCircle2,
  Gem,
  Languages,
  Loader2,
  LogOut,
  PiggyBank,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  User as UserIcon,
} from "lucide-react";
import { useI18n, type Lang } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { Eyebrow, Logo } from "@/components/home/shared";
import { GoldPricePanel } from "@/components/pricing/gold-price-panel";

const PILLAR_ICONS = [Scale, PiggyBank, Gem];

export default function DashboardPage() {
  const { t, lang, setLang, toggle } = useI18n();
  const { user, profile, loading, profileLoading, profileError, signOut, updateProfile, refreshProfile } = useAuth();
  const [, setLocation] = useLocation();

  const [fullName, setFullName] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState<Lang>(lang);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) {
      setLocation("/login");
    }
  }, [loading, user, setLocation]);

  useEffect(() => {
    if (profile) {
      setFullName(profile.full_name ?? "");
      setPreferredLanguage(profile.preferred_language);
    } else if (user) {
      const metaName = typeof user.user_metadata?.full_name === "string" ? user.user_metadata.full_name : "";
      setFullName(metaName);
      setPreferredLanguage(user.user_metadata?.preferred_language === "en" ? "en" : lang);
    }
  }, [profile, user, lang]);

  async function handleSaveProfile(e: FormEvent) {
    e.preventDefault();
    setSaveError(null);
    setSaveMessage(null);
    setSaving(true);

    const res = await updateProfile({
      full_name: fullName,
      preferred_language: preferredLanguage,
    });
    setSaving(false);

    if (res.error) {
      setSaveError(res.error);
      return;
    }

    setLang(preferredLanguage);
    setSaveMessage(t.dashboard.profileSaved);
  }

  async function handleLogout() {
    await signOut();
    setLocation("/");
  }

  if (loading || !user) {
    return (
      <div className="min-h-[100dvh] bg-[#11241F] text-[#F7F4ED] flex flex-col items-center justify-center gap-3 px-5">
        <Loader2 className="h-7 w-7 animate-spin text-[#D9B971]" />
        <p className="text-sm text-[#F7F4ED]/80">{t.dashboard.loadingSession}</p>
      </div>
    );
  }

  const displayName =
    profile?.full_name?.trim() ||
    (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()) ||
    user.email ||
    "";

  const isEmailVerified = Boolean(user.email_confirmed_at);
  const memberDate = user.created_at
    ? new Intl.DateTimeFormat(lang === "ar" ? "ar-KW" : "en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }).format(new Date(user.created_at))
    : "—";

  return (
    <div className="min-h-[100dvh] bg-[#F7F4ED] text-[#222222] flex flex-col">
      <header className="bg-[#11241F] text-[#F7F4ED] border-b border-[#D9B971]/15">
        <nav className="mx-auto max-w-7xl px-5 md:px-10 h-20 flex items-center justify-between gap-4">
          <Link href="/" className="inline-flex items-center" data-testid="link-dashboard-home">
            <Logo className="h-12" />
          </Link>

          <div className="flex items-center gap-3 sm:gap-4">
            <Link
              href="/"
              className="hidden sm:inline-block text-sm font-medium text-[#F7F4ED]/85 hover:text-[#D9B971] transition-colors"
              data-testid="link-dashboard-to-home"
            >
              {t.nav.home}
            </Link>
            <button
              type="button"
              onClick={toggle}
              className="flex items-center gap-1.5 text-sm font-medium text-[#F7F4ED]/90 hover:text-[#D9B971] px-2.5 py-2 transition-colors"
              data-testid="button-dashboard-lang"
            >
              <Languages className="h-4 w-4" strokeWidth={1.75} />
              <span>{t.nav.switchTo}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-2 rounded-full border border-[#F7F4ED]/30 px-4 py-2 text-sm font-medium text-[#F7F4ED] hover:border-[#D9B971] hover:text-[#D9B971] transition-colors"
              data-testid="button-logout"
            >
              <LogOut className="h-4 w-4" />
              <span>{t.nav.logout}</span>
            </button>
          </div>
        </nav>
      </header>

      <main className="flex-1 mx-auto w-full max-w-7xl px-5 md:px-10 py-10 md:py-14 space-y-10">
        {/* Welcome banner */}
        <section className="rounded-3xl bg-[#11241F] text-[#F7F4ED] border border-[#D9B971]/20 p-7 md:p-10">
          <Eyebrow dark>{t.dashboard.eyebrow}</Eyebrow>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl mt-4 text-[#F7F4ED] leading-tight" data-testid="text-dashboard-welcome">
            {t.dashboard.welcome}{lang === "ar" ? "، " : ", "}<span className="text-[#D9B971]">{displayName}</span>
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base text-[#F7F4ED]/80 leading-relaxed">
            {t.dashboard.subtitle}
          </p>

          <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl">
            <div className="rounded-2xl bg-[#F7F4ED]/[0.06] border border-[#D9B971]/20 px-5 py-4">
              <div className="text-xs text-[#F7F4ED]/65">{t.dashboard.accountStatus}</div>
              <div className="mt-1.5 flex items-center gap-2 text-sm font-semibold text-[#D9B971]" data-testid="text-account-status">
                <ShieldCheck className="h-4 w-4" />
                {isEmailVerified ? t.dashboard.verified : t.dashboard.pendingVerification}
              </div>
            </div>
            <div className="rounded-2xl bg-[#F7F4ED]/[0.06] border border-[#D9B971]/20 px-5 py-4">
              <div className="text-xs text-[#F7F4ED]/65">{t.dashboard.memberSince}</div>
              <div className="mt-1.5 text-sm font-semibold text-[#F7F4ED]">{memberDate}</div>
            </div>
          </div>
        </section>

        <section className="rounded-2xl bg-[#F7F4ED] border border-[#11241F]/12 border-t-2 border-t-[#D9B971] p-6 md:p-8">
          <GoldPricePanel />
        </section>

        {/* Profile management backed by Supabase public.profiles + RLS */}
        <section className="rounded-2xl bg-[#FCFBF7] border border-[#11241F]/12 border-t-2 border-t-[#D9B971] p-7 md:p-8">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="h-11 w-11 rounded-xl bg-[#11241F] text-[#D9B971] flex items-center justify-center shrink-0">
                <UserIcon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-2xl sm:text-3xl text-[#11241F]">{t.dashboard.profileTitle}</h2>
                <p className="text-sm text-[#222222]/75 mt-1">{t.dashboard.profileSubtitle}</p>
              </div>
            </div>
            {profileLoading && <Loader2 className="h-5 w-5 animate-spin text-[#8C6A24]" />}
          </div>

          {profileError && (
            <div
              className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900"
              data-testid="alert-profile-error"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">{t.dashboard.profileMissingNotice}</p>
                  <p className="text-xs opacity-80 mt-1" dir="ltr">
                    {profileError}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void refreshProfile()}
                className="shrink-0 inline-flex items-center gap-1.5 rounded-full bg-[#11241F] text-[#F7F4ED] px-4 py-2 text-xs font-semibold hover:bg-[#1a352e]"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                {t.dashboard.retryProfile}
              </button>
            </div>
          )}

          {saveError && (
            <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{saveError}</span>
            </div>
          )}

          {saveMessage && (
            <div
              className="mt-5 flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-900"
              data-testid="alert-profile-saved"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{saveMessage}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5 max-w-3xl">
            <div>
              <label htmlFor="profile-email" className="block text-sm font-medium text-[#11241F] mb-1.5">
                {t.auth.emailLabel}
              </label>
              <input
                id="profile-email"
                type="email"
                dir="ltr"
                disabled
                value={user.email ?? ""}
                className="w-full rounded-xl border border-[#11241F]/15 bg-[#F7F4ED] px-4 py-3 text-sm text-[#222222]/75"
                data-testid="input-profile-email"
              />
            </div>

            <div>
              <label htmlFor="profile-name" className="block text-sm font-medium text-[#11241F] mb-1.5">
                {t.auth.fullNameLabel}
              </label>
              <input
                id="profile-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t.auth.fullNamePlaceholder}
                className="w-full rounded-xl border border-[#11241F]/20 bg-white px-4 py-3 text-sm text-[#222222] placeholder:text-[#222222]/40 focus:border-[#D9B971] focus:outline-none focus:ring-2 focus:ring-[#D9B971]/30"
                data-testid="input-profile-name"
              />
            </div>

            <div>
              <span className="block text-sm font-medium text-[#11241F] mb-1.5">
                {t.auth.preferredLanguageLabel}
              </span>
              <div className="grid grid-cols-2 gap-3">
                {(["ar", "en"] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setPreferredLanguage(option)}
                    className={`rounded-xl border px-4 py-2.5 text-sm font-medium transition-colors ${
                      preferredLanguage === option
                        ? "border-[#11241F] bg-[#11241F] text-[#D9B971]"
                        : "border-[#11241F]/20 bg-white text-[#222222] hover:border-[#D9B971]"
                    }`}
                    data-testid={`button-profile-lang-${option}`}
                  >
                    {option === "ar" ? t.auth.arabic : t.auth.english}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center justify-center gap-2 rounded-full bg-[#11241F] text-[#F7F4ED] px-7 py-3 text-sm font-semibold hover:bg-[#1a352e] hover:text-[#D9B971] disabled:opacity-60 transition-colors"
                data-testid="button-save-profile"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {saving ? t.dashboard.savingProfile : t.dashboard.saveProfile}
              </button>
            </div>
          </form>
        </section>

          {/* All three WAHAJ services are available. */}
        <section>
          <div className="mb-6">
            <h2 className="font-display text-2xl sm:text-3xl text-[#11241F]">{t.dashboard.pillarsTitle}</h2>
            <p className="text-sm text-[#222222]/75 mt-1">{t.dashboard.pillarsSubtitle}</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {t.services.items.map((item, i) => {
              const Icon = PILLAR_ICONS[i];
              return (
                <article
                  key={item.name}
                  className="rounded-2xl bg-[#FCFBF7] border border-[#11241F]/12 p-6 flex flex-col justify-between"
                  data-testid={`dashboard-pillar-${i}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="h-11 w-11 rounded-xl bg-[#11241F] text-[#D9B971] flex items-center justify-center">
                        <Icon className="h-5 w-5" strokeWidth={1.6} />
                      </div>
                        {i < 3 ? (
                          <span className="rounded-full border border-[#D9B971]/50 bg-[#F4EBD3] px-3 py-1 text-xs font-medium text-[#765A20]">
                            {i === 0 ? t.goldBalance.available : i === 1 ? t.goldGoals.available : t.goldWealth.available}
                          </span>
                        ) : (
                          <span className="rounded-full border border-[#11241F]/15 bg-[#F7F4ED] px-3 py-1 text-xs font-medium text-[#11241F]/75">
                            {t.dashboard.comingSoon}
                          </span>
                        )}
                    </div>
                    <h3 className="font-display text-2xl text-[#11241F] mt-5">{item.name}</h3>
                    <p className="text-sm text-[#222222]/75 mt-2 leading-relaxed">{item.desc}</p>
                    {i === 0 && (
                      <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#8C6A24]" data-testid="badge-dashboard-baseera">
                        <Sparkles className="h-3.5 w-3.5" />
                        {t.baseera.poweredBy}
                      </p>
                    )}
                  </div>
                  {i < 3 && (
                    <Link
                      href={i === 0 ? "/gold-balance" : i === 1 ? "/gold-goals" : "/gold-wealth"}
                      className="mt-5 inline-flex items-center justify-center rounded-full bg-[#11241F] text-[#F7F4ED] px-5 py-2.5 text-sm font-semibold hover:text-[#D9B971] transition-colors"
                      data-testid={i === 0 ? "link-dashboard-gold-balance" : i === 1 ? "link-dashboard-gold-goals" : "link-dashboard-gold-wealth"}
                    >
                      {item.cta}
                    </Link>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
