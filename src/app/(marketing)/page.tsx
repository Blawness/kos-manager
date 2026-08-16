import {
  ArrowRight,
  CalendarClock,
  CheckIcon,
  LayoutDashboard,
  MessageCircle,
  Receipt,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ComponentType } from "react";
import { AppPreview } from "@/components/marketing/app-preview";
import { CountUp } from "@/components/marketing/count-up";
import { Faq } from "@/components/marketing/faq";
import { Reveal } from "@/components/marketing/reveal";
import { RoomBoard } from "@/components/marketing/room-board";
import { PRICING_TIERS } from "@/lib/marketing/pricing";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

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

const STATS: { value: number; suffix?: string; label: string }[] = [
  { value: 30, suffix: " kamar", label: "Kapasitas satu papan kendali" },
  { value: 1, suffix: " menit", label: "Menyiapkan tagihan sebulan" },
  { value: 0, suffix: " lembar", label: "Buku tulis yang perlu dibawa" },
];

const STEPS: { title: string; body: string }[] = [
  {
    title: "Data kamar & penyewa",
    body: "Masukkan daftar kamar, tarif, dan siapa yang menempati. Cukup sekali di awal.",
  },
  {
    title: "Tagihan terbit sendiri",
    body: "Tiap awal bulan tagihan dibuat otomatis untuk semua kamar terisi, dengan jatuh tempo yang jelas.",
  },
  {
    title: "Tandai lunas, sisanya terlihat",
    body: "Konfirmasi pembayaran yang masuk. Yang belum bayar langsung menonjol di peta kamar.",
  },
];

const OLD_WAY_LINES: { text: string; muted?: boolean; strike?: boolean }[] = [
  { text: "kamar 01 — Budi ...... lunas" },
  { text: "kamar 02 — Siti ...... lunas" },
  { text: "kamar 03 — Andi ... udah bayar?", strike: true },
  { text: "kamar 04 — kosong (?)" },
  { text: "kamar 05 — Rina ...... ??" },
  { text: "kamar 06 — bocor, lagi diperbaiki" },
  { text: "kamar 07 — Tono ... telat lagi" },
];

/** Kalimat yang berjalan pelan di bawah hero — keluhan khas pemilik kos. */
const MARQUEE_ITEMS = [
  "kamar 03 udah transfer belum ya",
  "buku catatan ketinggalan di rumah",
  "lupa nagih dua bulan berturut-turut",
  "spreadsheet-nya kepencet, rumusnya hilang",
  "chat penagihan diketik ulang tiap bulan",
  "bukti transfer numpuk di galeri",
];

