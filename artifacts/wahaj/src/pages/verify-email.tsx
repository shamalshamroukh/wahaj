import { useState } from "react";
import { Link } from "wouter";
import { AlertCircle, CheckCircle2, Loader2, MailCheck } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { AuthShell } from "@/components/auth/auth-shell";

export default function VerifyEmailPage() {
  const { t } = useI18n();
  const { user, loading, resendVerificationEmail } = useAuth();

  const initialEmail =
    typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("email") || "" : "";

  const [email, setEmail] = useState(initialEmail);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sentNotice, setSentNotice] = useState<string | null>(null);

  const isVerified = Boolean(!loading && user && user.email_confirmed_at);

  async function handleResend() {
    if (!email.trim()) return;
    setError(null);
    setSentNotice(null);
    setResending(true);
    const res = await resendVerificationEmail(email);
    setResending(false);
    if (res.error) {
      setError(res.error);
    } else {
      setSentNotice(t.auth.resendSuccess);
    }
  }

  if (isVerified) {
    return (
      <AuthShell title={t.auth.verifySuccessTitle} subtitle={t.auth.verifySuccessBody}>
        <div className="flex flex-col items-center text-center py-4">
          <div className="h-14 w-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 mb-6">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <Link
            href="/dashboard"
            className="w-full inline-flex items-center justify-center rounded-full bg-[#11241F] text-[#F7F4ED] px-6 py-3.5 text-sm font-semibold hover:bg-[#1a352e] hover:text-[#D9B971] transition-colors"
            data-testid="link-verified-dashboard"
          >
            {t.auth.goToDashboard}
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t.auth.verifyTitle} subtitle={t.auth.verifySubtitle}>
      <div className="flex flex-col items-center text-center mb-6">
        <div className="h-14 w-14 rounded-full bg-[#11241F] text-[#D9B971] flex items-center justify-center mb-4">
          <MailCheck className="h-7 w-7" strokeWidth={1.6} />
        </div>
        {initialEmail && (
          <div className="text-sm text-[#222222]/80">
            <p>{t.auth.verifySentTo}</p>
            <p className="font-semibold text-[#11241F] mt-1" dir="ltr" data-testid="text-verify-email">
              {initialEmail}
            </p>
          </div>
        )}
      </div>

      {error && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {sentNotice && (
        <div className="mb-4 flex items-start gap-2.5 rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 text-sm text-emerald-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{sentNotice}</span>
        </div>
      )}

      <div className="space-y-4">
        {!initialEmail && (
          <div>
            <label htmlFor="verify-email-input" className="block text-sm font-medium text-[#11241F] mb-1.5">
              {t.auth.emailLabel}
            </label>
            <input
              id="verify-email-input"
              type="email"
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t.auth.emailPlaceholder}
              className="w-full rounded-xl border border-[#11241F]/20 bg-white px-4 py-3 text-sm text-[#222222] placeholder:text-[#222222]/40 focus:border-[#D9B971] focus:outline-none focus:ring-2 focus:ring-[#D9B971]/30"
              data-testid="input-verify-email"
            />
          </div>
        )}

        <button
          type="button"
          onClick={handleResend}
          disabled={resending || !email.trim()}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#11241F] text-[#F7F4ED] px-6 py-3.5 text-sm font-semibold hover:bg-[#1a352e] hover:text-[#D9B971] disabled:opacity-60 transition-colors"
          data-testid="button-resend-verification"
        >
          {resending && <Loader2 className="h-4 w-4 animate-spin" />}
          {resending ? t.auth.resending : t.auth.resendButton}
        </button>

        <div className="text-center pt-2">
          <Link
            href="/login"
            className="text-sm font-semibold text-[#11241F] hover:text-[#8C6A24] underline underline-offset-4 transition-colors"
            data-testid="link-verify-back-login"
          >
            {t.auth.backToLogin}
          </Link>
        </div>
      </div>
    </AuthShell>
  );
}
