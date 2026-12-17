"""Builds the Kanchvara static site.

Page bodies live in src/<name>.html; this wraps them in the shared frame (head,
nav, footer, Pixel, Clarity) and writes <name>.html at the repo root. It also
writes feed.csv (Meta catalogue), sitemap.xml and the product JSON-LD.
Placeholders: {{EMAIL}} {{WA}} {{UDYAM}} {{UPDATED}}
Run: python build.py
"""
from pathlib import Path
import csv, hashlib, html as h, json, re

ROOT = Path(__file__).parent
SITE = "kanchvara.missioninvictus.com"
# Meta Pixel ID (Events Manager). Empty = no pixel.
META_PIXEL_ID = "29136645936031842"
# Microsoft Clarity project ID. Empty = off.
CLARITY_ID = "zunq1ch2sb"

VALUES = {
    "EMAIL": "kanchvara@missioninvictus.com",
    "WA": "919795558442",
    "UDYAM": "UDYAM-KR-03-0789449",
    "UPDATED": "18 December 2026",
}

PRODUCTS = json.loads((ROOT / "data" / "products.json").read_text(encoding="utf-8"))

# name: (title, description, scripts, extra head, clarity-mask)
PAGES = {
    "index": ("Kanchvara — Bridal & festive jewellery under ₹600 | Cash on Delivery",
              "Gold-look necklace sets, earrings, bangles and mangalsutras that look rich and cost little. All under ₹600, free delivery, Cash on Delivery.",
              '<script src="/js/store.js" defer></script><script src="/js/home.js" defer></script>', "", False),
    "p": ("Kanchvara jewellery", "Bridal & festive jewellery under ₹600. Free delivery, Cash on Delivery.",
          '<script src="/js/store.js" defer></script><script src="/js/product.js" defer></script>', "", False),
    "bag": ("Your bag — Kanchvara", "Your Kanchvara bag and checkout.",
            '<script src="https://api.missioninvictus.com/pay.js" defer></script><script src="/js/store.js" defer></script><script src="/js/bag.js" defer></script>',
            '<meta name="robots" content="noindex">', True),
    "terms": ("Terms & Conditions — Kanchvara", "Kanchvara terms and conditions.", "", "", False),
    "privacy": ("Privacy Policy — Kanchvara", "How Kanchvara handles your data.", "", "", False),
    "refund": ("Returns, Refund & Cancellation — Kanchvara", "Kanchvara return, refund and cancellation policy.", "", "", False),
    "shipping": ("Shipping Policy — Kanchvara", "Kanchvara delivery times and charges.", "", "", False),
    "contact": ("Contact Us — Kanchvara", "Contact Kanchvara (Mission Invictus).", "", "", False),
}

ICON_BAG = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8L5 8Z"/><path d="M9 10V6.5a3 3 0 0 1 6 0V10"/></svg>'

NAV = f"""<header class="site-nav">
  <div class="wrap nav-in">
    <a class="brand" href="/" aria-label="Kanchvara home"><span class="brand-word">Kanchvara</span><span class="brand-sub">the finest gold look</span></a>
    <a class="nav-bag" href="/bag.html" aria-label="Bag, 0 items" data-bag-link>{ICON_BAG}<span class="bag-count" data-bag-count hidden>0</span></a>
  </div>
  <div class="trust-strip"><span>Cash on Delivery</span><span aria-hidden="true">·</span><span>Free delivery</span><span aria-hidden="true">·</span><span>Easy returns</span></div>
</header>"""

FOOT = """<footer class="site-foot">
  <div class="wrap foot-in">
    <p class="foot-brand">Kanchvara</p>
    <p class="foot-line">Kanchan + vara: the finest gold, for every function.</p>
    <nav aria-label="Policies">
      <a href="/">Shop</a><a href="/bag.html">Bag</a><a href="/shipping.html">Shipping</a><a href="/refund.html">Returns &amp; Refund</a>
      <a href="/terms.html">Terms</a><a href="/privacy.html">Privacy</a><a href="/contact.html">Contact</a>
    </nav>
    <p class="foot-small">Fashion / imitation jewellery, not real gold. Colours may vary slightly from photos.</p>
    <p class="foot-small">© 2026 Kanchvara, a Mission Invictus brand · Bengaluru, Karnataka · Udyam {{UDYAM}}</p>
    <p class="foot-small"><a href="mailto:{{EMAIL}}">{{EMAIL}}</a> · <a href="https://wa.me/{{WA}}">WhatsApp us</a></p>
  </div>
</footer>"""


def clarity_head():
    if not CLARITY_ID:
        return ""
    return f"""<script>(function(c,l,a,r,i,t,y){{c[a]=c[a]||function(){{(c[a].q=c[a].q||[]).push(arguments)}};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y)}})(window,document,"clarity","script","{CLARITY_ID}");</script>"""


