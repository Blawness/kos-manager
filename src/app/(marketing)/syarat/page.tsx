import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Syarat layanan — Kos Manager",
  description: "Syarat layanan Kos Manager (draf).",
};

export default function SyaratPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 md:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">Syarat layanan</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Draf. Dokumen ini belum final dan akan dilengkapi sebelum layanan dibuka
        untuk umum.
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed">
        <section>
          <h2 className="font-semibold">Penggunaan layanan</h2>
          <p className="mt-1 text-muted-foreground">
            Kos Manager membantu Anda mengelola tagihan dan data kos. Anda
            bertanggung jawab atas keakuratan data yang dimasukkan.
          </p>
        </section>
        <section>
          <h2 className="font-semibold">Akun</h2>
          <p className="mt-1 text-muted-foreground">
            Jaga kerahasiaan akses akun Anda. Anda bertanggung jawab atas
            aktivitas yang terjadi pada akun tersebut.
          </p>
        </section>
        <section>
          <h2 className="font-semibold">Kontak</h2>
          <p className="mt-1 text-muted-foreground">
            Pertanyaan soal syarat layanan dapat dikirim ke [email belum
            ditetapkan].
          </p>
        </section>
      </div>
    </div>
  );
}
