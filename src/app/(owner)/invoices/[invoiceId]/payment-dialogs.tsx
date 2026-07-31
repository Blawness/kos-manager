"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import { useState } from "react";
import { useForm } from "react-hook-form";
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
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  confirmPayment,
  recordPayment,
  rejectPayment,
} from "@/lib/actions/payment";
import {
  type RecordPaymentInput,
  type RejectPaymentInput,
  recordPaymentSchema,
  rejectPaymentSchema,
} from "@/lib/validators/payment";

function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="bg-destructive/10 px-3 py-2 text-sm text-destructive"
    >
      {message}
    </p>
  );
}

function RecordPaymentDialog({
  invoiceId,
  open,
  onOpenChange,
}: {
  invoiceId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const action = useAction(recordPayment);

  const form = useForm<RecordPaymentInput>({
    resolver: zodResolver(recordPaymentSchema),
    defaultValues: {
      invoiceId,
      amount: "",
      paidAt: "",
      method: "cash",
    },
  });

  async function onSubmit(values: RecordPaymentInput) {
    setServerError(null);
    const res = await action.executeAsync(values);
    if (res?.serverError) {
      setServerError(res.serverError);
      return;
    }
    if (res?.validationErrors) {
      setServerError("Periksa kembali isian Anda.");
      return;
    }
    toast.success("Pembayaran dicatat.");
    onOpenChange(false);
    form.reset({ invoiceId, amount: "", paidAt: "", method: "cash" });
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-none">
        <DialogHeader>
          <DialogTitle>Catat pembayaran</DialogTitle>
          <DialogDescription>
            Catat pembayaran langsung (mis. tunai). Pembayaran ini langsung
            terkonfirmasi.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <ErrorBanner message={serverError} />
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nominal</FormLabel>
                  <FormControl>
                    <Input
                      inputMode="numeric"
                      placeholder="mis. 1.000.000"
                      className="text-right font-mono tabular-nums"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="paidAt"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Tanggal bayar</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="method"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Metode</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem value="cash">Tunai</SelectItem>
                      <SelectItem value="transfer">Transfer</SelectItem>
                      <SelectItem value="other">Lainnya</SelectItem>
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Menyimpan..." : "Catat"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export function RecordPaymentButton({ invoiceId }: { invoiceId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <Plus /> Catat pembayaran
      </Button>
      {open ? (
        <RecordPaymentDialog
          invoiceId={invoiceId}
          open={open}
          onOpenChange={setOpen}
        />
      ) : null}
    </>
  );
}

export function ConfirmPaymentButton({ paymentId }: { paymentId: string }) {
  const router = useRouter();
  const action = useAction(confirmPayment);

  async function onClick() {
    const res = await action.executeAsync({ paymentId });
    if (res?.serverError) {
      toast.error(res.serverError);
      return;
    }
    toast.success("Pembayaran dikonfirmasi.");
    router.refresh();
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onClick}
      disabled={action.isPending}
    >
      <Check /> {action.isPending ? "Memproses..." : "Konfirmasi"}
    </Button>
  );
}

function RejectPaymentDialog({
  paymentId,
  open,
  onOpenChange,
}: {
  paymentId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const action = useAction(rejectPayment);

  const form = useForm<RejectPaymentInput>({
    resolver: zodResolver(rejectPaymentSchema),
    defaultValues: { paymentId, rejectionReason: "" },
  });

  async function onSubmit(values: RejectPaymentInput) {
    setServerError(null);
    const res = await action.executeAsync(values);
    if (res?.serverError) {
      setServerError(res.serverError);
      return;
    }
    if (res?.validationErrors) {
      setServerError("Periksa kembali isian Anda.");
      return;
    }
    toast.success("Pembayaran ditolak.");
    onOpenChange(false);
    form.reset({ paymentId, rejectionReason: "" });
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-none">
        <DialogHeader>
          <DialogTitle>Tolak pembayaran</DialogTitle>
          <DialogDescription>
            Beri alasan penolakan. Data pembayaran tetap tersimpan sebagai
            riwayat.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <ErrorBanner message={serverError} />
            <FormField
              control={form.control}
              name="rejectionReason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Alasan penolakan</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="mis. Nominal tidak sesuai / bukti tidak terbaca"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
              >
                Batal
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={form.formState.isSubmitting}
              >
                {form.formState.isSubmitting ? "Memproses..." : "Tolak"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export function RejectPaymentButton({ paymentId }: { paymentId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <X /> Tolak
      </Button>
      {open ? (
        <RejectPaymentDialog
          paymentId={paymentId}
          open={open}
          onOpenChange={setOpen}
        />
      ) : null}
    </>
  );
}
