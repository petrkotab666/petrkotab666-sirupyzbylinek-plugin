# Rozšiřování receptáře Sirupy z bylinek

Cíl: užitečný český receptář podle konkrétních rostlin a způsobu zpracování. Neprohlašovat se za největší bez doložitelného srovnání. Přidávat pouze skutečně zpracované návody, nikoli prázdné stránky nebo mechanické kombinace všech rostlin se všemi výrobky.

## Evidence a další práce
- Veřejné prověřené návody jsou v `src/data/reviewed-herbal-recipes.json`. Starší návrhy zůstávají v `src/data/herbal-preparations.ts` a `src/data/expanded-herbal-recipes.json`. Jejich URL znovu použijte, pokud opravený recept odpovídá původnímu výrobku. Původní články: `src/content/articles/`; zkontrolovat `src/data/editorial-review.json` před opětovným zveřejněním.
- Nový rozcestník podle bylin A–Z ukazuje pouze dostupné recepty. Rozšiřovat seznam definic o nové konkrétní byliny, až budou mít skutečný návod.
- Priorita: estragon, kerblík, pažitka, saturejka, kopr, koriandr, citronová tráva, citronová verbena, bazalka, libeček, majoránka, oregano, meduňka, rozmarýn, tymián, šalvěj; následně běžné kuchyňské byliny a jedlé plody. U méně obvyklých surovin ověřit identitu a vhodnost části rostliny pro daný účel.
- Další výrobky: ovocné přelivy, čerstvé zeleninové směsi, sušené koření, mražené porce, pesto, octy podle ověřené metodiky, jedlé pečivo, suché dekorace. Kosmetiku, tinktury, léčebné a veterinární návody nepřidávat mechanicky; prověřit bezpečnost a vhodnost.
- Před zveřejněním porovnat přesnou recepturu s úplným původním postupem. V neveřejné evidenci uložit autora, adresu, datum kontroly, ověřené parametry a případná omezení. Odkazy ani bibliografii nevkládat do veřejných dat. Popsat suroviny, kroky a konkrétní použití hotového výrobku v poli `use`. Čas, výtěžnost a uchování uvádět, jen pokud jsou doložené. Netvrdit léčivé účinky ani pokojovou trvanlivost bez podkladů.
- U každého nasazení zkontrolovat duplicity, seznam ingrediencí a postup, fotografie nebo označenou ilustraci, vyhledávání, rozcestník A–Z a sitemapu. Zachovat relevantní affiliate nabídky oddělené od návodu; AdSense nespouštět bez schválení a správného CMP.

Po kontrole zapište do `src/data/recipe-verification.json` datum a SHA-256 z UTF-8 výstupu `JSON.stringify(recipe)`. Stejný otisk uložte k podkladům v neveřejné evidenci. Při změně receptu nejdřív znovu ověřte změněný obsah.
