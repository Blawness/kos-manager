"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Trash2 } from "lucide-react";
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
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createProperty,
  deleteProperty,
  updateProperty,
} from "@/lib/actions/property";
import {
  type CreatePropertyInput,
  createPropertySchema,
} from "@/lib/validators/property";

type PropertyData = {
  id: string;
  name: string;
  address: string | null;
  notes: string | null;
};

function PropertyFormDialog({
  mode,
  property,
  open,
  onOpenChange,
}: {
  mode: "create" | "edit";
  property?: PropertyData;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const createAction = useAction(createProperty);
  const updateAction = useAction(updateProperty);

  const form = useForm<CreatePropertyInput>({
    resolver: zodResolver(createPropertySchema),
    defaultValues: {
      name: property?.name ?? "",
      address: property?.address ?? "",
      notes: property?.notes ?? "",
    },
  });

  async function onSubmit(values: CreatePropertyInput) {
    setServerError(null);
    const res =
      mode === "create" || !property
        ? await createAction.executeAsync(values)
        : await updateAction.executeAsync({ id: property.id, ...values });

    if (res?.serverError) {
      setServerError(res.serverError);
      return;
    }
    if (res?.validationErrors) {
      setServerError("Periksa kembali isian Anda.");
      return;
    }

    toast.success(
      mode === "create" ? "Properti ditambahkan." : "Properti diperbarui.",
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
            {mode === "create" ? "Tambah properti" : "Edit properti"}
          </DialogTitle>
          <DialogDescription>
            {mode === "create"
              ? "Buat properti kos baru."
              : "Perbarui informasi properti."}
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-4">
            {serverError ? (
              <p
                role="alert"
                className="bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {serverError}
              </p>
            ) : null}

            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nama</FormLabel>
                  <FormControl>
                    <Input placeholder="mis. Kos Melati" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="address"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Alamat (opsional)</FormLabel>
                  <FormControl>
                    <Input placeholder="Alamat properti" {...field} />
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
                    <Textarea
                      rows={3}
                      placeholder="Catatan internal"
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

export function CreatePropertyButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" onClick={() => setOpen(true)}>
        <Plus /> Tambah properti
      </Button>
      {open ? (
        <PropertyFormDialog mode="create" open={open} onOpenChange={setOpen} />
      ) : null}
    </>
  );
}

export function PropertyRowActions({
  property,
  roomCount,
}: {
  property: PropertyData;
  roomCount: number;
}) {
  const router = useRouter();
  const [editOpen, setEditOpen] = useState(false);
  const deleteAction = useAction(deleteProperty);

  async function onConfirmDelete() {
    const res = await deleteAction.executeAsync({ id: property.id });
    if (res?.serverError) {
      toast.error(res.serverError);
      return;
    }
    toast.success("Properti dihapus.");
    router.refresh();
  }

  return (
    <div className="flex items-center justify-end gap-1">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label="Edit properti"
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
            aria-label="Hapus properti"
          >
            <Trash2 />
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent className="rounded-none">
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus properti?</AlertDialogTitle>
            <AlertDialogDescription>
              {roomCount > 0
                ? `Properti "${property.name}" masih memiliki ${roomCount} kamar. Hapus semua kamar terlebih dahulu.`
                : `Tindakan ini akan menghapus properti "${property.name}" secara permanen.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Batal</AlertDialogCancel>
            <AlertDialogAction
              disabled={roomCount > 0}
              onClick={onConfirmDelete}
            >
              Hapus
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {editOpen ? (
        <PropertyFormDialog
          mode="edit"
          property={property}
          open={editOpen}
          onOpenChange={setEditOpen}
        />
      ) : null}
    </div>
  );
}
