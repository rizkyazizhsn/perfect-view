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

Buka situs HTTP(S) di Chrome pengembangan dan klik ikon Perfect View. Gunakan Demo untuk memeriksa susunan 1, 2, 3 dan 4 kolom. Putar ponsel untuk menguji perubahan menjadi dua kolom. Zoom hanya mengubah skala visual. Situs yang menolak iframe perlu dibuka terpisah. Prototipe belum menyinkronkan interaksi atau mengemulasikan user agent.

## Build

Jalankan `pnpm build`, lalu buka `chrome://extensions`, aktifkan Developer mode dan pilih Load unpacked pada folder `.output/chrome-mv3`. Gunakan `pnpm zip` untuk membuat arsip.
