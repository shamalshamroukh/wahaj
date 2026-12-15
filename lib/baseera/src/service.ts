import {
  GenerateBaseeraReportBody,
  GenerateBaseeraReportResponse,
} from "@workspace/api-zod/runtime";
import type { infer as Infer } from "zod";
type BaseeraReportInput = Infer<typeof GenerateBaseeraReportBody>;
type BaseeraOfferInput = BaseeraReportInput["primaryOffer"];
import { analyzeBaseeraReport } from "./analysis.ts";

const OPENROUTER_MODEL = "anthropic/claude-sonnet-5.5";
const OPENROUTER_ENDPOINT = "https://openrouter.ai/api/v1/chat/completions";
const OPENROUTER_MAX_TOKENS = 1_800;
const AUTH_TIMEOUT_MS = 8_000;
const OPENROUTER_TIMEOUT_MS = 30_000;
const MINUTE_LIMIT = 3;
const DAILY_LIMIT = 20;

export interface BaseeraServerEnv {
  OPENROUTER_API_KEY?: string;
  VITE_SUPABASE_URL?: string;
  VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}

export interface BaseeraDiagnostic {
  stage: "config" | "auth" | "usage_limit" | "provider" | "validation";
  upstreamStatus?: number;
  reason?: string;
}

export interface BaseeraHttpResult {
  status: number;
  body: Record<string, unknown>;
  headers?: Record<string, string>;
  diagnostic?: BaseeraDiagnostic;
}

type Fetcher = typeof fetch;
type UsageRow = {
  minute_bucket: string;
  minute_slot: number;
  day_slot: number;
};

function error(
  status: number,
  message: string,
  headers?: Record<string, string>,
  diagnostic?: BaseeraDiagnostic,
): BaseeraHttpResult {
  return diagnostic ? { status, body: { error: message }, headers, diagnostic } : { status, body: { error: message }, headers };
}

