import type { StudioPages } from "./types";

const privacy = "Dein Song verlässt nie dein Gerät: Er wird im Browser gelesen, analysiert und abgespielt, und nichts wird hochgeladen.";

export const de: StudioPages = {
  slower: {
    title: "Song Verlangsamen ohne Tonhöhe zu Ändern – Kostenlos",
    description: "Verlangsame jeden Song bis auf 50 %, ohne die Tonhöhe zu ändern, wiederhole die schwere Stelle und spiel mit den Akkorden mit. Nichts wird hochgeladen.",
    blocks: [
      { h2: "Einen Song verlangsamen, ohne die Tonhöhe zu ändern", p: ["Leg eine MP3, WAV oder M4A ab und spiel sie mit **50 % bis 125 %** des Originaltempos ab, in 5-%-Schritten. Die Tonhöhe bleibt gleich, nur das Tempo ändert sich. Du kannst das Tempo während der Wiedergabe ändern.", privacy] },
      { h2: "Die Stelle wiederholen, die du übst", list: ["Zieh über die Wellenform oder nutze **A setzen** und **B setzen**, um einen Teil zu wiederholen.", "Schalte das **Einzählen** ein, um vor jeder Wiederholung einen Takt Klicks zu hören.", "Spiel langsam und erhöhe das Tempo Schritt für Schritt bis 100 %."], ordered: true },
      { h2: "Akkorde sehen und mitspielen", p: ["Das Studio findet auch Akkorde, Tonart und Tempo und zeigt den Griff für den aktuellen und den nächsten Akkord. Um statt des Tempos die Tonart zu ändern, nutze [Tonart ändern](pitch). Bei **Mitspielen** hört das Mikrofon zu und markiert jeden Wechsel als richtig, falscher Akkord, zu spät oder verpasst."] },
    ],
    faq: [
      { q: "Wie verlangsame ich einen Song, ohne die Tonhöhe zu ändern?", a: "Lade den Song hier und stell das Tempo unter 100 %. Der Klang wird zeitlich gestreckt, aber jeder Ton behält seine Höhe." },
      { q: "Wird mein Song irgendwo hochgeladen?", a: "Nein. Die Datei wird in deinem Browser auf deinem eigenen Gerät gelesen und abgespielt." },
      { q: "Wie langsam kann der Song werden?", a: "Bis 50 % des Originaltempos und nach oben bis 125 %, in 5-%-Schritten." },
    ],
  },
  pitch: {
    title: "Tonart Ändern – Songs Transponieren ohne Tempoänderung",
    description: "Ändere die Tonart jedes Songs um bis zu 6 Halbtöne nach oben oder unten, ohne das Tempo zu ändern, mit passenden Akkorden und Kapodaster-Vorschlag.",
    blocks: [
      { h2: "Die Tonart eines Songs ändern", p: ["Lade einen Song und nutze **+1** oder **−1**, um ihn einen Halbton höher oder tiefer zu stellen, bis zu **6 Halbtöne**. Das Tempo bleibt gleich. So bringst du einen Song am schnellsten in eine Tonart, die zu deiner Stimme passt.", privacy] },
      { h2: "Die Akkorde folgen der neuen Tonart", p: ["Wenn du die Tonart änderst, ändern sich auch die Akkordnamen und die Griffe auf dem Griffbrett. Das Studio schlägt außerdem den **leichtesten Kapodaster** vor, mit dem du offene Griffe wie C, G, D, A, E, Am, Em und Dm spielen kannst. Zum Verlangsamen nutze [Song verlangsamen](slower)."] },
    ],
    faq: [
      { q: "Wie ändere ich die Tonart eines Songs?", a: "Lade den Song und nutze die Tonart-Einstellung. Jeder Schritt verschiebt den ganzen Song um einen Halbton, ohne das Tempo zu ändern." },
      { q: "Ändert sich beim Transponieren das Tempo?", a: "Nein. Tonart und Tempo sind getrennte Einstellungen." },
      { q: "Wird der Song hochgeladen?", a: "Nein. Alles passiert in deinem Browser auf deinem Gerät." },
    ],
  },
  identifier: {
    title: "Akkorde Erkennen – Finde die Akkorde von Jedem Song",
    description: "Leg einen Song ab und sieh seine Dur- und Moll-Akkorde auf einer Zeitleiste, mit Gitarrengriffen, Tonart und Tempo. Kostenlos, nichts wird hochgeladen.",
    blocks: [
      { h2: "Die Akkorde eines Songs finden", p: ["Leg eine Aufnahme ab: Das Studio hört sie im Browser an und schreibt die Akkorde im Takt auf eine Zeitleiste. Es erkennt die **24 Dur- und Moll-Akkorde** und zeigt jeweils den Griff. Unsichere Akkorde haben einen gestrichelten Rand.", privacy] },
      { h2: "Einen Akkord mit zwei Tipps korrigieren", list: ["Tipp auf den Akkord in der Zeitleiste.", "Wähl den richtigen Akkord oder verschieb den Anfang um einen Schlag.", "Tipp auf **Fertig**. Die Korrektur wird für diesen Song auf diesem Gerät gespeichert."], ordered: true, after: ["Wenn du nur die Tonart wissen willst, nutze [Tonart bestimmen](keyfinder)."] },
    ],
    faq: [
      { q: "Kann ich die Akkorde aus einer Audiodatei herausfinden?", a: "Ja. Lade eine MP3, WAV oder M4A, und nach ein paar Sekunden erscheinen die Akkorde mit ihren Griffen." },
      { q: "Welche Akkorde werden erkannt?", a: "Die 12 Dur- und 12 Moll-Akkorde. Septakkorde werden als nächstliegender Dur- oder Moll-Akkord angezeigt." },
      { q: "Wird KI verwendet?", a: "Nein. Es nutzt einfache Signalverarbeitung, die in deinem Browser läuft, und der Song bleibt auf deinem Gerät." },
    ],
  },
  keyfinder: {
    title: "Tonart Bestimmen – In Welcher Tonart Ist Dieser Song?",
    description: "Leg einen Song ab, um Tonart, Tempo (BPM) und Akkorde zu finden, und ändere danach die Tonart oder das Tempo. Alles im Browser, nichts wird hochgeladen.",
    blocks: [
      { h2: "Die Tonart eines Songs bestimmen", p: ["Lade einen Song, und die Tonart erscheint oben, zum Beispiel **G-Dur** oder **a-Moll**, zusammen mit den **BPM** und den Akkorden. Die Tonart zeigt dir, welche Akkorde zu erwarten sind und welche Tonleiter zu einem Solo passt.", privacy] },
      { h2: "So wird die Tonart bestimmt", p: ["Das Studio findet die Akkorde und wie lange jeder klingt. Die Tonart ist die, deren Akkorde am besten zum Song passen, mit mehr Gewicht auf dem Akkord, zu dem der Song immer zurückkehrt. Zum Ändern nutze [Tonart ändern](pitch)."] },
    ],
    faq: [
      { q: "Wie finde ich die Tonart eines Songs?", a: "Lade den Song hier. Nach ein paar Sekunden erscheint die Tonart oben, mit Tempo und Akkorden." },
      { q: "Unterscheidet es Dur und Moll?", a: "Ja. Es schaut, welche Akkorde der Song nutzt und auf welchen er beginnt und endet." },
      { q: "Wird der Song an einen Server geschickt?", a: "Nein. Alles wird in deinem Browser berechnet." },
    ],
  },
};
