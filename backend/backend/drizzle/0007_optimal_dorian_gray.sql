CREATE TYPE "public"."voice_clone_status" AS ENUM('pending', 'registering', 'ready', 'failed', 'deleting');--> statement-breakpoint
CREATE TABLE "voice_clones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"provider_voice_id" varchar(64) NOT NULL,
	"name" varchar(100) NOT NULL,
	"language_code" varchar(10) NOT NULL,
	"reference_audio_path" text NOT NULL,
	"reference_text" text NOT NULL,
	"mode" varchar(20) DEFAULT 'icl_spk' NOT NULL,
	"reference_duration_seconds" real,
	"consent_confirmed_at" timestamp with time zone NOT NULL,
	"status" "voice_clone_status" DEFAULT 'pending' NOT NULL,
	"failure_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "voice_clones_provider_voice_id_unique" UNIQUE("provider_voice_id")
);
--> statement-breakpoint
ALTER TABLE "payment_transactions" ADD COLUMN "original_trx_id" text;--> statement-breakpoint
ALTER TABLE "voice_clones" ADD CONSTRAINT "voice_clones_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "voice_clones_user_id_idx" ON "voice_clones" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "voice_clones_user_status_idx" ON "voice_clones" USING btree ("user_id","status");--> statement-breakpoint
CREATE INDEX "voice_clones_created_at_idx" ON "voice_clones" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "voice_clones_provider_voice_id_idx" ON "voice_clones" USING btree ("provider_voice_id");