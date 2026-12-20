import { selectedPartnerFeed } from './check-selected-partner-feed.mjs';
import { load } from 'cheerio';
import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const errors = [];

// One functional, labelled affiliate module is sufficient. Short articles and
// reviewed recipes do not need an additional product feed or inline ads.
function verifyAffiliateModules($, relativePath) {
  const previousErrors = errors.length;
  const blocks = $('.context-ads, .product-feed');
  const selected = selectedPartnerFeed($);
  if (selected.present && !selected.valid) errors.push(`${relativePath}: neplatné cílené partnerské nabídky`);
  if (!blocks.length) errors.push(`${relativePath}: chybí označený funkční reklamní modul`);
  blocks.each((_, element) => {
    const block = $(element);
    const links = block.find('a[href]');
    const minimumLinks = block.hasClass('context-ads') ? 2 : 1;
    const destinations = new Set(links.map((_, link) => ($(link).attr('href') || '').trim()).get());
    const heading = block.find('.ad-heading').first();
    const label = heading.children('span').first().text().trim() || heading.clone().children().remove().end().text().trim();
    if (!/^reklama(?:\s|$)/iu.test(label)) errors.push(`${relativePath}: reklamní modul nemá viditelné označení Reklama`);
    if (destinations.size < minimumLinks) errors.push(`${relativePath}: reklamní modul nemá alespoň ${minimumLinks} různé prokliky`);
    links.each((_, anchor) => {
      const link = $(anchor);
      const href = (link.attr('href') || '').trim();
      const rel = (link.attr('rel') || '').split(/\s+/u);
      if (!rel.includes('sponsored') || !rel.includes('nofollow')) errors.push(`${relativePath}: reklamní proklik nemá rel="nofollow sponsored"`);
      try {
        const url = new URL(href);
        if (url.protocol !== 'https:' || !url.hostname) throw new Error('Invalid affiliate URL');
      } catch {
        errors.push(`${relativePath}: nefunkční reklamní odkaz ${JSON.stringify(href)}`);
      }
    });
  });
  return blocks.length > 0 && errors.length === previousErrors;
}

const LEGAL_PATH_PARTS = [
  'kontakt',
  'o-projektu',
  'zasady-pouzivani-souboru-cookies',
  'ochrana-osobnich-udaju',
  'zasady-ochrany-osobnich-udaju',
  'zasady-cookies',
  'vylouceni-odpovednosti',
  'obchodni-podminky',
];

const BROKEN_FEATURE_MARKERS = [
  /jednoduché recepty/iu,
  /bezpečné použití/iu,
  /vhodné i pro děti/iu,
];

async function filesIn(directory) {
  const result = [];
  for (const name of await readdir(directory)) {
    const target = path.join(directory, name);
    const info = await stat(target);
    if (info.isDirectory()) result.push(...await filesIn(target));
    else result.push(target);
  }
  return result;
}

async function readRequired(relativePath) {
  const target = path.join(DIST, relativePath);
  try {
    return await readFile(target, 'utf8');
  } catch {
    errors.push(`${relativePath}: required generated page is missing`);
    return '';
  }
}

