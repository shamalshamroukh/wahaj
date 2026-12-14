import { useState, type FormEvent } from "react";
import { Link } from "wouter";
import { AlertCircle, CheckCircle2, Loader2 } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { AuthShell } from "@/components/auth/auth-shell";

export default function ResetPasswordPage() {
  const { t } = useI18n();
  const { session, loading, isRecoverySession, updatePassword } = useAuth();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [updated, setUpdated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const canReset = Boolean(session || isRecoverySession);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError(t.auth.passwordTooShort);
      return;
    }
    if (password !== confirmPassword) {
      setError(t.auth.passwordsMismatch);
      return;
    }

    setSubmitting(true);
    const res = await updatePassword(password);
    setSubmitting(false);

    if (res.error) {
      setError(res.error);
      return;
    }

    setUpdated(true);
  }

  if (loading) {
    return (
      <AuthShell title={t.auth.resetTitle} subtitle={t.auth.resetSubtitle}>
        <div className="flex items-center justify-center py-8 text-[#11241F]">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      </AuthShell>
    );
  }

  if (updated) {
    return (
      <AuthShell title={t.auth.resetSuccessTitle} subtitle={t.auth.resetSuccessBody}>
        <div className="flex flex-col items-center text-center py-4 space-y-6">
          <div className="h-14 w-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <Link
            href="/dashboard"
            className="w-full inline-flex items-center justify-center rounded-full bg-[#11241F] text-[#F7F4ED] px-6 py-3.5 text-sm font-semibold hover:bg-[#1a352e] hover:text-[#D9B971] transition-colors"
            data-testid="link-reset-done-dashboard"
          >
            {t.auth.goToDashboard}
          </Link>
        </div>
      </AuthShell>
    );
  }

  if (!canReset) {
    return (
      <AuthShell title={t.auth.resetTitle} subtitle={t.auth.resetInvalidLink}>
        <div className="space-y-4">
          <Link
            href="/forgot-password"
            className="w-full inline-flex items-center justify-center rounded-full bg-[#11241F] text-[#F7F4ED] px-6 py-3.5 text-sm font-semibold hover:bg-[#1a352e] hover:text-[#D9B971] transition-colors"
            data-testid="link-request-new-reset"
          >
            {t.auth.requestNewReset}
          </Link>
          <div className="text-center">
            <Link
              href="/login"
              className="text-sm font-semibold text-[#11241F] hover:text-[#8C6A24] underline underline-offset-4"
            >
              {t.auth.backToLogin}
            </Link>
          </div>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t.auth.resetTitle} subtitle={t.auth.resetSubtitle}>
      {error && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl bg-red-50 border border-red-200 p-3.5 text-sm text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label htmlFor="reset-password" className="block text-sm font-medium text-[#11241F]">
              {t.auth.newPasswordLabel}
            </label>
            <span className="text-xs text-[#222222]/60">{t.auth.passwordHint}</span>
          </div>
          <input
            id="reset-password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            dir="ltr"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t.auth.passwordPlaceholder}
            className="w-full rounded-xl border border-[#11241F]/20 bg-white px-4 py-3 text-sm text-[#222222] placeholder:text-[#222222]/40 focus:border-[#D9B971] focus:outline-none focus:ring-2 focus:ring-[#D9B971]/30"
            data-testid="input-reset-password"
          />
        </div>

        <div>
          <label htmlFor="reset-confirm" className="block text-sm font-medium text-[#11241F] mb-1.5">
            {t.auth.confirmPasswordLabel}
          </label>
          <input
            id="reset-confirm"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            dir="ltr"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder={t.auth.passwordPlaceholder}
            className="w-full rounded-xl border border-[#11241F]/20 bg-white px-4 py-3 text-sm text-[#222222] placeholder:text-[#222222]/40 focus:border-[#D9B971] focus:outline-none focus:ring-2 focus:ring-[#D9B971]/30"
            data-testid="input-reset-confirm"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-[#11241F] text-[#F7F4ED] px-6 py-3.5 text-sm font-semibold hover:bg-[#1a352e] hover:text-[#D9B971] disabled:opacity-60 transition-colors"
          data-testid="button-reset-submit"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? t.auth.updatingPassword : t.auth.updatePasswordButton}
        </button>
      </form>
    </AuthShell>
  );
}
