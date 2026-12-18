# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack
Static HTML/CSS/vanilla JS, same build pattern as gaadipass-web (`src/*.html` + `build.py`), served by nginx on the Mission Invictus droplet. Orders go to `api.missioninvictus.com` (Razorpay via the shared pay.js, COD via `/api/v1/kanchvara/orders`).

## Users
Indian women, 20–45, mostly on mid-range Android phones, who see a Facebook / Instagram ad for jewellery and tap through. They want to look good at a wedding, festival or family function without spending much, and many don't trust paying online to a new shop.

## Product Purpose
Kanchvara sells imitation / fashion jewellery (necklace sets, earrings, bangles, mangalsutras, rings, chains, anklets) at under ₹600. Success = an ad visitor finds a piece, trusts the shop, and places an order (COD or prepaid) in a few taps.

## Positioning
"Shine at every occasion" (2026-12-18: owner chose all-English site and ads, starting with Bengaluru; replaced "Har function ki shaan" and "Look rich, pay little"): bridal and festive gold-look jewellery that looks expensive, all under ₹600, free delivery, Cash on Delivery available.

## Operating Context
- Traffic arrives from Meta ads straight to the home page or a product page, on mobile data.
- Each order is placed by the owner on QRate (the supplier); delivery 4–7 days by QRate's courier.
- Order alerts go to the owner's Telegram.

## Capabilities and Constraints
- 98 curated products; each has real photos, price, MRP, rating and order count from the supplier.
- Payment: Razorpay prepaid (free delivery) or COD (+₹49, up to ₹1,500).
- Returns only with an unboxing video (supplier rule).
- Owner name and raw phone number are never shown; contact via email + WhatsApp link.

## Brand Commitments
- Name: **Kanchvara** (from *kanchan* = gold + *vara* = best / blessing → "the finest gold").
- Voice: English only for now (owner decision 2026-12-18). No Hinglish lines.
- Must never read as "kaanch" (glass): lead with gold.

## Evidence on Hand
- Product photos, ratings and order counts in `data/products.json` (from QRate, the supplier).
- No customer reviews of Kanchvara itself yet: never invent testimonials or "X happy customers".

## Product Principles
1. Trust before taste: COD, free delivery, easy return rules visible near every price.
2. The jewellery is the hero; the frame stays quiet and fast on cheap phones.
3. Two taps from ad to "order placed" wherever possible.
