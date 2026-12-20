#!/usr/bin/env python3
from __future__ import annotations

from html import unescape
from pathlib import Path
import re
import sys
from urllib.parse import urlsplit

BANNED_VISIBLE_PHRASES = (
    "Rychlé shrnutí článku",
    "hlavní klíčové slovo",
    "SEO 90+",
    "produktový XML feed",
    "affiliate doporučení",
    "Jak z článku vytěžit maximum",
    "SEO a uživatelská hodnota článku",
    "Rychlá kontrola před publikací",
    "související článek z této dávky",
    "Přehnaná očekávání",
    "Příliš mnoho kombinací",
    "Označeno tagem",
    "Vybavení a suroviny pro další domácí recept",
)


def plain_text(value: str) -> str:
    return " ".join(unescape(re.sub(r"<[^>]+>", " ", value)).split())


def visible_page_text(markup: str) -> str:
    main = re.search(r"<main\b[^>]*>([\s\S]*?)</main>", markup, re.I)
    value = main.group(1) if main else markup
    for tag in ("head", "script", "style", "noscript", "template"):
        value = re.sub(rf"<{tag}\b[^>]*>[\s\S]*?</{tag}>", " ", value, flags=re.I)
    return plain_text(re.sub(r"<!--[\s\S]*?-->", " ", value))


def class_token_count(markup: str, token: str) -> int:
    pattern = re.compile(
        rf"\bclass=[\"'][^\"']*(?<![-\w]){re.escape(token)}(?![-\w])[^\"']*[\"']",
        re.I,
    )
    return len(pattern.findall(markup))


def image_sources(markup: str) -> list[str]:
    return re.findall(r"<img\b[^>]*\bsrc=[\"']([^\"']+)[\"'][^>]*>", markup, re.I)


def require(markup: str, marker: str, label: str, errors: list[str]) -> None:
    if marker not in markup:
        errors.append(f"missing {label}: {marker}")


def remove_ad_modules(markup: str) -> str:
    patterns = (
        r"<aside\b[^>]*class=[\"'][^\"']*article-inline-ad[^\"']*[\"'][^>]*>[\s\S]*?</aside>",
        r"<aside\b[^>]*class=[\"'][^\"']*context-ads[^\"']*[\"'][^>]*>[\s\S]*?</aside>",
        r"<section\b[^>]*class=[\"'][^\"']*context-ads[^\"']*[\"'][^>]*>[\s\S]*?</section>",
        r"<section\b[^>]*class=[\"'][^\"']*product-feed[^\"']*[\"'][^>]*>[\s\S]*?</section>",
    )
    cleaned = markup
    for pattern in patterns:
        cleaned = re.sub(pattern, " ", cleaned, flags=re.I)
    return cleaned


def photo_card_images(markup: str) -> list[str]:
    cards = re.findall(
        r"<a\b[^>]*class=[\"'][^\"']*illustrated-directory-card--photo[^\"']*[\"'][^>]*>[\s\S]*?</a>",
        markup,
        re.I,
    )
    result: list[str] = []
    for card in cards:
        sources = image_sources(card)
        if sources:
            result.append(sources[0])
    return result


def article_text_length(markup: str) -> int:
    match = re.search(r"data-article-text-length=[\"'](\d+)[\"']", markup, re.I)
    return int(match.group(1)) if match else 0


