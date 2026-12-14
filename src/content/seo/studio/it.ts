import type { StudioPages } from "./types";

const privacy = "La tua canzone non lascia mai il tuo dispositivo: viene letta, analizzata e riprodotta nel browser, e non viene caricato nulla.";

export const it: StudioPages = {
  slower: {
    title: "Rallentare una Canzone senza Cambiare l'Intonazione",
    description: "Rallenta qualsiasi canzone fino al 50% senza cambiare l'intonazione, ripeti il passaggio difficile e suona con gli accordi. Gratis, non si carica nulla.",
    blocks: [
      { h2: "Rallentare una canzone senza cambiare l'intonazione", p: ["Trascina un MP3, WAV o M4A e riproducilo dal **50% al 125%** della velocità originale, a passi del 5%. L'intonazione resta uguale, cambia solo la velocità. Puoi cambiarla mentre la canzone suona.", privacy] },
      { h2: "Ripeti il passaggio che stai imparando", list: ["Trascina sulla forma d'onda o usa **Imposta A** e **Imposta B** per ripetere una parte.", "Attiva il **conteggio** per sentire una battuta di clic prima di ogni ripetizione.", "Suona piano e alza la velocità un passo alla volta fino al 100%."], ordered: true },
      { h2: "Guarda gli accordi e suona insieme", p: ["Lo studio trova anche accordi, tonalità e tempo e mostra la posizione dell'accordo attuale e del prossimo. Per cambiare la tonalità invece della velocità, usa [cambiare tonalità](pitch). Con **Suona insieme** il microfono ti ascolta e segna ogni cambio come giusto, accordo sbagliato, in ritardo o mancato."] },
    ],
    faq: [
      { q: "Come rallento una canzone senza cambiare l'intonazione?", a: "Carica la canzone qui e porta la Velocità sotto il 100%. Il suono viene allungato nel tempo, ma ogni nota mantiene la sua altezza." },
      { q: "La mia canzone viene caricata da qualche parte?", a: "No. Il file viene letto e riprodotto nel tuo browser, sul tuo dispositivo." },
      { q: "Quanto si può rallentare?", a: "Fino al 50% della velocità originale, e fino al 125% verso l'alto, a passi del 5%." },
    ],
  },
  pitch: {
    title: "Cambiare Tonalità di una Canzone senza Cambiare la Velocità",
    description: "Cambia la tonalità di qualsiasi canzone fino a 6 semitoni in su o in giù senza cambiarne la velocità, con accordi e capotasto adattati per te.",
    blocks: [
      { h2: "Cambiare la tonalità di una canzone", p: ["Carica una canzone e usa **+1** o **−1** per alzarla o abbassarla di un semitono, fino a **6 semitoni**. Il tempo resta uguale. È il modo più rapido per portare una canzone in una tonalità adatta alla tua voce.", privacy] },
      { h2: "Gli accordi seguono la nuova tonalità", p: ["Quando cambi tonalità, cambiano anche i nomi degli accordi e le posizioni sulla tastiera. Lo studio suggerisce anche il **capotasto più facile**, quello che ti fa suonare con accordi aperti come C, G, D, A, E, Am, Em e Dm. Per andare più piano, usa [rallentare una canzone](slower)."] },
    ],
    faq: [
      { q: "Come cambio la tonalità di una canzone?", a: "Carica la canzone e usa il controllo Tonalità. Ogni passo sposta tutta la canzone di un semitono, senza cambiarne la velocità." },
      { q: "Cambiare tonalità cambia il tempo?", a: "No. Tonalità e velocità sono controlli separati." },
      { q: "La canzone viene caricata?", a: "No. Tutto avviene nel tuo browser, sul tuo dispositivo." },
    ],
  },
  identifier: {
    title: "Riconoscere gli Accordi di Qualsiasi Canzone – Gratis",
    description: "Trascina una canzone per vedere i suoi accordi maggiori e minori su una linea del tempo, con le posizioni per chitarra, la tonalità e il tempo. Non si carica nulla.",
    blocks: [
      { h2: "Trovare gli accordi di una canzone", p: ["Trascina una registrazione: lo studio la ascolta nel browser e scrive gli accordi su una linea del tempo, a ritmo con la canzone. Riconosce i **24 accordi maggiori e minori** e mostra la posizione di ciascuno. Gli accordi meno sicuri hanno un bordo tratteggiato.", privacy] },
      { h2: "Correggi un accordo con due tocchi", list: ["Tocca l'accordo sulla linea del tempo.", "Scegli l'accordo giusto o sposta il suo inizio di un battito.", "Premi **Fatto**. La correzione viene salvata per quella canzone su questo dispositivo."], ordered: true, after: ["Per sapere solo la tonalità, usa [trovare la tonalità di una canzone](keyfinder)."] },
    ],
    faq: [
      { q: "Posso trovare gli accordi da un file audio?", a: "Sì. Carica un MP3, WAV o M4A e gli accordi compaiono in pochi secondi, con la posizione di ciascuno." },
      { q: "Quali accordi riconosce?", a: "I 12 accordi maggiori e i 12 minori. Gli accordi di settima vengono mostrati come il maggiore o minore più vicino." },
      { q: "Usa l'intelligenza artificiale?", a: "No. Usa una semplice elaborazione del segnale che gira nel tuo browser, e la canzone resta sul tuo dispositivo." },
    ],
  },
  keyfinder: {
    title: "Trovare la Tonalità di una Canzone – In Che Tonalità È?",
    description: "Trascina una canzone per trovare la sua tonalità, il tempo (BPM) e gli accordi, poi cambia tonalità o rallentala. Tutto nel browser, non si carica nulla.",
    blocks: [
      { h2: "Trovare la tonalità di una canzone", p: ["Carica una canzone e la tonalità appare in alto, per esempio **Sol maggiore** o **La minore**, insieme ai **BPM** e agli accordi. Conoscere la tonalità ti dice quali accordi aspettarti e quale scala usare per un assolo.", privacy] },
      { h2: "Come viene trovata la tonalità", p: ["Lo studio trova gli accordi e quanto dura ciascuno. La tonalità è quella i cui accordi si adattano meglio alla canzone, con più peso per l'accordo a cui la canzone torna sempre. Per cambiarla, usa [cambiare tonalità](pitch)."] },
    ],
    faq: [
      { q: "Come trovo la tonalità di una canzone?", a: "Carica la canzone qui. In pochi secondi la tonalità appare in alto, con il tempo e gli accordi." },
      { q: "Distingue maggiore e minore?", a: "Sì. Guarda quali accordi usa la canzone e su quali inizia e finisce." },
      { q: "La canzone viene inviata a un server?", a: "No. Tutto viene calcolato nel tuo browser." },
    ],
  },
};
