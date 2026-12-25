# Dokumentasi Endpoint API — FlipPlay

- **Base URL Lokal:** `http://127.0.0.1:8000/api`
- **Header Wajib:** `Accept: application/json`
- **Header Protected Route:** `Authorization: Bearer <token>`

| Method | Endpoint | Auth | Role | Deskripsi |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Tidak | Public | Mendaftarkan akun baru (role otomatis `user`). |
| `POST` | `/api/auth/login` | Tidak | Public | Login menggunakan email & password, mengembalikan token JWT dan profil user. |
| `GET` | `/api/auth/me` | Ya (Bearer) | `user`, `creator` | Mengambil profil pengguna yang sedang login. |
| `POST` | `/api/auth/logout` | Ya (Bearer) | `user`, `creator` | Mengakhiri sesi login dan memasukkan token JWT ke blacklist. |
| `GET` | `/api/media` | Tidak | Public | Menampilkan katalog media FlipPlay (mendukung query `?search=`). |
| `GET` | `/api/media/{media}` | Tidak | Public | Menampilkan detail satu media beserta creator dan daftar pengguna kolektor. |
| `GET` | `/api/users` | Ya (Bearer) | `user`, `creator` | Menampilkan daftar pengguna beserta koleksi media. |
| `GET` | `/api/users/{user}` | Ya (Bearer) | `user`, `creator` | Menampilkan detail satu pengguna beserta koleksi media. |
| `GET` | `/api/users/{user}/collection` | Ya (Bearer) | `user`, `creator` | Menampilkan daftar koleksi pribadi milik pengguna. |
| `POST` | `/api/users/{user}/collection` | Ya (Bearer) | `user`, `creator` | Menambahkan media ke koleksi pribadi pengguna (`409` jika duplikat). |
| `DELETE` | `/api/users/{user}/collection/{media}` | Ya (Bearer) | `user`, `creator` | Menghapus media dari koleksi pribadi pengguna. |
| `GET` | `/api/creator/media` | Ya (Bearer) | `creator` | Menampilkan daftar konten milik creator yang sedang login. |
| `POST` | `/api/creator/media` | Ya (Bearer) | `creator` | Menambahkan konten baru dengan dukungan upload file cover (`FormData`). |
| `GET` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Menampilkan detail konten di Creator Studio. |
| `PATCH` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Memperbarui konten dan opsional mengganti file cover (`POST` + `_method=PATCH` untuk `FormData`). |
| `DELETE` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` | Menghapus konten beserta file cover terkait di storage publik. |
