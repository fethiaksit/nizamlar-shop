# Shop domain and runtime verification

2026-12-14 — operator-provided cPanel terminal results.

- shop.nizamlarbaski.com created via SubDomain addsubdomain; document root confirmed as a separate nizamlar-shop-public directory under account home.
- Public A record resolves to hosting IP 31.186.11.41 on Google and Cloudflare DNS. Authoritative nameservers are ns1/ns2/ns3.turkticaret.net.
- Direct HTTP and certificate-validated HTTPS health checks using curl --resolve returned successful PHP JSON.
- Shop vhost switched to ea-php84; web PHP 8.4.28, PDO MySQL and cURL verified. Main corporate vhost remains ea-php81.
- MariaDB server 10.11.20 at localhost, hosting account reports unlimited database/subdomain counts and 350000 inode limit. Disk quota reported as zero; fair-use limits not established.
- Outbound Shopify storefront HTTPS returned HTTP 200; authenticated API access not tested.

## Remaining gates
- Normal HTTPS from hosting resolver still fails DNS resolution; investigate resolver cache and confirm normal public HTTPS separately.
- Create separate shop database and database user; no changes to corporate DB. Keep credentials outside document root and repository.
- Validate web PHP access to private storage under open_basedir, database connectivity, and remove temporary public health probe.
- Application migration, Shopify authentication, checkout and production deployment remain pending.
