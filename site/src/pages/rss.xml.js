import rss from '@astrojs/rss';
import { herbalPreparations, preparationPath } from '../data/herbal-preparations';

// Only recipes with a documented publication date enter RSS.
const preparationDates = { "hummus-bez-tahini-s-rimskym-kminem": '2027-01-01T07:05:00Z', "fazolova-pomazanka-se-susenymi-bylinkami": '2026-12-31T07:36:00Z', "klikvovo-pomerancova-smes-se-skorici": '2026-12-29T07:33:00Z', "kompot-ze-suseneho-ovoce-se-skorici-a-hrebickem": '2026-12-28T07:42:00Z', "jablecne-pyre-s-klikvou-a-skorici": '2026-12-26T07:45:00Z', 'domaci-kari-smes-z-osmi-druhu-koreni': '2026-12-22T07:20:00Z', 'estragonova-smes-na-dip': '2026-12-23T07:38:00Z', 'provensalska-smes-se-saturejkou': '2026-12-25T07:25:00Z' };
import { cleanDescription, getPublishedArticles } from '../lib/articles';

export async function GET(context) {
  const articles = (await getPublishedArticles()).filter((entry) => entry.data.date);
  return rss({
    title: 'Sirupy z bylinek',
    description: 'Recepty, sběr, pěstování a bezpečné používání bylinek.',
    site: context.site,
    items: [...articles.map((entry) => ({
      title: entry.data.title,
      description: cleanDescription(entry.data.description, entry.body),
      pubDate: entry.data.date,
      link: entry.data.path,
    })), ...herbalPreparations.filter(recipe => preparationDates[recipe.slug]).map(recipe => ({
      title: recipe.title,
      description: recipe.description,
      pubDate: new Date(preparationDates[recipe.slug]),
      link: preparationPath(recipe),
    }))].sort((a,b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime()),
  });
}
