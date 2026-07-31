"use server";

import { revalidatePath } from "next/cache";
import { ownerActionClient } from "@/lib/actions/safe-action";
import { parseRupiah } from "@/lib/money";
import { createTenancyForOrg, endTenancyForOrg } from "@/lib/tenancy/service";
import {
  createTenancySchema,
  endTenancySchema,
} from "@/lib/validators/tenancy";

export const createTenancy = ownerActionClient
  .inputSchema(createTenancySchema)
  .action(async ({ parsedInput, ctx }) => {
    const deposit = parsedInput.deposit
      ? (parseRupiah(parsedInput.deposit) as number)
      : null;

    const result = await createTenancyForOrg(ctx.organizationId, {
      roomId: parsedInput.roomId,
      tenantId: parsedInput.tenantId,
      startDate: parsedInput.startDate,
      dueDayOfMonth: Number(parsedInput.dueDayOfMonth),
      deposit,
    });

    revalidatePath("/tenants");
    revalidatePath(`/properties/${result.propertyId}`);
    return { tenancy: result.tenancy };
  });

export const endTenancy = ownerActionClient
  .inputSchema(endTenancySchema)
  .action(async ({ parsedInput, ctx }) => {
    const result = await endTenancyForOrg(ctx.organizationId, parsedInput.id);

    revalidatePath("/tenants");
    if (result.propertyId) {
      revalidatePath(`/properties/${result.propertyId}`);
    }
    return { tenancy: result.tenancy };
  });
