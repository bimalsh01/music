import type { StudioPages } from "./types";

const privacy = "Je nummer verlaat nooit je apparaat: het wordt in je browser gelezen, geanalyseerd en afgespeeld, en er wordt niets geüpload.";

export const nl: StudioPages = {
  slower: {
    title: "Nummer Vertragen zonder de Toonhoogte te Veranderen – Gratis",
    description: "Vertraag elk nummer tot 50% zonder de toonhoogte te veranderen, herhaal het moeilijke stuk en speel mee met de akkoorden. Er wordt niets geüpload.",
    blocks: [
      { h2: "Een nummer vertragen zonder de toonhoogte te veranderen", p: ["Sleep een MP3, WAV of M4A hierheen en speel het af op **50% tot 125%** van het originele tempo, in stappen van 5%. De toonhoogte blijft gelijk, alleen het tempo verandert. Je kunt het tempo tijdens het afspelen aanpassen.", privacy] },
      { h2: "Herhaal het stuk dat je leert", list: ["Sleep over de golfvorm of gebruik **A zetten** en **B zetten** om een stuk te herhalen.", "Zet **aftellen** aan voor één maat klikken voor elke herhaling.", "Speel langzaam en verhoog het tempo stap voor stap tot 100%."], ordered: true },
      { h2: "Zie de akkoorden en speel mee", p: ["De studio vindt ook de akkoorden, de toonsoort en het tempo en toont de greep van het huidige en volgende akkoord. Om de toonsoort te veranderen in plaats van het tempo, gebruik je [toonhoogte veranderen](pitch). Bij **Meespelen** luistert de microfoon mee en markeert elke wissel als goed, verkeerd akkoord, te laat of gemist."] },
    ],
    faq: [
      { q: "Hoe vertraag ik een nummer zonder de toonhoogte te veranderen?", a: "Laad het nummer hier en zet het Tempo onder 100%. Het geluid wordt in de tijd uitgerekt, maar elke noot houdt zijn hoogte." },
      { q: "Wordt mijn nummer ergens geüpload?", a: "Nee. Het bestand wordt in je browser op je eigen apparaat gelezen en afgespeeld." },
      { q: "Hoe langzaam kan het nummer?", a: "Tot 50% van het originele tempo, en omhoog tot 125%, in stappen van 5%." },
    ],
  },
  pitch: {
    title: "Toonhoogte Veranderen – Transponeer een Nummer zonder Tempoverschil",
    description: "Verander de toonsoort van elk nummer tot 6 halve tonen omhoog of omlaag zonder het tempo te veranderen, met akkoorden en capo voor je aangepast.",
    blocks: [
      { h2: "De toonsoort van een nummer veranderen", p: ["Laad een nummer en gebruik **+1** of **−1** om het een halve toon hoger of lager te zetten, tot **6 halve tonen**. Het tempo blijft gelijk. Zo zet je een nummer het snelst in een toonsoort die bij je stem past.", privacy] },
      { h2: "De akkoorden volgen de nieuwe toonsoort", p: ["Als je de toonsoort verandert, veranderen de akkoordnamen en de grepen op de hals mee. De studio stelt ook de **makkelijkste capo** voor, waarmee je open grepen als C, G, D, A, E, Am, Em en Dm kunt spelen. Om langzamer te spelen, gebruik je [nummer vertragen](slower)."] },
    ],
    faq: [
      { q: "Hoe verander ik de toonsoort van een nummer?", a: "Laad het nummer en gebruik de Toonsoort-knop. Elke stap verschuift het hele nummer een halve toon, zonder het tempo te veranderen." },
      { q: "Verandert het tempo als ik de toonhoogte verander?", a: "Nee. Toonsoort en tempo zijn aparte instellingen." },
      { q: "Wordt het nummer geüpload?", a: "Nee. Alles gebeurt in je browser op je apparaat." },
    ],
  },
  identifier: {
    title: "Akkoorden Herkennen – Vind de Akkoorden van Elk Nummer",
    description: "Sleep een nummer hierheen en zie de majeur- en mineurakkoorden op een tijdlijn, met gitaargrepen, toonsoort en tempo. Gratis, er wordt niets geüpload.",
    blocks: [
      { h2: "De akkoorden van een nummer vinden", p: ["Sleep een opname hierheen: de studio luistert in je browser en zet de akkoorden in de maat op een tijdlijn. Hij herkent de **24 majeur- en mineurakkoorden** en toont van elk de greep. Akkoorden waar hij minder zeker over is, hebben een stippellijn.", privacy] },
      { h2: "Een akkoord verbeteren met twee tikken", list: ["Tik op het akkoord in de tijdlijn.", "Kies het juiste akkoord of schuif het begin een tel op.", "Tik op **Klaar**. De verbetering wordt voor dit nummer op dit apparaat bewaard."], ordered: true, after: ["Wil je alleen de toonsoort weten, gebruik dan [toonsoort vinden](keyfinder)."] },
    ],
    faq: [
      { q: "Kan ik de akkoorden uit een audiobestand halen?", a: "Ja. Laad een MP3, WAV of M4A en na een paar seconden verschijnen de akkoorden met hun grepen." },
      { q: "Welke akkoorden herkent hij?", a: "De 12 majeur- en 12 mineurakkoorden. Septiemakkoorden worden getoond als het dichtstbijzijnde majeur- of mineurakkoord." },
      { q: "Wordt er AI gebruikt?", a: "Nee. Het gebruikt eenvoudige signaalverwerking die in je browser draait, en het nummer blijft op je apparaat." },
    ],
  },
  keyfinder: {
    title: "Toonsoort Vinden – In Welke Toonsoort Staat Dit Nummer?",
    description: "Sleep een nummer hierheen om de toonsoort, het tempo (BPM) en de akkoorden te vinden, en verander daarna de toonsoort of het tempo. Alles in je browser.",
    blocks: [
      { h2: "De toonsoort van een nummer vinden", p: ["Laad een nummer en de toonsoort verschijnt bovenaan, bijvoorbeeld **G majeur** of **A mineur**, samen met de **BPM** en de akkoorden. De toonsoort vertelt je welke akkoorden je kunt verwachten en welke toonladder past bij een solo.", privacy] },
      { h2: "Zo wordt de toonsoort bepaald", p: ["De studio vindt de akkoorden en hoe lang elk klinkt. De toonsoort is die waarvan de akkoorden het best bij het nummer passen, met extra gewicht voor het akkoord waar het nummer steeds naar terugkeert. Om hem te veranderen, gebruik je [toonhoogte veranderen](pitch)."] },
    ],
    faq: [
      { q: "Hoe vind ik de toonsoort van een nummer?", a: "Laad het nummer hier. Na een paar seconden verschijnt de toonsoort bovenaan, met het tempo en de akkoorden." },
      { q: "Ziet hij het verschil tussen majeur en mineur?", a: "Ja. Hij kijkt welke akkoorden het nummer gebruikt en op welke het begint en eindigt." },
      { q: "Wordt het nummer naar een server gestuurd?", a: "Nee. Alles wordt in je browser berekend." },
    ],
  },
};
