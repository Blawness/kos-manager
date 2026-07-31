"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Layers, Pencil, Plus, Trash2 } from "lucide-react";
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
import {
  bulkCreateRooms,
  createRoom,
  deleteRoom,
  updateRoom,
} from "@/lib/actions/room";
import type { RoomStatus } from "@/lib/rooms/status-tokens";
import { roomStatusLabel } from "@/lib/rooms/status-tokens";
import {
  type BulkCreateRoomsInput,
  bulkCreateRoomsSchema,
  type CreateRoomInput,
  createRoomSchema,
  type UpdateRoomInput,
  updateRoomSchema,
} from "@/lib/validators/room";

const STATUS_OPTIONS: RoomStatus[] = ["vacant", "occupied", "maintenance"];

type RoomData = {
  id: string;
  label: string;
  monthlyRent: number;
  status: RoomStatus;
  notes: string | null;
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

function CreateRoomDialog({
  propertyId,
  open,
  onOpenChange,
}: {
  propertyId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const action = useAction(createRoom);

  const form = useForm<CreateRoomInput>({
    resolver: zodResolver(createRoomSchema),
    defaultValues: { propertyId, label: "", monthlyRent: "", notes: "" },
  });

  async function onSubmit(values: CreateRoomInput) {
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
    toast.success("Kamar ditambahkan.");
    onOpenChange(false);
    form.reset({ propertyId, label: "", monthlyRent: "", notes: "" });
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-none">
        <DialogHeader>
          <DialogTitle>Tambah kamar</DialogTitle>
          <DialogDescription>Buat satu kamar baru.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <ErrorBanner message={serverError} />
            <FormField
              control={form.control}
              name="label"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Label</FormLabel>
                  <FormControl>
                    <Input placeholder="mis. A-01" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="monthlyRent"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sewa per bulan</FormLabel>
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
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Catatan (opsional)</FormLabel>
                  <FormControl>
                    <Textarea rows={2} {...field} />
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

function BulkCreateDialog({
  propertyId,
  open,
  onOpenChange,
}: {
  propertyId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const action = useAction(bulkCreateRooms);

  const form = useForm<BulkCreateRoomsInput>({
    resolver: zodResolver(bulkCreateRoomsSchema),
    defaultValues: {
      propertyId,
      prefix: "A-",
      rangeStart: "1",
      rangeEnd: "10",
      monthlyRent: "",
    },
  });

  async function onSubmit(values: BulkCreateRoomsInput) {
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
    const created = res?.data?.createdCount ?? 0;
    const skipped = res?.data?.skipped.length ?? 0;
    toast.success(
      skipped > 0
        ? `${created} kamar dibuat, ${skipped} dilewati karena sudah ada.`
        : `${created} kamar dibuat.`,
    );
    onOpenChange(false);
    form.reset(values);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-none">
        <DialogHeader>
          <DialogTitle>Buat kamar sekaligus</DialogTitle>
          <DialogDescription>
            Buat banyak kamar dengan penomoran otomatis, mis. A-01 sampai A-10.
          </DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <ErrorBanner message={serverError} />
            <FormField
              control={form.control}
              name="prefix"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Awalan (opsional)</FormLabel>
                  <FormControl>
                    <Input placeholder="mis. A-" {...field} />
                  </FormControl>
                  <FormDescription>
                    Nomor akan diberi dua digit, mis. awalan &quot;A-&quot;
                    menghasilkan A-01.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="rangeStart"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Dari nomor</FormLabel>
                    <FormControl>
                      <Input inputMode="numeric" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="rangeEnd"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sampai nomor</FormLabel>
                    <FormControl>
                      <Input inputMode="numeric" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="monthlyRent"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sewa per bulan (seragam)</FormLabel>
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
                {form.formState.isSubmitting ? "Membuat..." : "Buat kamar"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function EditRoomDialog({
  room,
  open,
  onOpenChange,
}: {
  room: RoomData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const action = useAction(updateRoom);

  const form = useForm<UpdateRoomInput>({
    resolver: zodResolver(updateRoomSchema),
    defaultValues: {
      id: room.id,
      label: room.label,
      monthlyRent: String(room.monthlyRent),
      status: room.status,
      notes: room.notes ?? "",
    },
  });

  async function onSubmit(values: UpdateRoomInput) {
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
    toast.success("Kamar diperbarui.");
    onOpenChange(false);
    router.refresh();
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-none">
        <DialogHeader>
          <DialogTitle>Edit kamar</DialogTitle>
          <DialogDescription>Perbarui informasi kamar.</DialogDescription>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            <ErrorBanner message={serverError} />
            <FormField
              control={form.control}
              name="label"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Label</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="monthlyRent"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Sewa per bulan</FormLabel>
                  <FormControl>
                    <Input
                      inputMode="numeric"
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
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Status</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {STATUS_OPTIONS.map((s) => (
                        <SelectItem key={s} value={s}>
                          {roomStatusLabel(s)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormDescription>
                    Status &quot;terisi&quot; dikelola otomatis oleh penyewaan
                    aktif.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Catatan (opsional)</FormLabel>
                  <FormControl>
                    <Textarea rows={2} {...field} />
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

export function AddRoomButton({ propertyId }: { propertyId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <Plus /> Tambah kamar
      </Button>
      {open ? (
        <CreateRoomDialog
          propertyId={propertyId}
          open={open}
          onOpenChange={setOpen}
        />
      ) : null}
    </>
  );
}

export function BulkCreateRoomsButton({ propertyId }: { propertyId: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}>
        <Layers /> Buat sekaligus
      </Button>
      {open ? (
        <BulkCreateDialog
          propertyId={propertyId}
          open={open}
          onOpenChange={setOpen}
        />
      ) : null}
    </>
  );
}

export function RoomRowActions({ room }: { room: RoomData }) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const deleteAction = useAction(deleteRoom);

  async function onConfirmDelete() {
    const res = await deleteAction.executeAsync({ id: room.id });
    if (res?.serverError) {
      toast.error(res.serverError);
      return;
    }
    toast.success("Kamar dihapus.");
    router.refresh();
  }

  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Edit kamar"
        onClick={() => setEditOpen(true)}
      >
        <Pencil />
      </Button>

      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Hapus kamar"
          >
            <Trash2 />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent className="rounded-none">
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus kamar?</AlertDialogTitle>
            <AlertDialogDescription>
              Tindakan ini akan menghapus kamar &quot;{room.label}&quot; secara
              permanen. Kamar yang memiliki riwayat penyewaan tidak dapat
              dihapus.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction onClick={onConfirmDelete}>
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {editOpen ? (
        <EditRoomDialog
          room={room}
          open={editOpen}
          onOpenChange={setEditOpen}
        />
      ) : null}
    </div>
  );
}
