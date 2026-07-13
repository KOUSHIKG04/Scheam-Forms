CREATE TABLE "form_submission_rate_limits" (
	"form_id" uuid NOT NULL,
	"identifier_hash" varchar(64) NOT NULL,
	"window_started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"request_count" integer DEFAULT 1 NOT NULL,
	CONSTRAINT "form_submission_rate_limits_pk" PRIMARY KEY("form_id","identifier_hash")
);
--> statement-breakpoint
ALTER TABLE "form_submission_rate_limits" ADD CONSTRAINT "form_submission_rate_limits_form_id_forms_id_fk" FOREIGN KEY ("form_id") REFERENCES "public"."forms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "form_submission_rate_limits_window_idx" ON "form_submission_rate_limits" USING btree ("window_started_at");