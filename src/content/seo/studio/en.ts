import type { StudioPages } from "./types";

const privacy = "Your song never leaves your device: it is decoded, analysed and played inside your browser, and nothing is uploaded.";

export const en: StudioPages = {
  slower: {
    title: "Song Slower – Slow Down Any Song Without Changing the Pitch",
    description:
      "Free song slower: slow down any song to 50% without changing the pitch, loop the hard part and play along with the chords. Your song stays on your device.",
    blocks: [
      {
        h2: "Slow down a song without changing the pitch",
        p: [
          "Drop in an MP3, WAV, M4A or other audio file and this **song slower** plays it at anything from **50% to 125%** of the original speed in 5% steps. The pitch stays the same, so the song is still in the key you will play it in – only slower. Change the speed while the song is playing and it follows at once.",
          privacy,
        ],
      },
      {
        h2: "Loop the part you are learning",
        list: [
          "Drag across the waveform, or press **Set A** and **Set B**, to loop a section. The ends snap to the chord changes.",
          "Turn on the **count-in** to get one bar of clicks before every repeat.",
          "Play the loop slowly, then raise the speed a step at a time until you can play it at 100%.",
        ],
        ordered: true,
      },
      {
        h2: "See the chords while you slow it down",
        p: [
          "The studio also finds the song’s chords, key and tempo and shows them on a scrolling timeline with the chord shape for **now** and **next**. If a chord looks wrong, tap it and pick the right one. To change the key instead of the speed, use the [pitch changer](pitch); to read the chords on their own, open the [chord identifier](identifier).",
        ],
      },
      {
        h2: "Play along and get marked",
        p: [
          "Press **Play along**, allow the microphone and play with the song. At every chord change you see whether you were **right**, played the **wrong chord**, were **late** or **missed** it, with a short tip such as “You played G, it’s Em”. At the end you get a score and your three weakest changes, and one tap loops the weakest one at the speed you choose.",
        ],
      },
    ],
    faq: [
      {
        q: "How do I slow down a song without changing the pitch?",
        a: "Load the song here and move the Speed control below 100%. The studio stretches the sound in time but keeps every note at its pitch, so the song is slower but still in the same key.",
      },
      {
        q: "How slow can the song go?",
        a: "Down to 50% of the original speed, and up to 125%, in 5% steps. You can change it while the song is playing.",
      },
      {
        q: "Is my song uploaded anywhere?",
        a: "No. The file is read and played inside your browser on your own device. Nothing is sent to a server.",
      },
      {
        q: "Which files can I use?",
        a: "Any audio your browser can play, such as MP3, WAV, M4A, AAC, OGG or FLAC, and many video files. On phones, songs up to 10 minutes long work best.",
      },
    ],
  },
  pitch: {
    title: "Pitch Changer – Change the Key of a Song, Free in Your Browser",
    description:
      "Free pitch changer: move any song up or down by up to 6 semitones without changing its speed, with the guitar chords and a capo suggestion updated for you.",
    blocks: [
      {
        h2: "Change the pitch of a song without changing the speed",
        p: [
          "Load a song and press **+1** or **−1** to move it up or down a semitone, up to **6 semitones** either way. The tempo stays the same, so the song only changes key. It is the quickest way to move a song to a key that suits your voice, or to match a guitar that is tuned down.",
          privacy,
        ],
      },
      {
        h2: "The chords follow the new key",
        p: [
          "This **pitch changer** also finds the song’s chords, and when you change the key the chord names and the chord shapes on the fretboard change with it. Next to the capo control the studio suggests the **easiest capo** position, the one that lets you play the song with open shapes like C, G, D, A, E, Am, Em and Dm.",
        ],
        table: {
          head: ["Song chords", "Key change", "Chords you hear"],
          rows: [
            ["G – Em – C – D", "+2", "A – F♯m – D – E"],
            ["A – D – E", "−2", "G – C – D"],
            ["Am – Dm – E", "+3", "Cm – Fm – G"],
          ],
        },
      },
      {
        h2: "Match the song to your guitar’s tuning",
        p: [
          "Before you play along, the studio listens to a few open strings. If your guitar is a little sharp or flat compared with the recording, it tells you by how many cents and can shift the song to match your guitar, so you can play without retuning. To tune properly, use the [guitar tuner](guitar).",
        ],
      },
      {
        h2: "Slow it down too",
        p: [
          "You can change the key and the speed at the same time. Use the speed control here, or open the [song slower](slower) to start with the speed controls first.",
        ],
      },
    ],
    faq: [
      {
        q: "How do I change the key of a song?",
        a: "Load the song and use the Key control. Each step moves the whole song up or down one semitone, up to six either way, without changing its speed.",
      },
      {
        q: "What does a capo do when I change the key?",
        a: "A capo raises every string, so you can keep playing easy open shapes in a higher key. The studio shows which shapes to play with the capo and suggests the capo fret that gives the easiest shapes.",
      },
      {
        q: "Does changing the pitch change the tempo?",
        a: "No. The pitch and the speed are separate controls, so changing one leaves the other as it is.",
      },
      {
        q: "Is the song uploaded?",
        a: "No. Everything happens in your browser on your own device, and nothing is sent anywhere.",
      },
    ],
  },
  identifier: {
    title: "Chord Identifier – Find the Chords of Any Song in Your Browser",
    description:
      "Free chord identifier: drop in a song to see its major and minor chords on a timeline, with guitar shapes, the key and the tempo. Nothing is uploaded.",
    blocks: [
      {
        h2: "Find the chords of a song",
        p: [
          "Drop in a recording and this **chord identifier** listens to it in your browser and writes out the chords on a timeline, in time with the beat. It recognises the **24 major and minor chords** and shows the guitar shape for each one, with a link to the full chord page. Chords it is less sure about have a dashed outline so you know which ones to check by ear.",
          privacy,
        ],
      },
      {
        h2: "How the chords are found",
        p: [
          "The studio finds the beat first, then measures which notes sound strongest between beats and matches them against the shape of each major and minor chord. It uses plain signal processing on your own device, with no AI and no server, and a typical song takes a few seconds.",
        ],
      },
      {
        h2: "Fix a chord in two taps",
        list: [
          "Tap a chord on the timeline.",
          "Pick the right chord from the list, or move where it starts by one beat.",
          "Press **Done**. Your fix is saved for this song on this device and used when you play along.",
        ],
        ordered: true,
      },
      {
        h2: "Learn the song",
        p: [
          "Slow the song down with the [song slower](slower), move it to another key with the [pitch changer](pitch), or see the song’s key at a glance with the [song key finder](keyfinder). For any chord shape, the [chord chart](chords) shows other fingerings.",
        ],
      },
    ],
    faq: [
      {
        q: "Can I find the chords of a song from an audio file?",
        a: "Yes. Load an MP3, WAV, M4A or similar file and the chords appear on a timeline after a few seconds, with the guitar shape for each one.",
      },
      {
        q: "Which chords does it recognise?",
        a: "The 12 major and 12 minor chords. Songs with sevenths or other extended chords are shown as the closest major or minor chord, which is usually the one you would strum.",
      },
      {
        q: "What if a chord is wrong?",
        a: "Tap it on the timeline and pick the right chord. Your change is saved for that song on your device and used for scoring when you play along.",
      },
      {
        q: "Does it use AI or upload my song?",
        a: "No. It uses plain signal processing that runs in your browser, and your song stays on your device.",
      },
    ],
  },
  keyfinder: {
    title: "Song Key Finder – What Key Is This Song In?",
    description:
      "Free song key finder: drop in any song to find its key, tempo (BPM) and chords, then change the key or slow it down. All in your browser, nothing uploaded.",
    blocks: [
      {
        h2: "Find the key of a song",
        p: [
          "Load a song and the **song key finder** shows its key at the top – for example **G major** or **A minor** – together with the **tempo in BPM** and the chords on a timeline. Knowing the key tells you which chords to expect and which scale to use for a solo.",
          privacy,
        ],
      },
      {
        h2: "How the key is worked out",
        p: [
          "The studio first finds the chords and how long each one lasts. The key is the one whose chords fit the song best, with extra weight on the home chord – the one the song keeps returning to and usually starts and ends on. These are the chords that belong to the common keys:",
        ],
        table: {
          head: ["Key", "Chords in the key"],
          rows: [
            ["C major", "C – Dm – Em – F – G – Am"],
            ["G major", "G – Am – Bm – C – D – Em"],
            ["D major", "D – Em – F♯m – G – A – Bm"],
            ["A minor", "Am – C – Dm – Em – F – G"],
            ["E minor", "Em – G – Am – Bm – C – D"],
          ],
        },
      },
      {
        h2: "Change the key once you know it",
        p: [
          "If the song is too high or low to sing, move it with the key control or open the [pitch changer](pitch). The chord names, the shapes and the capo suggestion follow the new key. To see every chord on its own line, use the [chord identifier](identifier).",
        ],
      },
    ],
    faq: [
      {
        q: "How do I find the key of a song?",
        a: "Load the song here. After a few seconds the key appears at the top of the studio, with the tempo and the chords on a timeline.",
      },
      {
        q: "Can it tell major from minor?",
        a: "Yes. It looks at which chords the song uses and where it starts and ends, so a song that sits on Am is shown as A minor even though it shares its chords with C major.",
      },
      {
        q: "Does it find the BPM too?",
        a: "Yes. The tempo is shown next to the key, and it updates when you change the speed.",
      },
      {
        q: "Is my song sent to a server?",
        a: "No. The key, chords and tempo are worked out in your browser, and the song stays on your device.",
      },
    ],
  },
};
