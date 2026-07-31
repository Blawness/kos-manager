/**
 * SATU-SATUNYA sumber nama tier & angka harga untuk landing page publik.
 *
 * ============================================================================
 * ⚠️  HARGA & NAMA TIER BELUM DIPUTUSKAN — PRD Open Question #5.
 *     SEMUA nilai di bawah adalah PLACEHOLDER dan WAJIB diganti dengan angka
 *     & nama final SEBELUM launch publik. JANGAN menempel angka harga langsung
 *     di JSX — bagian harga di landing dirender dari konstanta ini.
 * ============================================================================
 *
 * Cara mengisi harga final nanti:
 *   1. Set `name` ke nama tier final.
 *   2. Set `priceMonthly` ke angka Rupiah (integer), dan `priceLabel` ke
 *      label yang sudah diformat (mis. lewat `formatRupiah`).
 *   3. Set `isPlaceholder: false`.
 *
 * Guard: `pricing.test.ts` GAGAL bila ada tier yang `isPlaceholder: false`
 * tetapi tidak punya `priceMonthly` numerik valid — sehingga tidak ada tier
 * "setengah jadi" yang lolos tanpa harga nyata. Selama masih placeholder,
 * label harga ditampilkan apa adanya (tidak disembunyikan) supaya jelas bahwa
 * harga belum final.
 */

/** Label harga selama nilai belum ditetapkan. Ditampilkan apa adanya di UI. */
export const PRICING_PLACEHOLDER_LABEL = "[HARGA BELUM DITETAPKAN]";

export type PricingTier = {
  /** ID stabil untuk key React & test. */
  id: string;
  /** Nama tier yang ditampilkan. Placeholder sampai diputuskan. */
  name: string;
  /** Deskripsi segmen singkat, sentence case. */
  description: string;
  /**
   * `true` = harga & nama belum final; render label placeholder apa adanya.
   * `false` = nilai final; `priceMonthly` WAJIB berupa angka valid.
   */
  isPlaceholder: boolean;
  /** Harga per bulan dalam Rupiah (integer). `null` selama placeholder. */
  priceMonthly: number | null;
  /** Label harga yang ditampilkan (mis. placeholder atau "Rp…/bulan"). */
  priceLabel: string;
  /** Tepat SATU tier ditandai "paling pas" untuk sorotan visual. */
  highlighted: boolean;
  /** Fitur produk yang termasuk pada tier ini. */
  features: string[];
  /** Teks & tujuan tombol CTA. */
  ctaLabel: string;
  ctaHref: string;
};

export const PRICING_TIERS: PricingTier[] = [
  {
    id: "tier-1",
    name: "[TIER 1]",
    description: "Untuk yang baru mulai mendata kamar dan tagihan.",
    isPlaceholder: true,
    priceMonthly: null,
    priceLabel: PRICING_PLACEHOLDER_LABEL,
    highlighted: false,
    features: [
      "Satu kos",
      "Pendataan kamar & penyewa",
      "Tagihan otomatis tiap bulan",
    ],
    ctaLabel: "Coba gratis",
    ctaHref: "/sign-up",
  },
  {
    id: "tier-2",
    name: "[TIER 2]",
    description: "Untuk pemilik kos yang mengelola harian secara aktif.",
    isPlaceholder: true,
    priceMonthly: null,
    priceLabel: PRICING_PLACEHOLDER_LABEL,
    highlighted: true,
    features: [
      "Beberapa kos",
      "Peta kamar & daftar tunggakan",
      "Draf pengingat WhatsApp",
      "Portal penyewa",
    ],
    ctaLabel: "Coba gratis",
    ctaHref: "/sign-up",
  },
  {
    id: "tier-3",
    name: "[TIER 3]",
    description: "Untuk yang mengurus banyak kos sekaligus.",
    isPlaceholder: true,
    priceMonthly: null,
    priceLabel: PRICING_PLACEHOLDER_LABEL,
    highlighted: false,
    features: [
      "Kos tanpa batas",
      "Semua fitur pada tier sebelumnya",
      "Prioritas dukungan",
    ],
    ctaLabel: "Coba gratis",
    ctaHref: "/sign-up",
  },
];

/**
 * Sebuah tier dianggap "siap tayang" jika masih ditandai placeholder ATAU
 * sudah punya harga numerik valid. Dipakai oleh test guard agar tidak ada
 * tier yang final tapi lupa diisi angka.
 */
export function isTierPriceResolvedOrPlaceholder(tier: PricingTier): boolean {
  if (tier.isPlaceholder) return true;
  return typeof tier.priceMonthly === "number" && tier.priceMonthly > 0;
}
