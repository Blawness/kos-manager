"use client";

import { Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import { useId, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { submitPaymentProof } from "@/lib/actions/payment";
import {
  ACCEPTED_PROOF_TYPES,
  MAX_PROOF_BYTES,
} from "@/lib/validators/payment";

/**
 * Tenant "Unggah bukti transfer" dialog. Uses a plain controlled form (not RHF)
 * because the payload includes a File; the File is passed straight through the
 * Server Action input, where next-safe-action validates it and the tenant
 * session is enforced. Amount/date validation errors surface from the server.
 */
function UploadProofDialog({
  invoiceId,
  paymentInstructions,
  open,
  onOpenChange,
}: {
  invoiceId: string;
  /** Instruksi transfer pemilik, diulang di sini supaya nomor rekening ada di
   *  depan mata saat penyewa berpindah ke aplikasi bank. */
  paymentInstructions: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const amountId = useId();
  const paidAtId = useId();
  const fileId = useId();
  const [amount, setAmount] = useState("");
  const [paidAt, setPaidAt] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const action = useAction(submitPaymentProof);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!file) {
      setError("Pilih berkas bukti terlebih dahulu.");
      return;
    }
    const res = await action.executeAsync({ invoiceId, amount, paidAt, file });
    if (res?.serverError) {
      setError(res.serverError);
      return;
    }
    if (res?.validationErrors) {
      setError("Periksa kembali nominal, tanggal, dan berkas Anda.");
      return;
    }
    toast.success("Bukti transfer terkirim. Menunggu konfirmasi pemilik.");
    onOpenChange(false);
    setAmount("");
    setPaidAt("");
    setFile(null);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Unggah bukti transfer</DialogTitle>
          <DialogDescription>
            Masukkan nominal dan tanggal transfer, lalu unggah bukti (gambar
            atau PDF, maks 5 MB). Pemilik akan mengonfirmasi.
          </DialogDescription>
        </DialogHeader>

        {paymentInstructions ? (
          <div className="rounded-lg bg-muted/50 px-3 py-2.5">
            <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
              Cara membayar
            </p>
            <p className="mt-1 text-sm leading-relaxed whitespace-pre-line">
              {paymentInstructions}
            </p>
          </div>
        ) : null}

        <form onSubmit={onSubmit} className="grid gap-4">
          {error ? (
            <p
              role="alert"
              className="bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          ) : null}

          <div className="grid gap-2">
            <Label htmlFor={amountId}>Nominal</Label>
            <Input
              id={amountId}
              inputMode="numeric"
              placeholder="mis. 1.000.000"
              className="text-right font-mono tabular-nums"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor={paidAtId}>Tanggal transfer</Label>
            <Input
              id={paidAtId}
              type="date"
              value={paidAt}
              onChange={(e) => setPaidAt(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor={fileId}>Berkas bukti</Label>
            <Input
              id={fileId}
              type="file"
              accept={ACCEPTED_PROOF_TYPES.join(",")}
              onChange={(e) => setFile(e.target.files?.[0] ?? null)}
            />
            <p className="text-xs text-muted-foreground">
              Maks {Math.round(MAX_PROOF_BYTES / (1024 * 1024))} MB. Format JPG,
              PNG, WebP, atau PDF.
            </p>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={action.isPending}>
              {action.isPending ? "Mengirim..." : "Kirim bukti"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function UploadProofButton({
  invoiceId,
  paymentInstructions = null,
  size = "sm",
}: {
  invoiceId: string;
  paymentInstructions?: string | null;
  /** `lg` untuk tagihan unggulan (aksi utama halaman), `sm` di daftar riwayat. */
  size?: "sm" | "lg";
}) {
  const [open, setOpen] = useState(false);
  const isPrimary = size === "lg";
  return (
    <>
      <Button
        type="button"
        variant={isPrimary ? "default" : "outline"}
        size={isPrimary ? "lg" : "sm"}
        className={isPrimary ? "w-full sm:w-auto" : undefined}
        onClick={() => setOpen(true)}
      >
        <Upload /> Unggah bukti transfer
      </Button>
      {open ? (
        <UploadProofDialog
          invoiceId={invoiceId}
          paymentInstructions={paymentInstructions}
          open={open}
          onOpenChange={setOpen}
        />
      ) : null}
    </>
  );
}
