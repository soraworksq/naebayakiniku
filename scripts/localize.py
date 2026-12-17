"""Render the existing Yakiniku Ultra language attributes at build time.

No additional dependencies. The JavaScript menu and language logic stay active
for normal visitors; server-delivered HTML also contains the localized copy and
the default beef category rather than waiting for app.js.
"""
from html import escape
from html.parser import HTMLParser
import json
import re

LANGUAGES = ("ja", "en", "zh-Hans", "zh-Hant")
NAME_FIELD = {"ja": "name", "en": "en", "zh-Hans": "zhHans", "zh-Hant": "zhHant"}
LABEL = {"ja": "JP", "en": "EN", "zh-Hans": "简", "zh-Hant": "繁"}
CATEGORIES = [
    ("all", "すべて", "All"),
    ("recommended", "おすすめ", "Highlights"),
    ("beef", "牛肉・盛り合わせ", "Beef & platters"),
    ("pork-chicken", "豚肉・鶏肉", "Pork & chicken"),
    ("tongue", "タン", "Tongue"),
    ("hormone", "ホルモン", "Offal"),
    ("grill", "その他の焼き物", "Other grill items"),
    ("side", "サラダ・一品", "Salads & sides"),
    ("rice", "ご飯", "Rice"),
    ("soup", "スープ", "Soups"),
    ("noodles", "麺", "Noodles"),
    ("dessert", "デザート", "Desserts"),
    ("drinks", "ドリンク", "Drinks"),
]
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input",
        "link", "meta", "param", "source", "track", "wbr"}

ARIALABELS = {
    "メインナビゲーション": ("Main navigation", "主导航", "主要導覽"),
    "焼肉うるとら ホーム": ("Yakiniku Ultra home", "焼肉うるとら 首页", "焼肉うるとら 首頁"),
    "言語を選択": ("Choose language", "选择语言", "選擇語言"),
    "食べたいリストを開く": ("Open my picks", "打开想吃清单", "開啟想吃清單"),
    "ナビゲーションを開く": ("Toggle navigation", "打开或关闭导航", "開啟或關閉導覽"),
    "メニューを検索": ("Search the menu", "搜索菜单", "搜尋菜單"),
    "メニューカテゴリ": ("Menu categories", "菜单分类", "菜單分類"),
    "商品詳細": ("Dish details", "菜品详情", "餐點詳情"),
    "閉じる": ("Close", "关闭", "關閉"),
}
ALT_FALLBACKS = {
    "網の上で香ばしく焼き上がるカルビのイメージ": "Illustration of beef kalbi sizzling on a grill",
    "冷えた生ビールのイメージ": "Illustration of chilled draft beer",
}


def _load_json_object(source, pattern):
    match = re.search(pattern, source, re.S)
    if not match:
        raise ValueError("Cannot find source data in JavaScript; check the source format.")
    return json.loads(match.group(1))


