"""Refresh the public OV shop image index. No Supabase credentials or private data."""
import argparse
import datetime as dt
import json
import re
import time
from pathlib import Path
from urllib.parse import parse_qs, urlencode, urljoin, urlsplit, urlunsplit
from urllib.request import Request, urlopen
from lxml import html as lxml_html

BASE = "https://outdoorvoices.co.kr/"
CATEGORIES = (264, 266, 118)  # women's, men's and accessories: all products
HOSTS = ("outdoorvoices.co.kr", "www.outdoorvoices.co.kr")
MAX_PAGES = 45
MAX_BODY = 10_000_000
MAX_PRODUCTS = 10000
DELAY = 1.0

def shop_id(href):
    u = urlsplit(urljoin(BASE, href or ""))
    ids = parse_qs(u.query).get("product_no", [])
    return ids[0] if u.scheme == "https" and u.hostname in HOSTS and u.path == "/product/detail.html" and len(ids) == 1 and re.fullmatch(r"\d+", ids[0]) else None

def image_url(value):
    u = urlsplit(urljoin(BASE, value or ""))
    own = u.hostname in HOSTS and u.path.startswith("/web/product/")
    cdn = u.hostname == "ecimg.cafe24img.com" and re.match(r"^/[^/]+/layerov/web/product/", u.path, re.I)
    if not (own or cdn) or u.scheme != "https" or u.username or u.password or u.port or not re.search(r"\.(jpe?g|png|webp)$", u.path, re.I):
        return None
    return urlunsplit(u._replace(fragment=""))

def has_class(name):
    return "contains(concat(' ',normalize-space(@class),' '),' "+name+" ')"

def pictures(nodes):
    # Keep storefront's display order; slick clones never become the representative.
    primary, extra = [], []
    for img in nodes:
        if img.xpath("ancestor::*["+has_class("slick-cloned")+"]"):
            continue
        for key in ("src", "data-src", "data-lazy", "data-original"):
            src = image_url(img.get(key))
            if src:
                (primary if "big" in img.get("class", "").split() or "BigImage" in img.get("class", "").split() else extra).append(src)
    return list(dict.fromkeys(primary + extra))[:30]

def parse_list(html, cat):
    doc = lxml_html.fromstring(html)
    products = []
    for a in doc.xpath("//a[@href and ("+has_class("name")+" or ancestor::*["+has_class("name_wrap")+"])]"):
        pid, title = shop_id(a.get("href")), " ".join(a.text_content().split())
        if not pid or not re.search(r"\([^()]+\)\s*$", title):
            continue
        cards = a.xpath("ancestor::*["+has_class("box")+"][1]") or a.xpath("ancestor::li[1]")
        if not cards:
            continue
        # Only images inside the same product card's thumbnail area.
        card = cards[0]
        areas = card.xpath(".//*["+has_class("thumb_wrap_outer")+"]")
        area = areas[0] if areas else card
        urls = pictures(area.xpath(".//img"))
        if urls:
            products.append({"id": pid, "title": title, "urls": urls})
    pages = []
    for a in doc.xpath("//a[contains(@href,'page=')]"):
        u = urlsplit(urljoin(BASE + "product/list.html", a.get("href")))
        q = parse_qs(u.query)
        if u.hostname in HOSTS and u.path == "/product/list.html" and q.get("cate_no") == [str(cat)]:
            p = q.get("page", [""])[0]
            if p.isdigit() and 1 <= int(p) <= 1000:
                pages.append(int(p))
    return products, max(pages, default=1)

def fetch(url):
    time.sleep(DELAY)
    req = Request(url, headers={"User-Agent": "OV-Sample-Management-ImageSync/1.0", "Accept": "text/html", "Accept-Language": "ko-KR,ko;q=0.9"})
    # No authentication, cookies, alternate proxy or retry on access denial.
    with urlopen(req, timeout=25) as response:
        u = urlsplit(response.geturl())
        if u.scheme != "https" or u.hostname not in HOSTS or u.path != "/product/list.html":
            raise RuntimeError("Unexpected shop redirect")
        raw = response.read(MAX_BODY + 1)
        if len(raw) > MAX_BODY:
            raise RuntimeError("Shop response exceeded size limit")
        encoding = response.headers.get_content_charset() or "utf-8"
        return raw.decode(encoding, errors="strict")

def merge(all_products, products):
    for p in products:
        old = all_products.get(p["id"])
        if old:
            if old["title"].casefold() != p["title"].casefold():
                # Same ID but inconsistent titles: reject the run, keeping last good snapshot.
                raise RuntimeError("Conflicting shop title for " + p["id"])
            old["urls"] = list(dict.fromkeys(old["urls"] + p["urls"]))[:30]
        else:
            all_products[p["id"]] = p

def collect():
    all_products = {}
    for cat in CATEGORIES:
        page, last = 1, 1
        seen = set()
        while page <= last:
            if page > MAX_PAGES:
                raise RuntimeError("Page cap reached; previous image index retained")
            url = BASE + "product/list.html?" + urlencode({"cate_no": cat, "page": page})
            products, latest_last = parse_list(fetch(url), cat)
            if not products:
                raise RuntimeError(f"No valid product cards for category {cat}, page {page}")
            ids = tuple(sorted({p["id"] for p in products}))
            if ids in seen:
                raise RuntimeError(f"Repeated product page for category {cat}, page {page}")
            seen.add(ids)
            merge(all_products, products)
            last = max(last, latest_last)
            if last > MAX_PAGES:
                raise RuntimeError("Page cap reached; previous image index retained")
            print(f"Category {cat}: page {page}/{last}, {len(products)} cards", flush=True)
            page += 1
    if not 20 <= len(all_products) <= MAX_PRODUCTS:
        raise RuntimeError("Unexpected total product count")
    return {"schema": 1, "checked_at": dt.datetime.now(dt.timezone.utc).isoformat(),
            "products": sorted(all_products.values(), key=lambda p: int(p["id"]))}

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--output", required=True, type=Path)
    parser.add_argument("--previous", type=Path)
    args = parser.parse_args()
    result = collect()
    if args.previous and args.previous.exists():
        previous = json.loads(args.previous.read_text(encoding="utf-8"))
        if len(result["products"]) < len(previous["products"]) * .65:
            raise RuntimeError("Unexpected catalogue shrinkage; previous image index retained")
    args.output.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"Validated {len(result['products'])} public shop products")

if __name__ == "__main__":
    main()
