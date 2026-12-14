import type { StudioPages } from "./types";

const privacy = "Lagumu tidak pernah keluar dari perangkatmu: dibaca, dianalisis, dan diputar di browser, dan tidak ada yang diunggah.";

export const id: StudioPages = {
  slower: {
    title: "Perlambat Lagu Tanpa Mengubah Nada – Gratis di Browser",
    description: "Perlambat lagu apa pun sampai 50% tanpa mengubah nada, ulangi bagian yang sulit, dan mainkan bersama kuncinya. Gratis, dan tidak ada yang diunggah.",
    blocks: [
      { h2: "Memperlambat lagu tanpa mengubah nada", p: ["Letakkan file MP3, WAV, atau M4A dan putar pada **50% sampai 125%** dari kecepatan asli, dengan langkah 5%. Nadanya tetap sama, hanya kecepatannya yang berubah. Kecepatan bisa diubah saat lagu diputar.", privacy] },
      { h2: "Ulangi bagian yang sedang kamu pelajari", list: ["Seret di atas gelombang atau gunakan **Tandai A** dan **Tandai B** untuk mengulang bagian.", "Nyalakan **hitungan** untuk mendengar satu birama klik sebelum tiap pengulangan.", "Mainkan pelan, lalu naikkan kecepatan sedikit demi sedikit sampai 100%."], ordered: true },
      { h2: "Lihat kunci dan main bersama", p: ["Studio juga menemukan kunci gitar, nada dasar, dan tempo, serta menampilkan bentuk kunci sekarang dan berikutnya. Untuk mengubah nada alih-alih kecepatan, gunakan [ubah nada lagu](pitch). Dengan **Main bersama**, mikrofon mendengarkan dan menandai tiap perpindahan sebagai benar, kunci salah, terlambat, atau terlewat."] },
    ],
    faq: [
      { q: "Bagaimana memperlambat lagu tanpa mengubah nada?", a: "Muat lagu di sini dan turunkan Kecepatan di bawah 100%. Suaranya diregangkan dalam waktu, tetapi tiap nada tetap di ketinggian yang sama." },
      { q: "Apakah laguku diunggah ke suatu tempat?", a: "Tidak. File dibaca dan diputar di browser, di perangkatmu sendiri." },
      { q: "Seberapa lambat lagunya bisa diputar?", a: "Sampai 50% dari kecepatan asli, dan naik sampai 125%, dengan langkah 5%." },
    ],
  },
  pitch: {
    title: "Ubah Nada Lagu – Ganti Nada Dasar Tanpa Mengubah Tempo",
    description: "Ubah nada dasar lagu apa pun hingga 6 semiton naik atau turun tanpa mengubah kecepatan, dengan kunci gitar dan saran kapo yang ikut menyesuaikan.",
    blocks: [
      { h2: "Mengubah nada dasar lagu", p: ["Muat lagu dan gunakan **+1** atau **−1** untuk menaikkan atau menurunkan setengah nada, hingga **6 semiton**. Temponya tetap. Ini cara tercepat memindahkan lagu ke nada yang cocok dengan suaramu.", privacy] },
      { h2: "Kunci gitar mengikuti nada baru", p: ["Saat nada diubah, nama kunci dan bentuknya di fretboard ikut berubah. Studio juga menyarankan **posisi kapo termudah**, yang membuatmu bisa main dengan kunci terbuka seperti C, G, D, A, E, Am, Em, dan Dm. Untuk memperlambat, gunakan [perlambat lagu](slower)."] },
    ],
    faq: [
      { q: "Bagaimana cara mengubah nada dasar lagu?", a: "Muat lagu dan gunakan pengaturan Nada. Tiap langkah memindahkan seluruh lagu setengah nada, tanpa mengubah kecepatan." },
      { q: "Apakah mengubah nada mengubah tempo?", a: "Tidak. Nada dan kecepatan adalah pengaturan terpisah." },
      { q: "Apakah lagunya diunggah?", a: "Tidak. Semuanya terjadi di browser, di perangkatmu." },
    ],
  },
  identifier: {
    title: "Deteksi Kunci Gitar – Temukan Kunci Lagu Apa Pun",
    description: "Letakkan lagu untuk melihat kunci mayor dan minornya di garis waktu, dengan bentuk kunci gitar, nada dasar, dan tempo. Gratis, tidak ada yang diunggah.",
    blocks: [
      { h2: "Menemukan kunci gitar sebuah lagu", p: ["Letakkan rekaman: studio mendengarkannya di browser dan menulis kunci gitar di garis waktu, mengikuti ketukan lagu. Studio mengenali **24 kunci mayor dan minor** dan menampilkan bentuk tiap kunci. Kunci yang kurang pasti diberi garis putus-putus.", privacy] },
      { h2: "Perbaiki kunci dengan dua ketukan", list: ["Ketuk kunci di garis waktu.", "Pilih kunci yang benar atau geser awalnya satu ketukan.", "Tekan **Selesai**. Perbaikan disimpan untuk lagu itu di perangkat ini."], ordered: true, after: ["Untuk tahu nada dasarnya saja, gunakan [cari nada dasar lagu](keyfinder)."] },
    ],
    faq: [
      { q: "Bisakah mencari kunci gitar dari file audio?", a: "Bisa. Muat MP3, WAV, atau M4A dan kuncinya muncul dalam beberapa detik, lengkap dengan bentuknya." },
      { q: "Kunci apa saja yang dikenali?", a: "12 kunci mayor dan 12 kunci minor. Kunci septim ditampilkan sebagai kunci mayor atau minor terdekat." },
      { q: "Apakah memakai AI?", a: "Tidak. Studio memakai pengolahan sinyal sederhana yang berjalan di browser, dan lagu tetap di perangkatmu." },
    ],
  },
  keyfinder: {
    title: "Cari Nada Dasar Lagu – Lagu Ini Nada Dasarnya Apa?",
    description: "Letakkan lagu apa pun untuk mengetahui nada dasar, tempo (BPM), dan kuncinya, lalu ubah nadanya atau perlambat. Semua di browser, tidak ada yang diunggah.",
    blocks: [
      { h2: "Mencari nada dasar lagu", p: ["Muat lagu dan nada dasarnya muncul di atas, misalnya **G mayor** atau **A minor**, bersama **BPM** dan kunci gitarnya. Nada dasar memberi tahu kunci apa yang akan muncul dan tangga nada apa untuk melodi.", privacy] },
      { h2: "Cara nada dasar ditemukan", p: ["Studio menemukan kunci dan berapa lama tiap kunci berbunyi. Nada dasarnya adalah yang kuncinya paling cocok dengan lagu, dengan bobot lebih untuk kunci yang selalu menjadi tempat lagu kembali. Untuk mengubahnya, gunakan [ubah nada lagu](pitch)."] },
    ],
    faq: [
      { q: "Bagaimana mengetahui nada dasar sebuah lagu?", a: "Muat lagu di sini. Dalam beberapa detik nada dasarnya muncul di atas, bersama tempo dan kuncinya." },
      { q: "Apakah bisa membedakan mayor dan minor?", a: "Bisa. Studio melihat kunci yang dipakai lagu serta kunci awal dan akhirnya." },
      { q: "Apakah lagu dikirim ke server?", a: "Tidak. Semuanya dihitung di browser." },
    ],
  },
};
