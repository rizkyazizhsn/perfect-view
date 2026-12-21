# Perfect View — rencana pengembangan ekstensi Chrome

**Status** Usulan awal untuk Chrome desktop, Manifest V3. Target pertama adalah developer yang menguji aplikasi lokal atau staging milik tim. Responsively App menjadi acuan fitur. Semua estimasi dan ambang performa di bawah perlu divalidasi.

## Alur pengguna dan batas MVP

1. Buka aplikasi di localhost, klik ikon Perfect View. Workspace terbuka di tab baru dengan URL aktif. Pengguna juga bisa menempel URL HTTP(S) dan memberikan akses hanya ke situs yang diuji.
2. Pilih suite awal berisi 390×844, 768×1024, 1366×768 dan 1920×1080 dalam CSS pixel. Tampilkan empat halaman sekaligus. Gunakan skala tampilan agar muat tanpa mengubah breakpoint. Header tiap perangkat memuat nama, dimensi, status, rotasi, dan kontrol sync.
3. Scroll, buka link internal atau ketik di kolom uji. Bandingkan hasil, keluarkan satu perangkat dari sync untuk memeriksa masalah, lalu gabungkan kembali secara eksplisit.
4. Ubah CSS di editor. Semua preview yang terhubung ke dev server menerima pembaruan. Simpan suite dan ekspor JSON untuk rekan tim.

**MVP selesai setelah fase 2.** Cakup 32 preset, pengelolaan perangkat dan suite, layout baris/kolom, zoom, rotasi, tema, sync dasar dan pengujian HMR. Tampilkan label “Viewport” untuk ukuran CSS saja. Fitur emulasi, screenshot dan inspeksi lanjutan memiliki tahap validasi tersendiri.

## Keputusan arsitektur yang perlu diuji

| Mode | Cara kerja | Batas dan perilaku ketika gagal |
| --- | --- | --- |
| Viewport, default | Satu iframe per ukuran di halaman ekstensi. Content script pada frame yang diizinkan membaca DOM dan menerapkan interaksi. | CSP frame-ancestors atau X-Frame-Options bisa menolak embed. Jika handshake gagal, tampilkan status, petunjuk cek izin dan tombol buka tab biasa. Jangan menghapus header keamanan. |
| Emulasi, opsional | Satu tab target milik sesi per perangkat. Service worker menggunakan chrome.debugger dan Chrome DevTools Protocol (CDP) untuk metrics, UA, sentuhan, jaringan dan capture. | Uji pengiriman frame visual ke canvas dan pemetaan pointer lebih dahulu. Bila streaming tidak stabil, gunakan tab interaktif dengan snapshot bertanda waktu di workspace. Jangan menyebut snapshot sebagai live preview. |
| Agent, opsional | Proses lokal menjalankan server MCP dan berkomunikasi dengan ekstensi melalui bridge Native Messaging. | Butuh instalasi komponen lokal. Ekstensi tetap berfungsi mandiri tanpa agent. |

**Usulan stack** WXT, Vue 3, TypeScript, Vite, Vitest dan Playwright Chromium dengan profil pengujian terpisah. Mulai dengan satu paket ekstensi. Tambahkan paket companion setelah protokol sesi stabil.

- Workspace mengelola toolbar, panel perangkat, kanvas, status dan routing event. Service worker memvalidasi pengirim, izin, tab dan target. Simpan konfigurasi di chrome.storage.local dan pemetaan sementara di storage.session. Bangun ulang koneksi setelah worker restart atau navigasi.
- Identitas runtime menggunakan sessionId, deviceId, tabId, frameId dan documentId. Uji pengikatan device ke frame dengan handshake unik, termasuk empat frame ber-URL identik. Abaikan pesan dokumen lama dan batasi ke sesi aktif.
- Device memiliki id, nama, kategori, width, height, DPR, mobile, touch, UA dan metadata UA bila tersedia. Suite berisi schemaVersion, nama, salinan konfigurasi perangkat, urutan, orientasi, posisi, skala dan opsi sync. Ekspor tanpa URL privat, kredensial, data form atau izin. Validasi skema dan batas ukuran sebelum impor. Tawarkan duplikasi atau penggantian saat konflik.
- Izin awal yang diusulkan adalah activeTab, scripting dan storage. Minta akses host saat diperlukan untuk content script pada target. Uji kebutuhan izin debugger, browsingData dan nativeMessaging per fitur sebelum mengemas rilis. Batasi operasi ke tab sesi. Jangan simpan nilai input, isi halaman atau screenshot dalam log.
- Tab dan frame bisa berbagi sesi login atau mengalami partisi storage. Uji login di kedua mode. Emulasi Chrome tidak menjamin kesamaan Safari, hardware atau perilaku perangkat fisik.

