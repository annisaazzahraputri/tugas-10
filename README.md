# LaundryKu Backend - NestJS + Prisma + Neon PostgreSQL

Backend REST API LaundryKu untuk mengelola pesanan laundry. Data pesanan disimpan permanen di Neon PostgreSQL melalui Prisma ORM. Endpoint `/orders` tetap dipertahankan agar frontend React/Vite yang memakai API Tugas 9 tidak perlu mengubah kontrak request.

## Teknologi

- NestJS 11
- Prisma ORM 6.19.3 + Neon Driver Adapter
- Neon PostgreSQL
- class-validator dan class-transformer

## Struktur

```text
backend/
├── prisma/
│   └── schema.prisma
├── prisma.config.ts
├── src/
│   ├── prisma/
│   │   ├── prisma.module.ts
│   │   └── prisma.service.ts
│   ├── orders/
│   │   ├── dto/
│   │   │   ├── create-order.dto.ts
│   │   │   └── update-order.dto.ts
│   │   ├── entities/
│   │   │   └── order.entity.ts
│   │   ├── orders.controller.ts
│   │   ├── orders.module.ts
│   │   └── orders.service.ts
│   ├── app.module.ts
│   └── main.ts
├── examples/orders.http
├── .env.example
├── package.json
└── README.md
```

## 1. Siapkan database Neon

1. Buat project di https://neon.tech/.
2. Buka menu **Connect** pada project.
3. Salin **pooled connection string** untuk `DATABASE_URL`.
4. Salin **direct/unpooled connection string** untuk `DIRECT_URL`.
5. Pastikan kedua URL mengarah ke database yang sama dan menggunakan `sslmode=require`.

Buat file `.env` di root backend dengan format:

```env
DATABASE_URL="postgresql://USER:PASSWORD@YOUR-POOLED-HOST.neon.tech/neondb?sslmode=require"
DIRECT_URL="postgresql://USER:PASSWORD@YOUR-DIRECT-HOST.neon.tech/neondb?sslmode=require"
PORT=3001
CORS_ORIGIN=http://localhost:5173
```

Ganti nilai URL dengan connection string milik project Neon. Jangan commit `.env` ke GitHub. File `.env.example` boleh diunggah karena hanya berisi placeholder.

## 2. Install dependency

Jalankan dari folder backend:

```bash
npm install
```

## 3. Buat tabel di Neon

```bash
npx prisma validate
npx prisma migrate dev --name init
npx prisma generate
```

Prisma Client memakai `DATABASE_URL` pooled melalui `@prisma/adapter-neon`, sedangkan Prisma CLI memakai `DIRECT_URL` melalui `prisma.config.ts`. Setelah migrasi berhasil, tabel `orders` akan terbentuk di database Neon.

Untuk melihat data melalui Prisma Studio:

```bash
npx prisma studio
```

## 4. Jalankan backend

```bash
npm run start:dev
```

API berjalan di `http://localhost:3001`.

## Endpoint

| Method | Endpoint | Fungsi |
|---|---|---|
| POST | `/orders` | Tambah pesanan |
| GET | `/orders` | Ambil semua pesanan |
| GET | `/orders/:id` | Ambil satu pesanan |
| PATCH | `/orders/:id` | Ubah data atau status pesanan |
| DELETE | `/orders/:id` | Hapus pesanan; response `204 No Content` |

## Field pesanan

- `id`: UUID otomatis dari database.
- `kodePesanan`: kode otomatis, contoh `LDY-0001`.
- `namaPelanggan`: nama pelanggan.
- `nomorTelepon`: nomor HP Indonesia.
- `jenisLayanan`: `Cuci Kering`, `Cuci Setrika`, atau `Setrika`.
- `beratKg`: berat cucian dalam kilogram.
- `status`: `Menunggu`, `Diproses`, `Selesai`, atau `Diambil`.
- `tanggalMasuk`: tanggal pesanan masuk.
- `tanggalSelesai`: opsional.
- `catatan`: opsional, maksimal 250 karakter.
- `totalHarga`: dihitung backend berdasarkan layanan dan berat.

Tarif yang dipertahankan dari backend LaundryKu sebelumnya:

| Layanan | Harga per kg |
|---|---:|
| Cuci Kering | Rp7.000 |
| Cuci Setrika | Rp10.000 |
| Setrika | Rp5.000 |

## Contoh request POST `/orders`

```json
{
  "namaPelanggan": "Annisa",
  "nomorTelepon": "081234567890",
  "jenisLayanan": "Cuci Setrika",
  "beratKg": 3.5,
  "tanggalMasuk": "2026-12-16",
  "catatan": "Pisahkan pakaian putih"
}
```

`kodePesanan` dan `totalHarga` dibuat oleh backend. Jangan kirim `id`, `createdAt`, `updatedAt`, `kodePesanan`, atau `totalHarga` pada body create.

## Pengujian REST API

Buka `examples/orders.http` menggunakan ekstensi REST Client VS Code, atau gunakan Postman/Thunder Client. Jalankan POST terlebih dahulu, salin `id` dari response, lalu jalankan GET all, GET one, PATCH, dan DELETE.

## Pengujian persistensi

1. Buat pesanan melalui `POST /orders`.
2. Pastikan pesanan muncul di `GET /orders` dan Prisma Studio.
3. Matikan server NestJS.
4. Jalankan kembali `npm run start:dev`.
5. Panggil `GET /orders` lagi. Pesanan seharusnya tetap ada karena disimpan di Neon.

## Integrasi frontend

Frontend React/Vite tetap memakai base URL `http://localhost:3001` dan endpoint `/orders`. Jika alamat frontend berbeda dari `http://localhost:5173`, sesuaikan `CORS_ORIGIN` pada `.env`.
