import { useState, type FormEvent } from "react";
import { Link } from "wouter";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { AuthShell } from "@/components/auth/auth-shell";

export default function ForgotPasswordPage() {
  const { t } = useI18n();
  const { isConfigured, requestPasswordReset } = useAuth();

  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await requestPasswordReset(email);
    setSubmitting(false);

    if (res.error) {
      setError(res.error);
      return;
    }
    setSent(true);
  }

  return (
    <AuthShell
      title={sent ? t.auth.resetSentTitle : t.auth.forgotTitle}
      subtitle={sent ? t.auth.resetSentBody : t.auth.forgotSubtitle}
    >
      {sent ? (
        <div className="flex flex-col items-center text-center py-4 space-y-6">
          <div className="h-14 w-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <Link
            href="/login"
            className="w-full inline-flex items-center justify-center rounded-full bg-[#11241F] text-[#F7F4ED] px-6 py-3.5 text-sm font-semibold hover:bg-[#1a352e] hover:text-[#D9B971] transition-colors"
            data-testid="link-reset-sent-login"
          >
            {t.auth.backToLogin}
          </Link>
        </div>
      ) : (
        <>
          {error && (
            <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-800">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="forgot-email" className="block text-sm font-medium text-[#11241F] mb-1.5">
                {t.auth.emailLabel}
              </label>
              <input
                id="forgot-email"
                type="email"
                required
                autoComplete="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t.auth.emailPlaceholder}
                className="w-full rounded-xl border border-[#11241F]/20 bg-white px-4 py-3 text-sm text-[#222222] placeholder:text-[#222222]/40 focus:border-[#D9B971] focus:outline-none focus:ring-2 focus:ring-[#D9B971]/30"
                data-testid="input-forgot-email"
              />
            </div>

            <button
              type="submit"
              disabled={submitting || !isConfigured}
              className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#11241F] text-[#F7F4ED] px-6 py-3.5 text-sm font-semibold hover:bg-[#1a352e] hover:text-[#D9B971] disabled:opacity-60 transition-colors"
              data-testid="button-forgot-submit"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              {submitting ? t.auth.sendingReset : t.auth.sendResetButton}
            </button>
          </form>

          <p className="mt-7 text-center text-sm text-[#222222]/75">
            <Link
              href="/login"
              className="font-semibold text-[#11241F] hover:text-[#8C6A24] underline underline-offset-4 transition-colors"
              data-testid="link-forgot-back-login"
            >
              {t.auth.backToLogin}
            </Link>
          </p>
        </>
      )}
    </AuthShell>
  );
}
