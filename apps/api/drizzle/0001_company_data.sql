CREATE TABLE "import_error" (
	"organization_id" text NOT NULL,
	"import_id" uuid NOT NULL,
	"row" integer NOT NULL,
	"problem" text NOT NULL,
	"data" jsonb NOT NULL,
	CONSTRAINT "import_error_organization_id_import_id_row_pk" PRIMARY KEY("organization_id","import_id","row")
);
--> statement-breakpoint
ALTER TABLE "import_error" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "import_row" (
	"organization_id" text NOT NULL,
	"import_id" uuid NOT NULL,
	"row" integer NOT NULL,
	"data" jsonb NOT NULL,
	CONSTRAINT "import_row_organization_id_import_id_row_pk" PRIMARY KEY("organization_id","import_id","row")
);
--> statement-breakpoint
ALTER TABLE "import_row" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "product" (
	"organization_id" text NOT NULL,
	"sku" text NOT NULL,
	"name" text,
	"category" text,
	"subcategory" text,
	CONSTRAINT "product_organization_id_sku_pk" PRIMARY KEY("organization_id","sku")
);
--> statement-breakpoint
ALTER TABLE "product" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "sale" (
	"organization_id" text NOT NULL,
	"order_number" text NOT NULL,
	"line" text NOT NULL,
	"date" date NOT NULL,
	"sku" text NOT NULL,
	"store_code" text NOT NULL,
	"quantity" numeric(14, 3) NOT NULL,
	"list_price" numeric(14, 4),
	"price" numeric(14, 4) NOT NULL,
	"cost" numeric(14, 4) NOT NULL,
	CONSTRAINT "sale_organization_id_order_number_line_pk" PRIMARY KEY("organization_id","order_number","line")
);
--> statement-breakpoint
ALTER TABLE "sale" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "sales_import" (
	"organization_id" text NOT NULL,
	"id" uuid DEFAULT gen_random_uuid() NOT NULL,
	"file_name" text NOT NULL,
	"format" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"added" integer DEFAULT 0 NOT NULL,
	"updated" integer DEFAULT 0 NOT NULL,
	"unchanged" integer DEFAULT 0 NOT NULL,
	"rejected" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "sales_import_organization_id_id_pk" PRIMARY KEY("organization_id","id")
);
--> statement-breakpoint
ALTER TABLE "sales_import" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "store" (
	"organization_id" text NOT NULL,
	"code" text NOT NULL,
	"name" text,
	"country" text,
	CONSTRAINT "store_organization_id_code_pk" PRIMARY KEY("organization_id","code")
);
--> statement-breakpoint
ALTER TABLE "store" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "import_error" ADD CONSTRAINT "import_error_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_error" ADD CONSTRAINT "import_error_organization_id_import_id_sales_import_organization_id_id_fk" FOREIGN KEY ("organization_id","import_id") REFERENCES "public"."sales_import"("organization_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_row" ADD CONSTRAINT "import_row_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_row" ADD CONSTRAINT "import_row_organization_id_import_id_sales_import_organization_id_id_fk" FOREIGN KEY ("organization_id","import_id") REFERENCES "public"."sales_import"("organization_id","id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product" ADD CONSTRAINT "product_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale" ADD CONSTRAINT "sale_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale" ADD CONSTRAINT "sale_organization_id_sku_product_organization_id_sku_fk" FOREIGN KEY ("organization_id","sku") REFERENCES "public"."product"("organization_id","sku") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sale" ADD CONSTRAINT "sale_organization_id_store_code_store_organization_id_code_fk" FOREIGN KEY ("organization_id","store_code") REFERENCES "public"."store"("organization_id","code") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sales_import" ADD CONSTRAINT "sales_import_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "store" ADD CONSTRAINT "store_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "sale_organization_date_idx" ON "sale" USING btree ("organization_id","date");--> statement-breakpoint
CREATE POLICY "own_company_only" ON "import_error" AS PERMISSIVE FOR ALL TO public USING (organization_id = (select current_setting('app.organization_id', true)));--> statement-breakpoint
CREATE POLICY "own_company_only" ON "import_row" AS PERMISSIVE FOR ALL TO public USING (organization_id = (select current_setting('app.organization_id', true)));--> statement-breakpoint
CREATE POLICY "own_company_only" ON "product" AS PERMISSIVE FOR ALL TO public USING (organization_id = (select current_setting('app.organization_id', true)));--> statement-breakpoint
CREATE POLICY "own_company_only" ON "sale" AS PERMISSIVE FOR ALL TO public USING (organization_id = (select current_setting('app.organization_id', true)));--> statement-breakpoint
CREATE POLICY "own_company_only" ON "sales_import" AS PERMISSIVE FOR ALL TO public USING (organization_id = (select current_setting('app.organization_id', true)));--> statement-breakpoint
CREATE POLICY "own_company_only" ON "store" AS PERMISSIVE FOR ALL TO public USING (organization_id = (select current_setting('app.organization_id', true)));--> statement-breakpoint
-- Written by hand from here. The role every company request switches to, see src/company-data.ts.
-- Roles belong to the whole server, so another database on it may have created this one already.
DO $$ BEGIN
	IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'mizan_company') THEN
		CREATE ROLE mizan_company NOLOGIN NOBYPASSRLS;
	END IF;
END $$;--> statement-breakpoint
GRANT mizan_company TO CURRENT_USER WITH INHERIT FALSE, SET TRUE;--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON "product", "store", "sale", "sales_import", "import_row", "import_error" TO mizan_company;--> statement-breakpoint
ALTER TABLE "product" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "store" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sale" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sales_import" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "import_row" FORCE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "import_error" FORCE ROW LEVEL SECURITY;
