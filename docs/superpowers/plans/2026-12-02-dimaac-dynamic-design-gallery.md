# Dimaac Dynamic Design Gallery Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Allow Medusa administrators to upload and curate PDF/raster/vector artwork that appears automatically as independent textures on the decorative Dimaac home-page rack.

**Architecture:** Add an independent Medusa `three_d_gallery` module with private original assets and public optimized previews, authenticated admin CRUD/upload routes, and a published-only storefront route. Extend the existing Dimaac garment texture path and home rack without changing its camera, light, motion, commerce, or textile-page behavior.

**Tech Stack:** Medusa 2 modules/workflows, PostgreSQL, File Module, sharp, PDF.js with native canvas rendering, React Admin, Next.js, Three.js, Playwright/Jest.

**Spec:** `/Users/fethiaksit/.codex/attachments/87336035-6854-4959-89a9-f151b8c37dec/Yapıştırılan metin.txt`

## Global Constraints

- Continue on `feat/dtf-first-storefront`; do not merge main or deploy.
- Preserve the existing DTF First, commerce, Shopify, textile, navbar, footer, camera, lighting, physics, drag and touch systems.
- Original PDFs remain private; storefront receives optimized published textures only.
- No price, stock, size, product link, purchase or cart behavior in the gallery.
- PDF processing is bounded by file size, page count, page dimensions and render time; white backgrounds are preserved by default.

## Review Focus

- Malformed/oversized PDFs must fail before unbounded parsing or rendering.
- Changing PDF page/crop must never expose the private original file URL.
- Published order and independent per-garment textures must remain stable across cache refreshes.
- Unpublishing/deleting must immediately remove storefront entries and their optimized assets.
- Front/back placement values must validate without distorting aspect ratio.

---

### Task 1: Gallery data model and processing

**Files:** Create `apps/backend/src/modules/three-d-gallery/**`; modify `apps/backend/medusa-config.ts`; test module processing and validation.

**Interfaces:** Produces `ThreeDGalleryModuleService`, gallery model fields from the spec, and `processGalleryArtwork(input)` returning page count plus optimized texture metadata.

- [ ] Write failing unit/module tests for bounds, page selection, raster/vector/PDF processing and independent records.
- [ ] Add the module model/service, processor and additive migration.
- [ ] Run unit/module tests and verify the migration contains only the new table/indexes.

### Task 2: Authenticated admin and published storefront APIs

**Files:** Create `apps/backend/src/api/admin/3d-gallery/**`, `apps/backend/src/api/store/3d-gallery/route.ts`; modify `apps/backend/src/api/middlewares.ts`.

**Interfaces:** Admin supports list/create/update/reorder/publish/delete; storefront returns only safe published presentation fields.

- [ ] Write failing HTTP tests for upload, page selection, CRUD, ordering, publish/unpublish and private-field exclusion.
- [ ] Implement bounded upload and update workflows with private originals and public optimized textures.
- [ ] Run HTTP tests and verify auth plus cache headers.

### Task 3: Admin visual editor

**Files:** Create `apps/backend/src/admin/routes/3d-gallery/page.tsx` and focused components/helpers.

**Interfaces:** Uses Task 2 APIs; provides multi-file upload, page, title, color, side, x/y, scale, rotation, ordering, publication and deletion without JSON editing.

- [ ] Add UI behavior tests where practical and implement typed form controls plus live garment preview.
- [ ] Verify admin TypeScript, lint and production build.

### Task 4: Dynamic Dimaac storefront rack

**Files:** Modify `apps/storefront/src/modules/clothes-rack/home-brand-experience.tsx`, garment texture handling, home data fetch; update Playwright tests.

**Interfaces:** Fetches Task 2 published DTOs; maps each to one `ClothesRackItem` with an independent image, color, side and placement; decorative fallback remains when empty.

- [ ] Write failing storefront/Playwright tests for published ordering, independent textures, unpublish refresh, no commerce controls, mobile touch and empty fallback.
- [ ] Implement dynamic fetch/cache refresh and texture placement while preserving rack motion/camera/light.
- [ ] Run TypeScript, lint, production builds and relevant desktop/mobile Playwright tests.
- [ ] Commit with `feat(3d-gallery): add dynamic PDF design uploads to Dimaac clothing rack` and push the existing branch.
