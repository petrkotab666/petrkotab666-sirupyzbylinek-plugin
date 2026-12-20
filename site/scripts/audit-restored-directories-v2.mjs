import { selectedPartnerFeed } from './check-selected-partner-feed.mjs';
import { readFile, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { load } from 'cheerio';
import { inspectNavigation } from './navigation-readiness.mjs';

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
const warnings = [];

const restoredHubs = {
  'domu/sber-bylinek/index.html': {
    minCards: 6,
    requiredLinks: [
      '/domu/sber-bylinek/kdy-sbirat-bylinky/', '/domu/co-sbirat/', '/etika-sberu/',
      '/sber-bylinek/co-nesbirat/', '/kde-a-kam-sbirat-bylinky/', '/domu/sber-bylinek/zpracovani-bylin/',
    ],
  },
  'domu/sber-bylinek/kdy-sbirat-bylinky/index.html': { minCards: 2, requiredLinks: ['/co-sbirat-v-cervnu/', '/jak-spravne-susit-bylinky/'] },
  'domu/co-sbirat/index.html': { minCards: 4, requiredLinks: ['/bylinky-pro-zacatecniky/', '/co-sbirat-v-cervnu/', '/poznej-bylinku/', '/domaci-sirupy/'] },
  'etika-sberu/index.html': { minCards: 2, requiredLinks: ['/jak-uchovat-cerstve-bylinky/', '/domu/prirodni-lekarna/'] },
  'sber-bylinek/co-nesbirat/index.html': { minCards: 4, requiredLinks: ['/poznej-bylinku/', '/nebezpecne-byliny-pro-psy-a-kocky/', '/jak-skladovat-susene-bylinky/', '/domu/prirodni-lekarna/'] },
  'kde-a-kam-sbirat-bylinky/index.html': { minCards: 2, requiredLinks: ['/bylinkovy-kout-na-balkone-nebo-terase/', '/jak-uchovat-cerstve-bylinky/'] },
  'domu/sber-bylinek/zpracovani-bylin/index.html': { minCards: 7 },
  'osvedcene-recepty/index.html': {
    minCards: 8,
    requiredLinks: [
      '/domaci-sirupy/', '/tinktury/', '/recepty-na-domaci-limonady/', '/bylinne-caje/',
      '/bylinne-koupele/', '/bylinne-masti-a-balzamy/', '/bylinne-oleje-a-maceraty/',
      '/bylinne-octy-a-oxymely/', '/bylinne-obklady-a-kloktadla/', '/bylinky-v-kuchyni-recepty/',
      '/sirupy-a-recepty-pro-zvirata/',
    ],
  },
  'domaci-sirupy/index.html': {
    minCards: 3,
    requiredLinks: [
      '/kuchynske-bylinne-sirupy/', '/bezovy-sirup/', '/zazvorovy-sirup-s-citronem/',
      '/domaci-sirupy/sirupy-na-dychani/', '/domaci-sirupy/traveni-a-zazivani/',
      '/domaci-sirupy/imunita-a-vitalita/', '/domaci-sirupy/uklidneni-a-spanek/',
      '/domaci-sirupy/mocove-cesty-a-ledviny/', '/domaci-sirupy/pohybovy-aparat-a-kuze/',
    ],
  },
  'tinktury/index.html': {
    minCards: 0,
    requiredLinks: [
      '/tinktury/dychaci-cesty-a-nachlazeni/', '/tinktury/tinktury-imunita-dychani/',
      '/tinktury/tinktury-traveni-metabolismus/', '/tinktury/tinktury-spanek-nervy/',
      '/tinktury/tinktury-srdce-krevni-obeh/', '/tinktury/tinktury-klouby-svaly/',
      '/tinktury/tinktury-mocove-cesty-ledviny/', '/tinktury/tinktury-zeny-muzi/',
      '/tinktury/tinktury-detoxikace-ocista/',
    ],
  },
  'recepty-na-domaci-limonady/index.html': {
    minCards: 3,
    requiredLinks: [
      '/matovy-sirup-recept/', '/medunkovy-sirup/', '/zazvorovy-sirup-s-citronem/',
      '/recepty-na-domaci-limonady/limonady-ze-sirupu/',
      '/recepty-na-domaci-limonady/limonady-z-bylinneho-vyluhu/',
      '/recepty-na-domaci-limonady/fresh-limonady/',
      '/recepty-na-domaci-limonady/macerovane-limonady/',
      '/recepty-na-domaci-limonady/fermentovane-limonady/',
    ],
  },
  'sirupy-a-recepty-pro-zvirata/index.html': {
    minCards: 2,
    requiredLinks: [
      '/nebezpecne-byliny-pro-psy-a-kocky/',
      '/sirupy-a-recepty-pro-zvirata/dychaci-ustroji-zvirat/',
      '/sirupy-a-recepty-pro-zvirata/imunitni-system-zvirat/',
      '/sirupy-a-recepty-pro-zvirata/klid-a-psychika-zvirat/',
      '/sirupy-a-recepty-pro-zvirata/kuze-a-srst-zvirat/',
      '/sirupy-a-recepty-pro-zvirata/pohybovy-aparat-zvirat/',
      '/sirupy-a-recepty-pro-zvirata/zazivani-zvirat/',
      '/sirupy-a-recepty-pro-zvirata/prirodni-lekarna-pro-zvirata/',
    ],
  },
  'tinktury-pro-zvirata-2/index.html': {
    minCards: 0,
    requiredLinks: [
      '/tinktury-pro-zvirata-2/t-dychaci-ustroji-zvirat/',
      '/tinktury-pro-zvirata-2/t-imunitni-system-zvirat/',
      '/tinktury-pro-zvirata-2/t-klid-a-psychika-zvirat/',
      '/tinktury-pro-zvirata-2/t-kuze-a-srst-zvirat/',
      '/tinktury-pro-zvirata-2/t-pohybovy-aparat-zvirat/',
      '/tinktury-pro-zvirata-2/t-zazivani-zvirat/',
    ],
  },
  'domu/prirodni-lekarna/index.html': {
    minCards: 3,
    requiredLinks: [
      '/nejlepsi-bylinky-na-imunitu-prirodni-ochrana-proti-nemocem/',
      '/nejlepsi-bylinky-na-traveni-prirodni-pomoc-pri-nadymani-a-bolestech-bricha/',
      '/prirodni-pomocnici-pro-imunitu/',
      '/nejlepsi-bylinky-na-kasel-a-prudusky-prirodni-pomoc-pri-nachlazeni/',
      '/prirodni-pomocnici-pro-traveni-a-zazivani/',
      '/nejlepsi-bylinky-na-spanek-a-uklidneni-prirodni-pomoc-pri-nespavosti-a-stresu/',
      '/bylinne-tinktury-na-srdce/',
      '/prirodni-pomocnici-pro-mocove-cesty/',
      '/prirodni-pomocnici-pro-pohybovy-aparat-a-kuzi/',
      '/nejlepsi-bylinky-pro-zeny/',
      '/prirodni-sila-pro-detoxikaci-a-ocistu/',
      '/tinktury/tinktury-imunita-dychani/',
      '/sirupy-a-recepty-pro-zvirata/prirodni-lekarna-pro-zvirata/',
    ],
  },
};

for (const relative of [
  'domaci-sirupy/sirupy-na-dychani/index.html',
  'domaci-sirupy/traveni-a-zazivani/index.html',
  'domaci-sirupy/imunita-a-vitalita/index.html',
  'domaci-sirupy/uklidneni-a-spanek/index.html',
  'domaci-sirupy/mocove-cesty-a-ledviny/index.html',
  'domaci-sirupy/pohybovy-aparat-a-kuze/index.html',
  'tinktury/dychaci-cesty-a-nachlazeni/index.html',
  'tinktury/tinktury-imunita-dychani/index.html',
  'tinktury/tinktury-traveni-metabolismus/index.html',
  'tinktury/tinktury-spanek-nervy/index.html',
  'tinktury/tinktury-srdce-krevni-obeh/index.html',
  'tinktury/tinktury-klouby-svaly/index.html',
  'tinktury/tinktury-mocove-cesty-ledviny/index.html',
  'tinktury/tinktury-zeny-muzi/index.html',
  'tinktury/tinktury-detoxikace-ocista/index.html',
  'recepty-na-domaci-limonady/limonady-ze-sirupu/index.html',
  'recepty-na-domaci-limonady/limonady-z-bylinneho-vyluhu/index.html',
  'recepty-na-domaci-limonady/fresh-limonady/index.html',
  'recepty-na-domaci-limonady/macerovane-limonady/index.html',
  'recepty-na-domaci-limonady/fermentovane-limonady/index.html',
  'sirupy-a-recepty-pro-zvirata/dychaci-ustroji-zvirat/index.html',
  'sirupy-a-recepty-pro-zvirata/imunitni-system-zvirat/index.html',
  'sirupy-a-recepty-pro-zvirata/klid-a-psychika-zvirat/index.html',
  'sirupy-a-recepty-pro-zvirata/kuze-a-srst-zvirat/index.html',
  'sirupy-a-recepty-pro-zvirata/pohybovy-aparat-zvirat/index.html',
  'sirupy-a-recepty-pro-zvirata/zazivani-zvirat/index.html',
  'sirupy-a-recepty-pro-zvirata/prirodni-lekarna-pro-zvirata/index.html',
  'tinktury-pro-zvirata-2/t-dychaci-ustroji-zvirat/index.html',
  'tinktury-pro-zvirata-2/t-imunitni-system-zvirat/index.html',
  'tinktury-pro-zvirata-2/t-klid-a-psychika-zvirat/index.html',
  'tinktury-pro-zvirata-2/t-kuze-a-srst-zvirat/index.html',
  'tinktury-pro-zvirata-2/t-pohybovy-aparat-zvirat/index.html',
  'tinktury-pro-zvirata-2/t-zazivani-zvirat/index.html',
]) restoredHubs[relative] = { minCards: 1 };

const legalParts = ['kontakt', 'o-projektu', 'zasady-pouzivani-souboru-cookies', 'ochrana-osobnich-udaju', 'zasady-ochrany-osobnich-udaju', 'zasady-cookies', 'vylouceni-odpovednosti', 'obchodni-podminky'];

async function walk(directory) {
  const files = [];
  for (const name of await readdir(directory)) {
    const target = path.join(directory, name);
    const info = await stat(target);
    if (info.isDirectory()) files.push(...await walk(target));
    else files.push(target);
  }
  return files;
}

async function requiredHtml(relative) {
  try {
    return await readFile(path.join(DIST, relative), 'utf8');
  } catch {
    errors.push(`${relative}: obnovená stránka se nevygenerovala`);
    return '';
  }
}

function normalizedSrc(value = '') {
  try {
    return new URL(value, 'https://www.sirupyzbylinek.cz').pathname;
  } catch {
    return value.split('?')[0].split('#')[0];
  }
}

function directoryCards($) {
  return $('.illustrated-directory-card, .heritage-directory__card');
}

function cardHasVisual(card) {
  const imageSrc = card.find('.illustrated-directory-art img, .heritage-directory__image img').first().attr('src') || '';
  if (imageSrc) return true;
  return card.find('.illustrated-directory-art .clean-botanical-art, .heritage-directory__image .clean-botanical-art').length > 0;
}

function cardTitle(card) {
  return card.find('.illustrated-directory-copy > strong, .heritage-directory__copy > strong').first().text().trim();
}

function cardButton(card) {
  return card.find('.illustrated-directory-copy > b, .heritage-directory__copy > b').first().text().trim();
}

const navigation = await inspectNavigation(DIST);
errors.push(...navigation.errors);
let restoredCardCount = 0;
let generatedCardVisuals = 0;
for (const [relative, requirement] of Object.entries(restoredHubs)) {
  const html = await requiredHtml(relative);
  if (!html) continue;
  const $ = load(html);
  const cards = directoryCards($);
  restoredCardCount += cards.length;

  if ($('.article-shell').length) errors.push(`${relative}: obnovený rozcestník se stále vykresluje jako běžný článek`);
  if ($('h1').length !== 1) errors.push(`${relative}: očekáván právě jeden H1, nalezeno ${$('h1').length}`);
  if (!$('.heritage-hub-hero__copy, .visual-section-hero-copy').length) errors.push(`${relative}: chybí jednotná centrovaná hlavička rozcestníku`);
  if (!$('.heritage-directory .section-heading.centered-heading, .restored-hub-section .section-heading.centered-heading').length) errors.push(`${relative}: chybí centrovaný nadpis obrazového rozcestníku`);
  const reviewState = $('[data-hub-editorial-state]').attr('data-hub-editorial-state');
  const reviewLimited = reviewState === 'empty' || reviewState === 'limited';
  if (reviewState === 'empty' && (!$('.heritage-directory__review-note').length || !($('meta[name="robots"]').attr('content')||'').includes('noindex'))) errors.push(`${relative}: prázdná rubrika musí mít vysvětlení a noindex`);
  if (reviewLimited && ($('.context-ads,.product-feed,.article-inline-ad,[data-inline-article-ad],.google-ad,ins.adsbygoogle,main a[rel~="sponsored"]').length)) errors.push(`${relative}: rozpracovaná rubrika obsahuje reklamu`);
  if (cards.length < requirement.minCards && reviewState !== 'empty') errors.push(`${relative}: očekáváno nejméně ${requirement.minCards} dostupných obrazových karet, nalezeno ${cards.length}`);
  if (!cards.length && !reviewLimited) errors.push(`${relative}: aktivní rozcestník neobsahuje žádný dostupný proklik`);

  cards.each((index, node) => {
    const card = $(node);
    if (!card.attr('href')) errors.push(`${relative}: karta ${index + 1} nemá odkaz`);
    if (!cardHasVisual(card)) errors.push(`${relative}: karta ${index + 1} nemá obrazovou grafiku`);
    if (card.find('.clean-botanical-art').length) generatedCardVisuals += 1;
    if (!cardTitle(card)) errors.push(`${relative}: karta ${index + 1} nemá nadpis`);
    if (!cardButton(card)) errors.push(`${relative}: karta ${index + 1} nemá tlačítko`);
  });

  for (const href of requirement.requiredLinks || []) {
    if (navigation.unavailable(href)) {
      if ($(`a[href="${href}"]`).length) errors.push(`${relative}: odkaz na nedostupnou rubriku ${href} se stále propaguje`);
    } else if (!$(`a[href="${href}"]`).length) errors.push(`${relative}: chybí povinný dostupný proklik ${href}`);
  }

  if (!reviewLimited) verifyAffiliateModules($, relative);
}

const home = await requiredHtml('index.html');
if (home) {
  const $ = load(home);
  const gameCard = $('.illustrated-directory-card[href="/bylinkova-herna/"]');
  const gameImage = gameCard.find('img').attr('src') || '';
  if (!gameCard.length) errors.push('index.html: chybí karta Bylinková herna');
  if (gameImage !== '/media/generated/prirodni-lekarna/bylinkova-herna-photo.webp') errors.push(`index.html: Bylinková herna nepoužívá sjednocený WebP obrázek, nalezeno ${JSON.stringify(gameImage)}`);
}

const htmlFiles = (await walk(DIST)).filter((file) => file.endsWith('.html'));
let articlePages = 0;
let monetizedArticles = 0;
let duplicateHeroImages = 0;

for (const file of htmlFiles) {
  const html = await readFile(file, 'utf8');
  if (!html.includes('class="article-shell')) continue;
  articlePages += 1;
  const relative = path.relative(DIST, file).replaceAll(path.sep, '/');
  const $ = load(html);
  const isLegal = legalParts.some((part) => relative.includes(part));

  const heroSrc = normalizedSrc($('.article-shell .hero-image').first().attr('src') || '');
  $('.article-shell .article-content img').each((_, node) => {
    const src = normalizedSrc($(node).attr('src') || '');
    if (heroSrc && src === heroSrc) {
      duplicateHeroImages += 1;
      errors.push(`${relative}: hlavní obrázek se opakuje uvnitř textu (${src})`);
    }
  });

  if (isLegal || ['archived','safety','legal'].includes($('.article-shell').attr('data-editorial-status') || '')) {
    if ($('.context-ads,.product-feed,.article-inline-ad,[data-inline-article-ad],.google-ad,ins.adsbygoogle,main a[rel~="sponsored"]').length) errors.push(`${relative}: stažený, bezpečnostní nebo právní článek nesmí obsahovat reklamy`);
    continue;
  }
  if (verifyAffiliateModules($, relative)) monetizedArticles += 1;
}

const report = {
  generatedAt: new Date().toISOString(),
  restoredHubPages: Object.keys(restoredHubs).length,
  restoredDirectoryCards: restoredCardCount,
  navigationLinks: navigation.navigationLinks,
  unavailableNavigationLinks: navigation.badLinks.length,
  generatedCardVisuals,
  articlePages,
  fullyMonetizedNonlegalArticles: monetizedArticles,
  duplicateHeroImages,
  errors,
  warnings,
};

await writeFile(path.join(DIST, 'restored-directories-audit.json'), JSON.stringify(report, null, 2), 'utf8');
await writeFile(path.join(DIST, 'restored-directories-audit.md'), [
  '# Audit obnovených rozcestníků a monetizace', '',
  `- Obnovených hlavních a podřízených rozcestníků: ${report.restoredHubPages}`,
  `- Obrazových karet v obnovených rozcestnících: ${restoredCardCount}`,
  `- Karet s generovanou botanickou grafikou: ${generatedCardVisuals}`,
  `- Článků zkontrolovaných na reklamy a obrázky: ${articlePages}`,
  `- Plně monetizovaných neprávních článků: ${monetizedArticles}`,
  `- Opakovaných hlavních obrázků v textu: ${duplicateHeroImages}`,
  `- Chyb: ${errors.length}`, '', '## Chyby',
  ...(errors.length ? errors.map((error) => `- ${error}`) : ['- Žádné']),
].join('\n'), 'utf8');

console.log(`Restoration audit v2: ${Object.keys(restoredHubs).length} hub pages, ${restoredCardCount} cards (${generatedCardVisuals} generated visuals), ${articlePages} articles, ${monetizedArticles} monetized, ${duplicateHeroImages} duplicate hero images, ${errors.length} errors.`);
if (errors.length) {
  errors.slice(0, 180).forEach((error) => console.error(`ERROR ${error}`));
  process.exitCode = 1;
}
