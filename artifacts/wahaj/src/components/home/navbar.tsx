import { useEffect, useState } from "react";
import { Menu, X, Languages, LogOut, LayoutDashboard } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { Link, useLocation } from "wouter";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth";
import { Logo } from "./shared";

export function Navbar({ onAuth }: { onAuth: (m: "login" | "register") => void }) {
  const { t, toggle } = useI18n();
  const { user, signOut } = useAuth();
  const [, setLocation] = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const f = () => setScrolled(window.scrollY > 20);
    f();
    window.addEventListener("scroll", f);
    return () => window.removeEventListener("scroll", f);
  }, []);

  const links = [
    ["#prices", t.nav.prices],
    ["#services", t.nav.services],
    ["#principles", t.nav.principles],
  ] as const;

  async function handleLogout() {
    setOpen(false);
    await signOut();
    setLocation("/");
  }

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${scrolled ? "bg-[#11241F]/90 backdrop-blur-md border-b border-[#D9B971]/10" : "bg-transparent"}`}>
      <nav className="mx-auto max-w-7xl flex items-center justify-between px-5 md:px-10 h-20">
        <a href="#top" className="inline-flex items-center" data-testid="link-home">
          <Logo className="h-12 md:h-13" />
        </a>
        <div className="hidden md:flex items-center gap-9 text-sm font-medium text-[#F7F4ED]/88">
          {links.map(([h, l]) => (
            <a key={h} href={h} className="hover:text-[#D9B971] transition-colors" data-testid={`link-nav-${h.slice(1)}`}>
              {l}
            </a>
          ))}
        </div>
        <div className="hidden md:flex items-center gap-3">
          <button
            onClick={toggle}
            className="flex items-center gap-2 text-sm font-medium text-[#F7F4ED]/90 hover:text-[#D9B971] px-3 py-2 transition-colors"
            data-testid="button-lang"
          >
            <Languages className="h-4 w-4" strokeWidth={1.75} />
            {t.nav.switchTo}
          </button>

          {user ? (
            <>
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 text-sm font-semibold text-[#11241F] bg-[#D9B971] px-5 py-2 rounded-full hover:bg-[#e6ca88] transition-colors"
                data-testid="link-nav-dashboard"
              >
                <LayoutDashboard className="h-4 w-4" />
                {t.nav.dashboard}
              </Link>
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-[#F7F4ED] px-4 py-2 rounded-full border border-[#F7F4ED]/30 hover:border-[#D9B971] transition-colors"
                data-testid="button-nav-logout"
              >
                <LogOut className="h-4 w-4" />
                {t.nav.logout}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => onAuth("login")}
                className="text-sm font-medium text-[#F7F4ED] px-4 py-2 rounded-full border border-[#F7F4ED]/30 hover:border-[#D9B971] transition-colors"
                data-testid="button-login"
              >
                {t.nav.login}
              </button>
              <button
                onClick={() => onAuth("register")}
                className="text-sm font-semibold text-[#11241F] bg-[#D9B971] px-5 py-2 rounded-full hover:bg-[#e6ca88] transition-colors"
                data-testid="button-register"
              >
                {t.nav.register}
              </button>
            </>
          )}
        </div>
        <button className="md:hidden text-[#F7F4ED] p-2" onClick={() => setOpen(true)} aria-label={t.nav.menu} data-testid="button-menu">
          <Menu className="h-6 w-6" />
        </button>
      </nav>
      <AnimatePresence>
        {open && (
          <motion.div className="fixed inset-0 z-50 md:hidden bg-[#11241F] flex flex-col px-6 pt-5 pb-10" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex items-center justify-between">
              <Logo className="h-11" />
              <button onClick={() => setOpen(false)} className="text-[#F7F4ED] p-2" data-testid="button-menu-close">
                <X className="h-6 w-6" />
              </button>
            </div>
            <div className="flex flex-col gap-6 mt-16">
              {links.map(([h, l], i) => (
                <motion.a
                  key={h}
                  href={h}
                  onClick={() => setOpen(false)}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.08 * i + 0.1 }}
                  className="font-display text-4xl text-[#F7F4ED]"
                >
                  {l}
                </motion.a>
              ))}
            </div>
            <div className="mt-auto flex flex-col gap-3">
              <button onClick={toggle} className="flex items-center justify-center gap-2 text-[#D9B971] py-3" data-testid="button-lang-mobile">
                <Languages className="h-4 w-4" />
                {t.nav.switchTo}
              </button>
              {user ? (
                <>
                  <Link
                    href="/dashboard"
                    onClick={() => setOpen(false)}
                    className="rounded-full bg-[#D9B971] text-[#11241F] py-3 text-center font-semibold"
                    data-testid="link-dashboard-mobile"
                  >
                    {t.nav.dashboard}
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="rounded-full border border-[#F7F4ED]/25 text-[#F7F4ED] py-3"
                    data-testid="button-logout-mobile"
                  >
                    {t.nav.logout}
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => {
                      setOpen(false);
                      onAuth("login");
                    }}
                    className="rounded-full border border-[#F7F4ED]/25 text-[#F7F4ED] py-3"
                    data-testid="button-login-mobile"
                  >
                    {t.nav.login}
                  </button>
                  <button
                    onClick={() => {
                      setOpen(false);
                      onAuth("register");
                    }}
                    className="rounded-full bg-[#D9B971] text-[#11241F] py-3 font-semibold"
                    data-testid="button-register-mobile"
                  >
                    {t.nav.register}
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
