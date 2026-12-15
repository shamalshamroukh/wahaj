---
name: WAHAJ Architecture & MVP Scope
description: Standing user requirements for WAHAJ stack, Supabase backend, pricing transparency, brand tokens, and strict MVP boundaries.
---

- **Incremental delivery**: Build WAHAJ step by step across focused tasks (starting with homepage + foundation), not all at once.
  **Why:** The user explicitly requested an incremental build plan with approval gates.
  **How to apply:** Scope each task to one milestone and wait for approval before expanding.

- **Stack & Backend**: Frontend uses React, TypeScript, Vite, and Tailwind CSS (simple, maintainable, Vercel-compatible). Backend services use **Supabase** for authentication, PostgreSQL database with Row Level Security (RLS), and private Storage for gold photos and receipts.
  **Why:** User-specified production stack and deployment target.
  **How to apply:** Do not substitute Clerk/Replit Auth or local Postgres/App Storage when implementing auth, data, or uploads unless the user changes this rule.

- **Single shared gold pricing service & transparency**: All three features (Gold Balance, Gold Goals, Gold Wealth) must consume one shared gold pricing service. Never present mock, demo, or fallback prices as live market prices — always display the price source, last update timestamp, and whether prices are live, estimated, or demo.
  **Why:** User requirement for financial transparency and trust.
  **How to apply:** Even on the homepage preview, label demo prices explicitly as demo data until the live pricing API is wired.

- **React Hook Form with Zod 4**: The installed `@hookform/resolvers` v3 treats Zod 4 validation failures as unexpected errors. Use `safeParse` in a custom React Hook Form resolver and map `issues` to field errors instead of using the v3 `zodResolver`.
  **Why:** Karat selection with empty fields produced an unhandled Zod error overlay.
  **How to apply:** Keep validation failures as inline field state for WAHAJ forms until the resolver dependency is upgraded and verified against Zod 4.

- **Indicative-price wording**: Label raw spot values `السعر المرجعي للذهب الخام` in Arabic and `Indicative Gold Spot Price` in English; never call them official Kuwaiti retail prices.
  **Why:** The displayed calculation is an estimated raw market value and excludes retail-specific costs.
  **How to apply:** Keep this wording and the retail-price disclaimer on every WAHAJ surface that displays spot-derived prices.

- **Feature accuracy & strict MVP scope**:
  - **Gold Balance (ميزان الذهب)**: Raw gold value, price difference, estimated resale value, and break-even calculations. Do NOT assume the entire price difference is a making charge.
  - **Gold Goals (حصّالتي الذهبية)**: Savings calculations, contribution logging, progress tracking, and price scenario simulations.
  - **Gold Wealth (ثروتي)**: Add, edit, delete, and view gold holdings, photos, receipts, market valuation, and estimated profit/loss.
  - **No scope creep**: Do NOT add saved evaluations or other features outside the agreed MVP scope.
  **Why:** User explicitly rejected saved evaluations and specified exact domain rules.
  **How to apply:** Validate every new endpoint and UI screen against these four bullets before implementing.

- **Brand Identity**: Preserve the official attached WAHAJ logo intact (`attached_assets/same_as_previous_golden_arabic_وهج_with_wahaj_1797244073177.png`). Palette: Dark forest green `#11241F`, Gold `#D9B971`, Ivory `#F7F4ED`, Charcoal `#222222`. Slogans: Arabic `قيمة تتجاوز البريق` / English `Value Beyond the Shine`. Full bilingual Arabic (RTL) and English (LTR).
  **Why:** Official WAHAJ brand guidelines supplied by the user.
  **How to apply:** Use these exact hex values, slogans, and logo across all screens.

- **BASEERA AI architecture**: Deterministic gold calculations live exclusively in application code; AI narrative reports are validated to reject numeric digits so the model never invents or overrides figures. Reports are ephemeral (not persisted), authenticated with Supabase bearer tokens, rate-limited via user-scoped RLS usage slots, and call OpenRouter directly with server-side `OPENROUTER_API_KEY` for Replit and Vercel portability.
  **Why:** Prevents fabricated financial numbers, avoids privileged database RPCs, and works identically across Replit Express and Vercel serverless deployment.
  **How to apply:** Keep all future BASEERA numeric logic deterministic in shared code and never expose `OPENROUTER_API_KEY` to the browser bundle.

- **Vercel TypeScript API builds**: Vercel emits TypeScript even when local checks use `noEmit`, so relative `.ts` imports need rewriting; bundle BASEERA and API-Zod into self-contained ESM before function tracing because pnpm source exports can leave runtime imports to missing `.ts` files.
  **Why:** Clean builds exposed both TypeScript emit constraints and a production `ERR_MODULE_NOT_FOUND` from a traced workspace symlink.
  **How to apply:** Keep strict typechecking enabled, derive BASEERA types from its runtime Zod schema, fail the build on external bundle imports, and test the Vercel function without workspace packages installed.
