import { selectedPartnerFeed } from './check-selected-partner-feed.mjs';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import * as cheerio from 'cheerio';
import { inspectNavigation } from './navigation-readiness.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const DIST = path.join(ROOT, 'dist');
const errors = [];
const navigation = await inspectNavigation(DIST);
errors.push(...navigation.errors);
const stats = {
  articlePages: 0,
  criticalSafetyPages: 0,
  longArticles: 0,
  veryLongArticles: 0,
  inlineAdModules: 0,
  duplicateHeroImages: 0,
  repeatedBodyImages: 0,
};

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

async function required(relativePath) {
  try {
    return await readFile(path.join(DIST, relativePath), 'utf8');
  } catch {
    errors.push(`${relativePath}: stránka se nevygenerovala`);
    return '';
  }
}

function requireLinks(relativePath, html, links) {
  for (const link of links) {
    if (navigation.unavailable(link)) {
      if (html.includes(`href="${link}"`)) errors.push(`${relativePath}: stále propaguje prázdnou rubriku ${link}`);
    } else if (!html.includes(`href="${link}"`)) errors.push(`${relativePath}: chybí dostupný odkaz ${link}`);
  }
}

const home = await required('index.html');
const health = await required('domu/prirodni-lekarna/index.html');
const recipes = await required('osvedcene-recepty/index.html');
const tinctures = await required('tinktury/index.html');

if (!home.includes('/media/generated/prirodni-lekarna/bylinkova-herna-photo.webp')) errors.push('index.html: karta Bylinkové herny nepoužívá fotografický WebP obrázek');
if ((home.match(/illustrated-directory-card--photo/g) || []).length < 6) errors.push('index.html: všech šest hlavních karet nemá obrazovou grafiku');

const healthCards = (health.match(/illustrated-directory-card--photo/g) || []).length;
const expectedHealthCards = Number(cheerio.load(health)('.illustrated-directory').attr('data-navigation-ready-count'));
if (!Number.isInteger(expectedHealthCards) || healthCards !== expectedHealthCards || healthCards < 1) errors.push(`Přírodní lékárna: deklarovaný počet dostupných obrazových karet neodpovídá ${healthCards}`);
requireLinks('domu/prirodni-lekarna/index.html', health, [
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
  '/tinktury/tinktury-spanek-nervy/',
  '/tinktury/tinktury-srdce-krevni-obeh/',
  '/sirupy-a-recepty-pro-zvirata/prirodni-lekarna-pro-zvirata/',
]);

const recipeCards = (recipes.match(/illustrated-directory-card--photo/g) || []).length;
const expectedRecipeCards = Number(cheerio.load(recipes)('.illustrated-directory').attr('data-navigation-ready-count'));
if (!Number.isInteger(expectedRecipeCards) || recipeCards !== expectedRecipeCards || recipeCards < 1) errors.push(`Recepty: deklarovaný počet dostupných obrazových karet neodpovídá ${recipeCards}`);
requireLinks('osvedcene-recepty/index.html', recipes, [
  '/domaci-sirupy/',
  '/tinktury/',
  '/recepty-na-domaci-limonady/',
  '/bylinne-caje/',
  '/bylinne-koupele/',
  '/bylinne-masti-a-balzamy/',
  '/bylinne-oleje-a-maceraty/',
  '/bylinne-octy-a-oxymely/',
  '/bylinne-obklady-a-kloktadla/',
  '/bylinky-v-kuchyni-recepty/',
  '/domaci-sirupy/sirupy-na-dychani/',
  '/domaci-sirupy/imunita-a-vitalita/',
  '/tinktury/tinktury-klouby-svaly/',
  '/recepty-na-domaci-limonady/fermentovane-limonady/',
]);

const $tinctures = cheerio.load(tinctures);
const tinctureCards = $tinctures('.heritage-directory__card');
const expectedTinctureCards = Number($tinctures(".heritage-directory__grid").attr("data-navigation-ready-count"));
if (!Number.isInteger(expectedTinctureCards) || tinctureCards.length !== expectedTinctureCards) errors.push(`Tinktury: počet dostupných karet neodpovídá ${tinctureCards.length}`);
const tinctureImages = tinctureCards.find('.heritage-directory__image img').map((_, element) => $tinctures(element).attr('src') || '').get();
if (tinctureImages.some((src) => !src.endsWith('.webp'))) errors.push(`Tinktury: hlavní karty musí používat WebP obrázky, nalezeno ${JSON.stringify(tinctureImages)}`);
if (tinctureImages.some((src) => src.includes('/obrazky/clanky/tinktury--'))) errors.push('Tinktury: na hlavním rozcestníku zůstal generický SVG obrázek');
if (new Set(tinctureImages).size < Math.min(8, tinctureCards.length)) errors.push(`Tinktury: očekáváno alespoň 8 různých fotografických podkladů, nalezeno ${new Set(tinctureImages).size}`);
const tinctureHero = $tinctures('.heritage-hub-hero > img').attr('src') || '';
if (!tinctureHero.endsWith('.webp')) errors.push(`Tinktury: hlavní hero obrázek není WebP (${tinctureHero})`);

