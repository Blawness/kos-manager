import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kebijakan privasi — Kos Manager",
  description: "Kebijakan privasi Kos Manager (draf).",
};

export default function PrivasiPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-16 md:px-6">
      <h1 className="text-3xl font-semibold tracking-tight">
        Kebijakan privasi
      </h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Draf. Dokumen ini belum final dan akan dilengkapi sebelum layanan dibuka
        untuk umum.
      </p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed">
        <section>
          <h2 className="font-semibold">Data yang kami kelola</h2>
          <p className="mt-1 text-muted-foreground">
            Kos Manager menyimpan data yang Anda masukkan untuk menjalankan
            layanan, seperti data kos, kamar, penyewa, dan tagihan. Rincian
            lengkap akan dijelaskan di sini.
          </p>
        </section>
        <section>
          <h2 className="font-semibold">Penggunaan data</h2>
          <p className="mt-1 text-muted-foreground">
            Data digunakan untuk menampilkan tagihan, tunggakan, dan status
            kamar kepada Anda serta penyewa yang Anda undang.
          </p>
        </section>
        <section>
          <h2 className="font-semibold">Kontak</h2>
          <p className="mt-1 text-muted-foreground">
            Pertanyaan soal privasi dapat dikirim ke [email belum ditetapkan].
          </p>
        </section>
      </div>
    </div>
  );
}
