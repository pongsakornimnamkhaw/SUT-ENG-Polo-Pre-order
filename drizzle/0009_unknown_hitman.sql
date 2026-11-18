CREATE TABLE "email_otps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"code_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "email_verified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "email_otps" ADD CONSTRAINT "email_otps_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "email_otps_user_id_idx" ON "email_otps" USING btree ("user_id");--> statement-breakpoint
-- บัญชีที่มีอยู่ก่อนเปิดระบบยืนยันอีเมล ถือว่ายืนยันแล้ว (ไม่ต้องให้ทุกคนยืนยันย้อนหลัง)
UPDATE "users" SET "email_verified_at" = now() WHERE "email_verified_at" IS NULL;
