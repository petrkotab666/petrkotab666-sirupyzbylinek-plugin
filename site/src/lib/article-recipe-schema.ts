export function buildArticleRecipeSchema(entry, canonicalUrl, imageUrl) {
  if (!entry.data.recipe) return null;
  const body = entry.body || '';
  const between = (start) => {
    const match = body.match(start);
    if (!match) return '';
    const from = match.index + match[0].length;
    return body.slice(from).split(/^##\s+/m)[0];
  };
  const ingredientsSection = between(/^##\s+(?:Suroviny|Co budete potřebovat)[^\n]*\n/m);
  const methodSection = between(/^##\s+Postup[^\n]*\n/m);
  const ingredients = ingredientsSection.split(/\r?\n/u)
    .filter((line) => /^[-*]\s+/u.test(line))
    .map((line) => line.replace(/^[-*]\s+/u, '').trim());
  const steps = methodSection.split(/\r?\n/u)
    .filter((line) => /^\d+[.)]\s+/u.test(line))
    .map((line) => line.replace(/^\d+[.)]\s+/u, '').trim());
  if (ingredients.length < 2 || steps.length < 2) return null;
  // Explicitly documented timings for two published verified recipes.
  // Never synthesize nutrition, reviews, videos or missing timings.
  const timings = {
    '/pecena-jablka-s-granolou-a-skorici/': { prepTime: 'PT10M', cookTime: 'PT30M', totalTime: 'PT40M', recipeYield: '4 porce' },
  };
  const specified = timings[entry.data.path] || {};
  return {
    '@context': 'https://schema.org',
    '@type': 'Recipe',
    '@id': canonicalUrl + '#recept',
    mainEntityOfPage: canonicalUrl,
    url: canonicalUrl,
    name: entry.data.title,
    description: entry.data.description,
    inLanguage: 'cs-CZ',
    image: [imageUrl],
    author: { '@type': 'Organization', name: 'Redakce Sirupy z bylinek' },
    recipeIngredient: ingredients,
    recipeInstructions: steps.map((text, index) => ({ '@type': 'HowToStep', position: index + 1, text })),
    ...specified,
  };
}
