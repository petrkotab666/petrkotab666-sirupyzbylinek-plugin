import type { ArticleEntry } from './articles';

export interface CriticalRecipeNotice {
  title: string;
  explanation: string;
}

const notices: Array<{ pattern: RegExp; notice: CriticalRecipeNotice }> = [
  {
    pattern: /kostival.*(?:sirup|tinktur)|(?:sirup|tinktur).*kostival/u,
    notice: {
      title: 'Rizika vnitřního užívání kostivalu',
      explanation: 'Kostival obsahuje pyrrolizidinové alkaloidy, které mohou při vnitřním užívání poškodit játra. Domácí výroba neumí jejich množství spolehlivě změřit ani odstranit. Proto zde recept k pití nezobrazujeme. Kostival se používá pouze zevně, krátkodobě a ideálně v kontrolovaném přípravku s omezeným obsahem těchto látek.',
    },
  },
  {
    pattern: /vlastovicnik.*(?:sirup|tinktur)|(?:sirup|tinktur).*vlastovicnik/u,
    notice: {
      title: 'Vlaštovičník nepatří do domácího sirupu ani tinktury',
      explanation: 'Vlaštovičník může být při vnitřním užívání toxický a je spojován s poškozením jater. Bez odborného vedení se nemá užívat vnitřně. Čerstvá šťáva navíc dráždí kůži, oči a sliznice.',
    },
  },
  {
    pattern: /arnik.*sirup|sirup.*arnik/u,
    notice: {
      title: 'Arnika není vhodná pro domácí sirup',
      explanation: 'Arnika je určená především pro zevní použití v hotových přípravcích. Vnitřní užití může být toxické a domácí sirup proto není bezpečnou formou.',
    },
  },
  {
    pattern: /(?:kastan|jirovec).*sirup|sirup.*(?:kastan|jirovec)/u,
    notice: {
      title: 'Jírovec se nepřipravuje jako domácí sirup',
      explanation: 'Syrová semena jírovce obsahují problematické látky. Pro vnitřní užití přicházejí v úvahu pouze standardizované léčivé přípravky; domácí sirup není bezpečná náhrada.',
    },
  },
  {
    pattern: /(?:podb[eě]l|dev[eě]tsil).*(?:sirup|tinktur)|(?:sirup|tinktur).*(?:podb[eě]l|dev[eě]tsil)/u,
    notice: {
      title: 'Používejte pouze kontrolované přípravky bez rizikových alkaloidů',
      explanation: 'Podběl a devětsil mohou obsahovat pyrrolizidinové alkaloidy. U domácího receptu nelze zaručit jejich nepřítomnost ani bezpečnou dávku. Návod k vnitřnímu užívání proto nezobrazujeme.',
    },
  },
  {
    pattern: /pelyn[eě]k.*sirup|sirup.*pelyn[eě]k/u,
    notice: {
      title: 'Pelyňkový sirup není vhodný pro běžnou domácí spotřebu',
      explanation: 'Pelyněk obsahuje thujon a vyžaduje přesné omezení dávky i délky užívání. Domácí sladký sirup může snadno zakrýt hořkost, která jinak varuje před nadměrným množstvím.',
    },
  },
  {
    pattern: /rout.*sirup|sirup.*rout/u,
    notice: {
      title: 'Routa není vhodná pro domácí sirup',
      explanation: 'Routa je silně působící rostlina s významnými riziky a není vhodná k běžnému domácímu vnitřnímu užívání. Zvlášť nebezpečná může být v těhotenství.',
    },
  },
];

function normalize(value = '') {
  return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}

export function criticalRecipeNotice(entry: ArticleEntry) {
  const haystack = normalize(`${entry.data.title} ${entry.data.path}`);
  const notice = notices.find(({ pattern }) => pattern.test(haystack))?.notice;
  if (!notice) return;
  const alternatives = haystack.includes('zvirat')
    ? [{ href: '/nebezpecne-byliny-pro-psy-a-kocky/', label: 'Na které byliny a přípravky si dát pozor u psů a koček' }]
    : [
      { href: '/matovy-sirup-recept/', label: 'Mátový sirup do limonády' },
      { href: '/recepty-podle-bylinek/', label: 'Vybrat recept podle bylinky' },
    ];
  return { ...notice, alternatives };
}