## Roadmap dan kriteria penerimaan

| Fase | Estimasi | Pekerjaan dan syarat selesai |
| --- | --- | --- |
| 0 · Eksperimen | 1 minggu | Bangun fixture lokal responsive dengan SPA, formulir, nested scroll, HMR dan halaman yang menolak embed. Uji empat iframe, izin, reload, routing, serta dua tab CDP dengan ukuran berbeda. Catat hasil dan putuskan kelayakan tiap mode sebelum membangun UI lengkap. |
| 1 · Workspace | 2 minggu | Ikon kirim URL, address bar, 32 preset (12 ponsel termasuk iPhone/Galaxy, 8 tablet termasuk iPad, 6 laptop termasuk MacBook, 6 desktop), profil kustom tambah/edit/hapus, duplikasi preset, suite Mobile & Tablet dan Desktop Breakpoints, impor/ekspor, horizontal/vertikal, fit/zoom, rotasi, tema sistem/terang/gelap. Setelah restart dan impor ulang, ukuran dan urutan tetap sama. |
| 2 · Sync dan MVP | 2 minggu | Scroll, klik aman, navigasi internal termasuk SPA dan riwayat, input teks, toggle global/per perangkat/per jenis, indikator gagal dan sinkronkan ulang. Uji HMR Vite/Nuxt serta tombol reload semua untuk server tanpa HMR. Lulus seluruh uji MVP di bawah. |
| 3 · Inspeksi dan kanvas | 2 minggu | Hover menyorot elemen sepadan lintas frame. Panel menampilkan selector, bounding box dalam CSS px, warna, font, role, label dan status fokus. Tambah freeform dengan drag/pan/zoom, presentasi layar penuh, rulers dan guides geser. Uji akurasi setelah rotasi dan zoom. |
| 4 · Emulasi dan capture | 3–4 minggu | Terapkan hasil eksperimen CDP. Uji UA beserta Client Hints, DPR, touch, profil 3G/4G dan reset, simulasi protanopia/deuteranopia/tritanopia, DevTools per tab, screenshot viewport/full-page satu/semua. Verifikasi tiap target independen dan laporkan kegagalan parsial. |
| 5 · Utilitas dan rilis Chrome | 1–2 minggu | Bookmark lokal, panel akses situs, tautan pengaturan izin Chrome, clear storage terbatas, audit izin/privasi, pengujian upgrade, paket rilis dan panduan penggunaan. Verifikasi pembatalan operasi tidak mengubah data. |
| 6 · Integrasi opsional | 2–4 minggu | Companion lokal MCP untuk Cursor/Codex, pengirim URL Edge/Firefox ke sesi terpasang melalui bridge. Uji instalasi, pencabutan akses, penolakan origin asing dan kegagalan saat companion mati. |

Perkiraan satu developer penuh waktu dengan QA di setiap fase adalah **5 minggu untuk MVP, 11–13 minggu untuk rilis Chrome, 13–17 minggu termasuk integrasi**. Belum termasuk waktu review toko, distribusi installer lintas OS atau perubahan arsitektur jika eksperimen gagal. Evaluasi ulang setelah fase 0.

## Aturan interaksi

- Pengguna dapat memulai dari frame mana pun. Gunakan eventId, sumber, nomor urut dan penanda penerapan di penerima untuk mencegah pantulan. Batasi scroll dan hover per animation frame. Sinkronkan rasio jarak scroll terhadap rentang yang tersedia, termasuk container yang cocok. Tangani rentang nol.
- Cari elemen lewat atribut uji stabil, id unik, lalu role/nama atau selector struktural. Jika ambigu atau tersembunyi pada breakpoint lain, tandai “Tidak ditemukan” dan lewati. Jangan menebak koordinat. Inspector memakai cara pencocokan yang sama dan menahan klik saat aktif.
- Link internal menghasilkan satu instruksi navigasi. Hindari mengirim klik dan navigasi ganda. Pantau perubahan URL SPA, back/forward dan reload. Tunggu handshake dokumen baru. Jeda saat origin berubah sampai akses disetujui.
- Mulai dengan daftar interaksi aman di fixture, misalnya tab, accordion dan menu. Klik sintetis dapat ditolak aplikasi. Jangan menggandakan submit, pembayaran, hapus data atau aksi lain yang belum dikenali. Gunakan data uji karena handler aplikasi dapat memicu request meski tombol tampak aman.
- Input hanya untuk kolom teks uji yang diaktifkan. Lewati password, OTP, kartu, file dan kolom sensitif. Uji controlled input Vue/React dan IME. Saat sync dinonaktifkan, hentikan kirim dan terima. Saat bergabung lagi, minta sumber acuan untuk URL dan scroll tanpa memutar ulang klik atau isian lama.

