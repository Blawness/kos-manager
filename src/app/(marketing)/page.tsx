import {
  CheckIcon,
  LayoutDashboard,
  MessageCircle,
  Receipt,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ComponentType } from "react";
import { PRICING_TIERS } from "@/lib/marketing/pricing";
import {
  ROOM_STATUS_TOKENS,
  type RoomStatusToken,
} from "@/lib/rooms/status-tokens";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/**
 * Demo room grid for the "cara lama vs papan digital" comparison. Uses the
 * SHARED status tokens (`ROOM_STATUS_TOKENS`) so the swatches are visually
 * identical to the owner dashboard — colors are never hardcoded here.
 */
const DEMO_ROOMS: { label: string; token: RoomStatusToken }[] = [
  { label: "01", token: "occupied-paid" },
  { label: "02", token: "occupied-paid" },
  { label: "03", token: "occupied-overdue" },
  { label: "04", token: "vacant" },
  { label: "05", token: "occupied-paid" },
  { label: "06", token: "maintenance" },
  { label: "07", token: "occupied-overdue" },
  { label: "08", token: "occupied-paid" },
];

const LEGEND_TOKENS: RoomStatusToken[] = [
  "occupied-paid",
  "occupied-overdue",
  "vacant",
  "maintenance",
];

const FEATURES: {
  icon: ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  title: string;
  body: string;
}[] = [
  {
    icon: Receipt,
    title: "Tagihan otomatis",
    body: "Tagihan tiap kamar dibuat sendiri di awal bulan, lengkap dengan nominal dan tanggal jatuh tempo.",
  },
  {
    icon: LayoutDashboard,
    title: "Peta kamar",
    body: "Lihat status semua kamar sekali pandang: terisi, kosong, menunggak, atau sedang diperbaiki.",
  },
  {
    icon: MessageCircle,
    title: "Pengingat WhatsApp",
    body: "Draf pesan penagihan siap kirim ke penyewa lewat WhatsApp, tanpa mengetik ulang tiap bulan.",
  },
  {
    icon: Users,
    title: "Portal penyewa",
    body: "Penyewa melihat tagihannya dan mengunggah bukti transfer sendiri dari ponsel.",
  },
];

export default function LandingPage() {
  return (
    <div className="mx-auto w-full max-w-5xl px-4 md:px-6">
      {/* Hero */}
      <section className="border-b py-16 md:py-24">
        <p className="text-sm text-muted-foreground">
          Untuk pemilik kos 10–30 kamar
        </p>
        <h1 className="mt-3 max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-4xl md:text-5xl">
          Kamar mana yang belum bayar bulan ini?
        </h1>
        <p className="mt-4 max-w-xl text-base text-muted-foreground md:text-lg">
          Kos Manager mendata kamar, membuat tagihan tiap bulan secara otomatis,
          dan menandai siapa yang menunggak — tanpa buku tulis dan spreadsheet.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-4">
          <Link
            href="/sign-up"
            className="bg-foreground px-5 py-2.5 text-sm font-medium text-background hover:opacity-90"
          >
            Coba gratis
          </Link>
          <span className="text-sm text-muted-foreground">
            Tanpa kartu kredit.
          </span>
        </div>
      </section>

      {/* Cara lama vs papan digital */}
      <section className="py-16 md:py-24">
        <h2 className="text-2xl font-semibold tracking-tight">
          Dari catatan berantakan ke papan yang jelas
        </h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          Berhenti menebak-nebak dari buku tulis. Status tiap kamar terlihat
          langsung, sama seperti di dashboard.
        </p>

        <div className="mt-8 grid gap-8 md:grid-cols-2 md:gap-0">
          {/* Kiri: cara lama */}
          <div className="md:pr-8">
            <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Cara lama
            </h3>
            <div className="mt-4 space-y-2 border border-dashed p-4 font-mono text-sm text-muted-foreground">
              <p>kamar 01 — Budi ...... lunas</p>
              <p>kamar 02 — Siti ...... lunas</p>
              <p className="line-through">kamar 03 — Andi ... udah bayar?</p>
              <p>kamar 04 — kosong (?)</p>
              <p>kamar 05 — Rina ...... ??</p>
              <p>kamar 06 — bocor, lagi diperbaiki</p>
              <p>kamar 07 — Tono ... telat lagi</p>
              <p className="text-foreground">
                ... hitung ulang tiap akhir bulan
              </p>
            </div>
          </div>

          {/* Kanan: papan digital — grid kamar dengan TOKEN SHARED */}
          <div className="md:border-l md:pl-8">
            <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Papan digital
            </h3>
            <div className="mt-4 grid grid-cols-3 gap-2 sm:grid-cols-4">
              {DEMO_ROOMS.map((room) => {
                const meta = ROOM_STATUS_TOKENS[room.token];
                return (
                  <div
                    key={room.label}
                    data-status={room.token}
                    title={`Kamar ${room.label} · ${meta.label}`}
                    className={cn(
                      "flex items-center justify-between border-y border-r border-l-2 px-3 py-2",
                      meta.borderClassName,
                    )}
                  >
                    <span className="truncate font-mono text-sm font-medium tabular-nums">
                      {room.label}
                    </span>
                    <span
                      aria-hidden="true"
                      className={cn("size-2 shrink-0", meta.dotClassName)}
                    />
                  </div>
                );
              })}
            </div>
            <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1">
              {LEGEND_TOKENS.map((token) => (
                <li
                  key={token}
                  className="flex items-center gap-1.5 text-xs text-muted-foreground"
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "size-2 shrink-0",
                      ROOM_STATUS_TOKENS[token].dotClassName,
                    )}
                  />
                  {ROOM_STATUS_TOKENS[token].label}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Fitur */}
      <section id="fitur" className="scroll-mt-16 border-t py-16 md:py-24">
        <h2 className="text-2xl font-semibold tracking-tight">
          Yang bisa Anda lakukan
        </h2>
        <div className="mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-2">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <div key={feature.title} className="border-t pt-4">
                <Icon aria-hidden className="size-5 text-muted-foreground" />
                <h3 className="mt-3 font-semibold tracking-tight">
                  {feature.title}
                </h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  {feature.body}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Harga */}
      <section id="harga" className="scroll-mt-16 border-t py-16 md:py-24">
        <h2 className="text-2xl font-semibold tracking-tight">Harga</h2>
        <p className="mt-2 max-w-xl text-sm text-muted-foreground">
          Harga masih dalam penetapan. Angka di bawah belum final.
        </p>

        <div className="mt-8 grid gap-6 md:grid-cols-3">
          {PRICING_TIERS.map((tier) => (
            <div
              key={tier.id}
              className={cn(
                "flex flex-col rounded-lg border p-6",
                tier.highlighted && "border-foreground ring-1 ring-foreground",
              )}
            >
              {tier.highlighted ? (
                <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                  Paling pas
                </p>
              ) : null}
              <h3 className="mt-1 text-lg font-semibold tracking-tight">
                {tier.name}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {tier.description}
              </p>
              <p className="mt-4 font-mono text-sm tabular-nums">
                {tier.priceLabel}
              </p>
              <ul className="mt-6 flex-1 space-y-2 text-sm">
                {tier.features.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckIcon
                      aria-hidden
                      className="mt-0.5 size-4 shrink-0 text-muted-foreground"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <Link
                href={tier.ctaHref}
                className={cn(
                  "mt-6 px-5 py-2.5 text-center text-sm font-medium",
                  tier.highlighted
                    ? "bg-foreground text-background hover:opacity-90"
                    : "border border-foreground hover:bg-muted",
                )}
              >
                {tier.ctaLabel}
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