const tinctureCategorySlugs = [
  'dychaci-cesty-a-nachlazeni',
  'tinktury-imunita-dychani',
  'tinktury-traveni-metabolismus',
  'tinktury-spanek-nervy',
  'tinktury-srdce-krevni-obeh',
  'tinktury-klouby-svaly',
  'tinktury-mocove-cesty-ledviny',
  'tinktury-zeny-muzi',
  'tinktury-detoxikace-ocista',
];
for (const slug of tinctureCategorySlugs) {
  const relative = `tinktury/${slug}/index.html`;
  const html = await required(relative);
  if (!html) continue;
  const $ = cheerio.load(html);
  const hero = $('.heritage-hub-hero > img').attr('src') || '';
  if (!hero.endsWith('.webp')) errors.push(`${relative}: hero kategorie tinktur není WebP (${hero})`);
}

const allFiles = await filesIn(DIST);
for (const file of allFiles.filter((target) => target.endsWith('.html'))) {
  const html = await readFile(file, 'utf8');
  if (!html.includes('class="article-shell')) continue;
  const relative = path.relative(DIST, file).replaceAll(path.sep, '/');
  const $ = cheerio.load(html);
  const article = $('.article-shell').first();
  const monetizable = $('.context-ads').length > 0 || $('.product-feed').length > 0;
  if (!monetizable) continue;
  stats.articlePages += 1;
  const selected = selectedPartnerFeed($);
  if (selected.present && !selected.valid) errors.push(`${relative}: neplatné cílené partnerské nabídky`);
  if (!selected.present && $('.context-ads').length < 1) errors.push(`${relative}: chybí tematický reklamní blok pod úvodem`);
  if ($('.product-feed').length < 1) errors.push(`${relative}: chybí produktový feed na konci článku`);
  const critical = $('.critical-recipe-notice').length > 0;
  if (critical) stats.criticalSafetyPages += 1;
  const length = Number(article.attr('data-article-text-length') || 0);
  const inlineAds = $('.article-inline-ad').length;
  stats.inlineAdModules += inlineAds;
  if (!critical && !selected.present && length >= 3500) {
    stats.longArticles += 1;
    if (inlineAds < 1) errors.push(`${relative}: článek střední nebo větší délky nemá další reklamu v obsahu`);
  }
  if (!critical && !selected.present && length >= 6500) {
    stats.veryLongArticles += 1;
    if (inlineAds < 2) errors.push(`${relative}: velmi dlouhý článek nemá druhý reklamní modul`);
  }
  const hero = $('.hero-image').first().attr('src');
  const bodyImages = $('.article-content img').map((_, element) => $(element).attr('src')).get().filter(Boolean);
  if (hero && bodyImages.includes(hero)) {
    stats.duplicateHeroImages += 1;
    errors.push(`${relative}: hlavní obrázek se opakuje v těle článku`);
  }
  const seen = new Set();
  for (const src of bodyImages) {
    if (seen.has(src)) {
      stats.repeatedBodyImages += 1;
      errors.push(`${relative}: obrázek ${src} se v těle článku opakuje`);
      break;
    }
    seen.add(src);
  }
}

console.log(`Restoration audit: health cards=${healthCards}, recipe cards=${recipeCards}, tincture cards=${tinctureCards.length}, articles=${stats.articlePages}, critical safety pages=${stats.criticalSafetyPages}, articles with extra ads=${stats.longArticles}, very long=${stats.veryLongArticles}, inline ads=${stats.inlineAdModules}, duplicate heroes=${stats.duplicateHeroImages}, repeated body images=${stats.repeatedBodyImages}.`);
if (errors.length) {
  console.error('Restoration audit failed:');
  errors.slice(0, 160).forEach((error) => console.error(`- ${error}`));
  process.exitCode = 1;
} else {
  console.log('Restoration audit passed: původní rozcestníky, fotografické karty tinktur, obrazová karta herny, reklamy a obrázky článků jsou v pořádku.');
}
