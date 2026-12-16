import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import type { ServiceType } from './entities/order.entity';

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly pricePerKg: Record<ServiceType, number> = {
    'Cuci Kering': 7000,
    'Cuci Setrika': 10000,
    Setrika: 5000,
  };

  private calculateTotal(jenisLayanan: ServiceType, beratKg: number): number {
    return Math.round(this.pricePerKg[jenisLayanan] * beratKg);
  }

  /**
   * Mengubah tanggal menjadi rentang satu hari UTC.
   * Ini mempertahankan aturan duplikat Tugas 9 yang membandingkan tanggal,
   * bukan jam secara persis.
   */
  private getDayRange(dateValue: string | Date): { start: Date; end: Date } {
    const dateText =
      dateValue instanceof Date ? dateValue.toISOString().slice(0, 10) : dateValue.slice(0, 10);
    const start = new Date(`${dateText}T00:00:00.000Z`);
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
    return { start, end };
  }

  private async ensureNotDuplicate(
    candidate: {
      nomorTelepon: string;
      tanggalMasuk: string | Date;
      jenisLayanan: string;
      beratKg: number;
    },
    exceptId?: string,
  ): Promise<void> {
    const { start, end } = this.getDayRange(candidate.tanggalMasuk);

    const duplicate = await this.prisma.order.findFirst({
      where: {
        nomorTelepon: candidate.nomorTelepon,
        tanggalMasuk: { gte: start, lt: end },
        jenisLayanan: candidate.jenisLayanan,
        beratKg: candidate.beratKg,
        ...(exceptId ? { id: { not: exceptId } } : {}),
      },
      select: { id: true },
    });

    if (duplicate) {
      throw new ConflictException(
        'Pesanan serupa untuk pelanggan, tanggal, layanan, dan berat tersebut sudah ada.',
      );
    }
  }

  /**
   * Membuat kode dari nomor tertinggi yang sudah tersimpan di database.
   * Berbeda dari counter array, nomor tidak kembali ke awal ketika server restart.
   */
  private async generateOrderCode(): Promise<string> {
    const existingCodes = await this.prisma.order.findMany({
      select: { kodePesanan: true },
    });

    const highestNumber = existingCodes.reduce((highest, order) => {
      const match = order.kodePesanan.match(/^LDY-(\d+)$/);
      const number = match ? Number(match[1]) : 0;
      return Number.isFinite(number) ? Math.max(highest, number) : highest;
    }, 0);

    return `LDY-${String(highestNumber + 1).padStart(4, '0')}`;
  }

  // CREATE
  async create(dto: CreateOrderDto) {
    await this.ensureNotDuplicate(dto);

    const tanggalMasuk = new Date(dto.tanggalMasuk);
    const tanggalSelesai = dto.tanggalSelesai
      ? new Date(dto.tanggalSelesai)
      : null;
    const kodePesanan = await this.generateOrderCode();

    try {
      return await this.prisma.order.create({
        data: {
          kodePesanan,
          namaPelanggan: dto.namaPelanggan,
          nomorTelepon: dto.nomorTelepon,
          jenisLayanan: dto.jenisLayanan,
          beratKg: dto.beratKg,
          status: dto.status ?? 'Menunggu',
          tanggalMasuk,
          tanggalSelesai,
          catatan: dto.catatan ?? null,
          totalHarga: this.calculateTotal(dto.jenisLayanan, dto.beratKg),
        },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Kode pesanan sudah digunakan. Silakan coba lagi.');
      }
      throw error;
    }
  }

  // READ ALL
  async findAll() {
    return this.prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  // READ ONE
  async findOne(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
    });

    if (!order) {
      throw new NotFoundException(`Pesanan dengan ID ${id} tidak ditemukan.`);
    }

    return order;
  }

  // UPDATE / PATCH
  async update(id: string, dto: UpdateOrderDto) {
    const current = await this.findOne(id);

    const updatedNomorTelepon = dto.nomorTelepon ?? current.nomorTelepon;
    const updatedTanggalMasuk = dto.tanggalMasuk
      ? new Date(dto.tanggalMasuk)
      : current.tanggalMasuk;
    const updatedJenisLayanan = dto.jenisLayanan ?? current.jenisLayanan;
    const updatedBeratKg = dto.beratKg ?? current.beratKg;

    await this.ensureNotDuplicate(
      {
        nomorTelepon: updatedNomorTelepon,
        tanggalMasuk: updatedTanggalMasuk,
        jenisLayanan: updatedJenisLayanan,
        beratKg: updatedBeratKg,
      },
      id,
    );

    return this.prisma.order.update({
      where: { id },
      data: {
        ...(dto.namaPelanggan !== undefined && {
          namaPelanggan: dto.namaPelanggan,
        }),
        ...(dto.nomorTelepon !== undefined && {
          nomorTelepon: dto.nomorTelepon,
        }),
        ...(dto.jenisLayanan !== undefined && {
          jenisLayanan: dto.jenisLayanan,
        }),
        ...(dto.beratKg !== undefined && { beratKg: dto.beratKg }),
        ...(dto.status !== undefined && { status: dto.status }),
        ...(dto.tanggalMasuk !== undefined && {
          tanggalMasuk: new Date(dto.tanggalMasuk),
        }),
        ...(dto.tanggalSelesai !== undefined && {
          tanggalSelesai: dto.tanggalSelesai
            ? new Date(dto.tanggalSelesai)
            : null,
        }),
        ...(dto.catatan !== undefined && { catatan: dto.catatan || null }),
        totalHarga: this.calculateTotal(
          updatedJenisLayanan as ServiceType,
          updatedBeratKg,
        ),
      },
    });
  }

  // DELETE
  async remove(id: string): Promise<void> {
    await this.findOne(id);
    await this.prisma.order.delete({ where: { id } });
  }
}