## Detail fitur lanjutan

- **DevTools** Fokuskan tab perangkat dan arahkan pengguna membuka DevTools bawaan. Saat debugger terlepas, tandai emulasi terhenti. Sediakan sambungkan ulang dan terapkan ulang konfigurasi setelah DevTools ditutup. Uji perubahan UA pada request pertama setelah reload.
- **Capture** Gunakan Page.captureScreenshot pada tab emulasi yang sedang aktif dalam sesi. Bedakan hasil tab baru dari state iframe yang sudah berubah. Jika state tidak dapat dipertahankan, tawarkan masuk mode emulasi sebelum pengujian. Ukur konten, batasi memori, antrekan maksimal dua target bersamaan, dan uji sticky header, lazy load serta halaman panjang. Simpan PNG per perangkat atau ZIP dengan nama perangkat, ukuran dan waktu. Sediakan retry per target.
- **Aksesibilitas** Bedakan atribut DOM dari computed accessible name yang diperoleh melalui accessibility tree bila tersedia. Uji filter warna per target dan pemulihan warna. Simulasi warna saja tidak menentukan kepatuhan WCAG.
- **Pembersihan** Pilih cache, cookie dan local storage secara terpisah. Tampilkan origin dan dampak logout sebelum konfirmasi. Cookie dapat mencakup seluruh domain terdaftar beserta subdomain. Jika penghapusan terbatas gagal, jangan beralih ke penghapusan global.
- **MCP** Mulai dari list_devices, open_url, inspect dan screenshot. Tambahkan click dan fill dengan persetujuan untuk perubahan state. Batasi pada sesi dan origin yang dipilih, validasi argumen, sediakan stop dan timeout. Jangan menyediakan eksekusi JavaScript bebas. Pisahkan transport MCP dari proses host Chrome dengan IPC lokal terautentikasi. Untuk Chrome, ikon utama sudah berfungsi sebagai pengirim URL sejak MVP.

## Verifikasi dan keputusan fase 0

| Pengujian | Target awal |
| --- | --- |
| Breakpoint | Periksa innerWidth, innerHeight dan matchMedia pada 767/768/769 px, empat ukuran awal, zoom 50/100% dan setelah rotasi. Selisih ukuran viewport 0 CSS px. |
| Sinkronisasi | Pada empat preview lokal, ukur dari input hingga penerapan di penerima. Target p95 ≤150 ms untuk 100 event scroll/input di mesin acuan yang dicatat. Tidak ada event berulang, input sensitif tersalin atau navigasi ganda. |
| Ketahanan | Uji dua sesi bersamaan, izin ditolak/dicabut, frame diblokir, worker restart, 10 reload dan HMR. Frame lain tetap bisa digunakan. Setelah sesi ditutup tidak ada target debugger atau listener tertinggal. |
| Data | Unit test validasi JSON, migrasi versi, konflik ID, reset preset, rasio scroll dan pencocokan ambigu. E2E ekspor/impor ke profil bersih. |
| Emulasi | Bandingkan dua target melalui request echo, ukuran screenshot dan waktu unduh fixture. Ukur FPS, CPU, memori dan latensi pointer untuk 2/4 target. Uji tab latar belakang dan DevTools detach. |

**Keputusan setelah eksperimen** Jika iframe lokal dan sinkronisasi lulus, lanjutkan MVP. Jika kebutuhan utama mencakup situs anti-embed, prioritaskan pembuktian tampilan interaktif CDP sebelum fase 1. Jika kedua jalur tidak memenuhi kebutuhan live, evaluasi aplikasi desktop pendamping dan revisi estimasi sebelum menjanjikan dukungan tersebut.

## Referensi teknis

- [MDN frame-ancestors](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Content-Security-Policy/frame-ancestors) menjelaskan pembatasan embed.
- [Chrome debugger](https://developer.chrome.com/docs/extensions/reference/api/debugger) menjelaskan domain CDP yang tersedia dan pelepasan sesi.
- Prototipe memakai [Emulation](https://chromedevtools.github.io/devtools-protocol/tot/Emulation/), [Network](https://chromedevtools.github.io/devtools-protocol/tot/Network/) dan [Page](https://chromedevtools.github.io/devtools-protocol/tot/Page/). Verifikasi metode eksperimental terhadap versi Chrome stabil yang diuji.
- [Chrome browsingData](https://developer.chrome.com/docs/extensions/reference/api/browsingData) menjelaskan cakupan penghapusan cookie dan [Native Messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging) menjelaskan registrasi host lokal.
