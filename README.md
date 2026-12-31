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
php artisan migrate --seed
php artisan storage:link
php artisan serve
```

Sebelum menjalankan `php artisan migrate --seed`, isi nilai berikut di `.env`:

```
DB_DATABASE=final_product_flipplay
DB_USERNAME=root
DB_PASSWORD=
TMDB_TOKEN=
CATALOG_CREATOR_EMAIL=
CATALOG_CREATOR_PASSWORD=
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

- **Creator:** dibuat otomatis oleh seeder dari `CATALOG_CREATOR_EMAIL` dan `CATALOG_CREATOR_PASSWORD` di `.env`.
- **User:** daftar lewat halaman **Daftar**.

## Fitur dan cara penggunaan

| Fitur | Cara menggunakan |
|---|---|
| Daftar akun | Klik **Daftar**, lalu isi formulir |
| Login dan logout | Klik **Masuk** atau **Logout** di navbar |
| Lihat katalog | Buka Beranda |
| Cari media | Ketik kata kunci di kolom pencarian |
| Daftar Saya | Login, lalu klik **+ Daftar Saya** atau **Hapus dari Daftar** |
| Creator Studio | Login sebagai creator untuk menambah, mengubah, dan menghapus media beserta cover |

## Pengujian API

- Dokumentasi endpoint: [API.md](API.md)
- Postman Collection: folder [postman](postman/)
- Test backend: `php artisan test` (di folder `backend`)

## Sumber data

This product uses the TMDB API but is not endorsed or certified by TMDB.