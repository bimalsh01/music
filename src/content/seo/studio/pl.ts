import type { StudioPages } from "./types";

const privacy = "Twoja piosenka nigdy nie opuszcza urządzenia: jest odczytywana, analizowana i odtwarzana w przeglądarce, i nic nie jest wysyłane.";

export const pl: StudioPages = {
  slower: {
    title: "Spowolnij Piosenkę bez Zmiany Wysokości Dźwięku – Za Darmo",
    description: "Spowolnij dowolną piosenkę do 50% bez zmiany wysokości dźwięku, zapętl trudny fragment i graj razem z akordami. Nic nie jest wysyłane.",
    blocks: [
      { h2: "Spowolnienie piosenki bez zmiany wysokości", p: ["Upuść plik MP3, WAV lub M4A i odtwarzaj go w tempie od **50% do 125%** oryginału, co 5%. Wysokość dźwięku się nie zmienia, zmienia się tylko tempo. Tempo możesz zmieniać w trakcie odtwarzania.", privacy] },
      { h2: "Zapętl fragment, którego się uczysz", list: ["Przeciągnij po fali albo użyj **Ustaw A** i **Ustaw B**, aby zapętlić fragment.", "Włącz **odliczanie**, aby przed każdym powtórzeniem usłyszeć takt kliknięć.", "Graj powoli i zwiększaj tempo krok po kroku aż do 100%."], ordered: true },
      { h2: "Zobacz akordy i graj razem", p: ["Studio znajduje też akordy, tonację i tempo, i pokazuje chwyt obecnego oraz następnego akordu. Aby zmienić tonację zamiast tempa, użyj [zmiany tonacji](pitch). W trybie **Graj razem** mikrofon słucha i ocenia każdą zmianę: dobrze, zły akord, za późno lub pominięty."] },
    ],
    faq: [
      { q: "Jak spowolnić piosenkę bez zmiany wysokości dźwięku?", a: "Wczytaj piosenkę tutaj i ustaw Tempo poniżej 100%. Dźwięk jest rozciągany w czasie, ale każdy dźwięk zachowuje swoją wysokość." },
      { q: "Czy moja piosenka jest gdzieś wysyłana?", a: "Nie. Plik jest odczytywany i odtwarzany w przeglądarce na twoim urządzeniu." },
      { q: "Jak bardzo można spowolnić piosenkę?", a: "Do 50% oryginalnego tempa, a w górę do 125%, co 5%." },
    ],
  },
  pitch: {
    title: "Zmiana Tonacji Piosenki bez Zmiany Tempa – Za Darmo",
    description: "Zmień tonację dowolnej piosenki o maksymalnie 6 półtonów w górę lub w dół bez zmiany tempa, z akordami i kapodastrem dopasowanymi dla ciebie.",
    blocks: [
      { h2: "Zmiana tonacji piosenki", p: ["Wczytaj piosenkę i użyj **+1** lub **−1**, aby podnieść lub obniżyć ją o pół tonu, maksymalnie o **6 półtonów**. Tempo się nie zmienia. To najszybszy sposób, by przenieść piosenkę do tonacji pasującej do twojego głosu.", privacy] },
      { h2: "Akordy podążają za nową tonacją", p: ["Gdy zmieniasz tonację, nazwy akordów i chwyty na gryfie zmieniają się razem z nią. Studio podpowiada też **najłatwiejszy kapodaster**, dzięki któremu zagrasz otwartymi chwytami, takimi jak C, G, D, A, E, Am, Em i Dm. Aby zwolnić, użyj [spowolnij piosenkę](slower)."] },
    ],
    faq: [
      { q: "Jak zmienić tonację piosenki?", a: "Wczytaj piosenkę i użyj ustawienia Tonacja. Każdy krok przesuwa całą piosenkę o pół tonu, bez zmiany tempa." },
      { q: "Czy zmiana tonacji zmienia tempo?", a: "Nie. Tonacja i tempo to osobne ustawienia." },
      { q: "Czy piosenka jest wysyłana?", a: "Nie. Wszystko dzieje się w przeglądarce na twoim urządzeniu." },
    ],
  },
  identifier: {
    title: "Rozpoznawanie Akordów – Znajdź Akordy Dowolnej Piosenki",
    description: "Upuść piosenkę, aby zobaczyć jej akordy durowe i molowe na osi czasu, z chwytami na gitarę, tonacją i tempem. Za darmo, nic nie jest wysyłane.",
    blocks: [
      { h2: "Znajdowanie akordów piosenki", p: ["Upuść nagranie, a studio wysłucha go w przeglądarce i zapisze akordy na osi czasu, w rytmie piosenki. Rozpoznaje **24 akordy durowe i molowe** i pokazuje chwyt każdego z nich. Akordy mniej pewne mają przerywaną ramkę.", privacy] },
      { h2: "Popraw akord dwoma dotknięciami", list: ["Dotknij akordu na osi czasu.", "Wybierz właściwy akord albo przesuń jego początek o jedno uderzenie.", "Naciśnij **Gotowe**. Poprawka zostanie zapisana dla tej piosenki na tym urządzeniu."], ordered: true, after: ["Jeśli chcesz poznać tylko tonację, użyj [jaka to tonacja](keyfinder)."] },
    ],
    faq: [
      { q: "Czy mogę znaleźć akordy z pliku audio?", a: "Tak. Wczytaj MP3, WAV lub M4A, a po kilku sekundach pojawią się akordy z chwytami." },
      { q: "Jakie akordy rozpoznaje?", a: "12 akordów durowych i 12 molowych. Akordy septymowe są pokazywane jako najbliższy akord durowy lub molowy." },
      { q: "Czy używa sztucznej inteligencji?", a: "Nie. Używa prostego przetwarzania sygnału w przeglądarce, a piosenka zostaje na twoim urządzeniu." },
    ],
  },
  keyfinder: {
    title: "Jaka To Tonacja? – Sprawdź Tonację Dowolnej Piosenki",
    description: "Upuść piosenkę, aby poznać jej tonację, tempo (BPM) i akordy, a potem zmień tonację albo ją spowolnij. Wszystko w przeglądarce, nic nie jest wysyłane.",
    blocks: [
      { h2: "Sprawdzanie tonacji piosenki", p: ["Wczytaj piosenkę, a tonacja pojawi się na górze, na przykład **G-dur** albo **a-moll**, razem z **BPM** i akordami. Tonacja mówi, jakich akordów się spodziewać i jakiej skali użyć do solówki.", privacy] },
      { h2: "Jak wyznaczana jest tonacja", p: ["Studio znajduje akordy i czas trwania każdego z nich. Tonacją jest ta, której akordy najlepiej pasują do piosenki, z większą wagą dla akordu, do którego piosenka ciągle wraca. Aby ją zmienić, użyj [zmiany tonacji](pitch)."] },
    ],
    faq: [
      { q: "Jak sprawdzić, w jakiej tonacji jest piosenka?", a: "Wczytaj piosenkę tutaj. Po kilku sekundach tonacja pojawi się na górze, razem z tempem i akordami." },
      { q: "Czy odróżnia dur od moll?", a: "Tak. Patrzy, jakich akordów używa piosenka i na których zaczyna się i kończy." },
      { q: "Czy piosenka jest wysyłana na serwer?", a: "Nie. Wszystko jest liczone w przeglądarce." },
    ],
  },
};
