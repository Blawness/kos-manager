"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useAction } from "next-safe-action/hooks";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { updateWaTemplate } from "@/lib/actions/wa";
import {
  type UpdateWaTemplateInput,
  updateWaTemplateSchema,
} from "@/lib/validators/wa";
import { buildInvoiceMessage } from "@/lib/wa/message";
import {
  DEFAULT_WA_TEMPLATE,
  SUPPORTED_PLACEHOLDERS,
  validateTemplate,
} from "@/lib/wa/template";

/** Sample invoice used to render the live preview in the editor. */
const SAMPLE_INVOICE = {
  tenantFullName: "Budi Santoso",
  roomLabel: "Kamar A1",
  periodStart: "2026-08-01",
  dueDate: "2026-08-05",
  totalAmount: 1_500_000,
};

const PLACEHOLDER_HELP: Record<
  (typeof SUPPORTED_PLACEHOLDERS)[number],
  string
> = {
  nama: "Nama penyewa",
  kamar: "Label kamar",
  periode: "Periode tagihan (mis. Agustus 2026)",
  jumlah: "Jumlah tagihan (mis. Rp1.500.000)",
  jatuh_tempo: "Tanggal jatuh tempo",
};

export function SettingsForm({
  waTemplate,
  paymentInstructions,
}: {
  waTemplate: string | null;
  paymentInstructions: string | null;
}) {
  const router = useRouter();
  const [serverError, setServerError] = useState<string | null>(null);
  const action = useAction(updateWaTemplate);

  const form = useForm<UpdateWaTemplateInput>({
    resolver: zodResolver(updateWaTemplateSchema),
    defaultValues: {
      waTemplate: waTemplate ?? "",
      paymentInstructions: paymentInstructions ?? "",
    },
  });

  const templateValue = form.watch("waTemplate") ?? "";
  const instructionsValue = form.watch("paymentInstructions") ?? "";

  // Live placeholder validation + preview (empty template falls back to default).
  const unknownPlaceholders = templateValue.trim()
    ? validateTemplate(templateValue)
    : [];
  let preview: string | null = null;
  if (unknownPlaceholders.length === 0) {
    preview = buildInvoiceMessage(SAMPLE_INVOICE, {
      waTemplate: templateValue.trim() ? templateValue : null,
      paymentInstructions: instructionsValue.trim() ? instructionsValue : null,
    });
  }

  async function onSubmit(values: UpdateWaTemplateInput) {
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
    toast.success("Pengaturan pesan disimpan.");
    router.refresh();
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="grid gap-6">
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
          name="waTemplate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Template pesan WhatsApp</FormLabel>
              <FormControl>
                <Textarea
                  rows={5}
                  placeholder={DEFAULT_WA_TEMPLATE}
                  className="font-mono text-sm"
                  {...field}
                  value={field.value ?? ""}
                />
              </FormControl>
              <FormDescription>
                Kosongkan untuk memakai template bawaan.
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="border p-3">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Placeholder yang tersedia
          </p>
          <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
            {SUPPORTED_PLACEHOLDERS.map((key) => (
              <div key={key} className="flex items-baseline gap-2">
                <dt className="font-mono text-xs">{`{${key}}`}</dt>
                <dd className="text-muted-foreground">
                  {PLACEHOLDER_HELP[key]}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {unknownPlaceholders.length > 0 ? (
          <p
            role="alert"
            className="bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            Placeholder tidak dikenal:{" "}
            {unknownPlaceholders.map((u) => `{${u}}`).join(", ")}. Gunakan hanya
            placeholder yang tersedia di atas.
          </p>
        ) : null}

        <FormField
          control={form.control}
          name="paymentInstructions"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Instruksi transfer</FormLabel>
              <FormControl>
                <Textarea
                  rows={3}
                  placeholder="mis. Transfer ke BCA 1234567890 a.n. Ibu Kos"
                  {...field}
                  value={field.value ?? ""}
                />
              </FormControl>
              <FormDescription>
                Ditambahkan di akhir setiap pesan tagihan (opsional).
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <div>
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            Pratinjau
          </p>
          {preview ? (
            <pre className="mt-2 rounded-lg border bg-muted/40 p-3 text-sm whitespace-pre-wrap">
              {preview}
            </pre>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">
              Perbaiki placeholder untuk melihat pratinjau.
            </p>
          )}
        </div>

        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={
              form.formState.isSubmitting || unknownPlaceholders.length > 0
            }
          >
            {form.formState.isSubmitting ? "Menyimpan..." : "Simpan pengaturan"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
