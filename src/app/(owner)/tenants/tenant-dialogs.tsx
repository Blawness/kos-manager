"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { DoorOpen, LogOut, Pencil, Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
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
import { Textarea } from "@/components/ui/textarea";
import { createTenancy, endTenancy } from "@/lib/actions/tenancy";
import { createTenant, updateTenant } from "@/lib/actions/tenant";
import { formatRupiah } from "@/lib/money";
import {
  type CreateTenancyInput,
  createTenancySchema,
} from "@/lib/validators/tenancy";
import {
  type CreateTenantInput,
  createTenantSchema,
} from "@/lib/validators/tenant";

type TenantData = {
  id: string;
  fullName: string;
  phone: string;
  email: string | null;
  emergencyContact: string | null;
};

type VacantRoomOption = {
  id: string;
  label: string;
  monthlyRent: number;
  propertyName: string;
};

type ActiveTenancy = {
  tenancyId: string;
  roomLabel: string;
  propertyName: string;
};

const DUE_DAY_OPTIONS = Array.from({ length: 28 }, (_, i) => String(i + 1));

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

function TenantFormDialog({
  mode,
  tenant,
  open,
  onOpenChange,
}: {
  mode: "create" | "edit";
  tenant?: TenantData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const createAction = useAction(createTenant);
  const updateAction = useAction(updateTenant);

  const form = useForm<CreateTenantInput>({
    resolver: zodResolver(createTenantSchema),
    defaultValues: {
      fullName: tenant?.fullName ?? "",
      phone: tenant?.phone ?? "",
      email: tenant?.email ?? "",
      emergencyContact: tenant?.emergencyContact ?? "",
    },
  });

  async function onSubmit(values: CreateTenantInput) {
    setServerError(null);
    const res =
      mode === "create" || !tenant
        ? await createAction.executeAsync(values)
        : await updateAction.executeAsync({ id: tenant.id, ...values });

    if (res?.serverError) {
      setServerError(res.serverError);
      return;
    }
    if (res?.validationErrors) {
      setServerError("Periksa kembali isian Anda.");
      return;
    }

    toast.success(
      mode === "create" ? "Penyewa ditambahkan." : "Penyewa diperbarui.",
    );
    onOpenChange(false);
    form.reset(values);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-none">
        <DialogHeader>
          <DialogTitle>
            {mode === "create" ? "Tambah penyewa" : "Edit penyewa"}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Simpan data penyewa baru."
              : "Perbarui data penyewa."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <ErrorBanner message={serverError} />
            <FormField
              control={form.control}
              name="fullName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nama lengkap</FormLabel>
                  <FormControl>
                    <Input placeholder="mis. Budi Santoso" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nomor HP</FormLabel>
                  <FormControl>
                    <Input
                      inputMode="tel"
                      placeholder="mis. 0812-3456-7890"
                      className="font-mono tabular-nums"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Disimpan dalam format internasional untuk tautan WhatsApp.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email (opsional)</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="nama@contoh.com"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="emergencyContact"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Kontak darurat (opsional)</FormLabel>
                  <FormControl>
                    <Textarea
                      rows={2}
                      placeholder="Nama & nomor yang bisa dihubungi"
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
                {form.formState.isSubmitting ? "Menyimpan..." : "Simpan"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function PlacementDialog({
  tenant,
  vacantRooms,
  open,
  onOpenChange,
}: {
  tenant: TenantData;
  vacantRooms: VacantRoomOption[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const action = useAction(createTenancy);

  const form = useForm<CreateTenancyInput>({
    resolver: zodResolver(createTenancySchema),
    defaultValues: {
      roomId: "",
      tenantId: tenant.id,
      startDate: "",
      dueDayOfMonth: "5",
      deposit: "",
    },
  });

  async function onSubmit(values: CreateTenancyInput) {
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
    toast.success("Penyewa ditempatkan ke kamar.");
    onOpenChange(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-none">
        <DialogHeader>
          <DialogTitle>Tempatkan ke kamar</DialogTitle>
          <DialogDescription>
            Tempatkan {tenant.fullName} ke salah satu kamar yang kosong.
          </DialogDescription>
        </DialogHeader>

        {vacantRooms.length === 0 ? (
          <div className="border border-dashed p-6 text-center text-sm text-muted-foreground">
            Tidak ada kamar kosong yang tersedia. Kosongkan atau tambah kamar
            terlebih dahulu.
          </div>
        ) : (
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
              <ErrorBanner message={serverError} />
              <FormField
                control={form.control}
                name="roomId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Kamar</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Pilih kamar kosong" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {vacantRooms.map((r) => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.label} · {r.propertyName} —{" "}
                            {formatRupiah(r.monthlyRent)}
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
                name="startDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tanggal mulai</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="dueDayOfMonth"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Tanggal jatuh tempo tiap bulan</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="max-h-60">
                        {DUE_DAY_OPTIONS.map((d) => (
                          <SelectItem key={d} value={d}>
                            Tanggal {d}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormDescription>
                      Dapat dipilih antara tanggal 1 sampai 28.
                    </FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="deposit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Deposit (opsional)</FormLabel>
                    <FormControl>
                      <Input
                        inputMode="numeric"
                        placeholder="mis. 1.500.000"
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
                  {form.formState.isSubmitting ? "Menempatkan..." : "Tempatkan"}
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function CreateTenantButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <Plus /> Tambah penyewa
      </Button>
      {open ? (
        <TenantFormDialog mode="create" open={open} onOpenChange={setOpen} />
      ) : null}
    </>
  );
}

export function TenantRowActions({
  tenant,
  activeTenancy,
  vacantRooms,
}: {
  tenant: TenantData;
  activeTenancy: ActiveTenancy | null;
  vacantRooms: VacantRoomOption[];
}) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const [placeOpen, setPlaceOpen] = useState(false);
  const checkoutAction = useAction(endTenancy);

  async function onConfirmCheckout() {
    if (!activeTenancy) return;
    const res = await checkoutAction.executeAsync({
      id: activeTenancy.tenancyId,
    });
    if (res?.serverError) {
      toast.error(res.serverError);
      return;
    }
    toast.success("Penyewa telah check-out. Kamar kembali kosong.");
    router.refresh();
  }

  return (
    <div className="flex items-center justify-end gap-1">
      {activeTenancy ? (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button type="button" variant="outline" size="sm">
              <LogOut /> Check-out
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent className="rounded-none">
            <AlertDialogHeader>
              <AlertDialogTitle>Akhiri penyewaan?</AlertDialogTitle>
              <AlertDialogDescription>
                {tenant.fullName} akan di-check-out dari kamar{" "}
                {activeTenancy.roomLabel} ({activeTenancy.propertyName}). Kamar
                akan kembali berstatus kosong. Riwayat penyewaan tetap
                tersimpan.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Batal</AlertDialogCancel>
              <AlertDialogAction onClick={onConfirmCheckout}>
                Check-out
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      ) : (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setPlaceOpen(true)}
        >
          <DoorOpen /> Tempatkan
        </Button>
      )}

      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Edit penyewa"
        onClick={() => setEditOpen(true)}
      >
        <Pencil />
      </Button>

      {editOpen ? (
        <TenantFormDialog
          mode="edit"
          tenant={tenant}
          open={editOpen}
          onOpenChange={setEditOpen}
        />
      ) : null}
      {placeOpen ? (
        <PlacementDialog
          tenant={tenant}
          vacantRooms={vacantRooms}
          open={placeOpen}
          onOpenChange={setPlaceOpen}
        />
      ) : null}
    </div>
  );
}
