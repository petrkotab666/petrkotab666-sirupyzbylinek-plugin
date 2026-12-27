(()=>{
  'use strict';
  const VERSION='20261003-permanent-mid-bottom-1';
  // NK_PERMANENT_AD_POLICY_20261003:
  // Reklama je v článku, na konci pod veškerým textem a u delších článků
  // se přidávají další sloty s minimálně třemi obsahovými bloky mezi nimi.
  // Jeden slot = jedna reklama; žádné reklamní bloky po každém odstavci.

  function ensureSidebarCatalog(){
    if(document.querySelector('script[src^="/reklamy-sidebar.js"],script[data-nk-sidebar-catalog]')){
      window.__NK_ARTICLE_ADSTREAM_V5__?.rebuild?.();
      return;
    }
    const script=document.createElement('script');
    script.src='/reklamy-sidebar.js?v=20260728-adstream-4';
    script.defer=true;
    script.dataset.nkSidebarCatalog='1';
    script.addEventListener('load',()=>{
      setTimeout(()=>window.__NK_ARTICLE_ADSTREAM_V5__?.rebuild?.(),0);
    },{once:true});
    document.head.appendChild(script);
  }

  function meaningful(node){
    return node instanceof Element &&
      !node.matches('script,style,.tag,.source-list,.next-teaser,.author-box,.article-footer,[data-promos],.featured-cleaning-ad,.nk-horko-feed') &&
      (node.matches('p,ul,ol,table,blockquote,.callout,.factcheck,.numbers,.scenario-grid,.article-photo,.article-figure,h2,h3') ||
       (node.textContent||'').trim().length>=120);
  }

  function context(text){
    const value=String(text||'').toLocaleLowerCase('cs');
    if(/auto|vozidl|doprav|řidič|silnic/.test(value))return 'auto';
    if(/nemocnic|lékař|zdrav|pacient|ambulanc/.test(value))return 'health';
    if(/finance|milion|dotac|náklad|rozpočet|cena|banka|úrok/.test(value))return 'finance';
    if(/byt|dům|domác|stavb|energie|oprava/.test(value))return 'home';
    if(/výlet|dovolen|cestov|hotel|pobyt|koupališt|léto/.test(value))return 'travel';
    if(/internet|televiz|připojen|gaming|hra/.test(value))return 'internet';
    return 'local';
  }

  function desiredSlots(article,candidates){
    const chars=(article.textContent||'').replace(/\s+/g,' ').trim().length;
    if(candidates.length<2||chars<650)return 0;
    if(chars>=20000&&candidates.length>=20)return 5;
    if(chars>=13000&&candidates.length>=15)return 4;
    if(chars>=8000&&candidates.length>=11)return 3;
    if(chars>=4000&&candidates.length>=7)return 2;
    return 1;
  }

  function distribute(){
    const article=document.querySelector('article.article');
    if(!article||typeof renderPromos!=='function')return;
    article.querySelectorAll(':scope > .article-ad-auto,:scope > .article-ad-bottom').forEach(node=>node.remove());

    const children=[...article.children];
    const end=article.querySelector(':scope > .source-list,:scope > .next-teaser,:scope > .author-box,:scope > .article-footer');
    const endIndex=end?children.indexOf(end):children.length;
    const candidates=children.slice(0,endIndex<0?children.length:endIndex)
      .filter(meaningful)
      .filter(node=>!node.matches('.leadtext'));

    const desired=desiredSlots(article,candidates);
    const chosen=[];
    const minIndexGap=3;
    for(let i=0;i<desired;i++){
      const target=Math.round((i+1)*candidates.length/(desired+1))-1;
      let best=-1,bestDistance=Infinity;
      for(let index=0;index<candidates.length;index++){
        if(chosen.some(value=>Math.abs(value-index)<minIndexGap))continue;
        const distance=Math.abs(index-target);
        if(distance<bestDistance){best=index;bestDistance=distance;}
      }
      if(best>=0)chosen.push(best);
    }

    chosen.sort((a,b)=>b-a).forEach((candidateIndex,reverseIndex)=>{
      const actualIndex=chosen.length-1-reverseIndex;
      const anchor=candidates[candidateIndex];
      const box=document.createElement('section');
      box.className='article-ad article-ad-auto';
      box.dataset.promos='';
      box.dataset.context=context((anchor.textContent||'')+' '+(anchor.nextElementSibling?.textContent||''));
      box.dataset.layout=actualIndex%2===0?'banner':'feed';
      box.dataset.count='1';
      box.setAttribute('aria-label','REKLAMA');
      anchor.after(box);
    });

    const bottom=document.createElement('section');
    bottom.className='article-ad article-ad-bottom';
    bottom.dataset.promos='';
    bottom.dataset.context=context(document.title+' '+(article.textContent||''));
    bottom.dataset.layout='banner';
    bottom.dataset.count='1';
    bottom.setAttribute('aria-label','REKLAMA');
    article.appendChild(bottom);

    renderPromos();
    article.dataset.longArticleAds=VERSION;
  }

  function start(){
    ensureSidebarCatalog();
    // Main advertising engine owns article placement. Never rebuild its live ads.
    if(typeof redistributeArticlePromos==='function')return;
    distribute();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});
  else start();
})();