#!/usr/bin/env python3
"""Validate generated SEO files without a network connection or dependencies.

Run from any folder: python3 scripts/check_seo.py
For a review-copy elsewhere: python3 scripts/check_seo.py --root PATH
Does not make any external requests or modify the site.
"""
import argparse
from collections import Counter, defaultdict
from html.parser import HTMLParser
import json
from pathlib import Path
import re
from urllib.parse import urljoin
from xml.etree import ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
PAGES = {"ja": "index.html", "en": "en.html", "zh-Hans": "zh-hans.html", "zh-Hant": "zh-hant.html", "ko": "ko.html", "th": "th.html"}
LOCALES = {"ja": "ja_JP", "en": "en_US", "zh-Hans": "zh_CN", "zh-Hant": "zh_TW", "ko": "ko_KR", "th": "th_TH"}
NAME_FIELDS = {"ja": "name", "en": "en", "zh-Hans": "zhHans", "zh-Hant": "zhHant", "ko": "ko", "th": "th"}
PROVISIONAL_STATUS_FIELDS = {"openingHours", "priceRange",
                             "aggregateRating", "review", "geo"}
SM = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
XH = "{http://www.w3.org/1999/xhtml}"

class Scan(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.lang = ""
        self.ids = Counter()
        self.metadata = defaultdict(list)
        self.links = []
        self.langlinks = []
        self.title = []
        self.schemas = []
        self.selected = []
        self.options = []
        self.hrefs = []
        self.headings = []
        self.in_heading = False
        self.card_ids = []
        self.menu_cards = 0
        self.fallback_count = 0
        self.fallback_entries = []
        self.in_head = False
        self.in_title = False
        self.in_json = False
        self.in_fallback = False
        self.in_li = False
        self.buf = ""

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if attrs.get("id"):
            self.ids[attrs["id"]] += 1
        if tag == "html":
            self.lang = attrs.get("lang")
        if tag == "head":
            self.in_head = True
        if tag == "title":
            self.in_title = self.in_head
            self.buf = ""
        if tag == "meta" and self.in_head:
            key = attrs.get("name") or attrs.get("property")
            if key:
                self.metadata[key.lower()].append(attrs.get("content", ""))
        if tag == "link" and self.in_head:
            self.links.append(attrs)
        if tag == "a" and attrs.get("hreflang"):
            self.langlinks.append(attrs)
        if tag == "script" and self.in_head and attrs.get("type") == "application/ld+json":
            self.in_json = True
            self.buf = ""
        if tag == "h1":
            self.headings.append("")
            self.in_heading = True
        if tag == "a" and attrs.get("href"):
            self.hrefs.append(attrs["href"])
        if tag == "button" and "item-main" in attrs.get("class", "").split():
            self.card_ids.append(attrs.get("data-detail"))
        if tag == "option" and attrs.get("value") in PAGES:
            self.options.append(attrs["value"])
        if tag == "option" and "selected" in attrs:
            self.selected.append(attrs.get("value"))
        if tag == "article" and "menu-item" in attrs.get("class", "").split():
            self.menu_cards += 1
        if tag == "div" and attrs.get("id") == "seo-menu-fallback":
            self.in_fallback = True
        if self.in_fallback and tag == "li":
            self.fallback_count += 1
            self.in_li = True
            self.buf = ""

    def handle_endtag(self, tag):
        if tag == "h1":
            self.in_heading = False
        if tag == "head":
            self.in_head = False
        if tag == "title" and self.in_title:
            self.title.append(self.buf.strip())
            self.in_title = False
        if tag == "script" and self.in_json:
            self.schemas.append(json.loads(self.buf))
            self.in_json = False
        if tag == "li" and self.in_li:
            self.fallback_entries.append(self.buf.strip())
            self.in_li = False
        if tag == "div" and self.in_fallback:
            self.in_fallback = False

    def handle_data(self, data):
        if self.in_heading:
            self.headings[-1] += data
        if self.in_title or self.in_json or self.in_li:
            self.buf += data


def require(condition, why):
    if not condition:
        raise ValueError(why)


def jpeg_size(path):
    # Read JPEG SOF dimensions without optional imaging libraries.
    data = path.read_bytes()
    require(data[:2] == b"\xff\xd8", "OG asset is not a JPEG")
    i = 2
    while i < len(data):
        require(data[i] == 0xFF, "Malformed JPEG segment")
        while i < len(data) and data[i] == 0xFF:
            i += 1
        code = data[i]
        i += 1
        if code in (0xD9, 0xDA):
            break
        if code in range(0xD0, 0xD8) or code == 0x01:
            continue
        length = int.from_bytes(data[i:i+2], "big")
        require(length >= 2 and i + length <= len(data), "Malformed JPEG segment length")
        if code in (0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF):
            return int.from_bytes(data[i+5:i+7], "big"), int.from_bytes(data[i+3:i+5], "big")
        i += length
    raise ValueError("Cannot read JPEG dimensions")


def verify_sitemap(file, urls):
    tree = ET.parse(file)
    root = tree.getroot()
    require(root.tag == SM+"urlset", f"{file}: wrong XML root")
    expected = dict(urls, **{"x-default": urls["ja"]})
    rows = root.findall(SM+"url")
    locations = [row.findtext(SM+"loc") for row in rows]
    require(len(rows) == len(urls) and set(locations) == set(urls.values()),
            f"{file}: missing/duplicate/unexpected loc URLs: {locations}")
    for row in rows:
        alternate = [node.attrib for node in row.findall(XH+"link")]
        require(len(alternate) == len(expected) and
                {n.get("hreflang"): n.get("href") for n in alternate} == expected and
                all(n.get("rel")=="alternate" for n in alternate),
                f"{file}: wrong hreflang links for {row.findtext(SM+'loc')}")


def validate(root):
    config = json.loads((root/"seo-publication.json").read_text(encoding="utf-8"))
    mode = config["publication"]
    require(mode in ("preopen", "public"), f"Unknown publication mode: {mode}")
    public = mode == "public"
    base = config["siteUrl"]
    require(base.startswith("https://") and base.endswith("/"), "Invalid config siteUrl")
    urls = {lang: base if lang == "ja" else base+filename for lang, filename in PAGES.items()}
    expected_alt = dict(urls, **{"x-default": urls["ja"]})
    menu = (root/"menu-data.js").read_text(encoding="utf-8")
    items = json.loads(re.search(r"window\.MENU_DATA\s*=\s*(\[.*?\]);", menu, re.S).group(1))
    require(items, "Menu data is empty")
    require(len({item["id"] for item in items}) == len(items), "Duplicate menu ID")
    for item in items:
        for field in NAME_FIELDS.values():
            require(item.get(field, "").strip(), f"Missing {field} translation for {item['id']}")
    # Cross-check against the dish IDs, plate names and photos in the printed menu.
    printed_menu = {
        'F008': ('ドラゴンカルビ', 'grand/01-dragon-kalbi.webp'),  # p. 1
        'F009': ('うるとら焼きすき（卵付き）', 'grand/02-ultra-yakisuki.webp'),  # p. 1
        'F021': ('盛り合わせA（牛カルビ・国産豚バラ・鶏せせり）', 'grand/03-platter-a.webp'),  # p. 2
        'F022': ('盛り合わせB（黒毛和牛四種盛り）', 'grand/04-platter-b.webp'),  # p. 2
        'F006': ('牛ロース', 'grand/05-gyu-rosu.webp'),  # p. 3
        'F007': ('うま塩牛ロース', 'grand/06-umashio-gyu-rosu.webp'),  # p. 3
        'F010': ('うるとらハラミ', 'grand/07-ultra-harami.webp'),  # p. 3
        'F011': ('ねぎ塩ハラミ', 'grand/08-negi-shio-harami.webp'),  # p. 3
        'F004': ('牛カルビ', 'grand/09-gyu-kalbi.webp'),  # p. 3
        'F005': ('うま塩牛カルビ', 'grand/10-umashio-gyu-kalbi.webp'),  # p. 3
        'F013': ('和牛特上カルビ', 'grand/11-wagyu-tokujo-kalbi.webp'),  # p. 4
        'F012': ('和牛カルビ', 'grand/12-wagyu-kalbi.webp'),  # p. 4
        'F014': ('和牛上赤身', 'grand/13-wagyu-jo-akami.webp'),  # p. 4
        'F015': ('和牛中落ちわさび', 'grand/14-wagyu-nakaochi-wasabi.webp'),  # p. 4
        'F026': ('花咲たん塩（1枚）', 'grand/15-hanasaki-tan-shio.webp'),  # p. 5
        'F029': ('タン塩（豚）', 'grand/16-pork-tan-shio.webp'),  # p. 5
        'F028': ('ネギタン塩', 'grand/17-negi-tan-shio.webp'),  # p. 5
        'F027': ('牛タン塩', 'grand/18-gyu-tan-shio.webp'),  # p. 5
        'F037': ('ソーセージ', 'grand/19-sausages.webp'),  # p. 5
        'F018': ('ねぎ塩せせり', 'grand/20-seseri-negi-shio.webp'),  # p. 6
        'F019': ('にんにくタレせせり', 'grand/21-seseri-garlic.webp'),  # p. 6
        'F020': ('旨辛味噌せせり', 'grand/22-seseri-spicy-miso.webp'),  # p. 6
        'F016': ('国産豚バラ', 'grand/23-pork-belly.webp'),  # p. 6
        'F017': ('豚トロ', 'grand/24-pork-neck.webp'),  # p. 6
        'F035': ('生ホルモンMIX（辛口・二人前）', 'grand/25-spicy-horumon-mix.webp'),  # p. 7
        'F035-S': ('生ホルモンMIX（辛口・一人前）', 'grand/25-spicy-horumon-mix.webp'),  # p. 7
        'F031': ('小腸', 'grand/26-small-intestine.webp'),  # p. 7
        'F033': ('レバー', 'grand/27-liver.webp'),  # p. 7
        'F032': ('ハツ', 'grand/28-heart.webp'),  # p. 7
        'F034': ('上ミノ', 'grand/29-premium-tripe.webp'),  # p. 7
        'F042': ('白菜キムチ', 'grand/30-cabbage-kimchi.webp'),  # p. 8
        'F043': ('カクテキ', 'grand/31-kakuteki.webp'),  # p. 8
        'F044': ('キムチ2種盛り', 'grand/32-kimchi-duo.webp'),  # p. 8
        'F046': ('チョレギサラダ', 'grand/33-choregi-salad.webp'),  # p. 8
        'F048': ('サンチュ', 'grand/34-lettuce-wraps.webp'),  # p. 8
        'F049': ('塩昆布きゅうり', 'grand/35-salted-kelp-cucumber.webp'),  # p. 8
        'F047': ('塩昆布キャベツ', 'grand/36-salted-kelp-cabbage.webp'),  # p. 8
        'F050': ('枝豆', 'grand/37-edamame.webp'),  # p. 8
        'F061': ('韓国海苔', 'grand/38-korean-seaweed.webp'),  # p. 8
        'F045': ('ナムル4種盛り', 'grand/39-namul.webp'),  # p. 8
        'F038': ('ニンニクホイル焼き', 'grand/40-garlic-foil.webp'),  # p. 8
        'F040': ('エリンギ', 'grand/41-king-oyster-mushrooms.webp'),  # p. 8
        'F039': ('たまねぎ焼き', 'grand/42-grilled-onion.webp'),  # p. 8
        'F058': ('ライス小', 'grand/43-rice.webp'),  # p. 9
        'F059': ('ライス中', 'grand/43-rice.webp'),  # p. 9
        'F060': ('ライス大', 'grand/43-rice.webp'),  # p. 9
        'F055': ('ビビンバ', 'grand/44-bibimbap.webp'),  # p. 9
        'F057': ('ユッケジャンクッパ', 'grand/45-yukgaejang-rice.webp'),  # p. 9
        'F066': ('ユッケジャンスープ', 'grand/46-yukgaejang-soup.webp'),  # p. 9
        'F063': ('わかめスープ', 'grand/47-seaweed-soup.webp'),  # p. 9
        'F064': ('卵スープ', 'grand/48-egg-soup.webp'),  # p. 9
        'F065': ('わかたまスープ', 'grand/49-seaweed-egg-soup.webp'),  # p. 9
        'F068': ('盛岡冷麺', 'grand/50-morioka-cold-noodles.webp'),  # p. 10
        'F069': ('ユッケジャンラーメン', 'grand/51-yukgaejang-ramen.webp'),  # p. 10
        'F071': ('アイス', 'grand/52-ice-cream.webp'),  # p. 10
        'F072': ('杏仁豆腐', 'grand/53-almond-pudding.webp'),  # p. 10
    }
    photo_index = {key: value[1] for key, value in printed_menu.items()}
    for item in items:
        if item['category'] == 'drinks':
            continue
        dish_id = item['id']
        require(printed_menu.get(dish_id)==(item['name'],item['image']), f"Check printed menu photo for {dish_id}")
        require((root/"assets"/item["image"]).is_file(), f"Missing photo for {dish_id}")
    beef_ids = [item["id"] for item in items if item["category"] == "beef"]
    require(beef_ids[:5] == ["F022","F012","F013","F014","F015"], "Wagyu platter and cuts must lead the beef menu")
    beef = sum(item["category"] == "beef" for item in items)
    seen_titles, seen_desc = set(), set()
    image_url = base+"assets/seo-og.jpg"

    for lang, filename in PAGES.items():
        path = root/filename
        content = path.read_text(encoding="utf-8")
        page = Scan()
        page.feed(content)
        def check(condition, what):
            require(condition, f"{filename}: {what}")
        def one_meta(key):
            values = page.metadata.get(key, [])
            check(len(values)==1 and bool(values[0].strip()), f"{key}: expected 1 populated tag, got {len(values)}")
            return values[0]
        for key in ('F012','F013','F014'):
            featured = re.search(r'<img [^>]*data-dish="' + key + r'"[^>]*>', content)
            check(featured and 'src="assets/'+photo_index[key]+'"' in featured.group(), f"Featured photo mismatch for {key}")
        check(content.count('src="assets/'+photo_index["F022"]+'"') >= 3, "Check platter hero, sharing and menu card")
        check(page.lang == lang, f"Wrong document lang: {page.lang!r}")
        check(Counter(page.options) == Counter(PAGES.keys()), "Language picker must list each language once")
        check(page.selected == [lang], f"Wrong initially selected language: {page.selected}")
        check(len(page.title)==1 and bool(page.title[0]) and page.title[0] not in seen_titles, "Missing/duplicate localized title")
        seen_titles.add(page.title[0])
        desc = one_meta("description")
        check(desc not in seen_desc, "Description not localized")
        seen_desc.add(desc)
        area, dish = {
            "ja": ("苗場","黒毛和牛"), "en": ("Naeba","Wagyu"), "zh-Hans": ("苗场","和牛"),
            "zh-Hant": ("苗場","和牛"), "ko": ("나에바","와규"), "th": ("นาเอบะ","วากิว")
        }[lang]
        check(len(page.headings)==1, "Each page needs a single primary heading")
        for text in (page.title[0], desc, page.headings[0], one_meta("og:title")):
            check(area in text and dish in text, "Missing localized Naeba/Wagyu text in "+text)
        directives = {part.strip().lower() for part in one_meta("robots").split(",")}
        check("follow" in directives and "nofollow" not in directives, "Crawler follows requirement not met")
        check(("index" in directives and "noindex" not in directives) if public else ("noindex" in directives and "index" not in directives),
              f"Meta robots does not match publication={mode}")
        canonical = [a.get("href") for a in page.links if "canonical" in a.get("rel", "").split()]
        check(canonical == [urls[lang]], f"Expected self canonical, got {canonical}")
        alternate = [a for a in page.links if "alternate" in a.get("rel", "").split() and "hreflang" in a]
        check(len(alternate)==len(expected_alt) and
              {a["hreflang"]:a.get("href") for a in alternate}==expected_alt, "Incorrect reciprocal hreflang")
        footer = [a for a in page.langlinks if a.get("hreflang") in PAGES]
        check(len(footer)==len(PAGES) and {a.get("hreflang"):urljoin(urls[lang],a.get("href","")) for a in footer}==urls,
              "Missing usable six-language links")
        check([a.get("hreflang") for a in footer if a.get("aria-current")=="page"]==[lang], "Current locale marker missing")
        for key,value in {
            "og:type":"website", "og:url":urls[lang], "og:locale":LOCALES[lang],
            "og:image":image_url, "og:image:secure_url":image_url, "og:image:type":"image/jpeg",
            "og:image:width":"1200", "og:image:height":"630", "twitter:card":"summary_large_image",
            "twitter:image":image_url, "og:description":desc, "twitter:description":desc
        }.items():
            check(one_meta(key)==value, f"{key}: does not match expected value")
        for key in ("og:title", "og:site_name", "og:image:alt", "twitter:title", "twitter:image:alt"):
            one_meta(key)
        check(set(page.metadata["og:locale:alternate"])==set(LOCALES.values())-{LOCALES[lang]} and
              len(page.metadata["og:locale:alternate"])==len(PAGES)-1, "Wrong alternate social locales")
        check("naeba-yakiniku.leeee333333.chatgpt.site" not in content, "Legacy OG URL remains")
        check(len(page.schemas)==1 and page.schemas[0].get("@context")=="https://schema.org", "Missing/invalid JSON-LD")
        graph=page.schemas[0].get("@graph", [])
        by_type={node.get("@type"):node for node in graph}
        check(len(graph)==3 and set(by_type)=={"Restaurant","WebSite","WebPage"}, "Wrong graph types")
        restaurant=by_type["Restaurant"]
        info=config["restaurant"]
        check(restaurant.get("name")==info["name"] and restaurant.get("alternateName")==info["alternateName"] and
              restaurant.get("url")==base and restaurant.get("@id")==base+"#restaurant" and
              restaurant.get("hasMap")==info["mapUrl"] and info["mapUrl"] in page.hrefs, "Restaurant identity/links mismatch")
        check(all(restaurant.get(key)==urls[lang]+"#menu" for key in ("menu", "hasMenu")) and
              "#menu" in page.hrefs, "Localized restaurant menu target missing")
        profile="https://www.instagram.com/yakiniku.urutora/"
        check(profile in restaurant.get("sameAs", []) and profile in page.hrefs, "Restaurant profile link missing")
        check(any(href.startswith("https://www.google.com/maps/dir/?api=1&destination=") for href in page.hrefs),
              "Missing Google Maps directions")
        check(restaurant.get("image")==[base+"assets/"+name for name in
              (photo_index[k] for k in ("F022","F012","F013","F014","F015"))], "Incorrect restaurant images")
        address=restaurant.get("address", {})
        check(address.get("@type")=="PostalAddress" and all(address.get(key)==info[key] for key in
              ("postalCode","addressRegion","addressLocality","streetAddress","addressCountry")), "Restaurant address mismatch")
        check(bool(restaurant.get("servesCuisine")), "Missing cuisine in Restaurant data")
        # Unverified business fields are forbidden until this validator is
        # intentionally updated together with verified facts.
        check(not PROVISIONAL_STATUS_FIELDS.intersection(restaurant), "Unverified operating field in Restaurant data")
        hours=restaurant.get("openingHoursSpecification", [])
        if info.get("seasonEnd"):
            check(hours==[{"@type":"OpeningHoursSpecification","opens":info["opens"],"closes":info["closes"],
                      "dayOfWeek":["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"],
                      "validFrom":info["openingDay"], "validThrough":info["seasonEnd"]}], "Incorrect seasonal schedule")
        else:
            check("openingHoursSpecification" not in restaurant, "Cannot publish unbounded hours for a seasonal restaurant")
        check(restaurant.get("paymentAccepted")==info["paymentAccepted"], "Incorrect payment methods")
        check(restaurant.get("description")==desc, "Missing seasonal restaurant description")
        rendered_access=re.sub(r"<[^>]*>", "",content.split('<div class="access-info">',1)[1].split('</dl>',1)[0])
        season, card, electronic, qr, lot={
            "ja":("スキーシーズン限定・期間中無休","クレジットカード","電子決済","QRコード決済","砂利の駐車場"),
            "en":("Open daily during ski season only","Credit cards","electronic payments","QR code payments","gravel lot"),
            "zh-Hans":("仅在滑雪季营业，期间每天营业","信用卡","电子支付","扫码支付","碎石停车场"),
            "zh-Hant":("僅於滑雪季營業，期間天天營業","信用卡","電子支付","掃碼支付","碎石停車場"),
            "ko":("스키 시즌에만 매일 영업","신용카드","전자결제","QR 코드","자갈 주차장"),
            "th":("เปิดทุกวันเฉพาะช่วงฤดูสกี","บัตรเครดิต","อิเล็กทรอนิกส์","คิวอาร์โค้ด","ลานกรวด")
        }[lang]
        check(all(key in rendered_access for key in (season,card,electronic,qr,"ゲストハウスハイジ",lot)), "Localized access details incomplete")
        check(season.split("・")[0] in desc, "Season missing from search description")
        check(restaurant.get("telephone")==info["telephone"] and restaurant.get("acceptsReservations") is True, "Phone booking data missing")
        check(content.count('href="tel:'+info["telephone"]+'"')>=3 and 'datetime="'+info["openingDay"]+'"' in content, "Phone CTA or opening date missing")
        check(not any(old in content for old in ("COMING SOON","オープン準備中","提案メニュー","pre-opening menu","former Yakiniku","menu-photos.js?")), "Obsolete pre-launch text or photo bundle")
        check("max-image-preview:large" in directives or not public, "No large image preview")
        webpage=by_type["WebPage"]
        check(webpage.get("inLanguage")==lang and webpage.get("url")==urls[lang] and
              webpage.get("name")==page.title[0] and webpage.get("description")==desc and
              webpage.get("mainEntity", {}).get("@id")==restaurant["@id"] and
              webpage.get("primaryImageOfPage",{}).get("url")==image_url, "WebPage details mismatch")
        check(set(by_type["WebSite"].get("inLanguage", []))==set(PAGES), "WebSite language list mismatch")
        check(all(n==1 for n in page.ids.values()), f"Duplicate ids: {[k for k,n in page.ids.items() if n>1]}")
        for required_id in ("menu","access","visit","menu-results","lang-toggle","seo-menu-fallback"):
            check(page.ids[required_id]==1, f"Missing required id: {required_id}")
        check(page.card_ids==beef_ids, "Initial meal cards do not match the Wagyu-first beef menu")
        check(page.menu_cards==beef, f"Static default beef category has {page.menu_cards}, expected {beef}")
        check(page.fallback_count==len(items), f"JS-disabled menu has {page.fallback_count}, expected {len(items)}")
        expected_names = Counter(item.get(NAME_FIELDS[lang]) or item["name"] for item in items)
        actual_names = Counter(entry.rsplit(" — ",1)[0] for entry in page.fallback_entries)
        check(actual_names == expected_names, "JS-disabled menu names differ from current locale data")
        for item in items:
            name = item[NAME_FIELDS[lang]]
            raw = item['price']
            total = f"¥{raw * 110 // 100:,}"
            inc = {"ja":"（税込"+total+"）","en":"("+total+" incl. tax)","zh-Hans":"（含税"+total+"）","zh-Hant":"（含稅"+total+"）",
                   "ko":"(세금 포함 "+total+")","th":"(รวมภาษี "+total+")"}[lang]
            check(f"{name} — ¥{raw:,} {inc}" in page.fallback_entries, "Wrong price for "+name)
        print(f"PASS {filename}: {lang}, title/metadata, reciprocal language links, JSON-LD, {beef} static cards, {len(items)} price-list entries")

    robots=(root/"robots.txt").read_text(encoding="utf-8")
    require("User-agent: *" in robots and "Allow: /" in robots and "Disallow: /" not in robots, "Robots file blocks crawling")
    if public:
        require(f"Sitemap: {base}sitemap.xml" in robots, "Launch sitemap missing in robots file")
        verify_sitemap(root/"sitemap.xml",urls)
    else:
        require("Sitemap:" not in robots and not (root/"sitemap.xml").exists(), "Pre-opening sitemap must not be advertised as active")
    print(f"PASS robots/sitemap: publication={mode}, six-language XML validated")
    asset=root/"assets/seo-og.jpg"
    require(asset.is_file(), "Missing assets/seo-og.jpg")
    require(jpeg_size(asset)==(1200,630), f"Wrong OG JPEG dimensions: {jpeg_size(asset)}")
    print(f"PASS OG image: JPEG 1200×630, {asset.stat().st_size:,} bytes")

def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument("--root", type=Path, default=ROOT)
    args=p.parse_args()
    try:
        validate(args.root.resolve())
    except (ValueError, KeyError, OSError, ET.ParseError) as exc:
        p.exit(1, f"FAIL: {exc}\n")
    print("All local SEO validation checks passed.")
if __name__=="__main__":
    main()
