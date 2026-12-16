CREATE TYPE "public"."agent_run_kind" AS ENUM('blueprint', 'build', 'edit');--> statement-breakpoint
CREATE TYPE "public"."project_file_kind" AS ENUM('document', 'image');--> statement-breakpoint
CREATE TYPE "public"."project_site_status" AS ENUM('building', 'ready', 'error', 'stopped');--> statement-breakpoint
ALTER TYPE "public"."agent_run_event_type" ADD VALUE 'code' BEFORE 'error';--> statement-breakpoint
ALTER TYPE "public"."agent_run_event_type" ADD VALUE 'site' BEFORE 'error';--> statement-breakpoint
CREATE TABLE "project_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"uploaded_by" uuid,
	"name" text NOT NULL,
	"mime" text NOT NULL,
	"size" integer NOT NULL,
	"kind" "project_file_kind" NOT NULL,
	"text" text,
	"data" "bytea" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project_sites" (
	"project_id" uuid PRIMARY KEY NOT NULL,
	"sandbox_id" text,
	"status" "project_site_status" DEFAULT 'building' NOT NULL,
	"files" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"error" text,
	"built_at" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "chat_messages" ADD COLUMN "attachments" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "chat_messages" ADD COLUMN "element" jsonb;--> statement-breakpoint
ALTER TABLE "agent_runs" ADD COLUMN "kind" "agent_run_kind" DEFAULT 'blueprint' NOT NULL;--> statement-breakpoint
ALTER TABLE "project_files" ADD CONSTRAINT "project_files_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_files" ADD CONSTRAINT "project_files_uploaded_by_users_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_sites" ADD CONSTRAINT "project_sites_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "project_files_project_id_idx" ON "project_files" USING btree ("project_id");