import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import remarkCleanLegacyContent from './scripts/remark-clean-legacy-content.mjs';

// Include only indexable, reviewed and canonical pages in the sitemap.
// The older WordPress archive stays available at its URLs with noindex,
// but must not be presented to Google as recommended search content.
const root = fileURLToPath(new URL('.', import.meta.url));
const json = (relative) => JSON.parse(readFileSync(join(root, relative), 'utf8'));
const editorial = json('src/data/editorial-review.json');
const digests = json('src/data/reviewed-article-digests.json');
const reviewedRecipes = json('src/data/reviewed-herbal-recipes.json');
const excluded = new Set([...(editorial.archivedPaths || []), ...(editorial.safetyPaths || [])]);
const rewritten = new Set(editorial.rewrittenPaths || []);
const approvedPreparationSlugs = new Set(reviewedRecipes.map(({ slug }) => slug));
const nonArticlePaths = new Set(['/bylinkovy-magazin-rady-tipy-inspirace-bylinkovy-magazin/', '/bylinkovy-magazin/', '/novinky/']);
const lookup = (yaml, key) => {
  const match = yaml.match(new RegExp('^' + key + ':\\s*(.+?)\\s*$', 'm'));
  return match ? match[1].replace(/^["']|["']$/g, '').trim() : '';
};
for (const filename of readdirSync(join(root, 'src/content/articles'))) {
  if (!filename.endsWith('.md')) continue;
  const source = readFileSync(join(root, 'src/content/articles', filename), 'utf8');
  const frontmatter = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!frontmatter) continue;
  const yaml = frontmatter[1], body = source.slice(frontmatter[0].length);
  const path = lookup(yaml, 'path');
  if (!path) continue;
  if (lookup(yaml, 'draft') === 'true' || excluded.has(path) || nonArticlePaths.has(path)) {
    excluded.add(path); continue;
  }
  const expected = digests[path];
  const recipe = expected || lookup(yaml, 'recipe') === 'true' || /^#{2,4}\s+suroviny\b/imu.test(body);
  if (recipe) {
    const editorialText = [lookup(yaml, 'title'), lookup(yaml, 'description'), body]
      .map(value => value.replace(/\s+/gu, ' ').trim()).join('\n');
    if (!expected || createHash('sha256').update(editorialText).digest('hex') !== expected) excluded.add(path);
    continue;
  }
  const visibleText = body.replace(/!\[[^\]]*\]\([^)]*\)/gu, ' ')
    .replace(/\[[^\]]+\]\([^)]*\)/gu, ' ')
    .replace(/<[^>]+>/gu, ' ');
  if (!rewritten.has(path) && visibleText.split(/\s+/u).filter(Boolean).length < 180) excluded.add(path);
}

export default defineConfig({
  site: 'https://www.sirupyzbylinek.cz',
  output: 'static',
  trailingSlash: 'always',
  integrations: [
    sitemap({
      filter: (url) => {
        const path = new URL(url).pathname;
        if (excluded.has(path) || path === '/hledat/' || path === '/404/') return false;
        const preparation = path.match(/^\/bylinne-pripravky\/([^/]+)\/$/);
        if (preparation && !approvedPreparationSlugs.has(preparation[1])) return false;
        // An empty recipe category is not useful as a search landing page.
        if (path === '/bylinne-obklady-a-kloktadla/') return false;
        // The products-only affiliate catalogue stays reachable, but is not a search landing page.
        if (path === '/aktualni-slevy-a-vyhodne-nabidky-pro-bylinkare/') return false;
        return true;
      },
    }),
  ],
  markdown: {
    remarkPlugins: [remarkCleanLegacyContent],
    shikiConfig: { theme: 'github-light' },
  },
});
