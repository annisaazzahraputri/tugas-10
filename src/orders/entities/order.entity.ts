export type ServiceType = 'Cuci Kering' | 'Cuci Setrika' | 'Setrika';
export type OrderStatus = 'Menunggu' | 'Diproses' | 'Selesai' | 'Diambil';

// Bentuk data pesanan LaundryKu yang dikembalikan oleh REST API.
export class Order {
  id!: string;
  kodePesanan!: string;
  namaPelanggan!: string;
  nomorTelepon!: string;
  jenisLayanan!: ServiceType;
  beratKg!: number;
  status!: OrderStatus;
  tanggalMasuk!: string;
  tanggalSelesai?: string | null;
  catatan?: string | null;
  totalHarga!: number;
  createdAt!: string;
  updatedAt!: string;
}
