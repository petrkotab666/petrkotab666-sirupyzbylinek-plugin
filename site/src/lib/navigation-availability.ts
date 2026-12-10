import { getCollection } from 'astro:content';
import { getPublishedArticles, needsEditorialReview, type ArticleEntry } from './articles';
import { normalizeForHub } from './hub-cards';
import { herbalPreparations, preparationCategories, preparationsByCategory, type PreparationCategory } from '../data/herbal-preparations';
import editorialReview from '../data/editorial-review.json';
import {
  syrupHubCategories, tinctureHubCategories, lemonadeHubCategories,
  animalRecipeHubCategories, animalTinctureHubCategories,
} from '../data/restored-hub-categories';

const animalPattern = /zvirat|pro-psy|pro-psa|pro-kock|slepice|kurat|drubez|pece-o-ledviny-psa/u;
const families = [
  { root: '/domaci-sirupy/', categories: syrupHubCategories, matches: (text: string) => /sirup/u.test(text) && !animalPattern.test(text) },
  { root: '/tinktury/', categories: tinctureHubCategories, matches: (text: string) => /tinktur/u.test(text) && !animalPattern.test(text) },
  { root: '/recepty-na-domaci-limonady/', categories: lemonadeHubCategories, matches: (text: string) => /limonad|ginger-bug|water-kefir|ferment/u.test(text) },
  { root: '/sirupy-a-recepty-pro-zvirata/', categories: animalRecipeHubCategories, matches: (text: string) => animalPattern.test(text) },
  { root: '/tinktury-pro-zvirata-2/', categories: animalTinctureHubCategories, matches: (text: string) => /tinktur/u.test(text) && animalPattern.test(text) },
];

const staticPages = new Set(Object.keys(import.meta.glob('../pages/**/*.astro'))
  .filter((file) => !file.includes('['))
  .map((file) => file.replace('../pages', '').replace(/\/index\.astro$/u, '/').replace(/\.astro$/u, '/')));
const safetyPaths = new Set(editorialReview.safetyPaths);

export function entriesForHub(path: string, articles: ArticleEntry[]) {
  const family = families.find((item) => path.startsWith(item.root));
  const category = family?.categories.find((item) => path === `${family.root}${item.slug}/`);
  if (!family || !category) return [];
  return articles.filter((entry) => {
    if (entry.data.path === path) return false;
    const text = normalizeForHub(`${entry.data.title} ${entry.data.path} ${entry.data.description || ''}`);
    return family.matches(text) && category.pattern.test(text);
  });
}

/** Use the same reviewed content that supplies public pages, never a hard-coded menu size. */
export async function getNavigationAvailability() {
  const [allEntries, published] = await Promise.all([
    getCollection('articles', ({ data }) => !data.draft), getPublishedArticles(),
  ]);
  const articlesByPath = new Map(allEntries.map((entry) => [entry.data.path, entry]));
  const counts = new Map<string, number>();
  for (const [key, meta] of Object.entries(preparationCategories)) {
    counts.set(meta.path, preparationsByCategory(key as PreparationCategory).length);
  }
  for (const family of families) {
    let total = 0;
    for (const category of family.categories) {
      const path = `${family.root}${category.slug}/`;
      const count = entriesForHub(path, published).length;
      counts.set(path, count);
      total += count;
    }
    counts.set(family.root, total);
  }
  // These two main directories also contain reviewed kitchen recipes directly.
  counts.set('/domaci-sirupy/', (counts.get('/domaci-sirupy/') || 0) + preparationsByCategory('sirupy').length);
  counts.set('/recepty-na-domaci-limonady/', (counts.get('/recepty-na-domaci-limonady/') || 0)
    + published.filter((entry) => ['/matovy-sirup-recept/', '/medunkovy-sirup/', '/zazvorovy-sirup-s-citronem/'].includes(entry.data.path)).length);
  const recipePaths = new Set(herbalPreparations.map((recipe) => `/bylinne-pripravky/${recipe.slug}/`));

  const isReady = (href: string) => {
    if (!href.startsWith('/')) return true;
    const path = href.split(/[?#]/u)[0];
    if (counts.has(path)) return (counts.get(path) || 0) > 0;
    if (path.startsWith('/bylinne-pripravky/') && path !== '/bylinne-pripravky/') return recipePaths.has(path);
    // Purpose-built pages take precedence over their retired WordPress source entries.
    if (staticPages.has(path)) return true;
    const article = articlesByPath.get(path);
    return !article || safetyPaths.has(path) || !needsEditorialReview(article);
  };
  return { isReady, counts };
}
