import type { StudioPages } from "./types";

const privacy = "Votre chanson ne quitte jamais votre appareil : elle est lue, analysée et jouée dans votre navigateur, et rien n'est envoyé.";

export const fr: StudioPages = {
  slower: {
    title: "Ralentir une Musique sans Changer la Tonalité – Gratuit",
    description: "Ralentissez n'importe quelle chanson jusqu'à 50 % sans changer la hauteur, bouclez le passage difficile et jouez avec les accords. Rien n'est envoyé.",
    blocks: [
      { h2: "Ralentir une chanson sans changer la hauteur", p: ["Déposez un MP3, WAV ou M4A et jouez-le de **50 % à 125 %** de sa vitesse d'origine, par pas de 5 %. La hauteur ne change pas, la chanson est seulement plus lente. Vous pouvez changer la vitesse pendant la lecture.", privacy] },
      { h2: "Bouclez le passage que vous apprenez", list: ["Faites glisser sur la forme d'onde ou utilisez **Point A** et **Point B** pour boucler un passage.", "Activez le **décompte** pour entendre une mesure de clics avant chaque reprise.", "Jouez lentement, puis montez la vitesse peu à peu jusqu'à 100 %."], ordered: true },
      { h2: "Voyez les accords et jouez avec", p: ["Le studio trouve aussi les accords, la tonalité et le tempo, et montre la forme de l'accord actuel et du suivant. Pour changer la tonalité plutôt que la vitesse, utilisez [changer la tonalité](pitch). Avec **Jouer avec**, le micro vous écoute et marque chaque changement comme juste, mauvais accord, en retard ou manqué."] },
    ],
    faq: [
      { q: "Comment ralentir une chanson sans changer la hauteur ?", a: "Chargez la chanson ici et baissez la Vitesse sous 100 %. Le son est étiré dans le temps, mais chaque note garde sa hauteur." },
      { q: "Ma chanson est-elle envoyée quelque part ?", a: "Non. Le fichier est lu et joué dans votre navigateur, sur votre propre appareil." },
      { q: "Jusqu'à quelle vitesse peut-on ralentir ?", a: "Jusqu'à 50 % de la vitesse d'origine, et jusqu'à 125 % vers le haut, par pas de 5 %." },
    ],
  },
  pitch: {
    title: "Changer la Tonalité d'une Chanson sans Changer la Vitesse",
    description: "Changez la tonalité de n'importe quelle chanson jusqu'à 6 demi-tons sans changer sa vitesse, avec les accords et le capodastre ajustés pour vous.",
    blocks: [
      { h2: "Changer la tonalité d'une chanson", p: ["Chargez une chanson et utilisez **+1** ou **−1** pour la monter ou la descendre d'un demi-ton, jusqu'à **6 demi-tons**. Le tempo ne change pas. C'est le moyen le plus rapide de mettre une chanson dans une tonalité adaptée à votre voix.", privacy] },
      { h2: "Les accords suivent la nouvelle tonalité", p: ["Quand vous changez de tonalité, les noms des accords et les formes sur le manche changent aussi. Le studio propose aussi le **capodastre le plus facile**, celui qui permet de jouer avec des accords ouverts comme C, G, D, A, E, Am, Em et Dm. Pour jouer plus lentement, utilisez [ralentir une musique](slower)."] },
    ],
    faq: [
      { q: "Comment changer la tonalité d'une chanson ?", a: "Chargez la chanson et utilisez le réglage Tonalité. Chaque pas monte ou descend toute la chanson d'un demi-ton, sans changer sa vitesse." },
      { q: "Changer la tonalité change-t-il le tempo ?", a: "Non. La tonalité et la vitesse sont deux réglages séparés." },
      { q: "La chanson est-elle envoyée ?", a: "Non. Tout se passe dans votre navigateur, sur votre appareil." },
    ],
  },
  identifier: {
    title: "Détecteur d'Accords – Trouvez les Accords de N'importe Quelle Chanson",
    description: "Déposez une chanson pour voir ses accords majeurs et mineurs sur une frise, avec les formes à la guitare, la tonalité et le tempo. Gratuit, rien n'est envoyé.",
    blocks: [
      { h2: "Trouver les accords d'une chanson", p: ["Déposez un enregistrement : le studio l'écoute dans votre navigateur et écrit les accords sur une frise, au rythme de la chanson. Il reconnaît les **24 accords majeurs et mineurs** et montre la forme de chacun. Les accords moins sûrs ont un contour en pointillé.", privacy] },
      { h2: "Corrigez un accord en deux gestes", list: ["Touchez l'accord sur la frise.", "Choisissez le bon accord ou déplacez son début d'un temps.", "Appuyez sur **Terminé**. La correction est enregistrée pour cette chanson sur cet appareil."], ordered: true, after: ["Pour connaître seulement la tonalité, utilisez [trouver la tonalité d'une chanson](keyfinder)."] },
    ],
    faq: [
      { q: "Peut-on trouver les accords à partir d'un fichier audio ?", a: "Oui. Chargez un MP3, WAV ou M4A et les accords apparaissent en quelques secondes, avec la forme de chacun." },
      { q: "Quels accords reconnaît-il ?", a: "Les 12 accords majeurs et les 12 mineurs. Les accords de septième sont affichés comme l'accord majeur ou mineur le plus proche." },
      { q: "Utilise-t-il l'intelligence artificielle ?", a: "Non. Il utilise un traitement du signal simple qui tourne dans votre navigateur, et la chanson reste sur votre appareil." },
    ],
  },
  keyfinder: {
    title: "Trouver la Tonalité d'une Chanson – Dans Quelle Tonalité Est-Elle ?",
    description: "Déposez une chanson pour trouver sa tonalité, son tempo (BPM) et ses accords, puis changez la tonalité ou ralentissez-la. Tout dans le navigateur, rien n'est envoyé.",
    blocks: [
      { h2: "Trouver la tonalité d'une chanson", p: ["Chargez une chanson et la tonalité s'affiche en haut, par exemple **sol majeur** ou **la mineur**, avec le **BPM** et les accords. Connaître la tonalité indique quels accords attendre et quelle gamme utiliser pour un solo.", privacy] },
      { h2: "Comment la tonalité est trouvée", p: ["Le studio trouve les accords et la durée de chacun. La tonalité retenue est celle dont les accords collent le mieux à la chanson, avec plus de poids pour l'accord vers lequel la chanson revient toujours. Pour la changer, utilisez [changer la tonalité](pitch)."] },
    ],
    faq: [
      { q: "Comment trouver la tonalité d'une chanson ?", a: "Chargez la chanson ici. En quelques secondes la tonalité apparaît en haut, avec le tempo et les accords." },
      { q: "Fait-il la différence entre majeur et mineur ?", a: "Oui. Il regarde quels accords la chanson utilise et sur lesquels elle commence et finit." },
      { q: "La chanson est-elle envoyée à un serveur ?", a: "Non. Tout est calculé dans votre navigateur." },
    ],
  },
};
