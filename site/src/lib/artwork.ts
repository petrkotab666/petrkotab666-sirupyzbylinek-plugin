export type ArtworkTopic =
  | 'sirup'
  | 'caj'
  | 'koupel'
  | 'mast'
  | 'olej'
  | 'tinktura'
  | 'napoj'
  | 'zavarovani'
  | 'pestovani'
  | 'sber'
  | 'zvirata'
  | 'repelent'
  | 'zdravi'
  | 'bylinky';

interface ArtworkInput {
  title: string;
  key: string;
  topic: ArtworkTopic;
  subtitle?: string;
}

const palettes: Record<ArtworkTopic, [string, string, string, string]> = {
  sirup: ['#f7e5a9', '#d69b36', '#7c3d33', '#174c2b'],
  caj: ['#eee5bf', '#d3a24d', '#7b5131', '#244f2e'],
  koupel: ['#dcebe3', '#8dbdb0', '#4f7f80', '#1b4b3b'],
  mast: ['#f2e2c3', '#d8a860', '#8d633c', '#2d5a35'],
  olej: ['#f6e6b8', '#e0a62d', '#8f5c24', '#305b31'],
  tinktura: ['#e4dded', '#9273a9', '#5a3d6b', '#234b2c'],
  napoj: ['#dceacb', '#84ad61', '#45764b', '#173e25'],
  zavarovani: ['#f2dfc2', '#c98743', '#89493d', '#274c2f'],
  pestovani: ['#dce8bd', '#8db56b', '#4e7a3e', '#173f25'],
  sber: ['#e7e2bd', '#c6a355', '#6d6437', '#1d4a2a'],
  zvirata: ['#e9dfcc', '#c58b5d', '#7e5d48', '#264d31'],
  repelent: ['#d7e7dc', '#80aa8e', '#3c6e58', '#173f2b'],
  zdravi: ['#e6ead5', '#9caf74', '#5d7448', '#244b30'],
  bylinky: ['#e7edcf', '#91b36d', '#557b44', '#18462a'],
};

