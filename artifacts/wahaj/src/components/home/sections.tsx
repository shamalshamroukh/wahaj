import { motion } from "framer-motion";
import { ArrowUpRight, Scale, PiggyBank, Gem, Info, FlaskConical, TrendingUp, TrendingDown } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { DEMO_PRICES } from "@/lib/demo-prices";
import { Eyebrow, HeroLogo, Logo, Reveal, Sparkle, HERO_GOLD_VISUAL } from "./shared";

type AuthFn = (m: "login" | "register") => void;

export function Hero({ onAuth }: { onAuth: AuthFn }) {
  const { t, lang } = useI18n();
  return (
    <section id="top" className="relative min-h-[100dvh] bg-[#11241F] text-[#F7F4ED] overflow-hidden flex items-center">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-40 end-[-10%] h-[600px] w-[600px] rounded-full bg-[radial-gradient(circle,rgba(217,185,113,0.16),transparent_65%)]" />
        <div className="absolute bottom-0 start-[-15%] h-[500px] w-[500px] rounded-full bg-[radial-gradient(circle,rgba(1,33,18,0.85),transparent_70%)]" />
        <div className="absolute inset-0 opacity-[0.05] bg-[linear-gradient(to_right,#D9B971_1px,transparent_1px)] bg-[size:120px_100%]" />
      </div>

      <div key={lang} className="relative mx-auto max-w-7xl w-full px-5 md:px-10 pt-28 pb-20 grid lg:grid-cols-12 gap-12 lg:gap-10 items-center">
        <div className="lg:col-span-7 min-w-0">
          <motion.div
            initial={{ opacity: 1, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="mb-6"
          >
            <HeroLogo />
          </motion.div>

          <motion.div initial={{ opacity: 1, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <Eyebrow dark>{t.hero.eyebrow}</Eyebrow>
          </motion.div>

          <motion.h1
            initial={{ opacity: 1, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className={`font-display mt-7 text-[#F7F4ED] ${
              lang === "ar"
                ? "text-[2.15rem] sm:text-5xl md:text-[3.1rem] lg:text-[3.35rem] xl:text-[3.95rem] leading-[1.2] lg:whitespace-nowrap"
                : "text-5xl sm:text-6xl lg:text-[4.2rem] xl:text-[4.75rem] leading-[1.02] tracking-tight"
            }`}
            data-testid="text-slogan"
          >
            {lang === "en" ? (
              <>
                Value Beyond <em className="text-[#D9B971] not-italic font-semibold">the Shine</em>
              </>
            ) : (
              <>
                قيمة تتجاوز <span className="text-[#D9B971]">البريق</span>
              </>
            )}
          </motion.h1>

          <motion.p
            initial={{ opacity: 1, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.08 }}
            className="mt-7 max-w-xl text-base md:text-[1.125rem] leading-[1.85] text-[#F7F4ED]/85"
          >
            {t.hero.body}
          </motion.p>

          <motion.div
            initial={{ opacity: 1, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12, duration: 0.45 }}
            className="mt-10 flex flex-wrap gap-4"
          >
            <button
              onClick={() => onAuth("register")}
              className="group flex items-center gap-2 rounded-full bg-[#D9B971] text-[#11241F] px-7 py-3.5 text-sm md:text-base font-semibold hover:bg-[#e6ca88] transition-colors"
              data-testid="button-hero-start"
            >
              {t.hero.primary}
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 rtl:-scale-x-100" />
            </button>
            <a
              href="#services"
              className="rounded-full border border-[#F7F4ED]/30 px-7 py-3.5 text-sm md:text-base font-medium text-[#F7F4ED] hover:border-[#D9B971] hover:text-[#D9B971] transition-colors"
              data-testid="link-hero-services"
            >
              {t.hero.secondary}
            </a>
          </motion.div>

          <motion.dl
            initial={{ opacity: 1, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.16, duration: 0.45 }}
            className="mt-14 grid grid-cols-3 gap-4 max-w-lg border-t border-[#D9B971]/20 pt-6"
          >
            {t.hero.stats.map(([n, l]) => (
              <div key={l}>
                <dt className="font-display text-3xl md:text-4xl text-[#D9B971]">{n}</dt>
                <dd className="text-xs sm:text-sm text-[#F7F4ED]/80 mt-1.5 leading-snug">{l}</dd>
              </div>
            ))}
          </motion.dl>
        </div>

        <motion.div
          className="lg:col-span-5 relative"
          initial={{ opacity: 1, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        >
          <div className="relative aspect-[4/5] max-w-md mx-auto lg:max-w-none rounded-[2rem] bg-[#0B1915] border border-[#D9B971]/25 overflow-hidden shadow-[0_32px_70px_-24px_rgba(0,0,0,0.65)]">
            <img
              src={HERO_GOLD_VISUAL}
              alt={lang === "ar" ? "سبائك ذهب خالص عيار ٢٤" : "Fine 24K gold bullion bars"}
              className="h-full w-full object-cover object-center scale-[1.03]"
              data-testid="img-hero-gold"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#11241F] via-[#11241F]/20 to-[#11241F]/55 pointer-events-none" />
            <div className="absolute inset-4 rounded-[1.5rem] border border-[#D9B971]/15 pointer-events-none" />

            {/* Top subtle bullion purity & market marker */}
            <div className="absolute top-7 inset-x-7 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#11241F]/80 backdrop-blur-md border border-[#D9B971]/30 px-3.5 py-1.5 text-xs font-medium tracking-wider text-[#D9B971]">
                <Sparkle className="h-2.5 w-2.5" />
                {lang === "ar" ? "ذهب خالص 999.9 · 24K" : "FINE GOLD 999.9 · 24K"}
              </span>
              <span className="rounded-full bg-[#11241F]/75 backdrop-blur-md border border-[#F7F4ED]/15 px-3 py-1.5 text-xs font-medium text-[#F7F4ED]/85" dir="ltr">
                KWD / g
              </span>
            </div>

            {/* Bottom subtle financial telemetry overlay */}
            <div className="absolute bottom-7 inset-x-7 rounded-2xl bg-[#11241F]/82 backdrop-blur-md border border-[#D9B971]/25 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-[#D9B971]">
                    {lang === "ar" ? "مؤشر الشفافية المالية للذهب" : "Gold Value Transparency"}
                  </div>
                  <div className="text-xs text-[#F7F4ED]/75 mt-0.5">
                    {lang === "ar" ? "تقييم • ادخار • ثروة بالدينار الكويتي" : "Evaluate • Save • Track in KWD"}
                  </div>
                </div>
                <svg viewBox="0 0 88 28" className="h-7 w-22 shrink-0 text-[#D9B971]" fill="none" aria-hidden>
                  <path
                    d="M2 22 C14 21, 18 15, 28 16 C38 17, 44 10, 56 11 C68 12, 74 6, 86 4"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                  <circle cx="86" cy="4" r="2.5" fill="currentColor" />
                </svg>
              </div>
              <div className="mt-3 pt-2.5 border-t border-[#F7F4ED]/10 flex items-center justify-between text-xs text-[#F7F4ED]/75" dir="ltr">
                <span className="tracking-[0.2em] uppercase text-[#D9B971]/90">24K · 22K · 21K · 18K</span>
                <span>KUWAIT</span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export function Prices() {
  const { t, lang } = useI18n();
  return (
    <section id="prices" className="bg-[#F7F4ED] py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
          <Reveal>
            <Eyebrow>{t.prices.eyebrow}</Eyebrow>
            <h2 className="font-display text-4xl md:text-5xl lg:text-6xl text-[#11241F] mt-4 leading-tight">{t.prices.title}</h2>
          </Reveal>
          <Reveal delay={0.1} className="flex flex-col items-start md:items-end gap-2.5">
            <span
              className="inline-flex items-center gap-2 rounded-full border border-[#B8964A] bg-[#D9B971]/25 text-[#11241F] px-4 py-1.5 text-xs sm:text-sm font-semibold tracking-wide"
              data-testid="badge-demo-data"
            >
              <FlaskConical className="h-4 w-4 text-[#8C6A24]" />
              {t.prices.badge}
            </span>
            <span className="text-sm text-[#222222]/80 font-medium" data-testid="text-price-source">
              {t.prices.source}
            </span>
          </Reveal>
        </div>

        <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {DEMO_PRICES.map((p, i) => (
            <Reveal key={p.karat} delay={i * 0.06}>
              <article
                className="group relative h-full rounded-2xl bg-[#FCFBF7] border border-[#11241F]/12 border-t-2 border-t-[#D9B971] p-6 md:p-7 flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:bg-[#11241F] hover:border-[#D9B971]/60 hover:shadow-[0_20px_45px_-20px_rgba(17,36,31,0.45)]"
                data-testid={`card-price-${p.karat}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="inline-flex items-baseline gap-1.5">
                      <span className="font-display text-4xl md:text-5xl font-bold text-[#11241F] group-hover:text-[#D9B971] transition-colors">
                        {p.karat}
                      </span>
                      <span className="text-base font-semibold text-[#8C6A24] group-hover:text-[#D9B971]/90 transition-colors">
                        {lang === "ar" ? `${t.prices.karat}` : "K"}
                      </span>
                    </div>
                    <div className="text-sm text-[#222222]/75 group-hover:text-[#F7F4ED]/80 mt-1.5 font-medium">
                      {t.prices.purity} <span dir="ltr" className="tabular-nums">{p.purity}</span>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-[#B8964A]/60 bg-[#D9B971]/15 group-hover:bg-[#D9B971]/20 group-hover:border-[#D9B971]/50 text-[#6F5219] group-hover:text-[#D9B971] px-2.5 py-1 text-xs font-semibold">
                    {t.prices.badge}
                  </span>
                </div>

                <div className="mt-8 pt-6 border-t border-[#11241F]/10 group-hover:border-[#D9B971]/20 transition-colors">
                  <div className="flex items-baseline gap-2.5">
                    <span
                      className="text-3xl md:text-[2.15rem] font-bold tracking-tight tabular-nums text-[#11241F] group-hover:text-[#F7F4ED] transition-colors"
                      dir="ltr"
                      data-testid={`text-price-${p.karat}`}
                    >
                      {p.price.toFixed(3)}
                    </span>
                    <span className="text-base font-semibold text-[#8C6A24] group-hover:text-[#D9B971] transition-colors">
                      {t.prices.currency}
                    </span>
                  </div>

                  <div className="flex items-center justify-between mt-3 text-sm">
                    <span className="text-[#222222]/75 group-hover:text-[#F7F4ED]/75 font-medium">
                      {t.prices.perGram}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-semibold tabular-nums ${
                        p.change >= 0
                          ? "text-[#1F5E45] group-hover:text-[#8FD1B3]"
                          : "text-[#9A3D31] group-hover:text-[#F0A69B]"
                      }`}
                      dir="ltr"
                    >
                      {p.change >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                      {p.change > 0 ? "+" : ""}
                      {p.change}%
                    </span>
                  </div>
                </div>
              </article>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.15}>
          <div
            className="mt-8 flex items-start gap-3.5 rounded-xl bg-[#11241F]/[0.05] border border-[#11241F]/15 p-5 text-sm md:text-base text-[#222222]/85 leading-relaxed"
            data-testid="text-price-disclaimer"
          >
            <Info className="h-5 w-5 shrink-0 text-[#8C6A24] mt-0.5" strokeWidth={1.75} />
            <p>{t.prices.disclaimer}</p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

const ICONS = [Scale, PiggyBank, Gem];

export function Services() {
  const { t } = useI18n();
  return (
    <section id="services" className="bg-[#EFEADD] py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <Reveal>
          <Eyebrow>{t.services.eyebrow}</Eyebrow>
          <h2 className="font-display text-4xl md:text-5xl lg:text-6xl text-[#11241F] mt-4 max-w-3xl leading-tight">{t.services.title}</h2>
        </Reveal>
        <div className="mt-14 grid md:grid-cols-12 gap-5">
          {t.services.items.map((s, i) => {
            const Icon = ICONS[i];
            const feature = i === 0;
            return (
              <Reveal key={s.name} delay={i * 0.08} className={feature ? "md:col-span-12 lg:col-span-6 lg:row-span-2" : "md:col-span-6 lg:col-span-6"}>
                <article
                  className={`group relative h-full rounded-3xl p-8 md:p-10 transition-transform duration-300 hover:-translate-y-1 ${
                    feature
                      ? "bg-[#11241F] text-[#F7F4ED] border border-[#D9B971]/20"
                      : "bg-[#FCFBF7] text-[#222222] border border-[#11241F]/12"
                  }`}
                  data-testid={`card-service-${i}`}
                >
                  <div className="flex items-start justify-between">
                    <div
                      className={`h-12 w-12 rounded-full flex items-center justify-center ${
                        feature ? "bg-[#D9B971]/15 text-[#D9B971]" : "bg-[#11241F] text-[#D9B971]"
                      }`}
                    >
                      <Icon className="h-5 w-5" strokeWidth={1.6} />
                    </div>
                    <span
                      className={`text-xs font-medium tracking-wide rounded-full px-3.5 py-1 border ${
                        feature ? "border-[#D9B971]/40 text-[#D9B971]" : "border-[#11241F]/20 text-[#11241F]/80"
                      }`}
                    >
                      {t.services.soon}
                    </span>
                  </div>
                  <div className={`mt-9 text-sm font-medium ${feature ? "text-[#D9B971]" : "text-[#8C6A24]"}`}>
                    0{i + 1} · {s.en}
                  </div>
                  <h3 className={`font-display mt-2 ${feature ? "text-4xl md:text-5xl" : "text-3xl md:text-4xl"} ${feature ? "text-[#F7F4ED]" : "text-[#11241F]"}`}>
                    {s.name}
                  </h3>
                  <p className={`mt-4 text-base leading-relaxed max-w-md ${feature ? "text-[#F7F4ED]/85" : "text-[#222222]/80"}`}>
                    {s.desc}
                  </p>
                  <ul className={`mt-8 space-y-3 text-sm md:text-base ${feature ? "lg:mt-20" : ""}`}>
                    {s.points.map((p) => (
                      <li key={p} className={`flex items-center gap-3 pt-3 border-t ${feature ? "border-[#F7F4ED]/15 text-[#F7F4ED]/90" : "border-[#11241F]/10 text-[#222222]/85"}`}>
                        <Sparkle className="h-2.5 w-2.5 shrink-0 text-[#D9B971]" />
                        {p}
                      </li>
                    ))}
                  </ul>
                </article>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function Principles() {
  const { t } = useI18n();
  return (
    <section id="principles" className="bg-[#F7F4ED] py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <Reveal>
          <Eyebrow>{t.principles.eyebrow}</Eyebrow>
        </Reveal>
        <Reveal delay={0.08}>
          <blockquote className="font-display text-4xl md:text-6xl text-[#11241F] mt-6 max-w-5xl leading-[1.2]">
            {t.principles.quote}
          </blockquote>
        </Reveal>
        <div className="gold-rule mt-14" />
        <div className="grid md:grid-cols-3 gap-10 mt-12">
          {t.principles.items.map(([h, b], i) => (
            <Reveal key={h} delay={i * 0.08}>
              <div className="font-display text-base font-semibold text-[#8C6A24]">0{i + 1}</div>
              <h4 className="text-xl text-[#11241F] font-semibold mt-2.5">{h}</h4>
              <p className="text-base text-[#222222]/80 mt-2 leading-relaxed">{b}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

export function CTA({ onAuth }: { onAuth: AuthFn }) {
  const { t } = useI18n();
  return (
    <section className="bg-[#F7F4ED] pb-24 px-5 md:px-10">
      <Reveal className="mx-auto max-w-7xl">
        <div className="relative overflow-hidden rounded-[2rem] bg-[#11241F] border border-[#D9B971]/20 px-8 py-14 md:px-16 md:py-18 flex flex-col md:flex-row md:items-center justify-between gap-8 shimmer">
          <div>
            <h3 className="font-display text-3xl md:text-5xl text-[#F7F4ED] leading-tight">{t.cta.title}</h3>
            <p className="text-base text-[#F7F4ED]/80 mt-3">{t.cta.body}</p>
          </div>
          <button
            onClick={() => onAuth("register")}
            className="relative self-start md:self-auto rounded-full bg-[#D9B971] text-[#11241F] px-8 py-4 text-sm md:text-base font-semibold hover:bg-[#e6ca88] transition-colors"
            data-testid="button-cta-register"
          >
            {t.cta.button}
          </button>
        </div>
      </Reveal>
    </section>
  );
}

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="bg-[#11241F] text-[#F7F4ED]/80 py-14 border-t border-[#D9B971]/15">
      <div className="mx-auto max-w-7xl px-5 md:px-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div className="flex items-center gap-5">
          <Logo className="h-14" />
          <div>
            <div className="font-display text-xl text-[#D9B971]">{t.hero.slogan}</div>
            <div className="text-sm text-[#F7F4ED]/75 mt-1">{t.footer.made}</div>
          </div>
        </div>
        <div className="text-sm md:text-end space-y-1.5">
          <div className="text-[#F7F4ED]/85" data-testid="text-copyright">{t.footer.rights}</div>
          <div className="text-[#D9B971]/90">{t.footer.demo}</div>
        </div>
      </div>
    </footer>
  );
}
