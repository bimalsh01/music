import type { StudioPages } from "./types";

const privacy = "Tu canción nunca sale de tu dispositivo: se lee, se analiza y se reproduce dentro del navegador, y no se sube nada.";

export const es: StudioPages = {
  slower: {
    title: "Ralentizar Canción – Baja la Velocidad sin Cambiar el Tono",
    description: "Ralentiza cualquier canción hasta el 50% sin cambiar el tono, repite la parte difícil y toca junto a los acordes. Gratis y tu canción no sale de tu dispositivo.",
    blocks: [
      { h2: "Ralentizar una canción sin cambiar el tono", p: ["Suelta un MP3, WAV o M4A y reprodúcelo del **50% al 125%** de la velocidad original, en pasos de 5%. El tono no cambia, solo va más lento. Puedes cambiar la velocidad mientras suena.", privacy] },
      { h2: "Repite la parte que estás aprendiendo", list: ["Arrastra sobre la onda o usa **Marcar A** y **Marcar B** para repetir un fragmento.", "Activa la **cuenta** para oír un compás de clics antes de cada repetición.", "Tócalo despacio y sube la velocidad poco a poco hasta llegar al 100%."], ordered: true },
      { h2: "Mira los acordes y toca junto", p: ["El estudio también encuentra los acordes, la tonalidad y el tempo, y muestra la forma del acorde actual y del siguiente. Para cambiar el tono en lugar de la velocidad, usa [cambiar tono de canción](pitch). Con **Tocar junto**, el micrófono te escucha y marca cada cambio como bien, acorde equivocado, tarde o perdido."] },
    ],
    faq: [
      { q: "¿Cómo ralentizo una canción sin cambiar el tono?", a: "Carga la canción aquí y baja la Velocidad por debajo del 100%. El sonido se estira en el tiempo, pero cada nota mantiene su altura." },
      { q: "¿Se sube mi canción a algún sitio?", a: "No. El archivo se lee y se reproduce en tu navegador, en tu propio dispositivo." },
      { q: "¿Cuánto se puede ralentizar?", a: "Hasta el 50% de la velocidad original, y hasta el 125% hacia arriba, en pasos de 5%." },
    ],
  },
  pitch: {
    title: "Cambiar Tono de Canción – Sube o Baja la Tonalidad",
    description: "Cambia la tonalidad de cualquier canción hasta 6 semitonos arriba o abajo sin cambiar la velocidad, con los acordes y la cejilla ajustados para ti.",
    blocks: [
      { h2: "Cambiar el tono de una canción", p: ["Carga una canción y usa **+1** o **−1** para subirla o bajarla un semitono, hasta **6 semitonos**. El tempo no cambia. Es la forma más rápida de llevar una canción a un tono que se ajuste a tu voz.", privacy] },
      { h2: "Los acordes siguen a la nueva tonalidad", p: ["Al cambiar el tono, los nombres de los acordes y las formas en el mástil cambian también. El estudio sugiere además la **cejilla más fácil**, la que te deja tocar con formas abiertas como C, G, D, A, E, Am, Em y Dm. Para ir más despacio, usa [ralentizar canción](slower)."] },
    ],
    faq: [
      { q: "¿Cómo cambio la tonalidad de una canción?", a: "Carga la canción y usa el control de Tono. Cada paso sube o baja toda la canción un semitono, sin cambiar la velocidad." },
      { q: "¿Cambiar el tono cambia el tempo?", a: "No. El tono y la velocidad son controles separados." },
      { q: "¿Se sube la canción?", a: "No. Todo ocurre en tu navegador, en tu dispositivo." },
    ],
  },
  identifier: {
    title: "Identificador de Acordes – Saca los Acordes de Cualquier Canción",
    description: "Suelta una canción para ver sus acordes mayores y menores en una línea de tiempo, con las formas de guitarra, la tonalidad y el tempo. Gratis y sin subir nada.",
    blocks: [
      { h2: "Encuentra los acordes de una canción", p: ["Suelta una grabación y el estudio la escucha en tu navegador y escribe los acordes en una línea de tiempo, al ritmo de la canción. Reconoce los **24 acordes mayores y menores** y muestra la forma de cada uno. Los acordes menos seguros aparecen con borde discontinuo.", privacy] },
      { h2: "Corrige un acorde con dos toques", list: ["Toca el acorde en la línea de tiempo.", "Elige el acorde correcto o mueve su inicio un pulso.", "Pulsa **Listo**. La corrección se guarda para esa canción en este dispositivo."], ordered: true, after: ["Para ver solo la tonalidad, usa el [detector de tonalidad](keyfinder)."] },
    ],
    faq: [
      { q: "¿Puedo sacar los acordes de un archivo de audio?", a: "Sí. Carga un MP3, WAV o M4A y los acordes aparecen en unos segundos, con la forma de cada uno." },
      { q: "¿Qué acordes reconoce?", a: "Los 12 acordes mayores y los 12 menores. Los acordes con séptima se muestran como el mayor o menor más cercano." },
      { q: "¿Usa inteligencia artificial?", a: "No. Usa procesamiento de señal sencillo que se ejecuta en tu navegador, y la canción no sale de tu dispositivo." },
    ],
  },
  keyfinder: {
    title: "Detector de Tonalidad – ¿En Qué Tono Está Esta Canción?",
    description: "Suelta cualquier canción para saber su tonalidad, su tempo (BPM) y sus acordes, y luego cambia el tono o ralentízala. Todo en el navegador, sin subir nada.",
    blocks: [
      { h2: "Encuentra la tonalidad de una canción", p: ["Carga una canción y la tonalidad aparece arriba, por ejemplo **Sol mayor** o **La menor**, junto con los **BPM** y los acordes. Saber la tonalidad te dice qué acordes esperar y qué escala usar para un solo.", privacy] },
      { h2: "Cómo se calcula la tonalidad", p: ["El estudio encuentra los acordes y cuánto dura cada uno. La tonalidad es la que mejor encaja con esos acordes, con más peso para el acorde al que la canción siempre vuelve. Para cambiarla, usa [cambiar tono de canción](pitch)."] },
    ],
    faq: [
      { q: "¿Cómo sé en qué tono está una canción?", a: "Carga la canción aquí. En unos segundos la tonalidad aparece arriba, con el tempo y los acordes." },
      { q: "¿Distingue mayor de menor?", a: "Sí. Mira qué acordes usa la canción y dónde empieza y termina." },
      { q: "¿Se envía la canción a un servidor?", a: "No. Todo se calcula en tu navegador." },
    ],
  },
};
