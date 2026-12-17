# SirupyZBylinek.cz – nový jednotný web

Statický obsahový web v Astro. WordPress zůstává během migrace beze změny jako záloha.

## Lokální spuštění

```bash
npm install
npm run dev
```

## Import stávajícího WordPressu

```bash
npm run import:wordpress
npm run build
```

Import nepoužívá WordPress REST API. Projde veřejnou sitemapu a interní odkazy, převede obsah do Markdownu a stáhne obrázky do `public/media/imported`.

## Cloudflare Pages

- Repository: `petrkotab666/petrkotab666-sirupyzbylinek-plugin`
- Production branch: `main`
- Root directory: `site`
- Build command: `npm run build`
- Build output directory: `dist`
- Node.js: `22`

## Označování reklamy v článcích a příspěvcích

- Používejte krátký, viditelný štítek „Reklama“ přímo u propagované části. Samostatný reklamní blok má vlastní označení; celý reklamní článek označte už na začátku.
- Do běžných článků nevkládejte opakované vysvětlování affiliate systému, provizí ani umístění reklamních prvků. Podrobnosti o financování jsou na stránce O projektu. Respektujte případné zvláštní závazné podmínky konkrétního programu.
- U příspěvku na Facebook s propagací umístěte označení reklamy na začátek hlavního textu. Odkaz na článek i kompletní partnerský odkaz patří do hlavního textu příspěvku.
- Každý komerční proklik z fotografie, názvu, tlačítka či textu musí používat vlastní správný affiliate odkaz. Zkrácení označení reklamy nesmí odstranit sledovací parametry.
- Změna reklamního textu v ověřeném receptu vyžaduje aktualizaci kontrolního otisku a soukromé evidence; samotnou recepturu při této redakční úpravě neměňte.

Nejdříve připojte pouze náhledovou adresu `*.pages.dev`. Doménu `sirupyzbylinek.cz` přepněte až po kontrole URL, obsahu a obrázků.
