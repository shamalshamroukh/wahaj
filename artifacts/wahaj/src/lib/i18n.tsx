import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "ar" | "en";

export const dict = {
  ar: {
    nav: { prices: "الأسعار", services: "الخدمات", principles: "مبادئنا", login: "تسجيل الدخول", register: "إنشاء حساب", menu: "القائمة", switchTo: "English" },
    hero: {
      eyebrow: "منصة الذهب الشخصية في الكويت",
      slogan: "قيمة تتجاوز البريق",
      body: "وهج يمنحك الشفافية المالية في كل مرحلة من امتلاك الذهب: تقييم القيمة قبل الشراء، تخطيط أهداف الادخار، ومتابعة ثروتك الذهبية — بالدينار الكويتي.",
      primary: "ابدأ مع وهج",
      secondary: "استكشف الخدمات",
      stats: [["٣", "ركائز لثروتك الذهبية"], ["د.ك", "بالدينار الكويتي"], ["٤", "عيارات قيد المتابعة"]],
    },
    prices: {
      eyebrow: "معاينة أسعار الذهب",
      title: "سعر الغرام، بوضوح",
      badge: "بيانات تجريبية",
      source: "معاينة تجريبية — ربط الأسعار المباشرة قيد التنفيذ",
      perGram: "للغرام",
      karat: "عيار",
      purity: "النقاء",
      disclaimer: "الأرقام المعروضة توضيحية فقط وليست أسعار سوق حقيقية. لا تعتمد عليها في أي قرار شراء أو بيع. سيتم ربط مصدر أسعار مباشر في المرحلة القادمة.",
      currency: "د.ك",
    },
    services: {
      eyebrow: "ثلاث ركائز",
      title: "من التقييم إلى الادخار إلى الامتلاك",
      soon: "قريبًا",
      items: [
        { name: "ميزان الذهب", en: "Gold Balance", desc: "قيّم القيمة الخام للذهب، وفرق السعر، وقيمة إعادة البيع المتوقعة، ونقطة التعادل قبل أن تشتري أو تبيع.", points: ["القيمة الخام مقابل سعر المحل", "قيمة إعادة البيع المتوقعة", "نقطة التعادل"], cta: "استكشف ميزان الذهب" },
        { name: "حصّالتي الذهبية", en: "Gold Goals", desc: "ابنِ خطة ادخار شهرية مخصصة بناءً على دخلك والتزاماتك، تابع مساهماتك، وجرّب سيناريوهات الأسعار.", points: ["خطة شهرية حسب الدخل", "تتبع المساهمات", "محاكاة سيناريوهات السعر"], cta: "استكشف حصّالتي الذهبية" },
        { name: "ثروتي", en: "Gold Wealth", desc: "وثّق قطعك الذهبية بالصور والفواتير، وراقب قيمتها السوقية الحالية والربح أو الخسارة التقديرية.", points: ["توثيق بالصور والفواتير", "القيمة السوقية الحالية", "الربح والخسارة التقديرية"], cta: "استكشف ثروتي" },
      ],
    },
    principles: {
      eyebrow: "لماذا وهج",
      quote: "البريق يلفت النظر. القيمة تستحق الفهم.",
      items: [["الشفافية أولًا", "كل رقم معروض مع مصدره وحدوده."], ["مصمم للكويت", "الدينار الكويتي، والعيارات المتداولة محليًا."], ["قراراتك، بوعي", "أدوات تشرح قبل أن تقترح."]],
    },
    cta: { title: "ذهبك يستحق وضوحًا أكبر", body: "الحسابات الآمنة قادمة في المرحلة التالية.", button: "سجّل اهتمامك" },
    auth: {
      login: "تسجيل الدخول", register: "إنشاء حساب",
      title: "الوصول الآمن قادم قريبًا",
      body: "نعمل على بناء نظام حسابات آمن لحماية بيانات ذهبك. سيتوفر تسجيل الدخول وإنشاء الحسابات في المرحلة القادمة.",
      note: "المرحلة القادمة",
      close: "حسنًا",
    },
    footer: { rights: "© ٢٠٢٥ وهج. جميع الحقوق محفوظة.", made: "صُنع للكويت", demo: "أسعار الذهب المعروضة حاليًا بيانات تجريبية." },
  },
  en: {
    nav: { prices: "Prices", services: "Services", principles: "Principles", login: "Log in", register: "Register", menu: "Menu", switchTo: "العربية" },
    hero: {
      eyebrow: "Personal gold platform for Kuwait",
      slogan: "Value Beyond the Shine",
      body: "WAHAJ brings financial transparency to every stage of owning gold: evaluating value before you buy, planning savings goals, and tracking your gold wealth — in Kuwaiti Dinar.",
      primary: "Get started",
      secondary: "Explore services",
      stats: [["3", "Pillars of gold wealth"], ["KWD", "Kuwaiti Dinar native"], ["4", "Karats tracked"]],
    },
    prices: {
      eyebrow: "Gold price preview",
      title: "Price per gram, plainly",
      badge: "Demo Data",
      source: "Demo Preview — Live API Pending",
      perGram: "per gram",
      karat: "Karat",
      purity: "Purity",
      disclaimer: "Figures shown are illustrative only and are not real market prices. Do not rely on them for any buying or selling decision. A live pricing source will be connected in the next milestone.",
      currency: "KWD",
    },
    services: {
      eyebrow: "Three pillars",
      title: "From evaluation, to saving, to owning",
      soon: "Coming soon",
      items: [
        { name: "Gold Balance", en: "ميزان الذهب", desc: "Evaluate raw gold value, the price difference, estimated resale value, and your break-even point before buying or selling.", points: ["Raw value vs. shop price", "Estimated resale value", "Break-even point"], cta: "Explore Gold Balance" },
        { name: "Gold Goals", en: "حصّالتي الذهبية", desc: "Build a personal monthly gold savings plan based on your income and obligations, track contributions, and simulate price scenarios.", points: ["Income-aware monthly plan", "Contribution tracking", "Price scenario simulation"], cta: "Explore Gold Goals" },
        { name: "Gold Wealth", en: "ثروتي", desc: "Document the gold you own with photos and receipts, and monitor its current market value and estimated profit or loss.", points: ["Photos and receipts", "Current market value", "Estimated profit / loss"], cta: "Explore Gold Wealth" },
      ],
    },
    principles: {
      eyebrow: "Why WAHAJ",
      quote: "Shine catches the eye. Value deserves understanding.",
      items: [["Transparency first", "Every number shown with its source and its limits."], ["Built for Kuwait", "Kuwaiti Dinar and locally traded karats."], ["Decide knowingly", "Tools that explain before they suggest."]],
    },
    cta: { title: "Your gold deserves more clarity", body: "Secure accounts arrive in the next milestone.", button: "Register interest" },
    auth: {
      login: "Log in", register: "Register",
      title: "Secure access is coming soon",
      body: "We are building a secure account system to protect your gold records. Login and registration will be available in the next milestone.",
      note: "Next milestone",
      close: "Understood",
    },
    footer: { rights: "© 2025 WAHAJ. All rights reserved.", made: "Made for Kuwait", demo: "Gold prices currently shown are demo data." },
  },
} as const;

type Dict = (typeof dict)["ar"] | (typeof dict)["en"];

const Ctx = createContext<{ lang: Lang; t: Dict; setLang: (l: Lang) => void; toggle: () => void } | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    if (typeof window === "undefined") return "ar";
    const param = new URLSearchParams(window.location.search).get("lang");
    if (param === "en" || param === "ar") return param;
    return (localStorage.getItem("wahaj-lang") as Lang) || "ar";
  });
  useEffect(() => {
    const el = document.documentElement;
    el.lang = lang;
    el.dir = lang === "ar" ? "rtl" : "ltr";
    localStorage.setItem("wahaj-lang", lang);
    document.title = lang === "ar" ? "وهج | قيمة تتجاوز البريق" : "WAHAJ | Value Beyond the Shine";
  }, [lang]);
  return (
    <Ctx.Provider value={{ lang, t: dict[lang], setLang, toggle: () => setLang(lang === "ar" ? "en" : "ar") }}>
      {children}
    </Ctx.Provider>
  );
}

export function useI18n() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useI18n outside provider");
  return c;
}
