CREATE TYPE "public"."admin_scope" AS ENUM('finance', 'pickup');--> statement-breakpoint
ALTER TYPE "public"."admin_action" ADD VALUE 'admin_role_changed' BEFORE 'order_edited';--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "admin_scope" "admin_scope";