function hashString(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function escapeXml(value = '') {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function splitTitle(title: string) {
  const words = title.trim().split(/\s+/u);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length > 31 && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
    if (lines.length === 2) break;
  }
  if (current && lines.length < 3) lines.push(current);
  const used = lines.join(' ').split(/\s+/u).length;
  if (used < words.length && lines.length) lines[lines.length - 1] = `${lines.at(-1)?.replace(/[.…]+$/u, '')}…`;
  return lines.slice(0, 3);
}

function leafStem(x: number, y: number, scale = 1, flip = 1) {
  return `<g transform="translate(${x} ${y}) scale(${scale * flip} ${scale})" stroke="#244f2e" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M0 154C3 104 8 53 27 0" fill="none"/>
    <path d="M20 31C-4 28-18 15-22-4C2-7 23 5 31 24Z" fill="#7faa5c"/>
    <path d="M13 72C-14 73-31 61-39 42C-13 34 11 46 23 65Z" fill="#91bb6e"/>
    <path d="M8 115C-17 121-37 112-48 95C-25 82 1 90 15 107Z" fill="#67974d"/>
  </g>`;
}

function centralIcon(topic: ArtworkTopic, primary: string, dark: string) {
  const common = `stroke="${dark}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"`;
  if (topic === 'sirup' || topic === 'olej' || topic === 'tinktura') {
    const fill = topic === 'tinktura' ? '#7b4b7c' : topic === 'olej' ? '#e1a72f' : '#b84d4f';
    return `<g transform="translate(485 154)" filter="url(#shadow)">
      <rect x="55" y="0" width="70" height="56" rx="13" fill="${primary}" ${common}/>
      <path d="M43 49H137L126 254C124 284 109 302 90 302S56 284 54 254Z" fill="#fff8df" ${common}/>
      <path d="M63 131H117V272H63Z" rx="22" fill="${fill}" opacity=".92"/>
      <path d="M70 164H110" ${common} opacity=".35"/>
    </g>`;
  }
  if (topic === 'caj' || topic === 'napoj') {
    return `<g transform="translate(430 183)" filter="url(#shadow)" ${common}>
      <path d="M38 38H220L199 232C196 259 181 273 157 273H99C75 273 60 259 57 232Z" fill="#fff8df"/>
      <path d="M57 85H201L190 228C188 242 178 251 163 251H94C80 251 70 242 68 228Z" fill="${primary}" opacity=".82"/>
      <path d="M218 83C285 77 293 191 226 204" fill="none"/>
      <path d="M92 8C86-17 101-35 124-43M145 7C143-17 158-31 178-38" fill="none" opacity=".65"/>
    </g>`;
  }
  if (topic === 'koupel') {
    return `<g transform="translate(390 225)" filter="url(#shadow)" ${common}>
      <path d="M0 45H300L272 183C267 211 248 226 220 226H80C52 226 33 211 28 183Z" fill="#f7f0d9"/>
      <path d="M30 45C44 12 82 4 111 28C140-1 188 3 210 34C237 8 280 17 290 45Z" fill="#e8f6ee"/>
      <path d="M35 225V260M265 225V260"/>
      <circle cx="74" cy="25" r="18" fill="#ffffff" opacity=".8"/>
      <circle cx="118" cy="11" r="13" fill="#ffffff" opacity=".8"/>
    </g>`;
  }
  if (topic === 'mast') {
    return `<g transform="translate(430 187)" filter="url(#shadow)" ${common}>
      <ellipse cx="145" cy="258" rx="122" ry="25" fill="#26472d" opacity=".15" stroke="none"/>
      <path d="M35 84H255L236 248H54Z" fill="#fff8df"/>
      <rect x="18" y="42" width="254" height="62" rx="24" fill="${primary}"/>
      <rect x="78" y="132" width="134" height="72" rx="18" fill="#ffffff" opacity=".72" stroke="none"/>
      <path d="M102 168H188" opacity=".45"/>
    </g>`;
  }
  if (topic === 'zavarovani') {
    return `<g transform="translate(416 148)" filter="url(#shadow)" ${common}>
      <rect x="32" y="35" width="222" height="50" rx="17" fill="${primary}"/>
      <path d="M47 82H239L226 294H60Z" fill="#fff8df"/>
      <path d="M70 132H215V270H70Z" fill="#b64e55" opacity=".83" stroke="none"/>
      <path d="M82 179H203" opacity=".35"/>
    </g>`;
  }
  if (topic === 'pestovani') {
    return `<g transform="translate(414 176)" filter="url(#shadow)" ${common}>
      <path d="M38 126H276L245 294H69Z" fill="#c98445"/>
      <path d="M89 126C93 66 135 23 157 0C183 31 215 75 221 126" fill="#8fba68"/>
      <path d="M157 123V35"/>
      <path d="M157 73C112 72 90 50 80 22C122 13 153 34 166 62Z" fill="#6da052"/>
      <path d="M159 98C199 98 225 78 238 50C201 38 170 55 153 83Z" fill="#82b361"/>
    </g>`;
  }
  if (topic === 'zvirata') {
    return `<g transform="translate(422 175)" filter="url(#shadow)" fill="${primary}" ${common}>
      <ellipse cx="145" cy="178" rx="91" ry="76"/>
      <circle cx="76" cy="83" r="37"/>
      <circle cx="145" cy="49" r="42"/>
      <circle cx="218" cy="83" r="37"/>
      <circle cx="46" cy="146" r="32"/>
      <circle cx="245" cy="146" r="32"/>
    </g>`;
  }
  if (topic === 'repelent') {
    return `<g transform="translate(440 155)" filter="url(#shadow)" ${common}>
      <ellipse cx="145" cy="150" rx="54" ry="96" fill="${primary}"/>
      <path d="M91 112C34 78 2 93 0 132C8 173 49 184 93 160M197 112C254 78 286 93 288 132C280 173 239 184 195 160" fill="#f5f0ce"/>
      <circle cx="145" cy="50" r="35" fill="#fff8df"/>
      <path d="M123 26L99 0M167 26L191 0M91 130L36 111M197 130L252 111M100 191L50 222M188 191L238 222" fill="none"/>
    </g>`;
  }
  if (topic === 'sber') {
    return `<g transform="translate(397 170)" filter="url(#shadow)" ${common}>
      <path d="M28 115H288L258 286H58Z" fill="#d59648"/>
      <path d="M83 115C88 36 228 36 233 115" fill="none" stroke-width="13"/>
      <path d="M75 157H268M67 204H263" opacity=".35"/>
    </g>`;
  }
  return `<g transform="translate(442 155)" filter="url(#shadow)">${leafStem(80, 30, 1.25, 1)}${leafStem(205, 40, 1.05, -1)}</g>`;
}

export function inferArtworkTopic(value = ''): ArtworkTopic {
  const normalized = value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  if (/koupel|lazen|sol do koupele/u.test(normalized)) return 'koupel';
  if (/mast|balzam|pomada|krem/u.test(normalized)) return 'mast';
  if (/olej|macerat/u.test(normalized)) return 'olej';
  if (/caj|nalev/u.test(normalized)) return 'caj';
  if (/tinktur|kapky|lihove/u.test(normalized)) return 'tinktura';
  if (/sirup|med|oxymel/u.test(normalized)) return 'sirup';
  if (/limonad|napoj|smoothie|koktejl/u.test(normalized)) return 'napoj';
  if (/zavar|sklenic|dzem|marmelad|kompot/u.test(normalized)) return 'zavarovani';
  if (/pestov|zahon|kvetinac|substrat|sazen/u.test(normalized)) return 'pestovani';
  if (/sber|sbirat|susit|herbar/u.test(normalized)) return 'sber';
  if (/pes|kock|zvir|slep|kurat|drubez|kun|kralik/u.test(normalized)) return 'zvirata';
  if (/repelent|komar|klist|hmyz/u.test(normalized)) return 'repelent';
  if (/zdravi|imunit|kasel|traven|spanek|bolest/u.test(normalized)) return 'zdravi';
  return 'bylinky';
}

export function renderArticleArtwork({ title, key, topic, subtitle = 'SIRUPY Z BYLINEK' }: ArtworkInput) {
  if (key === 'estragonova-smes-na-dip' || key === 'estragonova-smes-na-dip-scene') return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" role="img" aria-labelledby="title desc"><title id="title">Estragonová suchá směs a zeleninový dip</title><desc id="desc">Původní stylizovaná ilustrace skleničky se sušenými bylinkami a misky krémového dipu se zeleninovými proužky.</desc><defs><linearGradient id="wood" x2="0" y2="1"><stop stop-color="#f8efdb"/><stop offset="1" stop-color="#e0cba6"/></linearGradient><radialGradient id="cream"><stop stop-color="#fffdf3"/><stop offset="1" stop-color="#eee1c6"/></radialGradient><pattern id="linen" width="11" height="11" patternUnits="userSpaceOnUse"><path d="M0 0h11M0 0v11" stroke="#fff9ed" stroke-opacity=".23" stroke-width="1"/></pattern></defs><rect width="1200" height="675" fill="url(#wood)"/><path d="M0 110H1200M0 270H1200M0 430H1200M0 590H1200" stroke="#c7a77b" opacity=".38" stroke-width="3"/><rect x="580" y="115" width="535" height="530" rx="36" fill="#6e8b69" opacity=".92"/><rect x="580" y="115" width="535" height="530" rx="36" fill="url(#linen)"/><ellipse cx="342" cy="505" rx="160" ry="35" fill="#765e43" opacity=".18"/><rect x="218" y="165" width="224" height="338" rx="49" fill="#f3f5e1" fill-opacity=".72" stroke="#8da487" stroke-width="5"/><rect x="232" y="245" width="196" height="238" rx="30" fill="#768354" opacity=".6"/><ellipse cx="330" cy="324" rx="106" ry="83" fill="#8a935d"/><ellipse cx="340" cy="324" rx="3" ry="2" transform="rotate(0 340 324)" fill="#556641"/><ellipse cx="316" cy="333" rx="4" ry="3" transform="rotate(47 316 333)" fill="#788049"/><ellipse cx="332" cy="307" rx="5" ry="4" transform="rotate(94 332 307)" fill="#a3a464"/><ellipse cx="345" cy="339" rx="6" ry="2" transform="rotate(141 345 339)" fill="#b3a16a"/><ellipse cx="303" cy="320" rx="7" ry="3" transform="rotate(8 303 320)" fill="#556641"/><ellipse cx="355" cy="312" rx="3" ry="4" transform="rotate(55 355 312)" fill="#788049"/><ellipse cx="322" cy="347" rx="4" ry="2" transform="rotate(102 322 347)" fill="#a3a464"/><ellipse cx="315" cy="302" rx="5" ry="3" transform="rotate(149 315 302)" fill="#b3a16a"/><ellipse cx="363" cy="333" rx="6" ry="4" transform="rotate(16 363 333)" fill="#556641"/><ellipse cx="296" cy="334" rx="7" ry="2" transform="rotate(63 296 334)" fill="#788049"/><ellipse cx="346" cy="299" rx="3" ry="3" transform="rotate(110 346 299)" fill="#a3a464"/><ellipse cx="342" cy="352" rx="4" ry="4" transform="rotate(157 342 352)" fill="#b3a16a"/><ellipse cx="295" cy="309" rx="5" ry="2" transform="rotate(24 295 309)" fill="#556641"/><ellipse cx="371" cy="317" rx="6" ry="3" transform="rotate(71 371 317)" fill="#788049"/><ellipse cx="305" cy="350" rx="7" ry="4" transform="rotate(118 305 350)" fill="#a3a464"/><ellipse cx="324" cy="291" rx="3" ry="2" transform="rotate(165 324 291)" fill="#b3a16a"/><ellipse cx="365" cy="346" rx="4" ry="3" transform="rotate(32 365 346)" fill="#556641"/><ellipse cx="283" cy="325" rx="5" ry="4" transform="rotate(79 283 325)" fill="#788049"/><ellipse cx="364" cy="299" rx="6" ry="2" transform="rotate(126 364 299)" fill="#a3a464"/><ellipse cx="328" cy="360" rx="7" ry="3" transform="rotate(173 328 360)" fill="#b3a16a"/><ellipse cx="298" cy="296" rx="3" ry="4" transform="rotate(40 298 296)" fill="#556641"/><ellipse cx="380" cy="329" rx="4" ry="2" transform="rotate(87 380 329)" fill="#788049"/><ellipse cx="288" cy="346" rx="5" ry="3" transform="rotate(134 288 346)" fill="#a3a464"/><ellipse cx="342" cy="286" rx="6" ry="4" transform="rotate(1 342 286)" fill="#b3a16a"/><ellipse cx="357" cy="358" rx="7" ry="2" transform="rotate(48 357 358)" fill="#556641"/><ellipse cx="278" cy="312" rx="3" ry="3" transform="rotate(95 278 312)" fill="#788049"/><ellipse cx="380" cy="307" rx="4" ry="4" transform="rotate(142 380 307)" fill="#a3a464"/><ellipse cx="308" cy="362" rx="5" ry="2" transform="rotate(9 308 362)" fill="#b3a16a"/><ellipse cx="311" cy="284" rx="6" ry="3" transform="rotate(56 311 284)" fill="#556641"/><ellipse cx="381" cy="344" rx="7" ry="4" transform="rotate(103 381 344)" fill="#788049"/><ellipse cx="273" cy="335" rx="3" ry="2" transform="rotate(150 273 335)" fill="#a3a464"/><ellipse cx="362" cy="287" rx="4" ry="3" transform="rotate(17 362 287)" fill="#b3a16a"/><ellipse cx="340" cy="368" rx="5" ry="4" transform="rotate(64 340 368)" fill="#556641"/><ellipse cx="282" cy="296" rx="6" ry="2" transform="rotate(111 282 296)" fill="#788049"/><ellipse cx="391" cy="320" rx="7" ry="3" transform="rotate(158 391 320)" fill="#a3a464"/><ellipse cx="288" cy="358" rx="3" ry="4" transform="rotate(25 288 358)" fill="#b3a16a"/><ellipse cx="330" cy="277" rx="4" ry="2" transform="rotate(72 330 277)" fill="#556641"/><ellipse cx="373" cy="359" rx="5" ry="3" transform="rotate(119 373 359)" fill="#788049"/><ellipse cx="266" cy="320" rx="6" ry="4" transform="rotate(166 266 320)" fill="#a3a464"/><ellipse cx="382" cy="295" rx="7" ry="2" transform="rotate(33 382 295)" fill="#b3a16a"/><ellipse cx="318" cy="372" rx="3" ry="3" transform="rotate(80 318 372)" fill="#556641"/><ellipse cx="294" cy="282" rx="4" ry="4" transform="rotate(127 294 282)" fill="#788049"/><ellipse cx="395" cy="337" rx="5" ry="2" transform="rotate(174 395 337)" fill="#a3a464"/><ellipse cx="269" cy="347" rx="6" ry="3" transform="rotate(41 269 347)" fill="#b3a16a"/><ellipse cx="354" cy="276" rx="7" ry="4" transform="rotate(88 354 276)" fill="#556641"/><ellipse cx="356" cy="372" rx="3" ry="2" transform="rotate(135 356 372)" fill="#788049"/><ellipse cx="267" cy="302" rx="4" ry="3" transform="rotate(2 267 302)" fill="#a3a464"/><ellipse cx="398" cy="309" rx="5" ry="4" transform="rotate(49 398 309)" fill="#b3a16a"/><ellipse cx="294" cy="370" rx="6" ry="2" transform="rotate(96 294 370)" fill="#556641"/><ellipse cx="315" cy="272" rx="7" ry="3" transform="rotate(143 315 272)" fill="#788049"/><ellipse cx="389" cy="355" rx="3" ry="4" transform="rotate(10 389 355)" fill="#a3a464"/><ellipse cx="257" cy="331" rx="4" ry="2" transform="rotate(57 257 331)" fill="#b3a16a"/><ellipse cx="378" cy="282" rx="5" ry="3" transform="rotate(104 378 282)" fill="#556641"/><ellipse cx="333" cy="379" rx="6" ry="4" transform="rotate(151 333 379)" fill="#788049"/><ellipse cx="277" cy="284" rx="7" ry="2" transform="rotate(18 277 284)" fill="#a3a464"/><ellipse cx="406" cy="327" rx="3" ry="3" transform="rotate(65 406 327)" fill="#b3a16a"/><ellipse cx="271" cy="360" rx="4" ry="4" transform="rotate(112 271 360)" fill="#556641"/><ellipse cx="341" cy="268" rx="5" ry="2" transform="rotate(159 341 268)" fill="#788049"/><ellipse cx="374" cy="371" rx="6" ry="3" transform="rotate(26 374 371)" fill="#a3a464"/><ellipse cx="254" cy="311" rx="7" ry="4" transform="rotate(73 254 311)" fill="#b3a16a"/><ellipse cx="398" cy="295" rx="3" ry="2" transform="rotate(120 398 295)" fill="#556641"/><ellipse cx="306" cy="380" rx="4" ry="3" transform="rotate(167 306 380)" fill="#788049"/><ellipse cx="297" cy="270" rx="5" ry="4" transform="rotate(34 297 270)" fill="#a3a464"/><ellipse cx="404" cy="347" rx="6" ry="2" transform="rotate(81 404 347)" fill="#b3a16a"/><ellipse cx="254" cy="344" rx="7" ry="3" transform="rotate(128 254 344)" fill="#556641"/><ellipse cx="368" cy="271" rx="3" ry="4" transform="rotate(175 368 271)" fill="#788049"/><ellipse cx="351" cy="383" rx="4" ry="2" transform="rotate(42 351 383)" fill="#a3a464"/><ellipse cx="261" cy="291" rx="5" ry="3" transform="rotate(89 261 291)" fill="#b3a16a"/><ellipse cx="412" cy="314" rx="6" ry="4" transform="rotate(136 412 314)" fill="#556641"/><ellipse cx="278" cy="373" rx="7" ry="2" transform="rotate(3 278 373)" fill="#788049"/><ellipse cx="323" cy="262" rx="3" ry="3" transform="rotate(50 323 262)" fill="#a3a464"/><ellipse cx="392" cy="367" rx="4" ry="4" transform="rotate(97 392 367)" fill="#b3a16a"/><ellipse cx="245" cy="323" rx="5" ry="2" transform="rotate(144 245 323)" fill="#556641"/><ellipse cx="394" cy="282" rx="6" ry="3" transform="rotate(11 394 282)" fill="#788049"/><ellipse cx="322" cy="388" rx="7" ry="4" transform="rotate(58 322 388)" fill="#a3a464"/><ellipse cx="278" cy="273" rx="3" ry="2" transform="rotate(105 278 273)" fill="#b3a16a"/><ellipse cx="416" cy="336" rx="4" ry="3" transform="rotate(152 416 336)" fill="#556641"/><ellipse cx="255" cy="358" rx="5" ry="4" transform="rotate(19 255 358)" fill="#788049"/><ellipse cx="354" cy="261" rx="6" ry="2" transform="rotate(66 354 261)" fill="#a3a464"/><ellipse cx="370" cy="383" rx="7" ry="3" transform="rotate(113 370 383)" fill="#b3a16a"/><ellipse cx="246" cy="301" rx="3" ry="4" transform="rotate(160 246 301)" fill="#556641"/><ellipse cx="413" cy="299" rx="4" ry="2" transform="rotate(27 413 299)" fill="#788049"/><ellipse cx="291" cy="384" rx="5" ry="3" transform="rotate(74 291 384)" fill="#a3a464"/><ellipse cx="304" cy="260" rx="6" ry="4" transform="rotate(121 304 260)" fill="#b3a16a"/><ellipse cx="409" cy="358" rx="7" ry="2" transform="rotate(168 409 358)" fill="#556641"/><ellipse cx="240" cy="338" rx="3" ry="3" transform="rotate(35 240 338)" fill="#788049"/><ellipse cx="384" cy="269" rx="4" ry="4" transform="rotate(82 384 269)" fill="#a3a464"/><ellipse cx="341" cy="392" rx="5" ry="2" transform="rotate(129 341 392)" fill="#b3a16a"/><ellipse cx="259" cy="279" rx="6" ry="3" transform="rotate(176 259 279)" fill="#556641"/><ellipse cx="424" cy="322" rx="7" ry="4" transform="rotate(43 424 322)" fill="#788049"/><ellipse cx="263" cy="373" rx="3" ry="2" transform="rotate(90 263 373)" fill="#a3a464"/><ellipse cx="335" cy="254" rx="4" ry="3" transform="rotate(137 335 254)" fill="#b3a16a"/><ellipse cx="390" cy="378" rx="5" ry="4" transform="rotate(4 390 378)" fill="#556641"/><ellipse cx="235" cy="314" rx="6" ry="2" transform="rotate(51 235 314)" fill="#788049"/><ellipse cx="409" cy="284" rx="7" ry="3" transform="rotate(98 409 284)" fill="#a3a464"/><ellipse cx="308" cy="393" rx="3" ry="4" transform="rotate(145 308 393)" fill="#b3a16a"/><ellipse cx="283" cy="261" rx="4" ry="2" transform="rotate(12 283 261)" fill="#556641"/><ellipse cx="422" cy="347" rx="5" ry="3" transform="rotate(59 422 347)" fill="#788049"/><ellipse cx="241" cy="354" rx="6" ry="4" transform="rotate(106 241 354)" fill="#a3a464"/><ellipse cx="369" cy="257" rx="7" ry="2" transform="rotate(153 369 257)" fill="#b3a16a"/><ellipse cx="362" cy="393" rx="3" ry="3" transform="rotate(20 362 393)" fill="#556641"/><ellipse cx="243" cy="289" rx="4" ry="4" transform="rotate(67 243 289)" fill="#788049"/><ellipse cx="427" cy="306" rx="5" ry="2" transform="rotate(114 427 306)" fill="#a3a464"/><ellipse cx="275" cy="386" rx="6" ry="3" transform="rotate(161 275 386)" fill="#b3a16a"/><ellipse cx="314" cy="251" rx="7" ry="4" transform="rotate(28 314 251)" fill="#556641"/><ellipse cx="409" cy="370" rx="3" ry="2" transform="rotate(75 409 370)" fill="#788049"/><ellipse cx="229" cy="329" rx="4" ry="3" transform="rotate(122 229 329)" fill="#a3a464"/><ellipse cx="400" cy="269" rx="5" ry="4" transform="rotate(169 400 269)" fill="#b3a16a"/><ellipse cx="329" cy="400" rx="6" ry="2" transform="rotate(36 329 400)" fill="#556641"/><ellipse cx="262" cy="267" rx="7" ry="3" transform="rotate(83 262 267)" fill="#788049"/><rect x="210" y="143" width="240" height="70" rx="20" fill="#345b40"/><path d="M230 160v38m28-38v38m28-38v38m28-38v38m28-38v38m28-38v38m28-38v38m28-38v38" stroke="#73936a" stroke-width="3"/><rect x="250" y="374" width="160" height="65" rx="12" fill="#f5e6c6"/><path d="M272 407h116" stroke="#b09a70" stroke-width="3"/><ellipse cx="851" cy="348" rx="198" ry="160" fill="#233e32" opacity=".25"/><ellipse cx="840" cy="327" rx="195" ry="153" fill="#f6eee0" stroke="#42694f" stroke-width="13"/><ellipse cx="840" cy="327" rx="168" ry="128" fill="url(#cream)"/><ellipse cx="840" cy="327" rx="2" ry="2" fill="#64804e" transform="rotate(0 840 327)"/><ellipse cx="831" cy="334" rx="3" ry="2" fill="#87925a" transform="rotate(61 831 334)"/><ellipse cx="842" cy="313" rx="4" ry="2" fill="#695f43" transform="rotate(122 842 313)"/><ellipse cx="853" cy="341" rx="5" ry="2" fill="#64804e" transform="rotate(3 853 341)"/><ellipse cx="815" cy="323" rx="2" ry="2" fill="#87925a" transform="rotate(64 815 323)"/><ellipse cx="864" cy="315" rx="3" ry="2" fill="#695f43" transform="rotate(125 864 315)"/><ellipse cx="832" cy="351" rx="4" ry="2" fill="#64804e" transform="rotate(6 832 351)"/><ellipse cx="825" cy="303" rx="5" ry="2" fill="#87925a" transform="rotate(67 825 303)"/><ellipse cx="873" cy="337" rx="2" ry="2" fill="#695f43" transform="rotate(128 873 337)"/><ellipse cx="805" cy="339" rx="3" ry="2" fill="#64804e" transform="rotate(9 805 339)"/><ellipse cx="857" cy="298" rx="4" ry="2" fill="#87925a" transform="rotate(70 857 298)"/><ellipse cx="852" cy="359" rx="5" ry="2" fill="#695f43" transform="rotate(131 852 359)"/><ellipse cx="803" cy="309" rx="2" ry="2" fill="#64804e" transform="rotate(12 803 309)"/><ellipse cx="884" cy="319" rx="3" ry="2" fill="#87925a" transform="rotate(73 884 319)"/><ellipse cx="813" cy="358" rx="4" ry="2" fill="#695f43" transform="rotate(134 813 358)"/><ellipse cx="834" cy="288" rx="5" ry="2" fill="#64804e" transform="rotate(15 834 288)"/><ellipse cx="878" cy="353" rx="2" ry="2" fill="#87925a" transform="rotate(76 878 353)"/><ellipse cx="789" cy="329" rx="3" ry="2" fill="#695f43" transform="rotate(137 789 329)"/><ellipse cx="878" cy="296" rx="4" ry="2" fill="#64804e" transform="rotate(18 878 296)"/><ellipse cx="837" cy="372" rx="5" ry="2" fill="#87925a" transform="rotate(79 837 372)"/><ellipse cx="804" cy="292" rx="2" ry="2" fill="#695f43" transform="rotate(140 804 292)"/><ellipse cx="897" cy="333" rx="3" ry="2" fill="#64804e" transform="rotate(21 897 333)"/><ellipse cx="792" cy="354" rx="4" ry="2" fill="#87925a" transform="rotate(82 792 354)"/><ellipse cx="853" cy="279" rx="5" ry="2" fill="#695f43" transform="rotate(143 853 279)"/><ellipse cx="870" cy="371" rx="2" ry="2" fill="#64804e" transform="rotate(24 870 371)"/><ellipse cx="780" cy="311" rx="3" ry="2" fill="#87925a" transform="rotate(85 780 311)"/><ellipse cx="898" cy="305" rx="4" ry="2" fill="#695f43" transform="rotate(146 898 305)"/><ellipse cx="815" cy="376" rx="5" ry="2" fill="#64804e" transform="rotate(27 815 376)"/><ellipse cx="818" cy="276" rx="2" ry="2" fill="#87925a" transform="rotate(88 818 276)"/><ellipse cx="900" cy="353" rx="3" ry="2" fill="#695f43" transform="rotate(149 900 353)"/><ellipse cx="774" cy="341" rx="4" ry="2" fill="#64804e" transform="rotate(30 774 341)"/><ellipse cx="878" cy="279" rx="5" ry="2" fill="#87925a" transform="rotate(91 878 279)"/><ellipse cx="852" cy="384" rx="2" ry="2" fill="#695f43" transform="rotate(152 852 384)"/><ellipse cx="783" cy="291" rx="3" ry="2" fill="#64804e" transform="rotate(33 783 291)"/><ellipse cx="913" cy="322" rx="4" ry="2" fill="#87925a" transform="rotate(94 913 322)"/><ellipse cx="790" cy="372" rx="5" ry="2" fill="#695f43" transform="rotate(155 790 372)"/><ellipse cx="840" cy="266" rx="2" ry="2" fill="#64804e" transform="rotate(36 840 266)"/><ellipse cx="891" cy="373" rx="3" ry="2" fill="#87925a" transform="rotate(97 891 373)"/><ellipse cx="763" cy="321" rx="4" ry="2" fill="#695f43" transform="rotate(158 763 321)"/><ellipse cx="902" cy="288" rx="5" ry="2" fill="#64804e" transform="rotate(39 902 288)"/><ellipse cx="826" cy="391" rx="2" ry="2" fill="#87925a" transform="rotate(100 826 391)"/><ellipse cx="797" cy="271" rx="3" ry="2" fill="#695f43" transform="rotate(161 797 271)"/><ellipse cx="918" cy="345" rx="4" ry="2" fill="#64804e" transform="rotate(42 918 345)"/><ellipse cx="767" cy="358" rx="5" ry="2" fill="#87925a" transform="rotate(103 767 358)"/><ellipse cx="869" cy="263" rx="2" ry="2" fill="#695f43" transform="rotate(164 869 263)"/><ellipse cx="872" cy="391" rx="3" ry="2" fill="#64804e" transform="rotate(45 872 391)"/><ellipse cx="763" cy="297" rx="4" ry="2" fill="#87925a" transform="rotate(106 763 297)"/><ellipse cx="922" cy="306" rx="5" ry="2" fill="#695f43" transform="rotate(167 922 306)"/><ellipse cx="796" cy="388" rx="2" ry="2" fill="#64804e" transform="rotate(48 796 388)"/><ellipse cx="822" cy="257" rx="3" ry="2" fill="#87925a" transform="rotate(109 822 257)"/><ellipse cx="912" cy="369" rx="4" ry="2" fill="#695f43" transform="rotate(170 912 369)"/><ellipse cx="751" cy="336" rx="5" ry="2" fill="#64804e" transform="rotate(51 751 336)"/><ellipse cx="898" cy="271" rx="2" ry="2" fill="#87925a" transform="rotate(112 898 271)"/><ellipse cx="843" cy="402" rx="3" ry="2" fill="#695f43" transform="rotate(173 843 402)"/><ellipse cx="776" cy="273" rx="4" ry="2" fill="#64804e" transform="rotate(54 776 273)"/><ellipse cx="933" cy="331" rx="5" ry="2" fill="#87925a" transform="rotate(115 933 331)"/><ellipse cx="768" cy="376" rx="2" ry="2" fill="#695f43" transform="rotate(176 768 376)"/><ellipse cx="853" cy="250" rx="3" ry="2" fill="#64804e" transform="rotate(57 853 250)"/><ellipse cx="894" cy="391" rx="4" ry="2" fill="#87925a" transform="rotate(118 894 391)"/><ellipse cx="746" cy="309" rx="5" ry="2" fill="#695f43" transform="rotate(179 746 309)"/><ellipse cx="924" cy="288" rx="2" ry="2" fill="#64804e" transform="rotate(60 924 288)"/><ellipse cx="810" cy="403" rx="3" ry="2" fill="#87925a" transform="rotate(121 810 403)"/><ellipse cx="799" cy="254" rx="4" ry="2" fill="#695f43" transform="rotate(2 799 254)"/><ellipse cx="931" cy="359" rx="5" ry="2" fill="#64804e" transform="rotate(63 931 359)"/><path d="M727 350q120 68 221-7M757 285q80-37 160 1" stroke="#fff" stroke-opacity=".65" stroke-width="6" fill="none" stroke-linecap="round"/><rect x="660" y="483" width="25" height="130" rx="8" fill="#84a36c" transform="rotate(-20 672 545)"/><rect x="699" y="496" width="25" height="130" rx="8" fill="#e49545" transform="rotate(-15 711 545)"/><rect x="738" y="483" width="25" height="130" rx="8" fill="#cb5742" transform="rotate(-10 750 545)"/><rect x="777" y="496" width="25" height="130" rx="8" fill="#84a36c" transform="rotate(-5 789 545)"/><rect x="816" y="483" width="25" height="130" rx="8" fill="#e49545" transform="rotate(0 828 545)"/><rect x="855" y="496" width="25" height="130" rx="8" fill="#cb5742" transform="rotate(5 867 545)"/><rect x="894" y="483" width="25" height="130" rx="8" fill="#84a36c" transform="rotate(10 906 545)"/><rect x="933" y="496" width="25" height="130" rx="8" fill="#e49545" transform="rotate(15 945 545)"/><rect x="972" y="483" width="25" height="130" rx="8" fill="#cb5742" transform="rotate(20 984 545)"/><g stroke="#4d714b" stroke-width="5" fill="#738a52"><path d="M109 552q75-82 65-147" fill="none"/><ellipse cx="130" cy="497" rx="12" ry="32" transform="rotate(-48 130 497)"/><ellipse cx="159" cy="463" rx="12" ry="32" transform="rotate(42 159 463)"/><ellipse cx="171" cy="426" rx="12" ry="29" transform="rotate(-21 171 426)"/></g></svg>`;
  if (key === 'domaci-kari-smes-z-osmi-druhu-koreni' || key === 'domaci-kari-smes-z-osmi-druhu-koreni-scene') return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" role="img" aria-labelledby="title desc"><title id="title">Domácí kari – osm druhů mletého koření</title><desc id="desc">Původní stylizovaná ilustrace misky kari a osmi misek s jednotlivým kořením. Barvy jsou ilustrativní.</desc><defs><radialGradient id="curry"><stop stop-color="#f8cf56"/><stop offset="1" stop-color="#ba751b"/></radialGradient><pattern id="grain" width="17" height="19" patternUnits="userSpaceOnUse"><circle cx="4" cy="5" r="1.5" fill="#573513" opacity=".18"/><circle cx="12" cy="13" r="1" fill="#fff5c3" opacity=".26"/></pattern></defs><rect width="1200" height="675" fill="#e9dcc3"/><path d="M0 65H1200M0 235H1200M0 405H1200M0 575H1200" stroke="#dac6a8" stroke-width="3"/><rect x="440" y="185" width="320" height="305" rx="150" fill="#d2c3a9" opacity=".65"/><circle cx="176" cy="167" r="88" fill="#8f7759" opacity=".22"/><circle cx="170" cy="155" r="88" fill="#faf5e8" stroke="#bfac8c" stroke-width="3"/><circle cx="170" cy="155" r="70" fill="#a78842"/><circle cx="170" cy="155" r="70" fill="url(#grain)"/><circle cx="396" cy="157" r="88" fill="#8f7759" opacity=".22"/><circle cx="390" cy="145" r="88" fill="#faf5e8" stroke="#bfac8c" stroke-width="3"/><circle cx="390" cy="145" r="70" fill="#bca45c"/><circle cx="390" cy="145" r="70" fill="url(#grain)"/><circle cx="821" cy="157" r="88" fill="#8f7759" opacity=".22"/><circle cx="815" cy="145" r="88" fill="#faf5e8" stroke="#bfac8c" stroke-width="3"/><circle cx="815" cy="145" r="70" fill="#e8aa16"/><circle cx="815" cy="145" r="70" fill="url(#grain)"/><circle cx="1036" cy="177" r="88" fill="#8f7759" opacity=".22"/><circle cx="1030" cy="165" r="88" fill="#faf5e8" stroke="#bfac8c" stroke-width="3"/><circle cx="1030" cy="165" r="70" fill="#b74a22"/><circle cx="1030" cy="165" r="70" fill="url(#grain)"/><circle cx="161" cy="487" r="88" fill="#8f7759" opacity=".22"/><circle cx="155" cy="475" r="88" fill="#faf5e8" stroke="#bfac8c" stroke-width="3"/><circle cx="155" cy="475" r="70" fill="#b8a447"/><circle cx="155" cy="475" r="70" fill="url(#grain)"/><circle cx="386" cy="517" r="88" fill="#8f7759" opacity=".22"/><circle cx="380" cy="505" r="88" fill="#faf5e8" stroke="#bfac8c" stroke-width="3"/><circle cx="380" cy="505" r="70" fill="#d5a865"/><circle cx="380" cy="505" r="70" fill="url(#grain)"/><circle cx="831" cy="517" r="88" fill="#8f7759" opacity=".22"/><circle cx="825" cy="505" r="88" fill="#faf5e8" stroke="#bfac8c" stroke-width="3"/><circle cx="825" cy="505" r="70" fill="#5c4c3b"/><circle cx="825" cy="505" r="70" fill="url(#grain)"/><circle cx="1046" cy="492" r="88" fill="#8f7759" opacity=".22"/><circle cx="1040" cy="480" r="88" fill="#faf5e8" stroke="#bfac8c" stroke-width="3"/><circle cx="1040" cy="480" r="70" fill="#77452c"/><circle cx="1040" cy="480" r="70" fill="url(#grain)"/><circle cx="600" cy="340" r="157" fill="#214b3a"/><circle cx="600" cy="340" r="144" fill="#f3edda"/><circle cx="600" cy="340" r="125" fill="url(#curry)"/><circle cx="600" cy="340" r="125" fill="url(#grain)"/><path d="M522 380Q600 418 680 370M540 303Q600 271 660 305" stroke="#f8dd88" stroke-width="5" opacity=".5" fill="none"/></svg>`;
  const seed = hashString(key);
  const [cream, primary, accent, dark] = palettes[topic];
  const offset = 42 + (seed % 74);
  const radius = 92 + (seed % 58);
  const lines = splitTitle(title);
  const titleSvg = lines.map((line, index) => `<text x="84" y="${252 + index * 70}" font-size="${index === 0 ? 55 : 51}" font-weight="800" fill="${dark}" font-family="Georgia,serif">${escapeXml(line)}</text>`).join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 675" role="img" aria-labelledby="title desc">
    <title id="title">${escapeXml(title)}</title>
    <desc id="desc">Tematická botanická ilustrace pro článek na webu Sirupy z bylinek.</desc>
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop stop-color="${cream}"/><stop offset="1" stop-color="${primary}" stop-opacity=".48"/></linearGradient>
      <linearGradient id="band" x1="0" y1="0" x2="1" y2="0"><stop stop-color="${dark}"/><stop offset="1" stop-color="${accent}"/></linearGradient>
      <filter id="shadow" x="-30%" y="-30%" width="160%" height="180%"><feDropShadow dx="0" dy="16" stdDeviation="14" flood-color="${dark}" flood-opacity=".2"/></filter>
    </defs>
    <rect width="1200" height="675" rx="38" fill="url(#bg)"/>
    <circle cx="${930 + offset}" cy="${90 + offset / 3}" r="${radius}" fill="${accent}" opacity=".16"/>
    <circle cx="1030" cy="560" r="180" fill="#fff8df" opacity=".28"/>
    <path d="M0 560C200 485 390 520 578 573C776 628 956 603 1200 510V675H0Z" fill="${dark}" opacity=".12"/>
    <rect x="72" y="72" width="330" height="42" rx="21" fill="url(#band)" opacity=".96"/>
    <text x="237" y="100" text-anchor="middle" font-size="18" font-weight="800" letter-spacing="3" fill="#fffaf0" font-family="Arial,sans-serif">${escapeXml(subtitle)}</text>
    ${titleSvg}
    ${centralIcon(topic, primary, dark)}
    ${leafStem(1040, 420, .9, -1)}
    ${leafStem(102, 495, .75, 1)}
  </svg>`;
}