def pixel_head():
    if not META_PIXEL_ID:
        return '<script>window.kvTrack=function(){}</script>'
    return f"""<script>
!function(f,b,e,v,n,t,s){{if(f.fbq)return;n=f.fbq=function(){{n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)}};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('init','{META_PIXEL_ID}');fbq('track','PageView');
window.kvTrack=function(ev,p){{try{{fbq('track',ev,p||{{}})}}catch(e){{}}}};
</script>
<noscript><img height="1" width="1" style="display:none" alt="" src="https://www.facebook.com/tr?id={META_PIXEL_ID}&ev=PageView&noscript=1"></noscript>"""


def jsonld():
    items = [{"@type": "ListItem", "position": i + 1, "url": f"https://{SITE}/p.html?id={p['id']}"} for i, p in enumerate(PRODUCTS[:30])]
    g = [
        {"@type": "Organization", "@id": f"https://{SITE}/#org", "name": "Kanchvara", "url": f"https://{SITE}/",
         "logo": f"https://{SITE}/assets/icon-512.png",
         "parentOrganization": {"@type": "Organization", "name": "Mission Invictus", "url": "https://www.missioninvictus.com/"}},
        {"@type": "WebSite", "name": "Kanchvara", "url": f"https://{SITE}/"},
        {"@type": "ItemList", "name": "Kanchvara jewellery", "itemListElement": items},
    ]
    return '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", "@graph": g}, ensure_ascii=False) + "</script>"


def fill(text):
    for k, v in VALUES.items():
        text = text.replace("{{" + k + "}}", v)
    return text


def bust(page):
    def ver(m):
        f = ROOT / m.group(2)
        if not f.exists():
            return m.group(0)
        return f'{m.group(1)}/{m.group(2)}?v={hashlib.md5(f.read_bytes()).hexdigest()[:8]}"'
    return re.sub(r'((?:href|src)=")/((?:css|js|data)/[^"?]+\.(?:css|js|json))"', ver, page)


def build(name, cfg):
    title, desc, scripts, head, mask = cfg
    src = ROOT / "src" / f"{name}.html"
    if not src.exists():
        return None
    url = f"https://{SITE}/{'' if name == 'index' else name + '.html'}"
    page = f"""<!doctype html>
<html lang="en-IN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>{h.escape(title)}</title>
<meta name="description" content="{h.escape(desc)}">
<meta name="theme-color" content="#4a0d17">
<link rel="canonical" href="{url}">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Kanchvara">
<meta property="og:locale" content="en_IN">
<meta property="og:title" content="{h.escape(title)}">
<meta property="og:description" content="{h.escape(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="https://{SITE}/assets/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
{jsonld() if name == 'index' else ''}
{pixel_head()}
{clarity_head()}
<link rel="preload" href="/fonts/rozhaone-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/fonts/mukta-400.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/css/site.css">
{head}
</head>
<body class="page-{name}">
<a class="skip" href="#main">Skip to content</a>
{NAV}
<main id="main"{' data-clarity-mask="true"' if mask else ''}>
{src.read_text(encoding="utf-8")}
</main>
{FOOT}
{scripts}
</body>
</html>
"""
    (ROOT / f"{name}.html").write_text(bust(fill(page)), encoding="utf-8")
    return name


def feed():
    """Meta commerce catalogue feed (CSV). ids match the Pixel content_ids."""
    rows = []
    for p in PRODUCTS:
        jpg = f"assets/feed/{p['id']}-0.jpg"
        img = f"https://{SITE}/{jpg}" if (ROOT / jpg).exists() else f"https://{SITE}{p['imgs'][0]}"
        extra = [f"https://{SITE}/assets/feed/{p['id']}-1.jpg"] if (ROOT / f"assets/feed/{p['id']}-1.jpg").exists() else []
        rows.append({
            "id": p["id"], "title": p["title"][:150],
            "description": (p["desc"] or p["title"])[:5000],
            "availability": "in stock", "condition": "new",
            "price": f"{p['mrp']}.00 INR", "sale_price": f"{p['price']}.00 INR",
            "link": f"https://{SITE}/p.html?id={p['id']}", "image_link": img,
            "additional_image_link": ",".join(extra),
            "brand": "Kanchvara", "google_product_category": "Apparel & Accessories > Jewelry",
            "product_type": p["cat"], "custom_label_0": "under-600",
        })
    with open(ROOT / "feed.csv", "w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)


def sitemap():
    urls = [f"https://{SITE}/"] + [f"https://{SITE}/{n}.html" for n in ("shipping", "refund", "terms", "privacy", "contact")]
    urls += [f"https://{SITE}/p.html?id={p['id']}" for p in PRODUCTS]
    body = "".join(f"<url><loc>{h.escape(u)}</loc></url>" for u in urls)
    (ROOT / "sitemap.xml").write_text(f'<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">{body}</urlset>', encoding="utf-8")


built = [n for n, c in PAGES.items() if build(n, c)]
feed()
sitemap()
print("built:", ", ".join(built), "| feed.csv", len(PRODUCTS), "products")
