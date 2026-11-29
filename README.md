# Rasodu Chulha website

Static HTML/CSS/JS site for GitHub Pages. No build step, no dependencies.

Live: https://softwarengineeringanil.github.io/Rasodu-chulha/

## Structure
```
index.html        Homepage (menu is plain HTML, so it never loads empty)
privacy.html      Privacy policy
css/styles.css    All styles
js/app.js         Cart, checkout, WhatsApp message, analytics hook
assets/logo/      Vector logos (primary, light, compact, symbol, single-colour)
assets/icons/     Favicon (svg/png/ico), apple-touch-icon, 192/512 icons
assets/img/       Food photos (WebP)
assets/fonts/     Self-hosted Lora + DM Sans (woff2)
assets/og-image.jpg  1200x630 social sharing image
robots.txt, sitemap.xml, CNAME
```

## Deploy
Commit all files to the `main` branch root, then Settings → Pages → Deploy from branch → `main` / root.
All paths are relative, so it works at `/Rasodu-chulha/` and at a custom-domain root.

## Business settings (js/app.js → CONFIG)
- `whatsapp` — order number (916355538898). Also hard-coded in `wa.me` links in index.html for the no-JavaScript fallback.
- `codCharge` — ₹30, applied once per order, only when Cash on Delivery is selected.
- `gaMeasurementId` — paste a Google Analytics ID to enable tracking (empty = no tracking). Events never include name, phone or address.

## Add a product
Copy the `<article class="product" data-product ...>` card in `index.html` into the right category and set
`data-id` (unique), `data-name`, `data-price` (online price in ₹), plus the image, description and COD text.
The cart, totals and WhatsApp message pick it up automatically. When a category gets a product, delete its "Ask on WhatsApp" enquiry card.

## Add a real customer review
Replace the `.reviews-empty` block inside `#reviewList` with, for example:
```html
<blockquote class="review"><p>“Customer's exact words.”</p><footer>— Name they approved</footer></blockquote>
```
Only add reviews the customer has agreed to share.
