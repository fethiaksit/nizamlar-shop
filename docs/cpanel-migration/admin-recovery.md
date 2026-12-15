# Admin recovery — candidate, not deployed

Original source: feat/dtf-first-storefront at 474f03b03636852822532011911f4507471f8bed.
Migration base: 313b5227d2124a18cf01098f4e4b7ad019ba1cf4.

## First increment
Migrations 006–011 translate the six site-management tables from setup-admin-tables.ts. No seeds, credentials, existing migrations or deployment approval pointers changed. Validate against the actual MariaDB version and inspect existing table definitions before applying; CREATE IF NOT EXISTS does not reconcile an existing incompatible schema. Import actual PostgreSQL data separately; do not use development contact details or product IDs as production data.

## Parity checklist
- site-hub, site-hero, site-sections: original forms, ordering, draft/published separation, storefront consumer.
- site-rack, 3d-gallery, site-customizer: garment/model/texture and original editor controls.
- site-media: authenticated upload, validated file types and sizes, non-executable storage.
- site-navigation, site-settings: settings and link validation.
- urunler, categories, collections: Shopify Admin API with scoped server credentials; current storefront token cannot provide admin writes.
- print-tshirts, print-models, print-placements, print-designs, print-pricing: original data contracts and validation.
- dtf-config, dealer-applications, dtf-production: pricing, production transitions and protected downloads.
- customer/order management, ERP and PayTR: separate verification and migration.

## Release gates
Current admin.php uses existing private credential files, scoped secure session cookie, CSRF and login throttling. Preserve them. Current package and installed deploy-release script exclude admin.php; changing only PHP source cannot deploy the admin. Update both package allowlist and server-side deploy script with backup, lint, unauthenticated smoke tests and rollback before approving any admin release. Keep public_html untouched. Do not change approval pointers before validation.
Implement published snapshots separately from drafts, and verify storefront consumers before claiming live publication. Test authorization, CRUD, invalid input, stored XSS, CSRF, migration idempotence, and rollback on a disposable MariaDB database. Existing storefront stays unchanged until verified.
