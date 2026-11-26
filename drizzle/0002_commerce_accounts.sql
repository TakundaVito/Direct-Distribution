CREATE TABLE "commerce_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "commerce_settings" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "customer_profiles" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"phone" text,
	"address" jsonb,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "customer_profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "order_access" (
	"order_id" uuid PRIMARY KEY NOT NULL,
	"customer_id" uuid,
	"token_hash" text NOT NULL,
	"request_hash" text NOT NULL,
	"shipping_service" text NOT NULL,
	"shipping_estimate" jsonb NOT NULL,
	"payment_stage" text DEFAULT 'created' NOT NULL,
	"reservation_expires_at" timestamp with time zone,
	"tracking_number" text,
	"tracking_url" text,
	CONSTRAINT "payment_stage_valid" CHECK ("order_access"."payment_stage" in ('created','capturing','captured','completed','expired'))
);
--> statement-breakpoint
ALTER TABLE "order_access" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "order_access" ADD CONSTRAINT "order_access_order_id_orders_id_fk" FOREIGN KEY ("order_id") REFERENCES "public"."orders"("id") ON DELETE no action ON UPDATE no action;