function decodeEntities(value = '') {
  return value
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(Number.parseInt(code, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#39;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function plainText(value = '') {
  return decodeEntities(
    value
      .replace(/<script\b[\s\S]*?<\/script>/giu, ' ')
      .replace(/<style\b[\s\S]*?<\/style>/giu, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  );
}

function isLegalPath(relativePath) {
  const normalized = relativePath.toLowerCase();
  return LEGAL_PATH_PARTS.some((part) => normalized.includes(part));
}

function hasContextAds(html) {
  return /class=["'][^"']*\bcontext-ads\b[^"']*["']/iu.test(html);
}

function hasProductFeed(html) {
  return /class=["'][^"']*\bproduct-feed\b[^"']*["']/iu.test(html);
}

function requireMonetization(relativePath, html) {
  if (!html) return false;
  const $ = load(html);
  const editorialStatus = $('[data-editorial-status]').first().attr('data-editorial-status') || '';
  const reviewHub = ['empty', 'limited'].includes($('[data-hub-editorial-state]').attr('data-hub-editorial-state') || '');
  if (isLegalPath(relativePath) || ['archived', 'safety', 'legal'].includes(editorialStatus) || $('[data-archived-preparation]').length || reviewHub) {
    if ($('.context-ads, .product-feed, .article-inline-ad, [data-inline-article-ad], .google-ad, ins.adsbygoogle, main a[rel~="sponsored"]').length) {
      errors.push(`${relativePath}: noncommercial or unfinished content contains advertising`);
    }
    return false;
  }
  return verifyAffiliateModules($, relativePath);
}

function htmlPathForHref(href) {
  const clean = href.split('#')[0].split('?')[0];
  if (!clean || clean === '/') return 'index.html';
  if (/^https?:\/\//iu.test(clean) || clean.startsWith('mailto:') || clean.startsWith('tel:')) return null;
  if (clean.endsWith('.xml')) return clean.replace(/^\//u, '');
  return `${clean.replace(/^\//u, '').replace(/\/$/u, '')}/index.html`;
}

const allGeneratedFiles = await filesIn(DIST);
const htmlFiles = allGeneratedFiles.filter((file) => file.endsWith('.html'));
const allFiles = new Set(allGeneratedFiles.map((file) => path.relative(DIST, file).replaceAll(path.sep, '/')));
const banned = [
  /přepsaný článek se seo strukturou/iu,
  /hlavní klíčové slovo:/iu,
  /produktový xml feed/iu,
  /xml produktový feed/iu,
  /cíl:\s*lepší čitelnost/iu,
  /seo 90\+/iu,
  /rychlé shrnutí článku/iu,
  /rozšiřuje původní krátký článek/iu,
  /affiliate doporučení/iu,
  /interní odkazy/iu,
];

let articlePages = 0;
let monetizedArticlePages = 0;
for (const file of htmlFiles) {
  const html = await readFile(file, 'utf8');
  const visibleText = plainText(html);
  const relative = path.relative(DIST, file).replaceAll(path.sep, '/');

  for (const pattern of banned) {
    if (pattern.test(visibleText)) errors.push(`${relative}: contains banned editorial text ${pattern}`);
  }

  if (BROKEN_FEATURE_MARKERS.every((pattern) => pattern.test(visibleText))) {
    errors.push(`${relative}: contains the broken three-column legacy feature block`);
  }

  if (html.includes('class="article-shell')) {
    articlePages += 1;
    const heroCount = (html.match(/class="hero-image"/g) || []).length;
    if (!isLegalPath(relative) && heroCount !== 1) errors.push(`${relative}: expected one hero image, found ${heroCount}`);
    if (!html.includes('property="og:image"')) errors.push(`${relative}: missing Open Graph image`);
    if (!html.includes('application/ld+json')) errors.push(`${relative}: missing structured data`);

    if (requireMonetization(relative, html)) monetizedArticlePages += 1;
  }
}

const home = await readRequired('index.html');
const magazine = await readRequired('magazin/index.html');
const recipesLanding = await readRequired('osvedcene-recepty/index.html');
const healthLanding = await readRequired('domu/prirodni-lekarna/index.html');
const gamesLanding = await readRequired('bylinkova-herna/index.html');
const memoryGame = await readRequired('bylinkove-pexeso/index.html');
const identifyGame = await readRequired('poznej-bylinku/index.html');
const quizGame = await readRequired('bylinkovy-mistr/index.html');
const dealsLanding = await readRequired('aktualni-slevy-a-vyhodne-nabidky-pro-bylinkare/index.html');

for (const [relative, html] of [
  ['index.html', home],
  ['magazin/index.html', magazine],
  ['osvedcene-recepty/index.html', recipesLanding],
  ['domu/prirodni-lekarna/index.html', healthLanding],
  ['bylinkova-herna/index.html', gamesLanding],
  ['bylinkove-pexeso/index.html', memoryGame],
  ['poznej-bylinku/index.html', identifyGame],
  ['bylinkovy-mistr/index.html', quizGame],
  ['aktualni-slevy-a-vyhodne-nabidky-pro-bylinkare/index.html', dealsLanding],
]) {
  requireMonetization(relative, html);
}

for (const file of htmlFiles) {
  const relative = path.relative(DIST, file).replaceAll(path.sep, '/');
  if (!/^magazin\/(?:\d+\/)?index\.html$/u.test(relative)) continue;
  const html = await readFile(file, 'utf8');
  requireMonetization(relative, html);
}

const cards = (magazine.match(/class="article-card"/g) || []).length;
if (cards > 12) errors.push(`magazin/index.html: expected at most 12 article cards, found ${cards}`);
if (cards === 0) errors.push('magazin/index.html: no article cards found');
const magazineText = plainText(magazine);
if (/kam pokračovat dál/iu.test(magazineText)) errors.push('magazin/index.html: auxiliary block “Kam pokračovat dál” is rendered as an article');
if (/další články,? recepty a témata ze stejné oblasti/iu.test(magazineText)) errors.push('magazin/index.html: auxiliary related-content description is rendered as an article');
for (const oldUtilityTitle of ['Bylinkové pexeso: praktický bezpečný průvodce', 'Poznej bylinku: praktický bezpečný průvodce', 'Bylinkový mistr: praktický bezpečný průvodce', 'Slevy a výhodné nabídky pro bylinkáře']) {
  if (magazineText.includes(oldUtilityTitle)) errors.push(`magazin/index.html: dedicated utility page is still rendered as an article: ${oldUtilityTitle}`);
}

const navMatch = home.match(/<nav\b[^>]*id="main-menu"[^>]*>([\s\S]*?)<\/nav>/iu);
if (!navMatch) {
  errors.push('index.html: main navigation was not rendered');
} else {
  const hrefs = [...navMatch[1].matchAll(/href=["']([^"']+)["']/giu)].map((match) => match[1]);
  const requiredLabels = ['Úvod', 'Sběr bylinek', 'Magazín', 'Herna', 'Recepty', 'Přírodní lékárna', 'Slevy'];
  const navText = plainText(navMatch[1]);
  for (const label of requiredLabels) {
    if (!navText.includes(label)) errors.push(`index.html: navigation is missing ${label}`);
  }
  for (const href of hrefs) {
    const generated = htmlPathForHref(href);
    if (generated && !allFiles.has(generated)) errors.push(`index.html: navigation target ${href} does not generate ${generated}`);
  }
}

const gameLaunchCount = (gamesLanding.match(/class="illustrated-directory-card"/g) || []).length;
if (gameLaunchCount !== 3) errors.push(`bylinkova-herna/index.html: expected 3 playable games, found ${gameLaunchCount}`);
for (const route of ['/bylinkove-pexeso/', '/poznej-bylinku/', '/bylinkovy-mistr/']) {
  if (!gamesLanding.includes(`href="${route}"`)) errors.push(`bylinkova-herna/index.html: missing game link ${route}`);
}
if (!memoryGame.includes('data-game="memory"')) errors.push('bylinkove-pexeso/index.html: memory game interface is missing');
if (!identifyGame.includes('data-game="identify"')) errors.push('poznej-bylinku/index.html: identification game interface is missing');
if (!quizGame.includes('data-game="herb-master"')) errors.push('bylinkovy-mistr/index.html: arcade interface is missing');

const dealCards = (dealsLanding.match(/class="deal-card"/g) || []).length;
const dealImages = (dealsLanding.match(/class="deal-image"/g) || []).length;
const dealPrices = (dealsLanding.match(/class="deal-price"/g) || []).length;
const dealButtons = (dealsLanding.match(/class="product-button"/g) || []).length;
if (dealCards < 8) errors.push(`deals page: expected at least 8 functional product cards, found ${dealCards}`);
if (dealImages !== dealCards) errors.push(`deals page: expected one image link per card, found ${dealImages}/${dealCards}`);
if (dealPrices !== dealCards) errors.push(`deals page: expected one current price per card, found ${dealPrices}/${dealCards}`);
if (dealButtons < dealCards) errors.push(`deals page: expected a clickable button on every card, found ${dealButtons}/${dealCards}`);
const dealsText = plainText(dealsLanding);
if (/načítáme další výhodné nabídky/iu.test(dealsText)) errors.push('deals page: old loading placeholder is still visible');

const cultivation = await readRequired('nejcastejsi-chyby-pri-pestovani-bylinek/index.html');
const cultivationText = plainText(cultivation);
const kickerRaw = cultivation.match(/class="article-kicker"[^>]*>([\s\S]*?)<\/div>/i)?.[1] || '';
const heroTag = cultivation.match(/<img\b[^>]*class="hero-image"[^>]*>/i)?.[0]
  || cultivation.match(/<img\b[^>]*class=["'][^"']*hero-image[^"']*["'][^>]*>/i)?.[0]
  || '';
const heroSrc = heroTag.match(/\bsrc=["']([^"']+)["']/i)?.[1] || '';
const kicker = plainText(kickerRaw);

console.log(`Cultivation render check: kicker=${JSON.stringify(kicker)}; heroSrc=${JSON.stringify(heroSrc)}; contextAds=${hasContextAds(cultivation)}; productFeed=${hasProductFeed(cultivation)}`);

if (kicker !== 'Pěstování bylinek') errors.push(`cultivation article: expected category Pěstování bylinek, rendered ${JSON.stringify(kicker)}`);
if (!heroSrc.includes('/obrazky/clanky/nejcastejsi-chyby-pri-pestovani-bylinek.svg') && !heroSrc.includes('/obrazky/pestovani.svg')) errors.push(`cultivation article: expected unique thematic cultivation image, rendered ${JSON.stringify(heroSrc)}`);
requireMonetization('nejcastejsi-chyby-pri-pestovani-bylinek/index.html', cultivation);
for (const pattern of banned) {
  if (pattern.test(cultivationText)) errors.push(`cultivation article: contains banned text ${pattern}`);
}

const repellent = await readRequired('prirodni-repelenty-proti-komarum-a-klistatum/index.html');
const repellentHeroTag = repellent.match(/<img\b[^>]*class="hero-image"[^>]*>/i)?.[0]
  || repellent.match(/<img\b[^>]*class=["'][^"']*hero-image[^"']*["'][^>]*>/i)?.[0]
  || '';
const repellentHeroSrc = repellentHeroTag.match(/\bsrc=["']([^"']+)["']/i)?.[1] || '';
console.log(`Repellent render check: heroSrc=${JSON.stringify(repellentHeroSrc)}; contextAds=${hasContextAds(repellent)}; productFeed=${hasProductFeed(repellent)}`);
if (!repellentHeroSrc) errors.push('repellent article: missing hero image');
if (/(?:logo|logotyp|brand|kampan|banner|placeholder)/iu.test(repellentHeroSrc)) errors.push(`repellent article: generic or advertising image used as hero: ${JSON.stringify(repellentHeroSrc)}`);
if (!repellentHeroSrc.includes('/obrazky/clanky/prirodni-repelenty-proti-komarum-a-klistatum.svg') && !repellentHeroSrc.includes('/obrazky/repelenty.svg') && !repellentHeroSrc.includes('/prirodni-repelenty-proti-komarum-a-klistatum/')) {
  errors.push(`repellent article: hero is not tied to the article topic: ${JSON.stringify(repellentHeroSrc)}`);
}
requireMonetization('prirodni-repelenty-proti-komarum-a-klistatum/index.html', repellent);

if (articlePages > 0 && monetizedArticlePages === 0) errors.push('site: no published nonlegal article contains a valid affiliate module');

if (errors.length) {
  console.error('\nContent quality audit failed:');
  for (const error of errors) console.error(`- ${error}`);
  process.exitCode = 1;
} else {
  console.log(`Content quality audit passed: ${htmlFiles.length} HTML pages, ${articlePages} article pages, ${monetizedArticlePages} monetized nonlegal article pages, ${cards} cards on magazine page 1, ${gameLaunchCount} games and ${dealCards} deal cards.`);
}