def verify_article_advertising(markup: str, label: str, errors: list[str]) -> None:
    status = re.search(r"data-editorial-status=[\"']([^\"']+)[\"']", markup, re.I)
    noncommercial = (status and status.group(1) in ("archived", "safety", "legal")) or class_token_count(markup, "critical-recipe-notice") > 0
    ad_count = sum(class_token_count(markup, token) for token in ("context-ads", "product-feed", "article-inline-ad", "google-ad", "adsbygoogle"))
    if noncommercial:
        if ad_count or re.search(r"\brel=[\"'][^\"']*\bsponsored\b", markup, re.I):
            errors.append(f"{label}: noncommercial content contains advertising")
        return

    modules = list(re.finditer(
        r"<(?P<tag>aside|section)\b[^>]*\bclass=[\"'](?P<classes>[^\"']*(?:context-ads|product-feed)[^\"']*)[\"'][^>]*>(?P<body>[\s\S]*?)</(?P=tag)>",
        markup,
        re.I,
    ))
    if not modules:
        errors.append(f"{label}: missing a labelled functional affiliate module")
    for module in modules:
        body = module.group("body")
        heading = re.search(r"<div\b[^>]*\bclass=[\"'][^\"']*\bad-heading\b[^\"']*[\"'][^>]*>([\s\S]*?)</div>", body, re.I)
        heading_markup = heading.group(1) if heading else ""
        label_match = re.search(r"<span\b[^>]*>([\s\S]*?)</span>", heading_markup, re.I)
        label_text = plain_text(label_match.group(1) if label_match else heading_markup)
        if not re.match(r"reklama(?:\s|$)", label_text, re.I):
            errors.append(f"{label}: affiliate module is not visibly labelled Reklama")
        destinations: set[str] = set()
        for attributes in re.findall(r"<a\b([^>]*)>", body, re.I):
            href = re.search(r"\bhref=[\"']([^\"']*)[\"']", attributes, re.I)
            rel = re.search(r"\brel=[\"']([^\"']*)[\"']", attributes, re.I)
            destination = unescape(href.group(1)).strip() if href else ""
            destinations.add(destination)
            tokens = rel.group(1).split() if rel else []
            if not {"nofollow", "sponsored"}.issubset(tokens):
                errors.append(f"{label}: affiliate link is missing nofollow/sponsored")
            try:
                url = urlsplit(destination)
                if url.scheme != "https" or not url.hostname:
                    raise ValueError("Invalid affiliate URL")
            except ValueError:
                errors.append(f"{label}: invalid affiliate link {destination!r}")
        minimum_links = 2 if "context-ads" in module.group("classes").split() else 1
        if len(destinations) < minimum_links:
            errors.append(f"{label}: affiliate module needs at least {minimum_links} distinct links")

    # This is the site's placement budget, not an AdSense content threshold.
    maximum_modules = 2 if article_text_length(markup) >= 6500 else 1
    affiliate_count = len(modules) + class_token_count(markup, "article-inline-ad")
    if affiliate_count > maximum_modules:
        errors.append(f"{label}: {affiliate_count} affiliate modules exceed the {maximum_modules}-module placement budget")


