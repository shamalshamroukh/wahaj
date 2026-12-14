import { Link } from "wouter";
import { useI18n } from "@/lib/i18n";
import { AuthShell } from "@/components/auth/auth-shell";

export default function NotFound() {
  const { lang, t } = useI18n();
  const title = lang === "ar" ? "الصفحة غير موجودة" : "Page not found";
  const subtitle =
    lang === "ar"
      ? "تعذر العثور على الصفحة المطلوبة. يمكنك العودة إلى الصفحة الرئيسية لوهج."
      : "The requested page could not be found. Return to the WAHAJ homepage.";

  return (
    <AuthShell title={title} subtitle={subtitle}>
      <div className="space-y-4 text-center">
        <p className="font-display text-5xl text-[#8C6A24]" dir="ltr">
          404
        </p>
        <Link
          href="/"
          className="w-full inline-flex items-center justify-center rounded-full bg-[#11241F] text-[#F7F4ED] px-6 py-3.5 text-sm font-semibold hover:bg-[#1a352e] hover:text-[#D9B971] transition-colors"
          data-testid="link-not-found-home"
        >
          {t.auth.backHome}
        </Link>
      </div>
    </AuthShell>
  );
}
