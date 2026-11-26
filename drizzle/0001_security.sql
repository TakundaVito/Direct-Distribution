-- Custom SQL migration file, put your code below! --
CREATE EXTENSION IF NOT EXISTS btree_gist;
--> statement-breakpoint
ALTER TABLE rental_bookings ADD COLUMN during daterange GENERATED ALWAYS AS
  (daterange(start_date, end_date + 1 + buffer_days, '[)')) STORED;
--> statement-breakpoint
ALTER TABLE rental_bookings ADD CONSTRAINT rental_no_overlap
  EXCLUDE USING gist (item_id WITH =, during WITH &&)
  WHERE (status IN ('held', 'confirmed'));
--> statement-breakpoint
ALTER TABLE admin_users ADD CONSTRAINT admin_auth_user_fk FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;
--> statement-breakpoint
CREATE POLICY published_products ON products FOR SELECT TO anon, authenticated USING (published = true);
--> statement-breakpoint
CREATE POLICY published_rental_items ON rental_items FOR SELECT TO anon, authenticated USING (published = true);
--> statement-breakpoint
CREATE POLICY published_photo_packages ON photo_packages FOR SELECT TO anon, authenticated USING (published = true);
--> statement-breakpoint
CREATE POLICY published_product_images ON product_images FOR SELECT TO anon, authenticated USING (
 EXISTS (SELECT 1 FROM products WHERE products.id = product_images.product_id AND products.published = true)
);
--> statement-breakpoint
-- Explicit grants: no browser writes. RLS is enabled by the schema migration on every table.
REVOKE ALL ON TABLE products, product_images, rental_items, photo_packages, orders, order_items, rental_bookings, photo_bookings, wholesale_applications, payments, webhook_events, outbox, audit_log, admin_users, rate_limits FROM anon, authenticated;
--> statement-breakpoint
GRANT SELECT ON TABLE products, product_images, rental_items, photo_packages, orders, order_items, rental_bookings, photo_bookings, wholesale_applications, payments, webhook_events, outbox, audit_log, admin_users, rate_limits TO anon, authenticated;
--> statement-breakpoint
CREATE INDEX rental_availability_idx ON rental_bookings (item_id, status, hold_expires_at);
--> statement-breakpoint
CREATE INDEX outbox_dispatch_idx ON outbox (available_at) WHERE sent_at IS NULL;
--> statement-breakpoint
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
 VALUES ('product-images', 'product-images', true, 5242880, ARRAY['image/webp']) ON CONFLICT (id) DO NOTHING;
--> statement-breakpoint
INSERT INTO storage.buckets (id, name, public, file_size_limit)
 VALUES ('contracts', 'contracts', false, 10485760) ON CONFLICT (id) DO NOTHING;
--> statement-breakpoint
-- No client insert/update/delete policies are created for either storage bucket.
CREATE POLICY public_product_image_download ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'product-images');
