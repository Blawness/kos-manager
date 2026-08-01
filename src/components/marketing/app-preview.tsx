import { ArrowUpRight, MessageCircle, TrendingUp } from "lucide-react";
import type { CSSProperties } from "react";
import { BoardLegend, RoomBoard } from "@/components/marketing/room-board";
import { ROOM_STATUS_TOKENS } from "@/lib/rooms/status-tokens";
import { cn } from "@/lib/utils";

/** Tinggi batang grafik mini (persen) per bulan. Nilai tetap — tampilan demo. */
const BARS: { month: string; height: number }[] = [
  { month: "Jan", height: 42 },
  { month: "Feb", height: 55 },
  { month: "Mar", height: 48 },
  { month: "Apr", height: 66 },
  { month: "Mei", height: 61 },
  { month: "Jun", height: 74 },
  { month: "Jul", height: 70 },
  { month: "Agu", height: 88 },
];

const ARREARS = [
  { room: "03", name: "Andi", days: 6 },
  { room: "07", name: "Tono", days: 3 },
  { room: "12", name: "Rina", days: 1 },
];

/**
 * Pratinjau aplikasi di hero. Murni tampilan — angka di sini adalah contoh,
 * bukan data nyata, dan indikator status memakai token bersama dengan
 * dashboard pemilik.
 */
export function AppPreview({ className }: { className?: string }) {
  return (
    <div className={cn("relative", className)}>
      {/* Jendela aplikasi */}
      <div className="relative overflow-hidden rounded-2xl border bg-card/80 shadow-[0_24px_60px_-24px_color-mix(in_oklch,var(--color-mint-900)_35%,transparent)] backdrop-blur-sm">
        {/* Bar jendela */}
        <div className="flex items-center gap-2 border-b bg-muted/40 px-4 py-2.5">
          <span aria-hidden="true" className="flex gap-1.5">
            <span className="size-2.5 rounded-full bg-status-occupied-overdue/70" />
            <span className="size-2.5 rounded-full bg-status-maintenance/70" />
            <span className="size-2.5 rounded-full bg-status-occupied-paid/70" />
          </span>
          <span className="ml-2 truncate font-mono text-[11px] text-muted-foreground">
            kos-manager.app/dashboard
          </span>
        </div>

        {/* Strip status: menegaskan bahwa tagihan terbit tanpa disuruh */}
        <div className="flex items-center gap-2 border-b bg-mint-50/60 px-4 py-2 text-[11px] dark:bg-mint-500/5">
          <span className="relative flex size-1.5 shrink-0 items-center justify-center">
            <span
              aria-hidden="true"
              className="animate-ping-soft absolute inset-0 rounded-full bg-status-occupied-paid"
            />
            <span
              aria-hidden="true"
              className="size-1.5 rounded-full bg-status-occupied-paid"
            />
          </span>
          <span className="font-medium">Tagihan Agustus terbit</span>
          <span className="text-muted-foreground">
            12 kamar · otomatis tiap tanggal 1
          </span>
        </div>

        <div className="grid gap-5 p-4 sm:p-5">
          {/* Ringkasan */}
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {[
              { label: "Terisi", value: "11/12" },
              { label: "Menunggak", value: "1" },
              { label: "Tertagih", value: "92%" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-lg border bg-card p-2.5">
                <p className="text-[11px] text-muted-foreground">
                  {stat.label}
                </p>
                <p className="mt-0.5 font-mono text-base font-semibold tabular-nums sm:text-lg">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>

          {/* Papan kamar hidup */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <p className="text-xs font-medium">Peta kamar</p>
              <p className="text-[11px] text-muted-foreground">Agustus</p>
            </div>
            <RoomBoard />
            <BoardLegend className="mt-3" />
          </div>

          {/* Tunggakan + grafik */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border bg-card p-3">
              <p className="text-xs font-medium">Perlu ditagih</p>
              <ul className="mt-2 space-y-1.5">
                {ARREARS.map((row) => (
                  <li
                    key={row.room}
                    className="flex items-center justify-between gap-2 text-[11px]"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className={cn(
                          "size-1.5 shrink-0 rounded-full",
                          ROOM_STATUS_TOKENS["occupied-overdue"].dotClassName,
                        )}
                      />
                      <span className="truncate">
                        <span className="font-mono tabular-nums">
                          {row.room}
                        </span>{" "}
                        · {row.name}
                      </span>
                    </span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">
                      {row.days} hari
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border bg-card p-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium">Pemasukan</p>
                <span className="flex items-center gap-0.5 text-[11px] text-status-occupied-paid">
                  <TrendingUp aria-hidden className="size-3" />
                  +12%
                </span>
              </div>
              <div className="mt-3 flex h-14 items-end gap-1.5">
                {BARS.map((bar, index) => (
                  <span
                    key={bar.month}
                    aria-hidden="true"
                    style={
                      {
                        height: `${bar.height}%`,
                        "--bar-delay": `${index * 70}ms`,
                      } as CSSProperties
                    }
                    className="animate-bar w-full rounded-sm bg-gradient-to-t from-mint-600/30 to-mint-500"
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Kartu mengambang: draf WhatsApp */}
      <div
        aria-hidden="true"
        style={{ "--float-delay": "1.2s" } as CSSProperties}
        className="animate-float absolute -right-2 -bottom-20 hidden w-52 rounded-xl border bg-card/95 p-3 shadow-lg backdrop-blur sm:block lg:-right-4"
      >
        <p className="flex items-center gap-1.5 text-[11px] font-medium">
          <MessageCircle className="size-3.5 text-status-occupied-paid" />
          Draf pengingat siap
        </p>
        <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
          “Halo Andi, tagihan kamar 03 bulan ini Rp850.000 jatuh tempo 5
          Agustus…”
        </p>
        <p className="mt-2 flex items-center gap-1 text-[11px] font-medium text-primary">
          Kirim lewat WhatsApp
          <ArrowUpRight className="size-3" />
        </p>
      </div>

      {/* Kartu mengambang: penyewa membayar */}
      <div
        aria-hidden="true"
        style={{ "--float-delay": "2.4s" } as CSSProperties}
        className="animate-float absolute -bottom-8 -left-4 hidden rounded-xl border bg-card/95 px-3.5 py-2.5 shadow-lg backdrop-blur md:block lg:-left-10"
      >
        <p className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-status-occupied-paid"
          />
          Bukti transfer masuk
        </p>
        <p className="mt-0.5 font-mono text-sm font-semibold tabular-nums">
          Kamar 10 · Rp850.000
        </p>
      </div>
    </div>
  );
}
