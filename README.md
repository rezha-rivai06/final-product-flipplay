# FlipPlay

FlipPlay adalah aplikasi katalog film dan anime. Backend berupa REST API Laravel dengan autentikasi JWT, dan frontend memakai JavaScript dengan Vite.

## Kebutuhan

- PHP 8.3 atau lebih baru, dan Composer
- MySQL
- Node.js dan npm
- Token TMDB (API Read Access Token) dari [themoviedb.org](https://www.themoviedb.org/settings/api)

## Instalasi dan menjalankan

Buat database MySQL bernama `final_product_flipplay`.

### Backend

```bash
cd backend
composer install
cp .env.example .env        # Windows: copy .env.example .env
php artisan key:generate
php artisan jwt:secret
```

Isi nilai berikut di `.env`:

```
DB_DATABASE=final_product_flipplay
DB_USERNAME=root
DB_PASSWORD=
TMDB_TOKEN=
CATALOG_CREATOR_EMAIL=
CATALOG_CREATOR_PASSWORD=
```

Lalu jalankan:

```bash
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

Seeder mengambil film dan anime beserta posternya dari TMDB, sehingga memerlukan koneksi internet. API berjalan di `http://127.0.0.1:8000/api`.

### Frontend (terminal kedua)

```bash
cd frontend
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run dev
```

Buka `http://localhost:5173`.

## Akun

- **Creator:** dibuat oleh seeder dari `CATALOG_CREATOR_EMAIL` dan `CATALOG_CREATOR_PASSWORD`.
- **User:** daftar lewat halaman **Daftar**.

## Fitur dan cara penggunaan

| Fitur | Cara menggunakan |
|---|---|
| Daftar akun | Klik **Daftar**, lalu isi formulir |
| Login dan logout | Klik **Masuk** atau **Logout** |
| Lihat katalog | Buka Beranda |
| Cari media | Ketik kata kunci di kolom pencarian |
| Daftar Saya | Klik **+ Daftar Saya** atau **Hapus dari Daftar** |
| Creator Studio | Login sebagai creator untuk menambah, mengubah, dan menghapus media |
| Usulan Media | Login, buka **Usulan**, isi judul, jenis, dan alasan, lalu **Kirim Usulan** |
| Batalkan usulan | Klik **Batalkan** pada usulan milik sendiri |

## Aturan Usulan Media

- Judul wajib diisi (maksimal 100 karakter) dan alasan wajib diisi (maksimal 200 karakter).
- Jenis: `anime`, `K-drama`, `manga`, `manhwa`, `novel`, atau `light novel`.
- Judul yang sudah ada di katalog ditolak, tanpa membedakan huruf besar/kecil.
- Maksimal 3 usulan per pengguna. Membatalkan usulan mengembalikan kuota.

| Method | Endpoint | Fungsi |
|---|---|---|
| GET | `/api/media-proposals` | Daftar usulan dan sisa kuota |
| POST | `/api/media-proposals` | Kirim usulan |
| DELETE | `/api/media-proposals/{id}` | Batalkan usulan |

## Kendala dan keterbatasan

- Creator Studio baru menampilkan 10 media pertama.
- Usulan belum bisa diubah dan belum ada persetujuan admin (di luar cakupan soal).
- Frontend harus berjalan di port 5173 atau 5500 karena pengaturan CORS.

## Pengujian API

- Dokumentasi endpoint: [API.md](API.md)
- Postman Collection: folder [postman](postman/)
- Test backend: `php artisan test` (di folder `backend`)

## Sumber data

This product uses the TMDB API but is not endorsed or certified by TMDB.