def localize_html(html, app_js, menu_js, lang):
    """Translate source HTML for a single locale, retaining original markup and JS hooks."""
    if lang not in LANGUAGES:
        raise ValueError("Unsupported language: " + lang)

    chinese = _load_json_object(app_js, r"const\s+chinese\s*=\s*(\{.*?\});\s*const\s+languages")
    chinese.setdefault("Draft beer", ["生啤酒", "生啤酒"])
    items = _load_json_object(menu_js, r"window\.MENU_DATA\s*=\s*(\[.*?\]);")
    byid = {item["id"]: item for item in items}

    def t(ja, en, hans=None, hant=None):
        if lang == "ja":
            return ja
        if lang == "en":
            return en
        i = 0 if lang == "zh-Hans" else 1
        explicit = [hans, hant][i]
        if explicit is not None:
            return explicit
        return chinese.get(en, [en, en])[i]

    def name_of(item):
        return item.get(NAME_FIELD[lang]) or item["name"]

    def yen(price):
        return f"¥{price:,}"

    def tax(price):
        amount = yen(price * 110 // 100)
        return t(f"（税込{amount}）", f"({amount} incl. tax)", f"（含税{amount}）", f"（含稅{amount}）")

    def category_label(cat):
        for key, ja, en in CATEGORIES:
            if key == cat:
                return t(ja, en)
        return cat

    def menu_tabs():
        return "".join(f'<button class="menu-tab{" is-active" if key == "beef" else ""}" type="button" data-category="{key}" aria-pressed="{str(key == "beef").lower()}">{escape(t(ja, en))}</button>'
                       for key, ja, en in CATEGORIES)

    def menu_cards():
        plus = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>'
        cards = []
        for item in items:
            if item["category"] != "beef":
                continue
            dish = name_of(item)
            secondary = item["name"] if lang == "en" else item["en"]
            detail_label = dish + t("の詳細を見る", ": view details")
            add_label = dish + t("を食べたいリストに追加", ": add to my meal list")
            pair = f'{yen(item["price"])}<small class="with-tax">{escape(tax(item["price"]))}</small>'
            alt = dish + t("のイメージ", " concept image")
            photo = f'<img class="menu-item-photo" src="assets/{escape(item["image"])}" alt="{escape(alt)}" loading="lazy" decoding="async" width="720" height="480">' if item.get("image") else ""
            photo_class = " has-photo" if photo else ""
            cards.append(
                f'<article class="menu-item food{photo_class}"><button class="item-main" type="button" data-detail="{escape(item["id"], quote=True)}" aria-label="{escape(detail_label, quote=True)}">'
                f'{photo}<span class="menu-item-body"><span class="menu-item-title">{escape(dish)}</span><span class="menu-item-en" lang="{"ja" if lang == "en" else "en"}">{escape(secondary)}</span>'
                f'<span class="menu-item-detail"></span><span class="menu-item-bottom"><span class="menu-item-price">{pair}</span></span></span></button>'
                f'<button class="item-add" type="button" data-add="{escape(item["id"], quote=True)}" aria-label="{escape(add_label, quote=True)}">{plus}</button></article>'
            )
        return "".join(cards)

    def noscript_menu():
        message = t("JavaScriptが無効です。全メニューの名称と価格は以下で確認できます。検索と食べたいリストの利用にはJavaScriptを有効にしてください。",
                    "JavaScript is disabled. All dish names and prices are listed below. Enable JavaScript to use menu search and My picks.",
                    "JavaScript 已停用。以下列出了全部菜品名称和价格。请启用 JavaScript 以使用菜单搜索和想吃清单。",
                    "JavaScript 已停用。以下列出全部餐點名稱和價格。請啟用 JavaScript 以使用菜單搜尋與想吃清單。")
        groups = []
        for key, ja, en in CATEGORIES:
            group = [item for item in items if item["category"] == key]
            if group:
                names = "".join(f'<li>{escape(name_of(item))} — {yen(item["price"])} {escape(tax(item["price"]))}</li>' for item in group)
                groups.append(f'<details><summary>{escape(t(ja,en))} ({len(group)})</summary><ul>{names}</ul></details>')
        # Normal JS-enabled design is unaffected. Without JS, disclose which
        # controls do not work and provide the complete textual menu instead.
        return ('<style>#menu-results,#menu-tabs,#menu-count,.menu-toolbar,.menu-results-head{display:none}.reveal{opacity:1!important;transform:none!important}</style>'
                f'<p>{escape(message)}</p>' + "".join(groups))

    line_starts = [0]
    for m in re.finditer("\n", html):
        line_starts.append(m.end())
    patches = []

    def set_attr(raw, key, val):
        # Use only a real HTML attribute, not a data-* attribute suffix.
        pat = r'(?<!\S)' + re.escape(key) + r'\s*=\s*(?:"[^"]*"|\'[^\']*\'|[^\s>]+)'
        attr = f'{key}="{escape(str(val), quote=True)}"'
        if re.search(pat, raw, flags=re.I):
            return re.sub(pat, lambda _: attr, raw, count=1, flags=re.I)
        insert = len(raw) - 2 if raw.endswith("/>") else len(raw) - 1
        return raw[:insert] + " " + attr + raw[insert:]

    def target_content(attrs, tag):
        for key in ("data-display-price", "data-base-number", "data-tax-amount"):
            if key in attrs and attrs[key] in byid:
                amount = byid[attrs[key]]["price"]
                val = {"data-display-price": yen(amount), "data-base-number": f"{amount:,}", "data-tax-amount": tax(amount)}[key]
                return escape(val)
        if "data-ja" in attrs and "data-en" in attrs:
            return escape(t(attrs["data-ja"], attrs["data-en"], attrs.get("data-hans"), attrs.get("data-hant")))
        ident = attrs.get("id")
        if ident == "lang-label":
            return LABEL[lang]
        if ident == "menu-count":
            n = sum(item["category"] == "beef" for item in items)
            category = category_label("beef")
            return escape(t(f"{category} · {n} 品", f"{category} · {n} items", f"{category} · {n} 项", f"{category} · {n} 項"))
        if ident == "menu-tabs":
            return menu_tabs()
        if ident == "menu-results":
            return menu_cards()
        if tag == "noscript":  # Existing menu no-JS note; don't alter unrelated fallbacks.
            return None
        return None

    class Localizer(HTMLParser):
        def __init__(self):
            super().__init__(convert_charrefs=False)
            self.stack = []
            self.in_body = False

        def source_offset(self):
            line, col = self.getpos()
            return line_starts[line-1] + col

        def handle_starttag(self, tag, attributes):
            attrs = dict(attributes)
            raw = self.get_starttag_text()
            start = self.source_offset()
            end = start + len(raw)
            modified = raw
            if tag == "html":
                modified = set_attr(modified, "lang", lang)
            if tag == "body":
                self.in_body = True
            replacement = None
            if self.in_body:
                replacement = target_content(attrs, tag)
                if tag == "noscript" and (attrs.get("id") == "seo-menu-fallback" or any(frame[3].get("id") == "menu" for frame in self.stack)):
                    modified = set_attr(modified, "id", "seo-menu-fallback")
                    attrs["id"] = "seo-menu-fallback"
                if tag == "img" and "data-alt-ja" in attrs:
                    en = attrs.get("data-alt-en", attrs["data-alt-ja"])
                    if en == attrs["data-alt-ja"] and en in ALT_FALLBACKS:
                        en = ALT_FALLBACKS[en]
                        modified = set_attr(modified, "data-alt-en", en)
                    alt = t(attrs["data-alt-ja"], en, attrs.get("data-alt-hans"), attrs.get("data-alt-hant"))
                    modified = set_attr(modified, "alt", alt)
                aria = attrs.get("aria-label")
                if aria and lang != "ja":
                    if attrs.get("data-detail") in byid:
                        label = name_of(byid[attrs["data-detail"]]) + t("の詳細を見る", ": view details")
                        modified = set_attr(modified, "aria-label", label)
                    elif aria in ARIALABELS:
                        modified = set_attr(modified, "aria-label", ARIALABELS[aria][LANGUAGES.index(lang)-1])
                if attrs.get("id") == "menu-search":
                    modified = set_attr(modified, "placeholder", t("カルビ、冷麺、ビール…", "Search kalbi, noodles, beer…", "搜索牛五花、冷面、啤酒…", "搜尋牛五花、冷麵、啤酒…"))
                if tag == "option" and attrs.get("value") in LANGUAGES:
                    modified = re.sub(r"\s+selected(?:\s*=\s*(?:\"[^\"]*\"|'[^']*'|[^\s>]+))?", "", modified, flags=re.I)
                    if attrs["value"] == lang:
                        modified = modified[:-1] + " selected>"
            if modified != raw:
                patches.append((start, end, modified))
            if tag not in VOID:
                self.stack.append((tag, end, replacement, attrs))

        def handle_startendtag(self, tag, attrs):
            self.handle_starttag(tag, attrs)
            if tag not in VOID and self.stack and self.stack[-1][0] == tag:
                self.stack.pop()

        def handle_endtag(self, tag):
            stop = self.source_offset()
            idx = next((i for i in range(len(self.stack)-1, -1, -1) if self.stack[i][0] == tag), None)
            if idx is not None:
                saved_tag, begin, replacement, attrs = self.stack[idx]
                self.stack = self.stack[:idx]
                old = html[begin:stop]
                # Localize precisely the menu's existing no-JS fallback, not
                # language links or another fallback inserted by the builder.
                if tag == "noscript" and (attrs.get("id") == "seo-menu-fallback" or "メニューの検索・全品表示にはJavaScriptを有効にしてください" in old):
                    replacement = noscript_menu()
                if replacement is not None and replacement != old:
                    patches.append((begin, stop, replacement))
            if tag == "body":
                self.in_body = False

    Localizer().feed(html)

    # Replace offsets from right to left, leaving all unrelated source bytes
    # untouched. If a parent replacement contains child patches (e.g. menu
    # notes), use the parent's output and discard the now-obsolete children.
    nonoverlap = []
    for patch in sorted(patches, key=lambda p: (p[0], -p[1])):
        if nonoverlap and patch[0] < nonoverlap[-1][1]:
            if patch[1] <= nonoverlap[-1][1]:
                continue
            raise ValueError("Overlapping localization ranges")
        nonoverlap.append(patch)
    out = html
    for start, end, value in reversed(nonoverlap):
        out = out[:start] + value + out[end:]
    return out
