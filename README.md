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

## Business settings (js/config.js)
- `whatsapp` — 916355538898 (country code 91 is required for wa.me links to work).
- `codCharge` — ₹30, applied once per order, only for Cash on Delivery.
- `gaMeasurementId` — optional Google Analytics ID (empty = no tracking; no personal data is ever sent).

## Rasodu Winter Feast campaign (OFF until approved)
Everything is in `campaign` in `js/config.js`. The banner, announcement bar, promo field and discount only exist when
`approved: true` **and** the current time is between `start` and `end` (IST). After `end` it disappears by itself.
The website cannot check first-order status or the "first 50" limit (no backend), so the WhatsApp message says the
discount is *requested* and subject to confirmation; the kitchen verifies each claim manually.
Discount = 15% of eligible subtotal (rounded down), capped at ₹75, minimum eligible ₹399. Mark an item as excluded with `data-promo="no"` on its product card.

## Deploy / branch / rollback
```
git checkout -b site-redesign        # work on a branch
git add -A && git commit -m "Redesign"
git push -u origin site-redesign     # review, then merge to main
# rollback if needed:
git revert <merge-commit>  &&  git push
```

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
