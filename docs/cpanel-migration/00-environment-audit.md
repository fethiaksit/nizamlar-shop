# cPanel migration — environment audit

Date: 2026-12-14

## Observed
- Existing shared Turkish hosting, shell and Git HTTPS clone available.
- PHP CLI 8.4.28 with curl, PDO MySQL, OpenSSL, GD, mbstring and Redis extension. Web PHP version and resource limits not yet verified.
- MariaDB 10.11 client and existing corporate database listed by UAPI. Create a separate shop database; never modify corporate database.
- Node/npm not on PATH; no discovered Node selector directories. Redis extension does not establish server availability.
- No subdomain listed in UAPI. Account quota and outbound Shopify connectivity pending.
- Shopify/PayTR test order #1001 succeeded in both dashboards; live approval pending at audit time.

## Source and decisions
- Preserve main and existing corporate site. Use feat/cpanel-shopify-migration for all tracked changes.
- Reference feat/dtf-transfer-shopify-integration at f905997ac3e3ca5c7b096081aa2c96d561831d77; its US/USD Shopify integration uses simulated tests, not verified live credentials. Do not merge blindly.
- Target existing hosting with locally built static React/Three.js frontend and PHP 8.4 API backed by a separate MariaDB database. Keep secrets and private uploads outside document root. No additional paid server planned.
- Turkey/TRY first; preserve existing US/USD work for later verification. Port pricing and HMAC/idempotency contracts; test parity before enabling real checkout. Shopify is authoritative for payment; only verified paid events may release production.
- Existing theme and custom design functionality must be regression tested; static compatibility is not yet proven.

## Next gates
1. Verify hosting account quota, outbound HTTPS, web PHP and subdomain permission.
2. Inventory existing frontend/server dependencies and Shopify/DTF contracts.
3. Implement isolated PHP API and SQL migrations with tests; build frontend locally.
4. Test Shopify checkout, signed webhooks, private uploads and rollback before publishing.

Never commit credentials, customer data, private uploads, database dumps or generated shell artifacts.
