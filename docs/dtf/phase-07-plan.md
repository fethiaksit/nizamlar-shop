# DTF First Storefront — Phase 07 Implementation Plan

**Goal:** Make DTF transfer ordering the primary storefront experience while preserving textile, 3D, payment, Shopify and production functionality.
**Architecture:** Extend the existing Next.js storefront and Medusa dtf_commerce workflows. Keep physical dimensions in inches internally; localize presentation. Independently configured TRY tariffs must fail closed when unavailable. No currency conversion or fabricated pricing.
**Tech stack:** npm, Next.js 16.3.8, Medusa 2.22.2, PostgreSQL, existing Playwright/Jest.
**Spec:** User-provided NIZAMLAR SHOP FAZ 07 brief, 26 November 2026.

## Starting evidence and decisions

- Base local/remote: feat/dtf-transfer-shopify-integration at f905997.
- 60 modified tracked files plus untracked navbar/i18n work predate this task. Preserve them; patch/status backup in ignored artifacts/phase-07.
- New branch: feat/dtf-first-storefront. User explicitly requests implementation and commits without stopping at analysis.
- Existing APIs: catalog, signed quote, designs, gang sheets, cart, Shopify checkout, paid webhook and production queue.
- Existing admin pricing UI reads `rules` while API returns `pricingRules`, and overwrites configured tiers with constants. Correct this during admin work.
- USD-only rule selection uses the first active rule. Regional selection must replace this in every monetary workflow before TRY ordering is enabled.
- Current /us product classification incorrectly treats every textile product as a transfer. Remove this fallback.
- Existing studio supports nesting, drag/pan/zoom, history, guides, DPI validation and separate transparent export. Extend rather than replace.
- Competitor collection reviewed: https://kolaytisorts.com/collections/dtf-urunler. Use clear direct access to sheet creation, preserve Nizamlar's identity.
- Local storefront/backend respond 200; PostgreSQL 5434 and Redis 6380 are running. Do not reset them.
- Medusa-specific skills/MCP unavailable; use installed package AGENTS.md. Optional installation: /plugin marketplace add medusajs/medusa-agent-skills then /plugin install medusa-dev@medusa.

## Constraints

Preserve user changes and AppleDouble ENOENT guard. No reset/force push, secret output, destructive migrations, baseline replacement, live enablement, merge or deploy. Keep original 57 visual baselines. No unlicensed catalogue images or unverified factory photography. RIP/press parameters require operator verification.

## Review focus

Stale quotes after edits; unauthorized wholesale access; USD interpreted as TRY; textile classification; oversized canvas/source DPI inflation.

## Tasks and verification

- [x] 07.1: Add bilingual DTF home and shared desktop/mobile navigation. Move existing home intact to /textiles. Add route/viewport Playwright tests first, observe failures, implement and rerun. Commit independently.
- [x] 07.2: Dedicated transfer catalogue and quick ready-file order route reusing saved gang sheets/designs, existing validation and signed cart flow. Test unsupported PDF, DPI, changed dimensions, upload failure and safe preview.
- [x] 07.3: Lazy studio loading, metric defaults, compact workspace, nesting rotation/length reporting, accurate export resolution. Test layout against backend, all assets retained and no silent source resizing.
- [x] 07.4: Region-selected independent tariffs, meter tiers and approved wholesale rules using existing module. Tests for currency spoofing, price boundaries and unauthorized access. No default invented TRY prices.
- [x] 07.5: Extend current admin configuration/product management and production integrations. Generate additive migration only if needed, validate on isolated database.
- [x] 07.6: Run TypeScript, lint, unit/module/HTTP integration, production builds and read-only Playwright. Capture separate phase-07 candidates at 390/768/1024/1440/1920, verify original manifest hashes, exercise concurrent AppleDouble quarantine. Review diff and secrets. Write DTF-FIRST-TRANSFORMATION-REPORT.md, commit, push and open PR against original DTF branch.

## Execution ledger

2026-11-26: Analysis and preservation backup complete. Implementation follows requested sequence. No production database writes performed.

2026-11-26: DTF home/nav, catalogue/upload/custom-size, independent pricing, dealer approval, signed checkout guards, preserved original artwork, safe downloads and account reorder implemented. The existing textile experience is under /textiles.

2026-11-26: Independent reviewer found three P1 regional issues (USD fixed price reuse as TRY, missing dealer authorization on browser fetches, missing custom-studio region on saves). All three corrected; unit and HTTP tests cover currency and authorization.

2026-11-26: Additive dealer migration validated on PostgreSQL 55434 and applied locally without seed/link/search scripts. First Node 26 generated draft was rejected before execution; Node 22 generated the correct additive migration.

2026-11-26: Unit 34/34, module integration 29/29, HTTP integration 11/11, final DTF Playwright 23 passed + 10 intentional duplicate-width skips. Both production builds and typechecks passed. Final small guard/tariff regression verification is recorded in artifacts/phase-07. Original 57/57 baseline hashes unchanged.

2026-11-29: Added corner resize with rotated-anchor/aspect-lock geometry, proof mode and automatic server-segmented fallback. Bounded sharp/tar strip rendering preserves source DPI in its manifest; private archive downloads and real segmented HTTP coverage pass. Refreshed unit43/43, module38/38 and HTTP11/11 checks; final browser/build verification uses the preserved navigation/localization refinements. Physical RIP, live payments and real tariff approval remain operator gates.

2026-11-29: Final production browser run: 57 passed, 24 intentional skips (playwright-final.log). Fit-to-screen passes desktop/mobile/tablet; final storefront typecheck passes. Both production builds passed, original 57 baseline hashes unchanged, 16 separate candidates retained. Branch pushed and PR opened: https://github.com/fethiaksit/nizamlar-shop/pull/2. No merge or deployment.
