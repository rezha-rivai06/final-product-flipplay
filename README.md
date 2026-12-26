# FlipPlay

FlipPlay adalah aplikasi katalog film dan anime. Backend berupa REST API Laravel dengan autentikasi JWT, dan frontend memakai JavaScript dengan Vite.

## Kebutuhan

- PHP 8.3 atau lebih baru, dan Composer
- MySQL
- Node.js dan npm

## Instalasi dan menjalankan

Buat database MySQL bernama `demo_modul4_flipplay`.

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

Sesuaikan `DB_USERNAME` dan `DB_PASSWORD` di `.env` sebelum menjalankan migrasi. API berjalan di `http://127.0.0.1:8000/api`.

### Frontend (terminal kedua)

```bash
cd frontend
npm install
cp .env.example .env        # Windows: copy .env.example .env
npm run dev
```

Buka `http://localhost:5173`.

## Akun contoh (password: `password`)

| Peran | Email |
|---|---|
| User | alice@flipplay.test |
| User | bob@flipplay.test |
| Creator | creator@flipplay.test |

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