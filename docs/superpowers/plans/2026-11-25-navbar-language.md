# Navbar and persistent language implementation plan

Goal: Repair navbar interactions and provide English/Turkish UI independently of the country, cart and Shopify commerce.
Architecture: Extend the existing locale cookie with validated en/tr UI dictionaries. Server translation helper and client provider share typed dictionaries. Headless UI owns popover state; coordinated dismissal prevents overlapping panels.
Spec: User attachment, NIZAMLAR SHOP — NAVBAR HATA DÜZELTME VE ÇOKLU DİL DESTEĞİ.

- [ ] Add failing browser coverage for language switching on /us without navigation, persistence, menu Escape/outside dismissal and responsive overflow.
- [ ] Add central typed translations, server cookie reader/action, client translation provider, and a direct navbar language dropdown.
- [ ] Repair cart/menu/search ownership and translate navbar, search, side menu and footer without changing brand styling.
- [ ] Translate remaining storefront surfaces using the same dictionary; dynamic content uses localized metadata and original fallback.
- [ ] Verify TypeScript, lint, build, browser interactions at 375/390/768/1024/1440/1920 and existing visual regression. Report intentional navbar differences separately.
- [ ] Review diff, commit with requested message, push current branch, preserve PR #1; no merge/deploy.

Review focus: invalid locale cookies, US/TR language/market independence, mobile touch, focus/Escape dismissal, cart identity and currency persistence.
