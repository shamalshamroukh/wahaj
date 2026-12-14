import { motion } from "framer-motion";
import { ArrowUpRight, Scale, PiggyBank, Gem, Info, FlaskConical, TrendingUp, TrendingDown } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { DEMO_PRICES } from "@/lib/demo-prices";
import { Eyebrow, Logo, Reveal, Sparkle, LOGO } from "./shared";

type AuthFn = (m: "login" | "register") => void;

export function Hero({ onAuth }: { onAuth: AuthFn }) {
  const { t, lang } = useI18n();
  return (
    <section id="top" className="relative min-h-[100dvh] bg-[#11241F] text-[#F7F4ED] overflow-hidden flex items-center">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute -top-40 end-[-10%] h-[600px] w-[600px] rounded-full bg-[radial-gradient(circle,rgba(217,185,113,0.16),transparent_65%)]" />
        <div className="absolute bottom-0 start-[-15%] h-[500px] w-[500px] rounded-full bg-[radial-gradient(circle,rgba(1,33,18,0.9),transparent_70%)]" />
        <div className="absolute inset-0 opacity-[0.06] bg-[linear-gradient(to_right,#D9B971_1px,transparent_1px)] bg-[size:120px_100%]" />
      </div>
      <div key={lang} className="relative mx-auto max-w-7xl w-full px-5 md:px-10 pt-32 pb-20 grid md:grid-cols-12 gap-14 items-center">
        <div className="md:col-span-7">
          <motion.div initial={{ opacity: 1, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}>
            <Eyebrow dark>{t.hero.eyebrow}</Eyebrow>
          </motion.div>
          <motion.h1 initial={{ opacity: 1, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            className={`font-display mt-8 text-[#F7F4ED] ${lang === "ar" ? "text-5xl md:text-7xl leading-[1.25]" : "text-6xl md:text-8xl leading-[0.95] tracking-tight"}`} data-testid="text-slogan">
            {lang === "en" ? <>Value Beyond<br /><em className="text-[#D9B971]">the Shine</em></> : <>قيمة تتجاوز<br /><span className="text-[#D9B971] font-medium">البريق</span></>}
          </motion.h1>
          <motion.p initial={{ opacity: 1, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, delay: 0.08 }} className="mt-8 max-w-xl text-base md:text-lg leading-relaxed text-[#F7F4ED]/80">
            {t.hero.body}
          </motion.p>
          <motion.div initial={{ opacity: 1, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12, duration: 0.45 }} className="mt-10 flex flex-wrap gap-4">
            <button onClick={() => onAuth("register")} className="group flex items-center gap-2 rounded-full bg-[#D9B971] text-[#11241F] px-7 py-3.5 text-sm font-medium hover:bg-[#e6ca88] transition-colors" data-testid="button-hero-start">
              {t.hero.primary}<ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 rtl:-scale-x-100" />
            </button>
            <a href="#services" className="rounded-full border border-[#F7F4ED]/25 px-7 py-3.5 text-sm hover:border-[#D9B971]/60 transition-colors" data-testid="link-hero-services">{t.hero.secondary}</a>
          </motion.div>
          <motion.dl initial={{ opacity: 1, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.16, duration: 0.45 }} className="mt-16 grid grid-cols-3 max-w-lg border-t border-[#F7F4ED]/15 pt-6">
            {t.hero.stats.map(([n, l]) => (
              <div key={l}>
                <dt className="font-display text-3xl text-[#D9B971]">{n}</dt>
                <dd className="text-xs text-[#F7F4ED]/65 mt-1">{l}</dd>
              </div>
            ))}
          </motion.dl>
        </div>
        <motion.div className="md:col-span-5 relative" initial={{ opacity: 1, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
          <div className="relative aspect-[4/5] rounded-[2rem] bg-[#012112] border border-[#D9B971]/20 overflow-hidden shimmer flex items-center justify-center">
            <div className="absolute inset-5 rounded-[1.5rem] border border-[#D9B971]/10" />
            <img src={LOGO} alt="WAHAJ" className="w-[82%] object-contain" />
            <Sparkle className="absolute top-10 start-10 h-3 w-3 text-[#D9B971] twinkle" />
            <Sparkle className="absolute bottom-14 end-12 h-4 w-4 text-[#D9B971] twinkle [animation-delay:1.6s]" />
            <div className="absolute bottom-6 inset-x-6 flex justify-between text-[10px] tracking-[0.3em] uppercase text-[#D9B971]/60">
              <span>KWD</span><span>24 · 22 · 21 · 18</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

export function Prices() {
  const { t } = useI18n();
  return (
    <section id="prices" className="bg-[#F7F4ED] py-24 md:py-32">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
          <Reveal>
            <Eyebrow>{t.prices.eyebrow}</Eyebrow>
            <h2 className="font-display text-4xl md:text-6xl text-[#11241F] mt-5">{t.prices.title}</h2>
          </Reveal>
          <Reveal delay={0.1} className="flex flex-col items-start md:items-end gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#B8964A] bg-[#D9B971]/20 text-[#11241F] px-4 py-1.5 text-xs font-semibold tracking-wider uppercase" data-testid="badge-demo-data">
              <FlaskConical className="h-3.5 w-3.5" />{t.prices.badge}
            </span>
            <span className="text-xs text-[#222]/60" data-testid="text-price-source">{t.prices.source}</span>
          </Reveal>
        </div>
        <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 border-t border-s border-[#11241F]/12">
          {DEMO_PRICES.map((p, i) => (
            <Reveal key={p.karat} delay={i * 0.08} className="border-b border-e border-[#11241F]/12">
              <div className="group relative p-6 md:p-8 h-full hover:bg-[#11241F] transition-colors duration-500" data-testid={`card-price-${p.karat}`}>
                <div className="absolute top-4 end-4 text-[9px] tracking-widest uppercase text-[#B8964A] border border-[#B8964A]/40 rounded px-1.5 py-0.5">{t.prices.badge}</div>
                <div className="font-display text-5xl md:text-6xl text-[#11241F] group-hover:text-[#D9B971] transition-colors">{p.karat}<span className="text-lg ms-1">K</span></div>
                <div className="text-xs text-[#222]/50 group-hover:text-[#F7F4ED]/50 mt-1">{t.prices.purity} {p.purity}</div>
                <div className="mt-10 flex items-baseline gap-2">
                  <span className="text-2xl md:text-3xl font-medium tabular-nums text-[#222] group-hover:text-[#F7F4ED] transition-colors" dir="ltr" data-testid={`text-price-${p.karat}`}>{p.price.toFixed(3)}</span>
                  <span className="text-sm text-[#222]/60 group-hover:text-[#D9B971]">{t.prices.currency}</span>
                </div>
                <div className="flex items-center justify-between mt-2 text-xs">
                  <span className="text-[#222]/50 group-hover:text-[#F7F4ED]/50">{t.prices.perGram}</span>
                  <span className={`flex items-center gap-1 tabular-nums ${p.change >= 0 ? "text-[#2f6b52] group-hover:text-[#8fc7ac]" : "text-[#9a4a3c] group-hover:text-[#e0a094]"}`} dir="ltr">
                    {p.change >= 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}{p.change > 0 ? "+" : ""}{p.change}%
                  </span>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
        <Reveal delay={0.2}>
          <div className="mt-8 flex gap-3 rounded-xl bg-[#11241F]/[0.04] border border-[#11241F]/10 p-5 text-sm text-[#222]/75 leading-relaxed" data-testid="text-price-disclaimer">
            <Info className="h-5 w-5 shrink-0 text-[#B8964A]" strokeWidth={1.5} />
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
          <h2 className="font-display text-4xl md:text-6xl text-[#11241F] mt-5 max-w-3xl">{t.services.title}</h2>
        </Reveal>
        <div className="mt-16 grid md:grid-cols-12 gap-5">
          {t.services.items.map((s, i) => {
            const Icon = ICONS[i];
            const feature = i === 0;
            return (
              <Reveal key={s.name} delay={i * 0.1} className={feature ? "md:col-span-12 lg:col-span-6 lg:row-span-2" : "md:col-span-6 lg:col-span-6"}>
                <article className={`group relative h-full rounded-3xl p-8 md:p-10 transition-transform duration-500 hover:-translate-y-1 ${feature ? "bg-[#11241F] text-[#F7F4ED]" : "bg-[#F7F4ED] text-[#222] border border-[#11241F]/10"}`} data-testid={`card-service-${i}`}>
                  <div className="flex items-start justify-between">
                    <div className={`h-12 w-12 rounded-full flex items-center justify-center ${feature ? "bg-[#D9B971]/15 text-[#D9B971]" : "bg-[#11241F] text-[#D9B971]"}`}>
                      <Icon className="h-5 w-5" strokeWidth={1.5} />
                    </div>
                    <span className={`text-[10px] tracking-widest uppercase rounded-full px-3 py-1 border ${feature ? "border-[#D9B971]/30 text-[#D9B971]" : "border-[#11241F]/15 text-[#11241F]/60"}`}>{t.services.soon}</span>
                  </div>
                  <div className={`mt-10 text-xs ${feature ? "text-[#D9B971]/70" : "text-[#B8964A]"}`}>0{i + 1} · {s.en}</div>
                  <h3 className={`font-display mt-2 ${feature ? "text-5xl md:text-6xl" : "text-3xl md:text-4xl"} ${feature ? "text-[#F7F4ED]" : "text-[#11241F]"}`}>{s.name}</h3>
                  <p className={`mt-5 leading-relaxed max-w-md ${feature ? "text-[#F7F4ED]/70" : "text-[#222]/70"}`}>{s.desc}</p>
                  <ul className={`mt-8 space-y-3 text-sm ${feature ? "lg:mt-24" : ""}`}>
                    {s.points.map((p) => (
                      <li key={p} className={`flex items-center gap-3 pt-3 border-t ${feature ? "border-[#F7F4ED]/10" : "border-[#11241F]/8"}`}>
                        <Sparkle className="h-2.5 w-2.5 text-[#D9B971]" />{p}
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
    <section id="principles" className="bg-[#F7F4ED] py-24 md:py-36">
      <div className="mx-auto max-w-7xl px-5 md:px-10">
        <Reveal><Eyebrow>{t.principles.eyebrow}</Eyebrow></Reveal>
        <Reveal delay={0.1}>
          <blockquote className="font-display text-4xl md:text-7xl text-[#11241F] mt-8 max-w-5xl leading-[1.15]">{t.principles.quote}</blockquote>
        </Reveal>
        <div className="gold-rule mt-16" />
        <div className="grid md:grid-cols-3 gap-10 mt-12">
          {t.principles.items.map(([h, b], i) => (
            <Reveal key={h} delay={i * 0.1}>
              <div className="font-display text-sm text-[#B8964A]">0{i + 1}</div>
              <h4 className="text-xl text-[#11241F] font-medium mt-3">{h}</h4>
              <p className="text-[#222]/65 mt-2 leading-relaxed">{b}</p>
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
        <div className="relative overflow-hidden rounded-[2rem] bg-[#11241F] px-8 py-16 md:px-16 md:py-20 flex flex-col md:flex-row md:items-center justify-between gap-8 shimmer">
          <div>
            <h3 className="font-display text-3xl md:text-5xl text-[#F7F4ED]">{t.cta.title}</h3>
            <p className="text-[#F7F4ED]/60 mt-3">{t.cta.body}</p>
          </div>
          <button onClick={() => onAuth("register")} className="relative self-start md:self-auto rounded-full bg-[#D9B971] text-[#11241F] px-8 py-4 text-sm font-medium hover:bg-[#e6ca88] transition-colors" data-testid="button-cta-register">{t.cta.button}</button>
        </div>
      </Reveal>
    </section>
  );
}

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="bg-[#11241F] text-[#F7F4ED]/60 py-14">
      <div className="mx-auto max-w-7xl px-5 md:px-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div className="flex items-center gap-5">
          <Logo className="h-14" />
          <div>
            <div className="font-display text-xl text-[#D9B971]">{t.hero.slogan}</div>
            <div className="text-xs mt-1">{t.footer.made}</div>
          </div>
        </div>
        <div className="text-xs md:text-end space-y-1">
          <div data-testid="text-copyright">{t.footer.rights}</div>
          <div className="text-[#D9B971]/60">{t.footer.demo}</div>
        </div>
      </div>
    </footer>
  );
}
