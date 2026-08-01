"use client";

import { Plus } from "lucide-react";
import { useId, useState } from "react";
import { cn } from "@/lib/utils";

const ITEMS = [
  {
    q: "Apakah saya perlu memindahkan semua data lama?",
    a: "Tidak sekaligus. Mulai dari daftar kamar dan penyewa yang sedang aktif — tagihan bulan berikutnya sudah terbit otomatis dari situ. Catatan lama boleh tetap di buku Anda.",
  },
  {
    q: "Penyewa saya tidak semuanya melek aplikasi. Bagaimana?",
    a: "Penyewa tidak wajib memakai portal. Anda tetap bisa mencatat pembayaran sendiri, dan pengingat dikirim lewat WhatsApp — aplikasi yang sudah mereka pakai tiap hari.",
  },
  {
    q: "Bisa dipakai untuk lebih dari satu kos?",
    a: "Bisa. Tiap kos punya daftar kamar, tagihan, dan penyewanya sendiri, tapi semuanya terlihat dari satu akun.",
  },
  {
    q: "Apakah pembayaran diproses di dalam aplikasi?",
    a: "Tidak. Penyewa tetap transfer seperti biasa, lalu mengunggah bukti transfer. Anda yang memberi konfirmasi, sehingga uang tidak pernah melewati kami.",
  },
  {
    q: "Kalau saya berhenti berlangganan, data saya bagaimana?",
    a: "Data tetap milik Anda dan bisa diunduh kapan saja. Tidak ada kontrak tahunan — berhenti kapan pun tanpa penalti.",
  },
];

/**
 * Tanya jawab. Satu panel terbuka pada satu waktu; tinggi dianimasikan dengan
 * grid `0fr → 1fr` supaya mulus tanpa mengukur tinggi lewat JavaScript.
 */
export function Faq() {
  const [open, setOpen] = useState<number | null>(0);
  const baseId = useId();

  return (
    <div className="divide-y border-y">
      {ITEMS.map((item, index) => {
        const expanded = open === index;
        const panelId = `${baseId}-panel-${index}`;
        const buttonId = `${baseId}-button-${index}`;

        return (
          <div key={item.q}>
            <h3>
              <button
                type="button"
                id={buttonId}
                aria-expanded={expanded}
                aria-controls={panelId}
                onClick={() => setOpen(expanded ? null : index)}
                className="group flex w-full items-start justify-between gap-4 py-5 text-left transition-colors hover:text-primary"
              >
                <span className="text-sm font-medium tracking-tight sm:text-base">
                  {item.q}
                </span>
                <Plus
                  aria-hidden
                  className={cn(
                    "mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-300 group-hover:text-primary",
                    expanded && "rotate-45",
                  )}
                />
              </button>
            </h3>
            <section
              id={panelId}
              aria-labelledby={buttonId}
              className={cn(
                "grid transition-[grid-template-rows,opacity] duration-400 ease-out",
                expanded
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0",
              )}
            >
              <div className="overflow-hidden">
                <p className="max-w-2xl pb-5 text-sm leading-relaxed text-muted-foreground">
                  {item.a}
                </p>
              </div>
            </section>
          </div>
        );
      })}
    </div>
  );
}
