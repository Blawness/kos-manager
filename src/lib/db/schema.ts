import { relations, sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const roomStatusEnum = pgEnum("room_status", [
  "vacant",
  "occupied",
  "maintenance",
]);

export const tenancyStatusEnum = pgEnum("tenancy_status", ["active", "ended"]);

export const invoiceStatusEnum = pgEnum("invoice_status", [
  "unpaid",
  "partial",
  "paid",
  "overdue",
]);

export const paymentMethodEnum = pgEnum("payment_method", [
  "transfer",
  "cash",
  "other",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "pending",
  "confirmed",
  "rejected",
]);

// ---------------------------------------------------------------------------
// Shared column helpers
// ---------------------------------------------------------------------------

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
};

// ---------------------------------------------------------------------------
// Tables
// ---------------------------------------------------------------------------

export const organization = pgTable("organization", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  // FK to the Better Auth user table lands in Phase 2; plain text for now.
  ownerUserId: text("owner_user_id").notNull(),
  waTemplate: text("wa_template"),
  paymentInstructions: text("payment_instructions"),
  ...timestamps,
});

export const property = pgTable(
  "property",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id),
    name: text("name").notNull(),
    address: text("address"),
    notes: text("notes"),
    ...timestamps,
  },
  (t) => [index("property_organization_id_idx").on(t.organizationId)],
);

export const room = pgTable(
  "room",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id),
    propertyId: uuid("property_id")
      .notNull()
      .references(() => property.id),
    label: text("label").notNull(),
    monthlyRent: integer("monthly_rent").notNull(),
    status: roomStatusEnum("status").notNull().default("vacant"),
    notes: text("notes"),
    ...timestamps,
  },
  (t) => [index("room_organization_id_idx").on(t.organizationId)],
);

export const tenant = pgTable(
  "tenant",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id),
    // Linked to a Better Auth user once the invitation is accepted.
    userId: text("user_id"),
    fullName: text("full_name").notNull(),
    phone: text("phone").notNull(), // E.164, e.g. +62812xxxxxxx
    email: text("email"),
    emergencyContact: text("emergency_contact"),
    ...timestamps,
  },
  (t) => [index("tenant_organization_id_idx").on(t.organizationId)],
);

export const tenancy = pgTable(
  "tenancy",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id),
    roomId: uuid("room_id")
      .notNull()
      .references(() => room.id),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenant.id),
    startDate: date("start_date").notNull(),
    endDate: date("end_date"),
    monthlyRent: integer("monthly_rent").notNull(), // snapshot of room rent
    dueDayOfMonth: integer("due_day_of_month").notNull(),
    deposit: integer("deposit"),
    status: tenancyStatusEnum("status").notNull().default("active"),
    ...timestamps,
  },
  (t) => [
    index("tenancy_organization_id_idx").on(t.organizationId),
    check(
      "tenancy_due_day_of_month_check",
      sql`${t.dueDayOfMonth} >= 1 AND ${t.dueDayOfMonth} <= 28`,
    ),
  ],
);

export const invoice = pgTable(
  "invoice",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id),
    tenancyId: uuid("tenancy_id")
      .notNull()
      .references(() => tenancy.id),
    periodStart: date("period_start").notNull(),
    periodEnd: date("period_end").notNull(),
    dueDate: date("due_date").notNull(),
    totalAmount: integer("total_amount").notNull(),
    status: invoiceStatusEnum("status").notNull().default("unpaid"),
    lastRemindedAt: timestamp("last_reminded_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [
    index("invoice_organization_id_idx").on(t.organizationId),
    unique("invoice_tenancy_id_period_start_unique").on(
      t.tenancyId,
      t.periodStart,
    ),
  ],
);

export const invoiceItem = pgTable(
  "invoice_item",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id),
    invoiceId: uuid("invoice_id")
      .notNull()
      .references(() => invoice.id),
    description: text("description").notNull(),
    amount: integer("amount").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("invoice_item_organization_id_idx").on(t.organizationId)],
);

export const payment = pgTable(
  "payment",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id),
    invoiceId: uuid("invoice_id")
      .notNull()
      .references(() => invoice.id),
    amount: integer("amount").notNull(),
    paidAt: date("paid_at").notNull(),
    method: paymentMethodEnum("method").notNull(),
    proofFileUrl: text("proof_file_url"),
    status: paymentStatusEnum("status").notNull().default("pending"),
    rejectionReason: text("rejection_reason"),
    recordedByUserId: text("recorded_by_user_id").notNull(),
    confirmedByUserId: text("confirmed_by_user_id"),
    confirmedAt: timestamp("confirmed_at", { withTimezone: true }),
    ...timestamps,
  },
  (t) => [index("payment_organization_id_idx").on(t.organizationId)],
);

