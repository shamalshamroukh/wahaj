import { motion } from "framer-motion";
import type { ReactNode } from "react";

export const LOGO = import.meta.env.BASE_URL + "images/wahaj-logo-transparent.png";
export const HERO_GOLD_VISUAL = import.meta.env.BASE_URL + "images/hero-gold-bars.png";

export function Logo({ className = "h-12" }: { className?: string }) {
  return (
    <img
      src={LOGO}
      alt="WAHAJ وهج"
      className={`${className} w-auto object-contain select-none`}
      data-testid="img-logo"
    />
  );
}

export function HeroLogo() {
  const maskStyle = {
    maskImage: `url(${LOGO})`,
    WebkitMaskImage: `url(${LOGO})`,
    maskSize: "100% 100%",
    WebkitMaskSize: "100% 100%",
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
    maskPosition: "center",
    WebkitMaskPosition: "center",
  } as const;

  return (
    <div
      className="relative inline-block w-[210px] sm:w-[255px] md:w-[300px] lg:w-[310px] select-none"
      data-testid="hero-logo-animated"
    >
      <img
        src={LOGO}
        alt="WAHAJ وهج"
        className="block w-full h-auto object-contain"
      />
      {/* Metallic gold shimmer masked strictly to the logo lettering */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={maskStyle}
        aria-hidden
      >
        <div className="hero-logo-shimmer-band absolute inset-y-0 left-0 w-[44%]" />
      </div>
      {/* Subtle twinkling glow aligned to the existing logo sparkle */}
      <span
        className="hero-sparkle-twinkle pointer-events-none absolute block h-8 w-8 mix-blend-screen"
        style={{ left: "85.31%", top: "19.60%" }}
        aria-hidden
      >
        <span className="absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(255,250,225,0.95)_0%,rgba(217,185,113,0.45)_38%,transparent_72%)]" />
      </span>
    </div>
  );
}

export function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 1, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.5, delay: Math.min(delay, 0.2), ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function Eyebrow({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return (
    <div className={`flex items-center gap-3 text-sm font-medium tracking-[0.14em] uppercase ${dark ? "text-[#D9B971]" : "text-[#11241F]/80"}`}>
      <span className="h-px w-8 bg-[#D9B971]" />
      {children}
    </div>
  );
}

export function Sparkle({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden>
      <path d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0z" />
    </svg>
  );
}
