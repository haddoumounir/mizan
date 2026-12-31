CREATE TABLE "margin_limit" (
	"organization_id" text NOT NULL,
	"category" text NOT NULL,
	"lowest" numeric(4, 3) NOT NULL,
	CONSTRAINT "margin_limit_organization_id_category_pk" PRIMARY KEY("organization_id","category")
);
--> statement-breakpoint
ALTER TABLE "margin_limit" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "query_log" (
	"organization_id" text NOT NULL,
	"id" uuid NOT NULL,
	"question_id" uuid NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"run" jsonb NOT NULL,
	CONSTRAINT "query_log_organization_id_id_pk" PRIMARY KEY("organization_id","id")
);
--> statement-breakpoint
ALTER TABLE "query_log" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "question" (
	"organization_id" text NOT NULL,
	"id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"at" timestamp with time zone DEFAULT now() NOT NULL,
	"user_id" text NOT NULL,
	"user_name" text NOT NULL,
	"text" text NOT NULL,
	"status" text DEFAULT 'asked' NOT NULL,
	"answer" text,
	CONSTRAINT "question_organization_id_id_pk" PRIMARY KEY("organization_id","id")
);
--> statement-breakpoint
ALTER TABLE "question" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "margin_limit" ADD CONSTRAINT "margin_limit_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "query_log" ADD CONSTRAINT "query_log_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "query_log" ADD CONSTRAINT "query_log_organization_id_question_id_question_organization_id_id_fk" FOREIGN KEY ("organization_id","question_id") REFERENCES "public"."question"("organization_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "question" ADD CONSTRAINT "question_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "query_log_organization_question_idx" ON "query_log" USING btree ("organization_id","question_id");--> statement-breakpoint
CREATE INDEX "question_organization_at_idx" ON "question" USING btree ("organization_id","at");--> statement-breakpoint
CREATE POLICY "own_company_only" ON "margin_limit" AS PERMISSIVE FOR ALL TO public USING (organization_id = (select current_setting('app.organization_id', true)));--> statement-breakpoint
CREATE POLICY "own_company_only" ON "query_log" AS PERMISSIVE FOR ALL TO public USING (organization_id = (select current_setting('app.organization_id', true)));--> statement-breakpoint
CREATE POLICY "own_company_only" ON "question" AS PERMISSIVE FOR ALL TO public USING (organization_id = (select current_setting('app.organization_id', true)));--> statement-breakpoint
-- Written by hand from here. A question is answered once, and what was asked and found is never
-- deleted or changed afterwards.
GRANT SELECT, INSERT ON "question" TO mizan_company;--> statement-breakpoint
GRANT UPDATE ("status", "answer") ON "question" TO mizan_company;--> statement-breakpoint
GRANT SELECT, INSERT ON "query_log" TO mizan_company;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON "margin_limit" TO mizan_company;--> statement-breakpoint
ALTER TABLE "question" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "query_log" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "margin_limit" FORCE ROW LEVEL SECURITY;
