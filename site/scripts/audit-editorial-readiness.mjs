import { readdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import * as cheerio from 'cheerio';
const dist = path.resolve(import.meta.dirname, '../dist');
const ads = '.context-ads,.product-feed,.article-inline-ad,[data-inline-article-ad],.google-ad';
const counts = { published:0, archived:0, safety:0, legal:0, adsLongerThanText:0, shortPublished:0, removedNoindexFromSitemap:0 };
const issues = [], noindex = new Set(), shortPublished = [], adHeavy = [], incompletePublishedRecipes = [];
async function walk(dir) {
  const result = [];
  for (const e of await readdir(dir,{withFileTypes:true})) {
    const p = path.join(dir,e.name);
    if(e.isDirectory()) result.push(...await walk(p)); else result.push(p);
  }
  return result;
}
const files=await walk(dist);
const words = text => (text.match(/[\p{L}\p{N}]+(?:[-’'][\p{L}\p{N}]+)*/gu)||[]).length;
for(const file of files.filter(f=>f.endsWith('.html'))){
  const $=cheerio.load(await readFile(file,'utf8'));
  const robots = $('meta[name="robots"]').attr('content')||'';
  const route=path.relative(dist,file).replace(/\\/gu,'/').replace(/index\.html$/u,'');
  const current='https://www.sirupyzbylinek.cz/'+route;
  if(/\bnoindex\b/u.test(robots)) noindex.add(current);
  const a=$('.article-shell').first();
  if(!a.length)continue;
  const status=a.attr('data-editorial-status') || (/^(zasady-pouzivani-souboru-cookies|vylouceni-odpovednosti|ochrana-osobnich-udaju|zasady-cookies)(\/|$)/u.test(route) ? 'legal' : 'published');
  if(Object.hasOwn(counts,status)) counts[status]++;
  const adWords=words(a.find(ads).text());
  const plain=a.find('.article-content').clone();
  plain.find(ads).remove();
  const bodyWords=words(plain.text());
  if(status==='published') plain.find('h2,h3,h4').each((_,h)=>{
    const heading=$(h).text().trim();
    if(!/^(suroviny|postup přípravy|postup výroby|postup krok za krokem)/iu.test(heading))return;
    const content=$(h).nextUntil('h1,h2,h3,h4').text();
    if(words(content)<6){incompletePublishedRecipes.push({route,heading});issues.push(route+': incomplete recipe section: '+heading);}
  });
  if(status==='archived' && !robots.includes('noindex')) issues.push(route+': missing noindex on withdrawn article');
  if(['archived','safety','legal'].includes(status) && (a.find(ads).length||a.find('a[rel*="sponsored"]').length))issues.push(route+': advertising on noncommercial article');
  if(status==='published' && bodyWords<180){counts.shortPublished++;shortPublished.push({route,bodyWords});}
  if(status==='published' && adWords>bodyWords){counts.adsLongerThanText++;adHeavy.push({route,bodyWords,adWords});}
}
for(const file of files.filter(f=>/^sitemap-\d+\.xml$/u.test(path.basename(f)))){
 const $=cheerio.load(await readFile(file,'utf8'),{xmlMode:true});
 $('url').each((_,e)=>{if(noindex.has($(e).find('loc').text().trim())){$(e).remove();counts.removedNoindexFromSitemap++;}});
 await writeFile(file,$.xml(),'utf8');
}
const report={generatedAt:new Date().toISOString(),counts:{...counts,incompletePublishedRecipes:incompletePublishedRecipes.length},shortPublished,adHeavy,incompletePublishedRecipes,issues,note:'Word counts are diagnostic heuristics, not Google policy thresholds or an editorial accuracy certification.'};
await writeFile(path.join(dist,'editorial-readiness.json'),JSON.stringify(report,null,2)+'\n','utf8');
console.log('Editorial readiness:',JSON.stringify(counts), 'blocking issues:',issues.length);
if(issues.length){console.error(issues.join('\n'));process.exitCode=1;}
