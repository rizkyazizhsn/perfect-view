# Perfect View

Ekstensi Chrome Manifest V3 dengan WXT, Vue 3 dan TypeScript. Klik ikon ekstensi untuk membandingkan empat ukuran viewport CSS. Lihat [rencana pengembangan](PLAN.md).

## Pengembangan

Gunakan Node.js 22.12+ dan pnpm dari direktori proyek.

```sh
pnpm install
pnpm typecheck
pnpm dev
```

Skrip postinstall menjalankan `wxt prepare` untuk menghasilkan konfigurasi TypeScript di `.wxt/`. Jika skrip instalasi dinonaktifkan, jalankan `pnpm exec wxt prepare` sebelum typecheck.

Buka situs HTTP(S) di Chrome pengembangan dan klik ikon Perfect View. Gunakan Demo untuk memeriksa susunan 1, 2, 3 dan 4 kolom. Putar ponsel untuk menguji perubahan menjadi dua kolom. Zoom hanya mengubah skala visual. Situs yang menolak iframe perlu dibuka terpisah. Ukuran CSS berubah tanpa emulasi user agent.

## Sinkronisasi

Pilih **Demo** lalu buka panel Uji klik, ketik teks, dan gulir dari perangkat mana saja. Pada situs sendiri, pilih **Aktifkan sinkronisasi** dan izinkan akses host. Chrome memberikan akses host untuk skema dan nama host yang dipilih di semua port. Perfect View menggunakan webNavigation untuk mencari iframe anak langsung pada tab workspace dan scripting untuk menyambungkannya hanya jika origin cocok, termasuk port.

- Tunggu indikator 4/4 terhubung. Nonaktifkan satu jenis interaksi, lepaskan perangkat lewat kotak Sinkron, atau pilih Jeda sinkronisasi. Bergabung lagi hanya mengikuti event berikutnya. Memuat URL baru akan menjeda sinkronisasi situs eksternal.
- Gulir mengikuti persentase jarak horizontal dan vertikal halaman atau area gulir yang cocok. Pakai data-testid atau id unik yang sama antar-breakpoint. Elemen tersembunyi dan target ambigu dilewati.
- Klik berlaku untuk summary, tab ARIA, dan tombol dengan aria-expanded, aria-haspopup atau aria-pressed. Tombol berlabel tampilkan/sembunyikan password dan jeda/lanjutkan animasi juga didukung. Jika password di perangkat tujuan sudah terisi, tombol mata tidak akan membukanya dari perangkat lain. Untuk tombol lain yang aman gunakan `<button type="button" id="filter" data-pv-sync>`. Submit, navigasi link dan klik yang memerlukan interaksi tepercaya tidak didukung.
- Isian mencakup text, email, search dan textarea. Dalam formulir login, hanya email atau username dengan autocomplete=username yang ikut. Password dan file dilewati. Deteksi OTP atau kartu pada input teks menggunakan petunjuk nama dan label sehingga tetap gunakan data uji. Tandai bagian privat dengan data-pv-ignore. Handler halaman bisa memicu request di setiap perangkat.
- Jika izin berubah, muat ulang ekstensi dan buka kembali workspace. Situs yang menolak iframe tidak bisa disinkronkan.

## Uji otomatis

Setelah build, jalankan `node tests/e2e/sync.cjs` dengan playwright-core dan Chromium pendampingnya tersedia. Bila diperlukan, pasang manual dengan `pnpm add -D playwright-core` dan `pnpm exec playwright-core install chromium`. Tes membuat salinan build sementara dengan izin loopback untuk menghindari dialog native di Chromium headless. Uji dialog izin secara manual pada build asli.

## Build

Jalankan `pnpm build`, lalu buka `chrome://extensions`, aktifkan Developer mode dan pilih Load unpacked pada folder `.output/chrome-mv3`. Gunakan `pnpm zip` untuk membuat arsip.
