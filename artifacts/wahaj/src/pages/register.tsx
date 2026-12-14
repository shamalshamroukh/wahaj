import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { AlertCircle, Loader2 } from "lucide-react";
import { useI18n, type Lang } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { AuthShell } from "@/components/auth/auth-shell";

export default function RegisterPage() {
  const { t, lang } = useI18n();
  const { user, loading, isConfigured, signUp } = useAuth();
  const [, setLocation] = useLocation();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState<Lang>(lang);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && user) {
      setLocation("/dashboard");
    }
  }, [loading, user, setLocation]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (!fullName.trim()) {
      setError(t.auth.fullNameRequired);
      return;
    }
    if (password.length < 8) {
      setError(t.auth.passwordTooShort);
      return;
    }
    if (password !== confirmPassword) {
      setError(t.auth.passwordsMismatch);
      return;
    }

    setSubmitting(true);
    const res = await signUp({
      email,
      password,
      fullName,
      preferredLanguage,
    });
    setSubmitting(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    if (res.needsEmailVerification) {
      setLocation(`/verify-email?email=${encodeURIComponent(email.trim())}`);
    } else {
      setLocation("/dashboard");
    }
  }

  return (
    <AuthShell title={t.auth.registerTitle} subtitle={t.auth.registerSubtitle}>
      {!isConfigured && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-sm text-amber-900">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{t.auth.configMissing}</span>
        </div>
      )}

      {error && (
        <div
          className="mb-5 flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-800"
          role="alert"
          data-testid="alert-register-error"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="register-name" className="block text-sm font-medium text-[#11241F] mb-1.5">
            {t.auth.fullNameLabel}
          </label>
          <input
            id="register-name"
            type="text"
            required
            autoComplete="name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder={t.auth.fullNamePlaceholder}
            className="w-full rounded-xl border border-[#11241F]/20 bg-white px-4 py-3 text-sm text-[#222222] placeholder:text-[#222222]/40 focus:border-[#D9B971] focus:outline-none focus:ring-2 focus:ring-[#D9B971]/30"
            data-testid="input-register-name"
          />
        </div>

        <div>
          <label htmlFor="register-email" className="block text-sm font-medium text-[#11241F] mb-1.5">
            {t.auth.emailLabel}
          </label>
          <input
            id="register-email"
            type="email"
            required
            autoComplete="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t.auth.emailPlaceholder}
            className="w-full rounded-xl border border-[#11241F]/20 bg-white px-4 py-3 text-sm text-[#222222] placeholder:text-[#222222]/40 focus:border-[#D9B971] focus:outline-none focus:ring-2 focus:ring-[#D9B971]/30"
            data-testid="input-register-email"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="register-password" className="block text-sm font-medium text-[#11241F]">
              {t.auth.passwordLabel}
            </label>
            <span className="text-xs text-[#222222]/60">{t.auth.passwordHint}</span>
          </div>
          <input
            id="register-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            dir="ltr"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t.auth.passwordPlaceholder}
            className="w-full rounded-xl border border-[#11241F]/20 bg-white px-4 py-3 text-sm text-[#222222] placeholder:text-[#222222]/40 focus:border-[#D9B971] focus:outline-none focus:ring-2 focus:ring-[#D9B971]/30"
            data-testid="input-register-password"
          />
        </div>

        <div>
          <label htmlFor="register-confirm" className="block text-sm font-medium text-[#11241F] mb-1.5">
            {t.auth.confirmPasswordLabel}
          </label>
          <input
            id="register-confirm"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            dir="ltr"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder={t.auth.passwordPlaceholder}
            className="w-full rounded-xl border border-[#11241F]/20 bg-white px-4 py-3 text-sm text-[#222222] placeholder:text-[#222222]/40 focus:border-[#D9B971] focus:outline-none focus:ring-2 focus:ring-[#D9B971]/30"
            data-testid="input-register-confirm"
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
                data-testid={`button-pref-lang-${option}`}
              >
                {option === "ar" ? t.auth.arabic : t.auth.english}
              </button>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={submitting || !isConfigured}
          className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-full bg-[#11241F] text-[#F7F4ED] px-6 py-3.5 text-sm font-semibold hover:bg-[#1a352e] hover:text-[#D9B971] disabled:opacity-60 transition-colors"
          data-testid="button-register-submit"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? t.auth.registering : t.auth.registerButton}
        </button>
      </form>

      <p className="mt-7 text-center text-sm text-[#222222]/75">
        {t.auth.hasAccount}{" "}
        <Link
          href="/login"
          className="font-semibold text-[#11241F] hover:text-[#8C6A24] underline underline-offset-4 transition-colors"
          data-testid="link-go-login"
        >
          {t.auth.signInLink}
        </Link>
      </p>
    </AuthShell>
  );
}
