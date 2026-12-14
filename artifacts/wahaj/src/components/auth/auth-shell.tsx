import type { ReactNode } from "react";
import { Link } from "wouter";
import { ArrowLeft, Languages } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Logo } from "@/components/home/shared";

interface AuthShellProps {
  title: string;
  subtitle: string;
  children: ReactNode;
}

export function AuthShell({ title, subtitle, children }: AuthShellProps) {
  const { t, toggle } = useI18n();

  return (
    <div className="min-h-[100dvh] bg-[#11241F] text-[#F7F4ED] relative overflow-hidden flex flex-col">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-40 end-[-10%] h-[520px] w-[520px] rounded-full bg-[radial-gradient(circle,rgba(217,185,113,0.14),transparent_65%)]" />
        <div className="absolute bottom-0 start-[-15%] h-[420px] w-[420px] rounded-full bg-[radial-gradient(circle,rgba(1,33,18,0.85),transparent_70%)]" />
      </div>

      <header className="relative z-10 mx-auto w-full max-w-6xl px-5 md:px-10 h-20 flex items-center justify-between">
        <Link href="/" className="inline-flex items-center" data-testid="link-auth-home">
          <Logo className="h-12" />
        </Link>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={toggle}
            className="flex items-center gap-2 text-sm font-medium text-[#F7F4ED]/90 hover:text-[#D9B971] px-3 py-2 transition-colors"
            data-testid="button-auth-lang"
          >
            <Languages className="h-4 w-4" strokeWidth={1.75} />
            {t.nav.switchTo}
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F7F4ED]/85 hover:text-[#D9B971] transition-colors"
            data-testid="link-back-home"
          >
            <ArrowLeft className="h-4 w-4 rtl:rotate-180" />
            <span className="hidden sm:inline">{t.auth.backHome}</span>
          </Link>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-5 py-10 md:py-16">
        <div className="w-full max-w-md rounded-2xl bg-[#FCFBF7] text-[#222222] border border-[#D9B971]/25 border-t-2 border-t-[#D9B971] p-7 sm:p-9 shadow-[0_28px_70px_-24px_rgba(0,0,0,0.6)]">
          <div className="mb-7">
            <h1 className="font-display text-3xl text-[#11241F] leading-snug">{title}</h1>
            <p className="mt-2 text-sm text-[#222222]/75 leading-relaxed">{subtitle}</p>
          </div>
          {children}
        </div>
      </main>

      <footer className="relative z-10 py-6 text-center text-xs text-[#F7F4ED]/65 px-5">
        {t.footer.rights}
      </footer>
    </div>
  );
}
