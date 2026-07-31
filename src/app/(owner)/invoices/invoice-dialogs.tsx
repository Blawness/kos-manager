"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Plus, RefreshCw } from "lucide-react";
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
  FormDescription,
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
import {
  addInvoiceItem,
  createManualInvoice,
  generateInvoicesNow,
} from "@/lib/actions/invoice";
import {
  type AddInvoiceItemInput,
  addInvoiceItemSchema,
  type CreateManualInvoiceInput,
  createManualInvoiceSchema,
} from "@/lib/validators/invoice";

export type ActiveTenancyOption = {
  tenancyId: string;
  tenantFullName: string;
  roomLabel: string;
  propertyName: string;
};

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

/** "Terbitkan tagihan sekarang" — idempotent manual generation for the org. */
export function GenerateNowButton() {
  const router = useRouter();
  const action = useAction(generateInvoicesNow);

  async function onClick() {
    const res = await action.executeAsync();
    if (res?.serverError) {
      toast.error(res.serverError);
      return;
    }
    const created = res?.data?.created ?? 0;
    const skipped = res?.data?.skipped ?? 0;
    toast.success(
      created > 0
        ? `${created} tagihan diterbitkan${
            skipped > 0 ? `, ${skipped} sudah ada` : ""
          }.`
        : "Semua tagihan bulan ini sudah diterbitkan.",
    );
    router.refresh();
  }

  return (
    <Button
      type="button"
      variant="outline"
      onClick={onClick}
      disabled={action.isPending}
    >
      <RefreshCw />
      {action.isPending ? "Menerbitkan..." : "Terbitkan tagihan sekarang"}
    </Button>
  );
}

function ManualInvoiceDialog({
  tenancies,
  open,
  onOpenChange,
}: {
  tenancies: ActiveTenancyOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const action = useAction(createManualInvoice);

  const form = useForm<CreateManualInvoiceInput>({
    resolver: zodResolver(createManualInvoiceSchema),
    defaultValues: {
      tenancyId: "",
      dueDate: "",
      description: "",
      amount: "",
    },
  });

  async function onSubmit(values: CreateManualInvoiceInput) {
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
    toast.success("Tagihan manual dibuat.");
    onOpenChange(false);
    form.reset();
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-none">
        <DialogHeader>
          <DialogTitle>Tagihan manual</DialogTitle>
          <DialogDescription>
            Buat tagihan satu kali di luar sewa bulanan, misalnya denda atau
            biaya perbaikan.
          </DialogDescription>
        </DialogHeader>

        {tenancies.length === 0 ? (
          <div className="border border-dashed p-6 text-center text-sm text-muted-foreground">
            Belum ada penyewaan aktif. Tempatkan penyewa ke kamar terlebih
            dahulu.
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
              <ErrorBanner message={serverError} />
              <FormField
                control={form.control}
                name="tenancyId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Penyewaan</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih penyewaan aktif" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {tenancies.map((t) => (
                          <SelectItem key={t.tenancyId} value={t.tenancyId}>
                            {t.tenantFullName} · {t.roomLabel} ({t.propertyName}
                            )
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Deskripsi</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="mis. Denda keterlambatan"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="amount"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nominal</FormLabel>
                    <FormControl>
                      <Input
                        inputMode="numeric"
                        placeholder="mis. 50.000"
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
                name="dueDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Jatuh tempo</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormDescription>
                      Digunakan sebagai periode tagihan satu kali ini.
                    </FormDescription>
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
                  {form.formState.isSubmitting
                    ? "Menyimpan..."
                    : "Buat tagihan"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function ManualInvoiceButton({
  tenancies,
}: {
  tenancies: ActiveTenancyOption[];
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <Plus /> Tagihan manual
      </Button>
      {open ? (
        <ManualInvoiceDialog
          tenancies={tenancies}
          open={open}
          onOpenChange={setOpen}
        />
      ) : null}
    </>
  );
}

function AddItemDialog({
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
  const action = useAction(addInvoiceItem);

  const form = useForm<AddInvoiceItemInput>({
    resolver: zodResolver(addInvoiceItemSchema),
    defaultValues: {
      invoiceId,
      description: "",
      amount: "",
    },
  });

  async function onSubmit(values: AddInvoiceItemInput) {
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
    toast.success("Item ditambahkan.");
    onOpenChange(false);
    form.reset({ invoiceId, description: "", amount: "" });
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-none">
        <DialogHeader>
          <DialogTitle>Tambah item</DialogTitle>
          <DialogDescription>
            Tambahkan baris biaya ke tagihan ini. Total akan dihitung ulang
            otomatis.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <ErrorBanner message={serverError} />
            <FormField
              control={form.control}
              name="description"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Deskripsi</FormLabel>
                  <FormControl>
                    <Input placeholder="mis. Biaya kebersihan" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="amount"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nominal</FormLabel>
                  <FormControl>
                    <Input
                      inputMode="numeric"
                      placeholder="mis. 25.000"
                      className="text-right font-mono tabular-nums"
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
              <Button type="submit" disabled={form.formState.isSubmitting}>
                {form.formState.isSubmitting ? "Menyimpan..." : "Tambah"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export function AddItemButton({ invoiceId }: { invoiceId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen(true)}
      >
        <Plus /> Tambah item
      </Button>
      {open ? (
        <AddItemDialog
          invoiceId={invoiceId}
          open={open}
          onOpenChange={setOpen}
        />
      ) : null}
    </>
  );
}
