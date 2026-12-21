# Perfect View

Ekstensi Chrome Manifest V3 dengan WXT, Vue 3 dan TypeScript. Saat ini klik ikon ekstensi membuka workspace dan menampilkan URL tab HTTP(S) aktif. Preview perangkat masih dalam [rencana pengembangan](PLAN.md).

## Pengembangan

Gunakan Node.js 22.12+ dan pnpm dari direktori proyek.

```sh
pnpm install
pnpm typecheck
pnpm dev
```

Skrip postinstall menjalankan `wxt prepare` untuk menghasilkan konfigurasi TypeScript di `.wxt/`. Jika skrip instalasi dinonaktifkan, jalankan `pnpm exec wxt prepare` sebelum typecheck.

Di Chrome pengembangan, buka situs HTTP(S), klik ikon Perfect View dan cocokkan URL yang muncul di tab baru. Untuk halaman internal Chrome, workspace akan menampilkan petunjuk.

## Build

Jalankan `pnpm build`, lalu buka `chrome://extensions`, aktifkan Developer mode dan pilih Load unpacked pada folder `.output/chrome-mv3`. Gunakan `pnpm zip` untuk membuat arsip.
