import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation } from "wouter";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { AuthShell } from "@/components/auth/auth-shell";

export default function LoginPage() {
  const { t } = useI18n();
  const { user, loading, isConfigured, signIn, resendVerificationEmail } = useAuth();
  const [, setLocation] = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsVerify, setNeedsVerify] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (!loading && user) {
      setLocation("/dashboard");
    }
  }, [loading, user, setLocation]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setResendMessage(null);
    setNeedsVerify(false);
    setSubmitting(true);

    const res = await signIn(email, password);
    setSubmitting(false);

    if (res.error) {
      setError(res.error);
      if (res.unconfirmed) {
        setNeedsVerify(true);
      }
      return;
    }

    setLocation("/dashboard");
  }

  async function handleResend() {
    if (!email.trim()) return;
    setResending(true);
    setResendMessage(null);
    const res = await resendVerificationEmail(email);
    setResending(false);
    if (res.error) {
      setError(res.error);
    } else {
      setResendMessage(t.auth.resendSuccess);
    }
  }

  return (
    <AuthShell title={t.auth.loginTitle} subtitle={t.auth.loginSubtitle}>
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
          data-testid="alert-login-error"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <div className="space-y-2">
            <p>{error}</p>
            {needsVerify && (
              <div>
                <p className="text-xs text-red-700 mb-2">{t.auth.unconfirmedHint}</p>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending}
                  className="text-xs font-semibold underline text-[#11241F] hover:text-[#8C6A24]"
                  data-testid="button-login-resend"
                >
                  {resending ? t.auth.resending : t.auth.resendButton}
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {resendMessage && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{resendMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label htmlFor="login-email" className="block text-sm font-medium text-[#11241F] mb-1.5">
            {t.auth.emailLabel}
          </label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            dir="ltr"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t.auth.emailPlaceholder}
            className="w-full rounded-xl border border-[#11241F]/20 bg-white px-4 py-3 text-sm text-[#222222] placeholder:text-[#222222]/40 focus:border-[#D9B971] focus:outline-none focus:ring-2 focus:ring-[#D9B971]/30"
            data-testid="input-login-email"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="login-password" className="block text-sm font-medium text-[#11241F]">
              {t.auth.passwordLabel}
            </label>
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-[#8C6A24] hover:text-[#11241F] transition-colors"
              data-testid="link-forgot-password"
            >
              {t.auth.forgotPasswordLink}
            </Link>
          </div>
          <input
            id="login-password"
            type="password"
            required
            autoComplete="current-password"
            dir="ltr"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t.auth.passwordPlaceholder}
            className="w-full rounded-xl border border-[#11241F]/20 bg-white px-4 py-3 text-sm text-[#222222] placeholder:text-[#222222]/40 focus:border-[#D9B971] focus:outline-none focus:ring-2 focus:ring-[#D9B971]/30"
            data-testid="input-login-password"
          />
        </div>

        <button
          type="submit"
          disabled={submitting || !isConfigured}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#11241F] text-[#F7F4ED] px-6 py-3.5 text-sm font-semibold hover:bg-[#1a352e] hover:text-[#D9B971] disabled:opacity-60 transition-colors"
          data-testid="button-login-submit"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? t.auth.loggingIn : t.auth.loginButton}
        </button>
      </form>

      <p className="mt-7 text-center text-sm text-[#222222]/75">
        {t.auth.noAccount}{" "}
        <Link
          href="/register"
          className="font-semibold text-[#11241F] hover:text-[#8C6A24] underline underline-offset-4 transition-colors"
          data-testid="link-go-register"
        >
          {t.auth.createAccountLink}
        </Link>
      </p>
    </AuthShell>
  );
}
