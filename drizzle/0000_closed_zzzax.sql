CREATE TABLE "exposure_audit_events" (
	"id" text PRIMARY KEY NOT NULL,
	"record_id" text,
	"actor" text NOT NULL,
	"action" text NOT NULL,
	"previous_status" text,
	"next_status" text,
	"note" text,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exposure_locations" (
	"id" text PRIMARY KEY NOT NULL,
	"record_id" text NOT NULL,
	"label" text NOT NULL,
	"city" text,
	"region" text,
	"country" text NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"basis" text NOT NULL,
	"confidence" double precision NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exposure_organizations" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"sector" text NOT NULL,
	"website" text,
	"city" text,
	"region" text,
	"country" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "exposure_records" (
	"id" text PRIMARY KEY NOT NULL,
	"source_id" text NOT NULL,
	"organization_id" text NOT NULL,
	"external_id" text NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"category" text NOT NULL,
	"source_url" text NOT NULL,
	"source_kind" text NOT NULL,
	"source_published_at" timestamp with time zone,
	"accessibility" text NOT NULL,
	"provenance_label" text NOT NULL,
	"status" text DEFAULT 'staged' NOT NULL,
	"content_hash" text NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"first_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reviewed_at" timestamp with time zone,
	"reviewed_by" text,
	"review_note" text,
	"suppressed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "exposure_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"source_id" text NOT NULL,
	"status" text NOT NULL,
	"discovered" integer DEFAULT 0 NOT NULL,
	"staged" integer DEFAULT 0 NOT NULL,
	"rejected" integer DEFAULT 0 NOT NULL,
	"error" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "exposure_sources" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"adapter" text NOT NULL,
	"trust_label" text NOT NULL,
	"cadence_minutes" integer NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"review_required" boolean DEFAULT true NOT NULL,
	"consecutive_failures" integer DEFAULT 0 NOT NULL,
	"next_run_at" timestamp with time zone,
	"last_run_at" timestamp with time zone,
	"last_success_at" timestamp with time zone,
	"last_error" text,
	"config" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "exposure_audit_events" ADD CONSTRAINT "exposure_audit_events_record_id_exposure_records_id_fk" FOREIGN KEY ("record_id") REFERENCES "public"."exposure_records"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exposure_locations" ADD CONSTRAINT "exposure_locations_record_id_exposure_records_id_fk" FOREIGN KEY ("record_id") REFERENCES "public"."exposure_records"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exposure_records" ADD CONSTRAINT "exposure_records_source_id_exposure_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."exposure_sources"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exposure_records" ADD CONSTRAINT "exposure_records_organization_id_exposure_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."exposure_organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "exposure_runs" ADD CONSTRAINT "exposure_runs_source_id_exposure_sources_id_fk" FOREIGN KEY ("source_id") REFERENCES "public"."exposure_sources"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "exposure_audit_record_idx" ON "exposure_audit_events" USING btree ("record_id","created_at");--> statement-breakpoint
CREATE INDEX "exposure_location_record_idx" ON "exposure_locations" USING btree ("record_id");--> statement-breakpoint
CREATE INDEX "exposure_location_coordinate_idx" ON "exposure_locations" USING btree ("latitude","longitude");--> statement-breakpoint
CREATE UNIQUE INDEX "exposure_org_name_sector_uq" ON "exposure_organizations" USING btree ("name","sector");--> statement-breakpoint
CREATE UNIQUE INDEX "exposure_record_source_external_uq" ON "exposure_records" USING btree ("source_id","external_id");--> statement-breakpoint
CREATE UNIQUE INDEX "exposure_record_content_hash_uq" ON "exposure_records" USING btree ("content_hash");--> statement-breakpoint
CREATE INDEX "exposure_record_status_idx" ON "exposure_records" USING btree ("status");--> statement-breakpoint
CREATE INDEX "exposure_record_category_idx" ON "exposure_records" USING btree ("category");--> statement-breakpoint
CREATE INDEX "exposure_run_source_idx" ON "exposure_runs" USING btree ("source_id","started_at");