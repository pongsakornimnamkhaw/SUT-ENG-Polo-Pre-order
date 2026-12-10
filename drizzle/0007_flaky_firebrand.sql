ALTER TYPE "public"."admin_action" ADD VALUE 'admin_created';--> statement-breakpoint
ALTER TYPE "public"."admin_action" ADD VALUE 'admin_removed';--> statement-breakpoint
ALTER TYPE "public"."admin_action" ADD VALUE 'order_edited';--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "is_super_admin" boolean DEFAULT false NOT NULL;