/**
 * Sisa tagihan dari sudut pandang penyewa.
 *
 * Semua fungsi di sini MURNI (tanpa DB/sesi/`Date`) supaya bisa diuji habis —
 * pola yang sama dengan {@link computeInvoiceStatus} di `lib/payments/status.ts`.
 *
 * Aturan uangnya sengaja identik dengan aturan status: hanya pembayaran
 * ber-status `confirmed` yang mengurangi sisa. Bukti yang baru diunggah
 * (`pending`) ditampilkan terpisah sebagai keterangan, tidak pernah sebagai
 * pengurang — kalau tidak, penyewa bisa mengira tagihannya sudah beres padahal
 * pemilik belum mengecek buktinya.
 */

import { daysBetween } from "@/lib/time";

/** Pembayaran seperlunya untuk perhitungan sisa. */
export type OutstandingPaymentInput = {
  /** Nominal dalam rupiah bulat. */
  amount: number;
  status: "pending" | "confirmed" | "rejected";
};

export type InvoiceOutstanding = {
  /** Total pembayaran yang sudah dikonfirmasi pemilik. */
  confirmedSum: number;
  /** Total bukti yang masih menunggu konfirmasi. */
  pendingSum: number;
  /** Sisa yang masih harus dibayar; tidak pernah negatif. */
  outstanding: number;
  /** Ada minimal satu bukti menunggu konfirmasi. */
  hasPending: boolean;
};

/**
 * Menghitung sisa tagihan dari total dan daftar pembayarannya.
 *
 * Pembayaran `rejected` diabaikan sepenuhnya. Kelebihan bayar dijepit di nol:
 * sisa negatif akan terbaca penyewa sebagai tagihan baru, bukan kelebihan.
 */
export function computeInvoiceOutstanding({
  totalAmount,
  payments,
}: {
  totalAmount: number;
  payments: readonly OutstandingPaymentInput[];
}): InvoiceOutstanding {
  let confirmedSum = 0;
  let pendingSum = 0;

  for (const p of payments) {
    if (p.status === "confirmed") {
      confirmedSum += p.amount;
    } else if (p.status === "pending") {
      pendingSum += p.amount;
    }
  }

  return {
    confirmedSum,
    pendingSum,
    outstanding: Math.max(totalAmount - confirmedSum, 0),
    hasPending: pendingSum > 0,
  };
}

/** Nada jatuh tempo, dipakai untuk memilih warna token status di UI. */
export type DueTone = "late" | "today" | "upcoming";

/**
 * Menentukan nada jatuh tempo relatif terhadap `asOf` (keduanya `YYYY-MM-DD`,
 * Asia/Jakarta). Dipisah dari label supaya perhitungannya bisa dipakai ulang
 * tanpa ikut membawa pilihan kata.
 */
export function dueTone(dueDate: string, asOf: string): DueTone {
  const daysLate = daysBetween(dueDate, asOf);
  if (daysLate > 0) {
    return "late";
  }
  return daysLate === 0 ? "today" : "upcoming";
}

/**
 * Label jatuh tempo untuk penyewa.
 *
 * Sengaja berbeda dari `lateLabel` di tabel tunggakan pemilik: pemilik membaca
 * satu kolom sempit berisi puluhan baris ("Belum jatuh tempo" sudah cukup),
 * sedangkan penyewa hanya melihat tagihannya sendiri dan perlu tahu sisa
 * waktunya ("Jatuh tempo 5 hari lagi"). Perhitungan harinya sama-sama lewat
 * {@link daysBetween}; yang berbeda hanya pilihan kata.
 */
export function formatTenantDueLabel(dueDate: string, asOf: string): string {
  const daysLate = daysBetween(dueDate, asOf);

  if (daysLate > 0) {
    return `Telat ${daysLate} hari`;
  }
  if (daysLate === 0) {
    return "Jatuh tempo hari ini";
  }
  const daysLeft = -daysLate;
  if (daysLeft === 1) {
    return "Jatuh tempo besok";
  }
  return `Jatuh tempo ${daysLeft} hari lagi`;
}
