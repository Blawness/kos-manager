CREATE INDEX "invitation_tenant_id_idx" ON "invitation" USING btree ("tenant_id");--> statement-breakpoint
ALTER TABLE "invitation" ADD CONSTRAINT "invitation_token_unique" UNIQUE("token");