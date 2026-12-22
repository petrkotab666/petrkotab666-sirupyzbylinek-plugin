import { load } from 'cheerio';

// Explicitly selected, labelled product cards replace the automatic contextual
// block and inline ads. Validate all three clickable surfaces, not just CSS.
export function selectedPartnerFeed($) {
  const block = $('.article-shell .product-feed[data-partner-selection="explicit"], [data-recipe-page] .product-feed[data-partner-selection="explicit"]');
  if (!block.length) return { present:false, valid:false };
  const cards = block.find('.product-feed-grid--selected .product-card');
  let valid = block.length === 1 && cards.length >= 1
    && /reklama/iu.test(block.find('.ad-heading').text())
    && $('.article-shell .article-ad-label').toArray().every((label) => $(label).text().trim() === 'Reklama')
    && $('.article-shell .context-ads,.article-shell .article-inline-ad,[data-recipe-page] .context-ads,[data-recipe-page] .article-inline-ad').length === 0;
  cards.each((_, el) => {
    const card = $(el);
    const links = card.find('a[href]');
    const hrefs = links.map((_, a) => $(a).attr('href')).get();
    if (links.length !== 3 || new Set(hrefs).size !== 1 || !card.find('a > img[src]').length || !card.find('h3 a[href]').length || !card.find('a.product-button[href]').length || !card.find('.product-description').text().trim()) valid = false;
    links.each((_, a) => {
      const rel = ($(a).attr('rel') || '').split(/\s+/);
      if (!rel.includes('nofollow') || !rel.includes('sponsored')) valid = false;
      try {
        const u = new URL($(a).attr('href'));
        const dest = new URL(u.searchParams.get('desturl') || '');
        if (u.protocol !== 'https:' || u.hostname !== 'ehub.cz' || u.pathname !== '/system/scripts/click.php' || u.searchParams.get('a_aid') !== '6926a50f' || !/^[a-f0-9]{8}$/i.test(u.searchParams.get('a_bid') || '') || dest.protocol !== 'https:') valid = false;
      } catch { valid = false; }
    });
  });
  return { present:true, valid };
}
export function selectedPartnerFeedInHtml(html) { return selectedPartnerFeed(load(html)); }
