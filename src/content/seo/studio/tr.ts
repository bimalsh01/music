import type { StudioPages } from "./types";

const privacy = "Şarkın cihazından hiç çıkmaz: tarayıcında okunur, analiz edilir ve çalınır, hiçbir şey yüklenmez.";

export const tr: StudioPages = {
  slower: {
    title: "Şarkı Yavaşlatma – Perdeyi Değiştirmeden Şarkıyı Yavaşlat",
    description: "Herhangi bir şarkıyı perdesini değiştirmeden %50'ye kadar yavaşlat, zor bölümü tekrarla ve akorlarla birlikte çal. Ücretsiz, hiçbir şey yüklenmez.",
    blocks: [
      { h2: "Şarkıyı perdeyi değiştirmeden yavaşlatma", p: ["Bir MP3, WAV veya M4A bırak ve orijinal hızın **%50 ile %125** arasında, %5 adımlarla çal. Perde aynı kalır, sadece hız değişir. Hızı şarkı çalarken değiştirebilirsin.", privacy] },
      { h2: "Öğrendiğin bölümü tekrarla", list: ["Bir bölümü tekrarlamak için dalga üzerinde sürükle ya da **A noktası** ve **B noktası** kullan.", "Her tekrardan önce bir ölçü tık duymak için **sayımı** aç.", "Yavaş çal, sonra hızı adım adım %100'e kadar artır."], ordered: true },
      { h2: "Akorları gör ve birlikte çal", p: ["Stüdyo ayrıca akorları, tonu ve tempoyu bulur, şu anki ve sıradaki akorun basışını gösterir. Hız yerine tonu değiştirmek için [ton değiştirici](pitch) kullan. **Birlikte çal** ile mikrofon seni dinler ve her geçişi doğru, yanlış akor, geç veya kaçırıldı olarak işaretler."] },
    ],
    faq: [
      { q: "Bir şarkıyı perdesini değiştirmeden nasıl yavaşlatırım?", a: "Şarkıyı buraya yükle ve Hızı %100'ün altına indir. Ses zamanda uzatılır ama her nota aynı perdede kalır." },
      { q: "Şarkım bir yere yükleniyor mu?", a: "Hayır. Dosya kendi cihazında, tarayıcının içinde okunur ve çalınır." },
      { q: "Şarkı ne kadar yavaşlayabilir?", a: "Orijinal hızın %50'sine kadar, yukarı doğru da %125'e kadar, %5 adımlarla." },
    ],
  },
  pitch: {
    title: "Ton Değiştirici – Şarkının Tonunu Hızını Değiştirmeden Değiştir",
    description: "Herhangi bir şarkının tonunu hızını değiştirmeden 6 yarım sese kadar yukarı veya aşağı taşı, akorlar ve kapo önerisi senin için güncellenir.",
    blocks: [
      { h2: "Bir şarkının tonunu değiştirme", p: ["Bir şarkı yükle ve **+1** ya da **−1** ile yarım ses yukarı veya aşağı taşı, en fazla **6 yarım ses**. Tempo aynı kalır. Bir şarkıyı sesine uygun bir tona taşımanın en hızlı yolu budur.", privacy] },
      { h2: "Akorlar yeni tonu takip eder", p: ["Tonu değiştirdiğinde akor adları ve sap üzerindeki basışlar da değişir. Stüdyo ayrıca C, G, D, A, E, Am, Em ve Dm gibi açık akorlarla çalmanı sağlayan **en kolay kapo** konumunu önerir. Daha yavaş çalmak için [şarkı yavaşlatma](slower) kullan."] },
    ],
    faq: [
      { q: "Bir şarkının tonunu nasıl değiştiririm?", a: "Şarkıyı yükle ve Ton ayarını kullan. Her adım bütün şarkıyı hızını değiştirmeden yarım ses taşır." },
      { q: "Tonu değiştirmek tempoyu değiştirir mi?", a: "Hayır. Ton ve hız ayrı ayarlardır." },
      { q: "Şarkı yükleniyor mu?", a: "Hayır. Her şey kendi cihazında, tarayıcında olur." },
    ],
  },
  identifier: {
    title: "Akor Bulucu – Herhangi Bir Şarkının Akorlarını Bul",
    description: "Bir şarkı bırak ve majör ile minör akorlarını gitar basışları, ton ve tempoyla birlikte zaman çizelgesinde gör. Ücretsiz, hiçbir şey yüklenmez.",
    blocks: [
      { h2: "Bir şarkının akorlarını bulma", p: ["Bir kayıt bırak: stüdyo onu tarayıcında dinler ve akorları şarkının ritmiyle zaman çizelgesine yazar. **24 majör ve minör akoru** tanır ve her birinin basışını gösterir. Daha az emin olduğu akorlar kesikli çizgiyle gösterilir.", privacy] },
      { h2: "Bir akoru iki dokunuşla düzelt", list: ["Zaman çizelgesindeki akora dokun.", "Doğru akoru seç ya da başlangıcını bir vuruş kaydır.", "**Tamam**'a dokun. Düzeltme bu cihazda o şarkı için kaydedilir."], ordered: true, after: ["Sadece tonu öğrenmek için [şarkı tonu bulma](keyfinder) sayfasını kullan."] },
    ],
    faq: [
      { q: "Bir ses dosyasından akorları bulabilir miyim?", a: "Evet. Bir MP3, WAV veya M4A yükle, birkaç saniye içinde akorlar basışlarıyla birlikte görünür." },
      { q: "Hangi akorları tanır?", a: "12 majör ve 12 minör akoru. Yedili akorlar en yakın majör veya minör akor olarak gösterilir." },
      { q: "Yapay zekâ kullanıyor mu?", a: "Hayır. Tarayıcında çalışan basit sinyal işleme kullanır ve şarkı cihazında kalır." },
    ],
  },
  keyfinder: {
    title: "Şarkı Tonu Bulma – Bu Şarkı Hangi Tonda?",
    description: "Bir şarkı bırakıp tonunu, temposunu (BPM) ve akorlarını bul, sonra tonu değiştir ya da yavaşlat. Her şey tarayıcında, hiçbir şey yüklenmez.",
    blocks: [
      { h2: "Bir şarkının tonunu bulma", p: ["Bir şarkı yükle, ton en üstte görünür, örneğin **Sol majör** veya **La minör**, **BPM** ve akorlarla birlikte. Tonu bilmek hangi akorları bekleyeceğini ve solo için hangi diziyi kullanacağını söyler.", privacy] },
      { h2: "Ton nasıl bulunur", p: ["Stüdyo akorları ve her birinin ne kadar sürdüğünü bulur. Ton, akorları şarkıya en iyi uyan tondur; şarkının hep döndüğü akora daha fazla ağırlık verilir. Tonu değiştirmek için [ton değiştirici](pitch) kullan."] },
    ],
    faq: [
      { q: "Bir şarkının tonunu nasıl bulurum?", a: "Şarkıyı buraya yükle. Birkaç saniye içinde ton, tempo ve akorlarla birlikte en üstte görünür." },
      { q: "Majörü minörden ayırabilir mi?", a: "Evet. Şarkının hangi akorları kullandığına ve hangi akorla başlayıp bittiğine bakar." },
      { q: "Şarkı bir sunucuya gönderiliyor mu?", a: "Hayır. Her şey tarayıcında hesaplanır." },
    ],
  },
};