function parseBearerToken(value: string | null | undefined): string | null {
  if (!value || value.length > 8_300) return null;
  const match = /^Bearer ([A-Za-z0-9._~-]{20,8192})$/i.exec(value.trim());
  return match?.[1] ?? null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(value: unknown, allowed: readonly string[]): value is Record<string, unknown> {
  return isRecord(value) && Object.keys(value).every((key) => allowed.includes(key));
}

function hasUnexpectedInputKeys(value: unknown): boolean {
  if (
    !hasOnlyKeys(value, [
      "language",
      "purchasePurpose",
      "pricingStatus",
      "goldPriceUpdatedAt",
      "exchangeRateUpdatedAt",
      "primaryOffer",
      "comparisonOffer",
    ])
  ) {
    return true;
  }
  const offerKeys = [
    "karat",
    "weightGrams",
    "offeredPriceKwd",
    "resaleDeductionPercent",
    "referencePriceKwdPerGram",
  ];
  if (!hasOnlyKeys(value.primaryOffer, offerKeys)) return true;
  return (
    value.comparisonOffer !== undefined &&
    value.comparisonOffer !== null &&
    !hasOnlyKeys(value.comparisonOffer, offerKeys)
  );
}

function formatMinuteBucket(timestamp: number): string {
  const date = new Date(timestamp);
  date.setUTCSeconds(0, 0);
  return date.toISOString();
}

function formatUtcDay(timestamp: number): string {
  return new Date(timestamp).toISOString().slice(0, 10);
}

async function readUsageRows(
  supabaseUrl: string,
  publishableKey: string,
  accessToken: string,
  userId: string,
  dayBucket: string,
  fetcher: Fetcher,
): Promise<UsageRow[] | null> {
  const url = new URL(`${supabaseUrl.replace(/\/+$/, "")}/rest/v1/baseera_usage`);
  url.searchParams.set("select", "minute_bucket,minute_slot,day_slot");
  url.searchParams.set("user_id", `eq.${userId}`);
  url.searchParams.set("day_bucket", `eq.${dayBucket}`);

  const response = await fetcher(url, {
    method: "GET",
    headers: {
      apikey: publishableKey,
      authorization: `Bearer ${accessToken}`,
      accept: "application/json",
    },
    signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
  });
  if (!response.ok) return null;
  const payload: unknown = await response.json().catch(() => null);
  if (!Array.isArray(payload)) return null;
  const rows: UsageRow[] = [];
  for (const item of payload) {
    if (
      !isRecord(item) ||
      typeof item.minute_bucket !== "string" ||
      typeof item.minute_slot !== "number" ||
      typeof item.day_slot !== "number"
    ) {
      return null;
    }
    rows.push({
      minute_bucket: item.minute_bucket,
      minute_slot: item.minute_slot,
      day_slot: item.day_slot,
    });
  }
  return rows;
}

async function reserveUsageSlot(
  config: {
    supabaseUrl: string;
    publishableKey: string;
    accessToken: string;
    userId: string;
    now: number;
  },
  fetcher: Fetcher,
): Promise<{ allowed: true } | { allowed: false; retryAfter: number } | { allowed: false; unavailable: true }> {
  const minuteBucket = formatMinuteBucket(config.now);
  const dayBucket = formatUtcDay(config.now);
  const nextMinute = Date.parse(minuteBucket) + 60_000;
  const nextDay = Date.parse(`${dayBucket}T00:00:00.000Z`) + 86_400_000;
  const tableUrl = `${config.supabaseUrl.replace(/\/+$/, "")}/rest/v1/baseera_usage`;
  const retentionCutoff = formatUtcDay(config.now - 30 * 86_400_000);

  try {
    const cleanupUrl = new URL(tableUrl);
    cleanupUrl.searchParams.set("user_id", `eq.${config.userId}`);
    cleanupUrl.searchParams.set("day_bucket", `lt.${retentionCutoff}`);
    const cleanupResponse = await fetcher(cleanupUrl, {
      method: "DELETE",
      headers: {
        apikey: config.publishableKey,
        authorization: `Bearer ${config.accessToken}`,
        prefer: "return=minimal",
      },
      signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
    });
    if (!cleanupResponse.ok) return { allowed: false, unavailable: true };
  } catch {
    return { allowed: false, unavailable: true };
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    let rows: UsageRow[] | null;
    try {
      rows = await readUsageRows(
        config.supabaseUrl,
        config.publishableKey,
        config.accessToken,
        config.userId,
        dayBucket,
        fetcher,
      );
    } catch {
      return { allowed: false, unavailable: true };
    }
    if (!rows) return { allowed: false, unavailable: true };

    const usedDailySlots = new Set(rows.map((row) => row.day_slot));
    if (usedDailySlots.size >= DAILY_LIMIT) {
      return { allowed: false, retryAfter: Math.ceil((nextDay - config.now) / 1000) };
    }

    const currentMinuteSlots = new Set(
      rows
        .filter((row) => Date.parse(row.minute_bucket) === Date.parse(minuteBucket))
        .map((row) => row.minute_slot),
    );
    if (currentMinuteSlots.size >= MINUTE_LIMIT) {
      return { allowed: false, retryAfter: Math.ceil((nextMinute - config.now) / 1000) };
    }

    let minuteSlot = 1;
    while (currentMinuteSlots.has(minuteSlot) && minuteSlot <= MINUTE_LIMIT) minuteSlot += 1;
    let daySlot = 1;
    while (usedDailySlots.has(daySlot) && daySlot <= DAILY_LIMIT) daySlot += 1;
    if (minuteSlot > MINUTE_LIMIT || daySlot > DAILY_LIMIT) continue;

    let response: Response;
    try {
      response = await fetcher(tableUrl, {
        method: "POST",
        headers: {
          apikey: config.publishableKey,
          authorization: `Bearer ${config.accessToken}`,
          "content-type": "application/json",
          prefer: "return=minimal",
        },
        body: JSON.stringify({
          user_id: config.userId,
          minute_bucket: minuteBucket,
          minute_slot: minuteSlot,
          day_bucket: dayBucket,
          day_slot: daySlot,
        }),
        signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
      });
    } catch {
      return { allowed: false, unavailable: true };
    }
    if (response.ok) return { allowed: true };
    if (response.status !== 409) return { allowed: false, unavailable: true };
  }

  return { allowed: false, retryAfter: 60 };
}

function purposeText(input: BaseeraReportInput): string {
  const purposes: Record<BaseeraReportInput["purchasePurpose"], Record<"ar" | "en", string>> = {
    investment: { ar: "استثمار وادخار", en: "investment and savings" },
    personal_jewelry: { ar: "مجوهرات للاستخدام الشخصي", en: "personal jewelry" },
    gift: { ar: "هدية", en: "a gift" },
    investment_and_personal: { ar: "استثمار واستخدام شخصي", en: "investment and personal use" },
  };
  return purposes[input.purchasePurpose][input.language];
}

function buildAnalysisContext(input: BaseeraReportInput): string {
  const analysis = analyzeBaseeraReport(input);
  const numbers = (offer: BaseeraOfferInput, calculated: ReturnType<typeof analyzeBaseeraReport>["primary"]) => ({
    karat: offer.karat,
    weightGrams: offer.weightGrams,
    referencePriceKwdPerGram: offer.referencePriceKwdPerGram,
    offeredPriceKwd: offer.offeredPriceKwd,
    resaleDeductionPercent: offer.resaleDeductionPercent,
    rawGoldValueKwd: calculated.rawGoldValueKwd,
    rawGoldSharePercent: calculated.rawGoldSharePercent,
    additionalCostKwd: calculated.additionalCostKwd,
    additionalCostPercentOfOffer: calculated.additionalCostPercent,
    effectivePriceKwdPerGram: calculated.effectivePriceKwdPerGram,
    estimatedImmediateResaleKwd: calculated.resaleValueKwd,
    estimatedImmediateGainLossKwd: calculated.immediateResaleGainLossKwd,
    breakEvenPriceKwdPerGram: calculated.breakEvenPriceKwdPerGram,
    requiredGoldPriceChangePercent: calculated.requiredGoldPriceChangePercent,
    offeredBelowRawGoldValue: calculated.additionalCostKwd < 0,
    alreadyAboveBreakEven: calculated.requiredGoldPriceChangePercent <= 0,
  });

  return JSON.stringify({
    language: input.language,
    purchasePurpose: purposeText(input),
    referencePricing: {
      status: input.pricingStatus,
      goldPriceUpdatedAt: input.goldPriceUpdatedAt,
      exchangeRateUpdatedAt: input.exchangeRateUpdatedAt,
    },
    hasComparisonOffer: Boolean(input.comparisonOffer && analysis.comparison),
    primaryOffer: numbers(input.primaryOffer, analysis.primary),
    comparisonOffer:
      input.comparisonOffer && analysis.comparison
        ? numbers(input.comparisonOffer, analysis.comparison)
        : null,
    caution:
      input.language === "ar"
        ? "كل الأرقام حُسبت برمجيًا وتُعرض للمستخدم في الواجهة. لا تكرر أرقام الأسعار أو الأوزان أو النسب، ولا تخترع معايير سوقية أو توقعات."
        : "All figures are calculated by the app and shown in the UI. Do not write prices, weights, percentages, market benchmarks, or forecasts.",
  });
}

function extractReportContent(payload: unknown): unknown {
  if (!isRecord(payload) || !Array.isArray(payload.choices)) return null;
  const first = payload.choices[0];
  if (!isRecord(first) || !isRecord(first.message)) return null;
  const content = first.message.content;
  if (typeof content !== "string") return null;
  const trimmed = content.trim();
  const unwrapped = trimmed.startsWith("```")
    ? trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "").trim()
    : trimmed;
  try {
    return JSON.parse(unwrapped);
  } catch {
    return null;
  }
}