export default function LandingPage() {
  return (
    <>
      {/* ------------------------------------------------------------------ */}
      {/* Hero */}
      {/* ------------------------------------------------------------------ */}
      <section className="relative overflow-hidden">
        {/* Latar: grid halus + dua gumpalan warna yang bergerak sangat pelan */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
        >
          <div className="bg-grid mask-fade-b absolute inset-0 opacity-70" />
          <div className="animate-drift absolute -top-32 -left-24 size-[32rem] rounded-full bg-mint-400/20 blur-3xl dark:bg-mint-500/10" />
          <div
            className="animate-drift absolute -top-20 right-0 size-[26rem] rounded-full bg-mint-200/50 blur-3xl dark:bg-mint-700/15"
            style={{ animationDelay: "-8s" }}
          />
        </div>

        <div className="relative mx-auto w-full max-w-6xl px-4 pt-14 pb-24 md:px-6 md:pt-20 md:pb-32">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-10">
            <div>
              <Reveal from="none">
                <p className="inline-flex items-center gap-2 rounded-full border border-mint-500/30 bg-mint-50 px-3 py-1 text-xs font-medium text-mint-800 dark:bg-mint-500/10 dark:text-mint-200">
                  <Sparkles aria-hidden className="size-3.5" />
                  Untuk pemilik kos 10–30 kamar
                </p>
              </Reveal>

              <Reveal delay={80}>
                <h1 className="mt-5 max-w-2xl text-4xl font-semibold tracking-tight text-balance sm:text-5xl md:text-6xl">
                  Kamar mana yang{" "}
                  <span className="text-brand-gradient">belum bayar</span> bulan
                  ini?
                </h1>
              </Reveal>

              <Reveal delay={160}>
                <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg">
                  Kos Manager mendata kamar, membuat tagihan tiap bulan secara
                  otomatis, dan menandai siapa yang menunggak — tanpa buku tulis
                  dan spreadsheet.
                </p>
              </Reveal>

              <Reveal delay={240}>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link
                    href="/sign-up"
                    className="sheen group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-primary px-5 py-3 text-sm font-medium text-primary-foreground transition-all duration-300 hover:shadow-[0_12px_32px_-10px_var(--color-mint-500)] hover:brightness-110 active:translate-y-px"
                  >
                    Coba gratis
                    <ArrowRight
                      aria-hidden
                      className="size-4 transition-transform duration-300 group-hover:translate-x-1"
                    />
                  </Link>
                  <Link
                    href="/#cara-kerja"
                    className="inline-flex items-center gap-2 rounded-xl border px-5 py-3 text-sm font-medium transition-colors hover:border-mint-500/50 hover:bg-accent hover:text-accent-foreground"
                  >
                    Lihat cara kerjanya
                  </Link>
                </div>
              </Reveal>

              <Reveal delay={320}>
                <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
                  {[
                    { icon: ShieldCheck, text: "Tanpa kartu kredit" },
                    { icon: CalendarClock, text: "Berhenti kapan saja" },
                    { icon: MessageCircle, text: "Bahasa Indonesia" },
                  ].map((item) => (
                    <li key={item.text} className="flex items-center gap-1.5">
                      <item.icon
                        aria-hidden
                        className="size-3.5 text-status-occupied-paid"
                      />
                      {item.text}
                    </li>
                  ))}
                </ul>
              </Reveal>
            </div>

            <Reveal delay={200} scale={0.97} className="lg:pl-4">
              <AppPreview />
            </Reveal>
          </div>
        </div>

        {/* Kalimat berjalan */}
        <div className="relative border-y bg-muted/30 py-3">
          <div className="mask-fade-edges overflow-hidden">
            <div className="animate-marquee flex w-max gap-8 pr-8">
              {[0, 1].map((copy) => (
                <ul
                  key={copy}
                  aria-hidden={copy === 1}
                  className="flex shrink-0 gap-8"
                >
                  {MARQUEE_ITEMS.map((item) => (
                    <li
                      key={item}
                      className="flex items-center gap-3 font-mono text-xs whitespace-nowrap text-muted-foreground"
                    >
                      <span
                        aria-hidden="true"
                        className="size-1 rounded-full bg-mint-500"
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              ))}
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-6xl px-4 md:px-6">
        {/* ---------------------------------------------------------------- */}
        {/* Angka singkat */}
        {/* ---------------------------------------------------------------- */}
        <section className="grid gap-6 py-14 sm:grid-cols-3 md:py-20">
          {STATS.map((stat, index) => (
            <Reveal key={stat.label} delay={index * 90}>
              <p className="font-mono text-3xl font-semibold tracking-tight md:text-4xl">
                <CountUp to={stat.value} suffix={stat.suffix} />
              </p>
              <p className="mt-2 text-sm text-muted-foreground">{stat.label}</p>
            </Reveal>
          ))}
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* Cara lama vs papan digital */}
        {/* ---------------------------------------------------------------- */}
        <section className="border-t py-16 md:py-24">
          <Reveal>
            <h2 className="text-2xl font-semibold tracking-tight text-balance md:text-3xl">
              Dari catatan berantakan ke papan yang jelas
            </h2>
            <p className="mt-3 max-w-xl text-sm text-muted-foreground md:text-base">
              Berhenti menebak-nebak dari buku tulis. Status tiap kamar terlihat
              langsung, sama seperti di dashboard.
            </p>
          </Reveal>

          <div className="mt-10 grid gap-8 md:grid-cols-2 md:gap-10">
            <Reveal delay={80} className="flex flex-col">
              <h3 className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
                Cara lama
              </h3>
              <div className="mt-4 flex flex-1 flex-col gap-2 rounded-xl border border-dashed bg-muted/20 p-5 font-mono text-sm text-muted-foreground">
                {OLD_WAY_LINES.map((line) => (
                  <p
                    key={line.text}
                    className={cn(line.strike && "line-through")}
                  >
                    {line.text}
                  </p>
                ))}
                <p className="mt-auto text-foreground">
                  ... hitung ulang tiap akhir bulan
                  <span className="animate-caret ml-0.5 inline-block h-4 w-1.5 translate-y-0.5 bg-foreground/70" />
                </p>
              </div>
            </Reveal>

            <Reveal delay={160} className="flex flex-col">
              <h3 className="text-xs font-medium tracking-wide text-mint-700 uppercase dark:text-mint-300">
                Papan digital
              </h3>
              <div className="mt-4 flex flex-1 flex-col rounded-xl border bg-card p-5 shadow-[0_1px_0_0_color-mix(in_oklch,var(--color-mint-600)_10%,transparent)]">
                <RoomBoard count={8} interval={3200} showSummary />
                <p className="mt-auto pt-4 text-[11px] text-muted-foreground">
                  Angka di atas ikut berubah sendiri tiap ada pembayaran masuk.
                </p>
              </div>
            </Reveal>
          </div>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* Fitur */}
        {/* ---------------------------------------------------------------- */}
        <section id="fitur" className="scroll-mt-24 border-t py-16 md:py-24">
          <Reveal>
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
              Yang bisa Anda lakukan
            </h2>
            <p className="mt-3 max-w-xl text-sm text-muted-foreground md:text-base">
              Empat hal yang paling sering menyita waktu pemilik kos, dibereskan
              di satu tempat.
            </p>
          </Reveal>

          {/*
            Daftar bergaris atas, bukan kartu: bagian ini diapit oleh kartu
            pratinjau di atasnya dan kartu harga di bawahnya, jadi tekstur
            "kartu" ketiganya akan saling meredam. Garis tipis membuat empat
            fitur terbaca sebagai satu baris kolom yang setara.
          */}
          <ul className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 md:grid-cols-4">
            {FEATURES.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Reveal
                  key={feature.title}
                  as="li"
                  delay={index * 90}
                  className="group list-none"
                >
                  {/* Garis dasar + garis mint yang menyapu saat disorot. */}
                  <div
                    aria-hidden="true"
                    className="relative h-px w-full overflow-hidden bg-border"
                  >
                    <span className="absolute inset-y-0 left-0 w-full origin-left scale-x-0 bg-mint-500 transition-transform duration-500 ease-out group-hover:scale-x-100" />
                  </div>

                  <p className="mt-5 flex items-center gap-2.5">
                    <Icon
                      aria-hidden
                      className="size-4 shrink-0 text-mint-700 transition-transform duration-300 group-hover:-translate-y-0.5 dark:text-mint-300"
                    />
                    <span className="font-mono text-xs tabular-nums text-muted-foreground">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                  </p>

                  <h3 className="mt-3 font-semibold tracking-tight">
                    {feature.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {feature.body}
                  </p>
                </Reveal>
              );
            })}
          </ul>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* Cara kerja */}
        {/* ---------------------------------------------------------------- */}
        <section
          id="cara-kerja"
          className="scroll-mt-24 border-t py-16 md:py-24"
        >
          <Reveal>
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
              Tiga langkah, lalu jalan sendiri
            </h2>
          </Reveal>

          <div className="relative mt-10">
            <div
              aria-hidden="true"
              className="absolute top-5 right-6 left-6 hidden h-px bg-gradient-to-r from-mint-500/50 via-mint-500/30 to-transparent md:block"
            />
            <ol className="grid gap-8 md:grid-cols-3 md:gap-6">
              {STEPS.map((step, index) => (
                <Reveal
                  key={step.title}
                  as="li"
                  delay={index * 120}
                  className="relative list-none"
                >
                  <span className="relative grid size-10 place-items-center rounded-full border border-mint-500/30 bg-background font-mono text-sm font-semibold text-mint-700 dark:text-mint-300">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 font-semibold tracking-tight">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {step.body}
                  </p>
                </Reveal>
              ))}
            </ol>
          </div>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* Harga */}
        {/* ---------------------------------------------------------------- */}
        <section id="harga" className="scroll-mt-24 border-t py-16 md:py-24">
          <Reveal>
            <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
              Harga
            </h2>
            <p className="mt-3 max-w-xl text-sm text-muted-foreground md:text-base">
              Harga masih dalam penetapan. Angka di bawah belum final.
            </p>
          </Reveal>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {PRICING_TIERS.map((tier, index) => (
              <Reveal key={tier.id} delay={index * 100} className="h-full">
                <div
                  className={cn(
                    "group relative flex h-full flex-col overflow-hidden rounded-2xl border bg-card p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_20px_50px_-28px_color-mix(in_oklch,var(--color-mint-700)_70%,transparent)]",
                    tier.highlighted
                      ? "border-mint-500/60 shadow-[0_0_0_4px_color-mix(in_oklch,var(--color-mint-500)_12%,transparent)]"
                      : "hover:border-mint-500/40",
                  )}
                >
                  {tier.highlighted ? (
                    <>
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-mint-500 to-transparent"
                      />
                      <p className="inline-flex w-fit items-center gap-1 rounded-full bg-mint-50 px-2.5 py-0.5 text-[11px] font-medium tracking-wide text-mint-800 uppercase dark:bg-mint-500/10 dark:text-mint-200">
                        Paling pas
                      </p>
                    </>
                  ) : null}
                  <h3
                    className={cn(
                      "text-lg font-semibold tracking-tight",
                      tier.highlighted && "mt-3",
                    )}
                  >
                    {tier.name}
                  </h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">
                    {tier.description}
                  </p>
                  <p className="mt-5 font-mono text-sm tabular-nums">
                    {tier.priceLabel}
                  </p>
                  <ul className="mt-6 flex-1 space-y-2.5 text-sm">
                    {tier.features.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <CheckIcon
                          aria-hidden
                          className="mt-0.5 size-4 shrink-0 text-status-occupied-paid"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                  <Link
                    href={tier.ctaHref}
                    className={cn(
                      // `h-11` + `shrink-0`: tinggi tombol dikunci supaya ketiga
                      // kartu sejajar, dan flexbox tidak boleh memampatkannya
                      // saat isi kartu lebih tinggi dari kartu lain.
                      "mt-7 flex h-11 shrink-0 items-center justify-center rounded-xl px-5 text-center text-sm font-medium transition-all duration-300 active:translate-y-px",
                      tier.highlighted
                        ? "sheen relative overflow-hidden bg-primary text-primary-foreground hover:shadow-[0_10px_28px_-10px_var(--color-mint-500)] hover:brightness-110"
                        : "border hover:border-mint-500/50 hover:bg-accent hover:text-accent-foreground",
                    )}
                  >
                    {tier.ctaLabel}
                  </Link>
                </div>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* Tanya jawab */}
        {/* ---------------------------------------------------------------- */}
        <section id="tanya" className="scroll-mt-24 border-t py-16 md:py-24">
          <div className="grid gap-10 md:grid-cols-[1fr_1.6fr]">
            <Reveal>
              <h2 className="text-2xl font-semibold tracking-tight md:text-3xl">
                Tanya jawab
              </h2>
              <p className="mt-3 text-sm text-muted-foreground">
                Belum terjawab? Kirim pertanyaan Anda lewat kontak di bawah.
              </p>
            </Reveal>
            <Reveal delay={100}>
              <Faq />
            </Reveal>
          </div>
        </section>

        {/* ---------------------------------------------------------------- */}
        {/* Ajakan penutup */}
        {/* ---------------------------------------------------------------- */}
        <section className="pb-4">
          <Reveal scale={0.98}>
            <div className="relative overflow-hidden rounded-3xl border border-mint-500/30 bg-gradient-to-br from-mint-50 via-background to-background p-8 text-center md:p-14 dark:from-mint-950 dark:via-background">
              <div
                aria-hidden="true"
                className="animate-drift pointer-events-none absolute -top-24 left-1/2 size-96 -translate-x-1/2 rounded-full bg-mint-400/20 blur-3xl"
              />
              <h2 className="relative text-2xl font-semibold tracking-tight text-balance md:text-4xl">
                Mulai bulan ini tanpa buku tulis
              </h2>
              <p className="relative mx-auto mt-3 max-w-md text-sm text-muted-foreground md:text-base">
                Daftarkan kamar Anda hari ini, tagihan bulan depan terbit
                sendiri.
              </p>
              <div className="relative mt-7 flex flex-wrap justify-center gap-3">
                <Link
                  href="/sign-up"
                  className="sheen group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-primary px-6 py-3 text-sm font-medium text-primary-foreground transition-all duration-300 hover:shadow-[0_12px_32px_-10px_var(--color-mint-500)] hover:brightness-110 active:translate-y-px"
                >
                  Coba gratis
                  <ArrowRight
                    aria-hidden
                    className="size-4 transition-transform duration-300 group-hover:translate-x-1"
                  />
                </Link>
                <Link
                  href="/sign-in"
                  className="inline-flex items-center rounded-xl border bg-background/60 px-6 py-3 text-sm font-medium backdrop-blur transition-colors hover:bg-background"
                >
                  Sudah punya akun
                </Link>
              </div>
            </div>
          </Reveal>
        </section>
      </div>
    </>
  );
}
