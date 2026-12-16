-- CreateTable
CREATE TABLE "orders" (
    "id" TEXT NOT NULL,
    "kodePesanan" TEXT NOT NULL,
    "namaPelanggan" TEXT NOT NULL,
    "nomorTelepon" TEXT NOT NULL,
    "jenisLayanan" TEXT NOT NULL,
    "beratKg" DOUBLE PRECISION NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'Menunggu',
    "tanggalMasuk" TIMESTAMP(3) NOT NULL,
    "tanggalSelesai" TIMESTAMP(3),
    "catatan" TEXT,
    "totalHarga" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "orders_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "orders_kodePesanan_key" ON "orders"("kodePesanan");

-- CreateIndex
CREATE INDEX "orders_nomorTelepon_idx" ON "orders"("nomorTelepon");

-- CreateIndex
CREATE INDEX "orders_tanggalMasuk_idx" ON "orders"("tanggalMasuk");
