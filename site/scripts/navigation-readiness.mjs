import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { load } from 'cheerio';

const NAVIGATION = '.illustrated-directory a[href],.heritage-directory a[href],.restored-link-cloud a[href],.restored-subhub-main[href],.preparation-category-grid a[href],.recipe-extra-card a[href],.articles-grid a[href],.site-header a[href],.site-footer a[href]';
const ORIGIN = 'https://www.sirupyzbylinek.cz';

export async function inspectNavigation(dist) {
  const pages = new Map();
  async function walk(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const file = path.join(directory, entry.name);
      if (entry.isDirectory()) await walk(file);
      else if (file.endsWith('.html')) {
        const relative = path.relative(dist, file).replaceAll(path.sep, '/');
        const route = `/${relative.replace(/index\.html$/u, '')}`;
        const $ = load(await readFile(file, 'utf8'));
        const status = $('[data-editorial-status]').attr('data-editorial-status');
        const state = $('[data-hub-editorial-state]').attr('data-hub-editorial-state');
        const redirect = $('meta[http-equiv="refresh" i]').attr('content')?.match(/url=(.+)$/iu)?.[1];
        pages.set(route, { $, relative, unavailable: status === 'archived' || state === 'empty', state, redirect });
      }
    }
  }
  await walk(dist);
  const targetRoute = (href, from = '/') => {
    try {
      const url = new URL(href, `${ORIGIN}${from}`);
      if (!['sirupyzbylinek.cz', 'www.sirupyzbylinek.cz'].includes(url.hostname)) return null;
      return decodeURIComponent(url.pathname);
    } catch { return null; }
  };
  const unavailable = (href, from = '/', visited = new Set()) => {
    const route = targetRoute(href, from);
    if (!route || visited.has(route)) return false;
    const target = pages.get(route);
    if (!target) return false; // Missing URLs are checked by the existing full-site audit.
    if (target.unavailable) return true;
    if (!target.redirect) return false;
    visited.add(route);
    return unavailable(target.redirect, route, visited);
  };
  const errors = [], badLinks = [];
  let navigationLinks = 0;
  for (const [route, page] of pages) {
    const $ = page.$;
    $(NAVIGATION).each((_, node) => {
      const href = $(node).attr('href');
      navigationLinks += 1;
      if (unavailable(href, route)) {
        badLinks.push({ source: route, target: href });
        errors.push(`${page.relative}: navigace odkazuje na stažený obsah nebo prázdnou rubriku ${href}`);
      }
    });
    $('[data-navigation-ready-count]').each((_, node) => {
      const expected = Number($(node).attr('data-navigation-ready-count'));
      const actual = $(node).children('a[href]').length;
      if (actual !== expected) errors.push(`${page.relative}: počet položek rozcestníku ${expected} neodpovídá ${actual} proklikům`);
    });
    if (page.unavailable && ['empty'].includes(page.state)) {
      if (!($('meta[name="robots"]').attr('content') || '').includes('noindex')) errors.push(`${page.relative}: prázdná rubrika nemá noindex`);
      if ($('.context-ads,.product-feed,.google-ad,main a[rel*="sponsored"]').length) errors.push(`${page.relative}: prázdná rubrika obsahuje reklamu`);
    }
  }
  return { pages, unavailable, errors, badLinks, navigationLinks };
}
