"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Copy, Mail, RotateCcw, X } from "lucide-react";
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
  inviteTenant,
  resendInvitation,
  revokeInvitation,
} from "@/lib/actions/invitation";
import {
  type InviteTenantInput,
  inviteTenantSchema,
} from "@/lib/validators/invitation";

export type InvitationStatus = "none" | "sent" | "expired" | "accepted";

const STATUS_META: Record<
  InvitationStatus,
  { label: string; dotClassName: string }
> = {
  none: { label: "Belum diundang", dotClassName: "bg-status-vacant" },
  sent: { label: "Undangan terkirim", dotClassName: "bg-status-maintenance" },
  expired: {
    label: "Undangan kedaluwarsa",
    dotClassName: "bg-status-occupied-overdue",
  },
  accepted: {
    label: "Akun terhubung",
    dotClassName: "bg-status-occupied-paid",
  },
};

function StatusBadge({ status }: { status: InvitationStatus }) {
  const meta = STATUS_META[status];
  return (
    <span className="inline-flex items-center gap-1.5 border px-1.5 py-0.5 text-xs whitespace-nowrap">
      <span
        aria-hidden="true"
        className={`size-2 shrink-0 ${meta.dotClassName}`}
      />
      {meta.label}
    </span>
  );
}

/** Modal that surfaces the generated invitation link (email is a dev stub). */
function InviteLinkDialog({
  url,
  open,
  onOpenChange,
}: {
  url: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Tautan disalin.");
    } catch {
      toast.error("Gagal menyalin. Salin manual dari kolom di atas.");
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-none">
        <DialogHeader>
          <DialogTitle>Tautan undangan</DialogTitle>
          <DialogDescription>
            Email masih berupa stub pengembangan. Bagikan tautan ini ke penyewa
            (juga tercatat di konsol server).
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center gap-2">
          <Input readOnly value={url} className="font-mono text-xs" />
          <Button type="button" variant="outline" size="icon" onClick={copy}>
            <Copy />
          </Button>
        </div>
        <DialogFooter>
          <Button type="button" onClick={() => onOpenChange(false)}>
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function InviteDialog({
  tenantId,
  tenantName,
  tenantEmail,
  open,
  onOpenChange,
  onInvited,
}: {
  tenantId: string;
  tenantName: string;
  tenantEmail: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onInvited: (url: string) => void;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const action = useAction(inviteTenant);

  const form = useForm<InviteTenantInput>({
    resolver: zodResolver(inviteTenantSchema),
    defaultValues: { tenantId, email: tenantEmail ?? "" },
  });

  async function onSubmit(values: InviteTenantInput) {
    setServerError(null);
    const res = await action.executeAsync(values);
    if (res?.serverError) {
      setServerError(res.serverError);
      return;
    }
    if (res?.validationErrors) {
      setServerError("Periksa kembali email yang dimasukkan.");
      return;
    }
    toast.success("Undangan dibuat.");
    onOpenChange(false);
    router.refresh();
    if (res?.data?.inviteUrl) {
      onInvited(res.data.inviteUrl);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="rounded-none">
        <DialogHeader>
          <DialogTitle>Undang {tenantName}</DialogTitle>
          <DialogDescription>
            Kirim undangan agar penyewa dapat membuat akun dan mengakses portal.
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
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Email penyewa</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder="nama@contoh.com"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription>
                    Undangan dikirim ke email ini. Kosongkan untuk memakai email
                    tersimpan.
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
                {form.formState.isSubmitting ? "Mengirim..." : "Kirim undangan"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

export function InvitationControl({
  tenantId,
  tenantName,
  tenantEmail,
  status,
}: {
  tenantId: string;
  tenantName: string;
  tenantEmail: string | null;
  status: InvitationStatus;
}) {
  const router = useRouter();
  const [inviteOpen, setInviteOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState<string | null>(null);
  const resendAction = useAction(resendInvitation);
  const revokeAction = useAction(revokeInvitation);

  async function onResend() {
    const res = await resendAction.executeAsync({ tenantId });
    if (res?.serverError) {
      toast.error(res.serverError);
      return;
    }
    toast.success("Undangan dikirim ulang.");
    router.refresh();
    if (res?.data?.inviteUrl) {
      setLinkUrl(res.data.inviteUrl);
    }
  }

  async function onRevoke() {
    const res = await revokeAction.executeAsync({ tenantId });
    if (res?.serverError) {
      toast.error(res.serverError);
      return;
    }
    toast.success("Undangan dibatalkan.");
    router.refresh();
  }

  return (
    <div className="flex items-center justify-end gap-2">
      <StatusBadge status={status} />

      {status === "none" ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => setInviteOpen(true)}
        >
          <Mail /> Undang
        </Button>
      ) : null}

      {status === "sent" || status === "expired" ? (
        <>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label="Kirim ulang undangan"
            onClick={onResend}
            disabled={resendAction.isPending}
          >
            <RotateCcw />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label="Batalkan undangan"
              >
                <X />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="rounded-none">
              <AlertDialogHeader>
                <AlertDialogTitle>Batalkan undangan?</AlertDialogTitle>
                <AlertDialogDescription>
                  Tautan undangan untuk {tenantName} akan dinonaktifkan. Anda
                  dapat mengundang ulang kapan saja.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Batal</AlertDialogCancel>
                <AlertDialogAction onClick={onRevoke}>
                  Batalkan undangan
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      ) : null}

      {inviteOpen ? (
        <InviteDialog
          tenantId={tenantId}
          tenantName={tenantName}
          tenantEmail={tenantEmail}
          open={inviteOpen}
          onOpenChange={setInviteOpen}
          onInvited={(url) => setLinkUrl(url)}
        />
      ) : null}
      {linkUrl ? (
        <InviteLinkDialog
          url={linkUrl}
          open={linkUrl !== null}
          onOpenChange={(o) => {
            if (!o) setLinkUrl(null);
          }}
        />
      ) : null}
    </div>
  );
}
