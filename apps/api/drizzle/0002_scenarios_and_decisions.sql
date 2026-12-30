CREATE TABLE "audit_log" (
	"organization_id" text NOT NULL,
	"decision_id" uuid NOT NULL,
	"id" bigint GENERATED ALWAYS AS IDENTITY (sequence name "audit_log_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" text NOT NULL,
	"user_name" text NOT NULL,
	"action" text NOT NULL,
	"comment" text,
	"content" jsonb,
	CONSTRAINT "audit_log_organization_id_decision_id_id_pk" PRIMARY KEY("organization_id","decision_id","id")
);
--> statement-breakpoint
ALTER TABLE "audit_log" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "decision" (
	"organization_id" text NOT NULL,
	"id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"scenario_id" uuid NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"title" text NOT NULL,
	"recommendation" text DEFAULT '' NOT NULL,
	"assumptions" text DEFAULT '' NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "decision_organization_id_id_pk" PRIMARY KEY("organization_id","id")
);
--> statement-breakpoint
ALTER TABLE "decision" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "scenario" (
	"organization_id" text NOT NULL,
	"id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"query" jsonb NOT NULL,
	"changes" jsonb NOT NULL,
	"baseline" jsonb NOT NULL,
	"result" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "scenario_organization_id_id_pk" PRIMARY KEY("organization_id","id")
);
--> statement-breakpoint
ALTER TABLE "scenario" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "audit_log" ADD CONSTRAINT "audit_log_organization_id_decision_id_decision_organization_id_id_fk" FOREIGN KEY ("organization_id","decision_id") REFERENCES "public"."decision"("organization_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "decision" ADD CONSTRAINT "decision_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "decision" ADD CONSTRAINT "decision_organization_id_scenario_id_scenario_organization_id_id_fk" FOREIGN KEY ("organization_id","scenario_id") REFERENCES "public"."scenario"("organization_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scenario" ADD CONSTRAINT "scenario_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "decision_organization_scenario_idx" ON "decision" USING btree ("organization_id","scenario_id");--> statement-breakpoint
CREATE POLICY "own_company_only" ON "audit_log" AS PERMISSIVE FOR ALL TO public USING (organization_id = (select current_setting('app.organization_id', true)));--> statement-breakpoint
CREATE POLICY "own_company_only" ON "decision" AS PERMISSIVE FOR ALL TO public USING (organization_id = (select current_setting('app.organization_id', true)));--> statement-breakpoint
CREATE POLICY "own_company_only" ON "scenario" AS PERMISSIVE FOR ALL TO public USING (organization_id = (select current_setting('app.organization_id', true)));--> statement-breakpoint
-- Written by hand from here. What is missing is on purpose: a saved scenario never changes, a
-- decision is never deleted, and the history can only grow.
GRANT SELECT, INSERT, DELETE ON "scenario" TO mizan_company;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE ON "decision" TO mizan_company;--> statement-breakpoint
GRANT SELECT, INSERT ON "audit_log" TO mizan_company;--> statement-breakpoint
ALTER TABLE "scenario" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "decision" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "audit_log" FORCE ROW LEVEL SECURITY;