export const invitation = pgTable(
  "invitation",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organization.id),
    tenantId: uuid("tenant_id")
      .notNull()
      .references(() => tenant.id),
    email: text("email").notNull(),
    // Stores a HASH of the invitation token, never the plaintext.
    token: text("token").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("invitation_organization_id_idx").on(t.organizationId)],
);

// ---------------------------------------------------------------------------
// Relations
// ---------------------------------------------------------------------------

export const organizationRelations = relations(organization, ({ many }) => ({
  properties: many(property),
  rooms: many(room),
  tenants: many(tenant),
  tenancies: many(tenancy),
  invoices: many(invoice),
  invoiceItems: many(invoiceItem),
  payments: many(payment),
  invitations: many(invitation),
}));

export const propertyRelations = relations(property, ({ one, many }) => ({
  organization: one(organization, {
    fields: [property.organizationId],
    references: [organization.id],
  }),
  rooms: many(room),
}));

export const roomRelations = relations(room, ({ one, many }) => ({
  organization: one(organization, {
    fields: [room.organizationId],
    references: [organization.id],
  }),
  property: one(property, {
    fields: [room.propertyId],
    references: [property.id],
  }),
  tenancies: many(tenancy),
}));

export const tenantRelations = relations(tenant, ({ one, many }) => ({
  organization: one(organization, {
    fields: [tenant.organizationId],
    references: [organization.id],
  }),
  tenancies: many(tenancy),
  invitations: many(invitation),
}));

export const tenancyRelations = relations(tenancy, ({ one, many }) => ({
  organization: one(organization, {
    fields: [tenancy.organizationId],
    references: [organization.id],
  }),
  room: one(room, {
    fields: [tenancy.roomId],
    references: [room.id],
  }),
  tenant: one(tenant, {
    fields: [tenancy.tenantId],
    references: [tenant.id],
  }),
  invoices: many(invoice),
}));

export const invoiceRelations = relations(invoice, ({ one, many }) => ({
  organization: one(organization, {
    fields: [invoice.organizationId],
    references: [organization.id],
  }),
  tenancy: one(tenancy, {
    fields: [invoice.tenancyId],
    references: [tenancy.id],
  }),
  items: many(invoiceItem),
  payments: many(payment),
}));

export const invoiceItemRelations = relations(invoiceItem, ({ one }) => ({
  organization: one(organization, {
    fields: [invoiceItem.organizationId],
    references: [organization.id],
  }),
  invoice: one(invoice, {
    fields: [invoiceItem.invoiceId],
    references: [invoice.id],
  }),
}));

export const paymentRelations = relations(payment, ({ one }) => ({
  organization: one(organization, {
    fields: [payment.organizationId],
    references: [organization.id],
  }),
  invoice: one(invoice, {
    fields: [payment.invoiceId],
    references: [invoice.id],
  }),
}));

export const invitationRelations = relations(invitation, ({ one }) => ({
  organization: one(organization, {
    fields: [invitation.organizationId],
    references: [organization.id],
  }),
  tenant: one(tenant, {
    fields: [invitation.tenantId],
    references: [tenant.id],
  }),
}));

// ---------------------------------------------------------------------------
// Type inference exports
// ---------------------------------------------------------------------------

export type Organization = typeof organization.$inferSelect;
export type NewOrganization = typeof organization.$inferInsert;

export type Property = typeof property.$inferSelect;
export type NewProperty = typeof property.$inferInsert;

export type Room = typeof room.$inferSelect;
export type NewRoom = typeof room.$inferInsert;

export type Tenant = typeof tenant.$inferSelect;
export type NewTenant = typeof tenant.$inferInsert;

export type Tenancy = typeof tenancy.$inferSelect;
export type NewTenancy = typeof tenancy.$inferInsert;

export type Invoice = typeof invoice.$inferSelect;
export type NewInvoice = typeof invoice.$inferInsert;

export type InvoiceItem = typeof invoiceItem.$inferSelect;
export type NewInvoiceItem = typeof invoiceItem.$inferInsert;

export type Payment = typeof payment.$inferSelect;
export type NewPayment = typeof payment.$inferInsert;

export type Invitation = typeof invitation.$inferSelect;
export type NewInvitation = typeof invitation.$inferInsert;
