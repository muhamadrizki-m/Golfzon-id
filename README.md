# GOLFZON ID

## Halaman

- `/` menampilkan halaman masuk.
- `/dashboard` menampilkan dashboard customer.
- `/booking` menampilkan halaman informasi ruangan, tarif contoh, dan ketersediaan jadwal.

## Struktur source

```text
src/
├── components/
│   └── customer/
│       └── navbar/                 # Navbar customer, terpisah dari halaman
├── pages/
│   ├── auth/login/                 # Halaman login dan stylesheet
│   ├── booking/                    # Halaman booking dan stylesheet
│   └── customer/dashboard/         # Dashboard customer dan stylesheet
├── App.jsx                         # Routing aplikasi
├── index.css                       # Gaya global
└── main.jsx                        # Entry point React
```

Jalankan `npm run dev`, lalu buka `http://localhost:5173`.

Room Chat Customer Service menerima pembaruan melalui Supabase Realtime. Isi pesan tetap dimuat lewat API backend dengan validasi akses tiket. Siapkan `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` di `.env` frontend agar browser dapat berlangganan ke channel Realtime. Tanpa konfigurasi itu, inbox memakai refresh berkala sebagai fallback.

Data ruangan dan tarif masih contoh. Booking demo disimpan di `localStorage` browser untuk menunjukkan perubahan status slot; gunakan API dan pengecekan konflik di server sebelum dipakai customer.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Pemeriksaan kode lokal

Gunakan `npm run lint`, `npm run format:check` dan `npm test` untuk memeriksa kode. Jalankan `npm run format` untuk menerapkan Prettier.

Setelah `npm run build`, gunakan `node qa/customer.cjs dist` dengan Chrome dan playwright-core. Tes ini menggunakan respons simulasi untuk pembatalan, histori, perpindahan halaman dan perubahan durasi tanpa mengirim transaksi.
