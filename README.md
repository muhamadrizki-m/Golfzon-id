# React + Vite

## Halaman

- `/` menampilkan halaman masuk.
- `/booking` menampilkan halaman informasi ruangan, tarif contoh, dan ketersediaan jadwal.

Jalankan `npm run dev`, lalu buka `http://localhost:5173/booking`. Halaman booking berada di `src/page/bookingPage/Booking.jsx`, dengan stylesheet terpisah di `src/page/bookingPage/Booking.css`.

Data ruangan dan tarif masih contoh. Booking demo disimpan di `localStorage` browser untuk menunjukkan perubahan status slot; gunakan API dan pengecekan konflik di server sebelum dipakai customer.

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
