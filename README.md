# Rasodu Chulha website

Static HTML/CSS/JS site for GitHub Pages. No build step, no dependencies.

Live: https://softwarengineeringanil.github.io/Rasodu-chulha/

## Structure
```
index.html        Homepage (menu and plans are plain HTML, so they never load empty)
privacy.html      Privacy policy
css/styles.css    All styles
js/config.js      Business settings (edit here)
js/app.js         Cart, checkout, WhatsApp message, analytics hook
assets/logo/      Vector logos (primary, light, compact, symbol, simplified symbol, single-colour)
assets/icons/     Favicon (svg/png/ico), apple-touch-icon, 192/512 icons, social-icon (YouTube/Facebook profile picture)
assets/img/       Food photos (WebP)
assets/fonts/     Self-hosted Lora + DM Sans (woff2)
assets/og-image.jpg  1200x630 social sharing image
robots.txt, sitemap.xml
.github/workflows Pages deployment (Jekyll workflow, runs on push to main)
```
All asset paths are relative, so the site works from the `/Rasodu-chulha/` project path.

## Business settings (js/config.js)
- `whatsapp` — 916355538898 (country code 91 is required for wa.me links to work).
- `deliveryArea` — Whitefield, Bengaluru (used in checkout and the WhatsApp message). The visible homepage wording is in `index.html`.
- `codCharge` — ₹30, added once per order, only for Cash on Delivery.
- `trialPrice` — one-day trial price. `null` (unconfirmed) shows "Ask us on WhatsApp for the current one-day trial price." Set a number once confirmed.
- `gaMeasurementId` — optional Google Analytics ID (empty = no tracking; no personal data is ever sent).

There are no promotions or discount codes in the code. Do not add any without the business's approval.

## Prices to keep consistent
Dal Baati Royal Thali ₹199 online / ₹229 COD (card in `index.html` uses `data-price="199"`; the ₹30 COD charge comes from config).
Daily Roti Meal ₹3,700/month and Complete Ghar Ka Khana ₹4,800/month appear in the Plans section, the WhatsApp enquiry links and the JSON-LD block in `<head>`. Update all three together.

## Add a product
Copy the `<article class="product" data-product ...>` card into the right menu category and set `data-id` (unique), `data-name`, `data-price` (online price in ₹), image, description and COD text.
The cart, totals and WhatsApp message pick it up automatically. When a category gets a product, remove its "Ask on WhatsApp" enquiry card.

## Add a real customer review
Replace the `.reviews-empty` block inside `#reviewList` with the customer's exact words and the name they approved. Never add reviews without permission.

## Deploy / branch / rollback
```
git checkout -b final-update
git add -A && git commit -m "Update site"
git push -u origin final-update      # review, then merge to main (Pages deploys on push to main)
# rollback:
git revert <commit> && git push
```
If a `CNAME` file exists in the repo, GitHub Pages treats that domain as the site address. It was removed because the custom domain isn't set up. Only add it back once the domain is verified.

## Which web address is production?

Pages are served at `https://<github-username>.github.io/Rasodu-chulha/`. The site's canonical URL, Open Graph tags, JSON-LD, sitemap and robots.txt currently use `softwarengineeringanil.github.io`. If production is actually `anilmakhija.github.io`, switch every absolute URL in one command, from the repo root:

    sed -i 's#softwarengineeringanil.github.io#anilmakhija.github.io#g' index.html privacy.html sitemap.xml robots.txt README.md

Do not add a `CNAME` file unless you really use a custom domain.