def main() -> int:
    if len(sys.argv) != 7:
        print(
            "Usage: verify-deployed-article.py VERSION ARTICLE HOME HEALTH RECIPES CLEAN_ARTICLE",
            file=sys.stderr,
        )
        return 2

    version = Path(sys.argv[1]).read_text(encoding="utf-8")
    article = Path(sys.argv[2]).read_text(encoding="utf-8")
    home = Path(sys.argv[3]).read_text(encoding="utf-8")
    health = Path(sys.argv[4]).read_text(encoding="utf-8")
    recipes = Path(sys.argv[5]).read_text(encoding="utf-8")
    clean_article = Path(sys.argv[6]).read_text(encoding="utf-8")

    errors: list[str] = []

    for marker, label in (
        ("expected-restored-natural-pharmacy-cards: 3", "available natural-pharmacy cards marker"),
        ("expected-restored-recipe-cards: 8", "available recipe cards marker"),
        ("expected-navigation-readiness-audit: enabled", "navigation readiness marker"),
        ("expected-unavailable-navigation-links: 0", "unavailable navigation links marker"),
        ("expected-natural-pharmacy-image-format: webp", "natural-pharmacy WebP marker"),
        ("expected-home-herb-game-image: /media/generated/prirodni-lekarna/bylinkova-herna-photo.webp", "home herb-game marker"),
        ("expected-editorial-integrity-audit: enabled", "editorial integrity marker"),
    ):
        if marker not in version:
            errors.append(f"missing {label}")

    kicker_match = re.search(
        r'class=["\'][^"\']*article-kicker[^"\']*["\'][^>]*>([\s\S]*?)</div>',
        article,
        re.I,
    )
    hero_match = re.search(
        r'<img\b[^>]*class=["\'][^"\']*hero-image[^"\']*["\'][^>]*>',
        article,
        re.I,
    )
    hero_src_match = re.search(r'\bsrc=["\']([^"\']+)["\']', hero_match.group(0), re.I) if hero_match else None
    kicker = plain_text(kicker_match.group(1)) if kicker_match else ""
    hero_src = hero_src_match.group(1) if hero_src_match else ""

    if kicker != "Pěstování bylinek":
        errors.append(f"wrong article kicker: {kicker!r}")
    if "/obrazky/clanky/nejcastejsi-chyby-pri-pestovani-bylinek.svg" not in hero_src:
        errors.append(f"wrong unique hero image: {hero_src!r}")
    verify_article_advertising(article, "cultivation article", errors)

    text_length = article_text_length(article)
    inline_count = class_token_count(article, "article-inline-ad")

    require(
        home,
        "/media/generated/prirodni-lekarna/bylinkova-herna-photo.webp",
        "WebP herb-game card",
        errors,
    )
    if "/media/original/home/bylinkova-herna-photo.svg" in home:
        errors.append("home page still references the obsolete herb-game SVG")
    home_cards = class_token_count(home, "illustrated-directory-card--photo")
    if home_cards < 6:
        errors.append(f"home page contains only {home_cards} photographic main cards")

    health_cards = class_token_count(health, "illustrated-directory-card--photo")
    if health_cards != 3:
        errors.append(f"natural pharmacy contains {health_cards} available main cards instead of 3")
    require(health, 'data-navigation-ready-count="3"', "natural-pharmacy ready count", errors)
    health_card_images = photo_card_images(health)
    if len(health_card_images) != 3:
        errors.append(f"natural pharmacy contains {len(health_card_images)} card images instead of 3")
    wrong_health_images = [
        source
        for source in health_card_images
        if "/media/generated/prirodni-lekarna/" not in source
        or not source.split("?", 1)[0].lower().endswith(".webp")
    ]
    if wrong_health_images:
        errors.append("natural-pharmacy card images are not the expected generated WebP set: " + ", ".join(wrong_health_images))

    require(health, "Bylinky přehledně a bezpečně", "natural-pharmacy heading", errors)
    for href in (
        "/nejlepsi-bylinky-na-imunitu-prirodni-ochrana-proti-nemocem/",
        "/nejlepsi-bylinky-na-kasel-a-prudusky-prirodni-pomoc-pri-nachlazeni/",
        "/nejlepsi-bylinky-na-traveni-prirodni-pomoc-pri-nadymani-a-bolestech-bricha/",
    ):
        require(health, f'href="{href}"', f"natural-pharmacy link {href}", errors)

    recipe_cards = class_token_count(recipes, "illustrated-directory-card--photo")
    if recipe_cards != 8:
        errors.append(f"recipes page contains {recipe_cards} available main categories instead of 8")
    require(recipes, 'data-navigation-ready-count="8"', "recipe directory ready count", errors)
    for href in (
        "/domaci-sirupy/", "/recepty-na-domaci-limonady/", "/bylinne-caje/",
        "/bylinne-koupele/", "/bylinne-masti-a-balzamy/", "/bylinne-oleje-a-maceraty/",
        "/bylinne-octy-a-oxymely/", "/bylinky-v-kuchyni-recepty/",
    ):
        require(recipes, f'href="{href}"', f"available recipe category {href}", errors)
    for label, markup in (("home", home), ("natural pharmacy", health), ("recipes", recipes)):
        hrefs = re.findall(r'<a\b[^>]*\bhref=[\"\']([^\"\']+)[\"\']', markup, re.I)
        for href in hrefs:
            if href.startswith(("/tinktury/", "/tinktury-pro-zvirata-2/", "/bylinne-obklady-a-kloktadla/")):
                errors.append(f"{label} still links to an empty category: {href}")
            if href in ("/prirodni-pomocnici-pro-imunitu/", "/prirodni-pomocnici-pro-traveni-a-zazivani/"):
                errors.append(f"{label} still links to a withdrawn article: {href}")

    clean_visible = visible_page_text(clean_article)
    require(clean_article, "Jak uchovat čerstvé bylinky během horkého léta", "rewritten article title", errors)
    require(clean_article, "Bazalku nedávejte do příliš chladné lednice", "specific basil section", errors)
    require(clean_article, "Kdy je lepší bylinky zmrazit", "specific freezing section", errors)
    verify_article_advertising(clean_article, "rewritten article", errors)

    clean_without_ads = remove_ad_modules(clean_article)
    if "ehub.cz/system/scripts/click.php" in clean_without_ads:
        errors.append("raw affiliate links remain outside dedicated advertising modules")
    if re.search(r">\s*\d[\d\s.,]*\s*Kč\s*<", clean_without_ads, re.I):
        errors.append("standalone legacy prices remain outside dedicated advertising modules")

    combined_visible = "\n".join(
        visible_page_text(markup)
        for markup in (article, home, health, recipes, clean_article)
    )
    folded = combined_visible.casefold()
    for phrase in BANNED_VISIBLE_PHRASES:
        if phrase.casefold() in folded:
            errors.append(f"banned visible phrase {phrase!r}")

    if errors:
        print("Deployment verification failed:", file=sys.stderr)
        for error in errors:
            print(f"- {error}", file=sys.stderr)
        return 1

    print(
        "Deployment verified successfully: "
        f"hero={hero_src!r}, article_chars={text_length}, inline_ads={inline_count}, "
        f"home={home_cards}, health={health_cards}, health_card_webp={len(health_card_images)}, "
        f"recipes={recipe_cards}, clean_article_chars={len(clean_visible)}."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