function normalizeArabicDigits(value: string): string {
  return value
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0));
}

function containsUnverifiedNumericClaims(report: unknown, input: BaseeraReportInput): boolean {
  if (!isRecord(report)) return true;
  const allowedKarats = new Set<string>([String(input.primaryOffer.karat)]);
  if (input.comparisonOffer) allowedKarats.add(String(input.comparisonOffer.karat));

  const text = [
    report.executiveSummary,
    report.priceTransparency,
    ...(Array.isArray(report.strengths) ? report.strengths : []),
    ...(Array.isArray(report.potentialRisks) ? report.potentialRisks : []),
    report.purposeAlignment,
    report.breakEvenExplanation,
    ...(Array.isArray(report.sellerQuestions) ? report.sellerQuestions : []),
    report.balancedAssessment,
  ];
  return text.some((part) => {
    if (typeof part !== "string") return true;
    const normalized = normalizeArabicDigits(part);
    const matches = normalized.match(/\d+(?:[.,]\d+)?/g);
    if (!matches) return false;
    return matches.some((token) => !allowedKarats.has(token));
  });
}

export async function handleBaseeraReport(
  options: {
    body: unknown;
    authorization?: string | null;
    env: BaseeraServerEnv;
    fetcher?: Fetcher;
    now?: () => number;
  },
): Promise<BaseeraHttpResult> {
  let bodyJson: string | undefined;
  try {
    bodyJson = JSON.stringify(options.body);
  } catch {
    return error(400, "The report inputs are invalid.");
  }
  if (!bodyJson || bodyJson.length > 12_000 || hasUnexpectedInputKeys(options.body)) {
    return error(400, "The report inputs are invalid.");
  }
  const parsed = GenerateBaseeraReportBody.strict().safeParse(options.body);
  if (!parsed.success) return error(400, "The report inputs are invalid.");

  const accessToken = parseBearerToken(options.authorization);
  if (!accessToken) return error(401, "Sign in to generate a BASEERA report.");

  const env = options.env;
  const supabaseUrl = env.VITE_SUPABASE_URL;
  const publishableKey = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  const openRouterKey = env.OPENROUTER_API_KEY;
  if (!supabaseUrl || !publishableKey) {
    return error(503, "BASEERA authentication is not configured.", undefined, { stage: "config", reason: "missing_supabase_env" });
  }
  if (!openRouterKey) {
    return error(503, "BASEERA AI is not configured.", undefined, { stage: "config", reason: "missing_openrouter_key" });
  }

  let parsedSupabaseUrl: URL;
  try {
    parsedSupabaseUrl = new URL(supabaseUrl);
  } catch {
    return error(503, "BASEERA authentication is not configured.", undefined, { stage: "config", reason: "invalid_supabase_url" });
  }
  if (parsedSupabaseUrl.protocol !== "https:" && parsedSupabaseUrl.hostname !== "localhost") {
    return error(503, "BASEERA authentication is not configured.", undefined, { stage: "config", reason: "insecure_supabase_url" });
  }

  const fetcher = options.fetcher ?? fetch;
  const authUrl = `${supabaseUrl.replace(/\/+$/, "")}/auth/v1/user`;
  let authResponse: Response;
  try {
    authResponse = await fetcher(authUrl, {
      method: "GET",
      headers: {
        apikey: publishableKey,
        authorization: `Bearer ${accessToken}`,
        accept: "application/json",
      },
      signal: AbortSignal.timeout(AUTH_TIMEOUT_MS),
    });
  } catch {
    return error(503, "BASEERA authentication is temporarily unavailable.", undefined, { stage: "auth", reason: "network_or_timeout" });
  }
  if (authResponse.status === 401 || authResponse.status === 403) {
    return error(401, "Sign in to generate a BASEERA report.", undefined, { stage: "auth", upstreamStatus: authResponse.status });
  }
  if (!authResponse.ok) {
    return error(503, "BASEERA authentication is temporarily unavailable.", undefined, { stage: "auth", upstreamStatus: authResponse.status });
  }

  const userPayload: unknown = await authResponse.json().catch(() => null);
  if (
    !isRecord(userPayload) ||
    typeof userPayload.id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(userPayload.id)
  ) {
    return error(401, "Sign in to generate a BASEERA report.", undefined, { stage: "auth", reason: "invalid_user_payload" });
  }

  const now = options.now ?? Date.now;
  const rate = await reserveUsageSlot(
    {
      supabaseUrl,
      publishableKey,
      accessToken,
      userId: userPayload.id,
      now: now(),
    },
    fetcher,
  );
  if ("unavailable" in rate) {
    return error(503, "BASEERA usage limits are temporarily unavailable.", undefined, { stage: "usage_limit", reason: "supabase_usage_unavailable" });
  }
  if (!rate.allowed) {
    return error(429, "The BASEERA report limit has been reached. Please try again later.", {
      "retry-after": String(Math.max(1, rate.retryAfter)),
    });
  }

  const context = buildAnalysisContext(parsed.data);
  let providerResponse: Response;
  try {
    providerResponse = await fetcher(OPENROUTER_ENDPOINT, {
      method: "POST",
      headers: {
        authorization: `Bearer ${openRouterKey}`,
        "content-type": "application/json",
        "x-title": "WAHAJ BASEERA",
      },
      body: JSON.stringify({
        model: OPENROUTER_MODEL,
        max_tokens: OPENROUTER_MAX_TOKENS,
        reasoning: { effort: "low" },
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              parsed.data.language === "ar"
                ? "أنت بصيرة (BASEERA)، محلل مالي محايد داخل تطبيق وهج لشرح عروض شراء الذهب بأسلوب تحريري احترافي وعربي طبيعي سلس غير مترجم حرفيًا. أعد كائن JSON فقط بهذه الحقول الثمانية الدقيقة دون أي حقول إضافية: executiveSummary (الخلاصة التنفيذية: جملتان مركزتان تبرزان أهم نتيجة في العرض)، priceTransparency (شفافية السعر: جملتان إلى ثلاث تشرح العلاقة بين قيمة الذهب الخام وسعر العرض، مع التفريق بوضوح بين التكلفة الإضافية والمصنعية المؤكدة لأن الفرق قد يشمل التصميم وهامش التاجر ورسومًا أخرى)، purposeAlignment (ملاءمة هدف الشراء: جملتان تقيسان ملاءمة العرض للغرض المختار دون تكرار)، strengths (نقاط القوة: مصفوفة من عنصر إلى ثلاثة عناصر دقيقة مرتبطة بهذا العرض)، potentialRisks (المخاطر والاعتبارات: مصفوفة من عنصر إلى ثلاثة عناصر محددة لهذا العرض)، breakEvenExplanation (نقطة التعادل: جملتان تشرحان ما يتطلبه استرداد تكلفة الشراء مع خصم إعادة البيع دون تكرار شفافية السعر)، sellerQuestions (أسئلة للبائع: مصفوفة من ثلاثة إلى أربعة أسئلة عملية ومباشرة مفصلة على هذا العرض)، balancedAssessment (التقييم النهائي: جملتان متوازنتان بلا توصية شراء أو بيع). القواعد الصارمة: امنع التكرار بين الأقسام وتجنب النصائح العامة والحشو. اكتب كل فقرة بأقل من أربعمئة وخمسين حرفًا وكل نقطة بأقل من مئة وثمانين حرفًا. لا تكتب أي أرقام للأسعار أو الأوزان أو النسب المئوية أو العوائد (الأرقام الموثقة معروضة برمجيًا في الواجهة). إذا كان offeredBelowRawGoldValue صحيحًا، نبّه بوضوح إلى ضرورة التحقق من الوزن والعيار والدمغة وتفاصيل العرض. إذا كانت حالة التسعير cached أو stale، اذكر بالعربية فقط أن السعر المرجعي قد لا يعكس حركة السوق الحالية (ولا تكتب كلمات إنجليزية داخل النص العربي). إذا وُجد عرض ثانٍ للمقارنة، أدمج الفروقات العملية بين العرضين في الأقسام المناسبة. لا تخترع معايير سوقية ولا تتوقع الأسعار ولا تمنح تقييم عدالة ولا تضمن عوائد."
                : "You are BASEERA, a neutral gold-purchase analyst inside WAHAJ writing a concise, executive-grade financial brief. Return only a JSON object with these exact eight keys and no extra fields: executiveSummary (2 crisp sentences highlighting the single most important takeaway), priceTransparency (2-3 sentences explaining the gap between raw gold value and offered price, clearly distinguishing additional purchase costs from confirmed workmanship since the gap may cover design, retailer margin, and other charges), purposeAlignment (2 focused sentences evaluating fit for the chosen purpose without repeating earlier points), strengths (array of 1 to 3 offer-specific strengths), potentialRisks (array of 1 to 3 offer-specific risks or considerations), breakEvenExplanation (2 crisp sentences explaining what is needed to recover purchase cost under the resale deduction without repeating priceTransparency), sellerQuestions (array of 3 to 4 actionable, offer-tailored questions for the seller), balancedAssessment (2 calm, balanced sentences with no buy/sell recommendation). Strict rules: zero repetition across sections, no generic financial filler, each paragraph under 450 characters and each bullet under 180 characters. Do not write prices, weights, percentages, or return figures (verified numbers are rendered by the app). If offeredBelowRawGoldValue is true, explicitly advise verifying weight, purity/hallmark, and offer terms. If pricingStatus is cached or stale, note that the reference price may not reflect current market movement. If comparisonOffer is present, weave direct comparison insights into relevant sections. Never invent market benchmarks, forecast prices, assign fairness scores, or guarantee returns.",
          },
          {
            role: "user",
            content:
              parsed.data.language === "ar"
                ? `صُغ تقرير بصيرة موجزًا ومخصصًا لهذا العرض بصيغة JSON فقط وبأسلوب عربي مالي طبيعي دون تكرار بين الأقسام ودون ذكر أرقام أسعار أو أوزان أو نسب. البيانات المحسوبة: ${context}`
                : `Write a concise, personalized BASEERA brief for this offer as a JSON object only, with no repetition across sections and no numeric prices, weights, or percentages. Calculated data: ${context}`,
          },
        ],
      }),
      signal: AbortSignal.timeout(OPENROUTER_TIMEOUT_MS),
    });
  } catch {
    return error(
      503,
      "The AI report is temporarily unavailable. Your calculated analysis is still available.",
      undefined,
      { stage: "provider", reason: "network_or_timeout" },
    );
  }

  if (!providerResponse.ok) {
    return error(
      503,
      "The AI report is temporarily unavailable. Your calculated analysis is still available.",
      undefined,
      { stage: "provider", upstreamStatus: providerResponse.status },
    );
  }
  const providerPayload: unknown = await providerResponse.json().catch(() => null);
  const report = extractReportContent(providerPayload);
  if (containsUnverifiedNumericClaims(report, parsed.data)) {
    return error(502, "BASEERA returned an invalid report. Please retry.", undefined, {
      stage: "validation",
      reason: "unverified_numeric_claims",
    });
  }
  const strictReport = GenerateBaseeraReportResponse.shape.report.strict().safeParse(report);
  if (!strictReport.success) {
    return error(502, "BASEERA returned an invalid report. Please retry.", undefined, {
      stage: "validation",
      reason: "report_schema_mismatch",
    });
  }
  const validated = GenerateBaseeraReportResponse.strict().safeParse({ report: strictReport.data });
  if (!validated.success) {
    return error(502, "BASEERA returned an invalid report. Please retry.", undefined, {
      stage: "validation",
      reason: "response_schema_mismatch",
    });
  }
  return { status: 200, body: validated.data };
}
