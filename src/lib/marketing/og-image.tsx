import { ImageResponse } from "next/og";

/**
 * Kartu pratinjau tautan (Open Graph / Twitter).
 *
 * Dipakai bersama oleh `opengraph-image.tsx` dan `twitter-image.tsx` supaya
 * gambar yang muncul di WhatsApp, Telegram, dan X selalu identik.
 *
 * CATATAN WARNA: gambar ini dirender oleh Satori, bukan oleh browser. Satori
 * tidak mengenal `var(--…)` maupun `oklch()`, jadi warna di sini WAJIB ditulis
 * sebagai hex literal — satu-satunya tempat di kode ini yang boleh begitu.
 * Nilai di bawah menyalin token yang sama dari `globals.css`; kalau palet di
 * sana berubah, ubah juga di sini.
 */
const OG_COLORS = {
  /** --color-mint-50 */
  mint50: "#e9fced",
  /** --color-mint-500 */
  mint500: "#21de47",
  /** --color-mint-600 — sama dengan --status-occupied-paid (terang) */
  mint600: "#1bb139",
  /** --color-mint-700 — sama dengan --primary (terang) */
  mint700: "#14852b",
  /** --color-mint-950 */
  mint950: "#051f0a",
  /** --status-occupied-overdue */
  overdue: "#e7000b",
  /** --status-maintenance */
  maintenance: "#f0b100",
  /** --status-vacant */
  vacant: "#a1a1a1",
  foreground: "#0a0a0a",
  mutedForeground: "#737373",
  background: "#ffffff",
  border: "#e5e5e5",
} as const;

/**
 * Deretan kamar mini di kartu — meniru peta kamar di dashboard, termasuk
 * proporsinya: mayoritas lunas, beberapa menunggak, satu kosong, satu
 * perbaikan. Ini yang membuat kartu langsung terbaca sebagai "papan kamar".
 */
const ROOM_CELLS: { label: string; color: string }[] = [
  { label: "01", color: OG_COLORS.mint600 },
  { label: "02", color: OG_COLORS.mint600 },
  { label: "03", color: OG_COLORS.overdue },
  { label: "04", color: OG_COLORS.mint600 },
  { label: "05", color: OG_COLORS.vacant },
  { label: "06", color: OG_COLORS.mint600 },
  { label: "07", color: OG_COLORS.overdue },
  { label: "08", color: OG_COLORS.maintenance },
];

export const OG_ALT =
  "Kos Manager — papan kamar yang menandai siapa yang belum bayar bulan ini";

export const OG_SIZE = { width: 1200, height: 630 } as const;

export const OG_CONTENT_TYPE = "image/png";

/**
 * Merender kartu pratinjau. Sengaja tidak memuat font kustom: `ImageResponse`
 * punya font bawaan, dan mengambil Geist saat build hanya menambah titik gagal
 * demi perbedaan yang nyaris tak terlihat pada ukuran sebesar ini.
 */
export function renderOgImage(): ImageResponse {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        backgroundColor: OG_COLORS.background,
        // Gumpalan mint di sudut kiri atas, meniru latar hero di landing.
        backgroundImage: `radial-gradient(700px circle at 8% -10%, ${OG_COLORS.mint50}, ${OG_COLORS.background} 60%)`,
        padding: "64px 72px",
      }}
    >
      {/* Garis merek di tepi atas */}
      <div
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: 10,
          backgroundColor: OG_COLORS.mint500,
          display: "flex",
        }}
      />

      {/* Kepala: lambang + nama */}
      <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
        <div
          style={{
            width: 56,
            height: 56,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 14,
            backgroundColor: OG_COLORS.mint700,
            color: OG_COLORS.mint50,
            fontSize: 24,
            fontWeight: 600,
          }}
        >
          KM
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 30,
            fontWeight: 600,
            color: OG_COLORS.foreground,
          }}
        >
          Kos Manager
        </div>
      </div>

      {/* Badan: judul + anak judul */}
      <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            fontSize: 68,
            fontWeight: 700,
            lineHeight: 1.1,
            letterSpacing: -1.5,
            color: OG_COLORS.foreground,
          }}
        >
          Kamar mana yang belum bayar bulan ini?
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 28,
            lineHeight: 1.4,
            color: OG_COLORS.mutedForeground,
            maxWidth: 900,
          }}
        >
          Tagihan kos terbit otomatis tiap bulan, tunggakan langsung terlihat.
        </div>
      </div>

      {/* Kaki: peta kamar mini */}
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {ROOM_CELLS.map((cell) => (
          <div
            key={cell.label}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              padding: "12px 16px",
              borderRadius: 10,
              border: `1px solid ${OG_COLORS.border}`,
              borderLeft: `4px solid ${cell.color}`,
              backgroundColor: OG_COLORS.background,
              fontSize: 22,
              fontWeight: 500,
              color: OG_COLORS.foreground,
            }}
          >
            {cell.label}
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: 999,
                backgroundColor: cell.color,
                display: "flex",
              }}
            />
          </div>
        ))}
      </div>
    </div>,
    OG_SIZE,
  );
}
