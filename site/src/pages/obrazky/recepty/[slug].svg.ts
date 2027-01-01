import { chickpeaDipArtwork } from '../../../lib/chickpea-dip-artwork';
import { whiteBeanDipArtwork } from '../../../lib/white-bean-dip-artwork';
import { cranberryOrangeArtwork } from '../../../lib/cranberry-orange-artwork';
import { compoteArtwork } from '../../../lib/dried-fruit-compote-artwork';
import { cranberryArtwork } from '../../../lib/cranberry-applesauce-artwork';
import { provenceArtwork } from '../../../lib/provence-artwork';
import { preparationIllustrations, preparationCategories } from '../../../data/herbal-preparations';
import { renderArticleArtwork } from '../../../lib/artwork';

export function getStaticPaths() {
  return preparationIllustrations.map((recipe) => ({ params: { slug: recipe.slug }, props: { recipe } }));
}

export function GET({ props }: { props: { recipe: (typeof preparationIllustrations)[number] } }) {
  const { recipe } = props;
  if (recipe.slug === 'hummus-bez-tahini-s-rimskym-kminem') return new Response(chickpeaDipArtwork, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=31536000, immutable' } });
  if (recipe.slug === 'fazolova-pomazanka-se-susenymi-bylinkami') return new Response(whiteBeanDipArtwork, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=31536000, immutable' } });
  if (recipe.slug === 'klikvovo-pomerancova-smes-se-skorici') return new Response(cranberryOrangeArtwork, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=31536000, immutable' } });
  if (recipe.slug === 'kompot-ze-suseneho-ovoce-se-skorici-a-hrebickem') return new Response(compoteArtwork, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=31536000, immutable' } });
  if (recipe.slug === 'jablecne-pyre-s-klikvou-a-skorici') return new Response(cranberryArtwork, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=31536000, immutable' } });
  if (recipe.slug === 'provensalska-smes-se-saturejkou') return new Response(provenceArtwork, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8', 'Cache-Control': 'public, max-age=31536000, immutable' } });
  const meta = preparationCategories[recipe.category];
  const rawSvg = renderArticleArtwork({
    title: recipe.title,
    key: recipe.slug,
    topic: meta.art,
    subtitle: meta.shortTitle.toUpperCase(),
  });

  // Recipe cards and pages already render the recipe name in HTML. Keep the
  // accessible SVG <title>/<desc>, but remove visible text baked into artwork
  // so headings cannot be duplicated, cropped or unreadable at any breakpoint.
  const svg = rawSvg.replace(/<text\b[^>]*>[\s\S]*?<\/text>/gu, '');

  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=31536000, immutable',
    },
  });
}
