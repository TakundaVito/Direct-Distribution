ALTER TABLE customer_profiles ADD CONSTRAINT customer_profile_auth_fk FOREIGN KEY(id) REFERENCES auth.users(id) ON DELETE CASCADE;
--> statement-breakpoint
ALTER TABLE order_access ADD CONSTRAINT order_customer_auth_fk FOREIGN KEY(customer_id) REFERENCES auth.users(id) ON DELETE SET NULL;
--> statement-breakpoint
REVOKE ALL ON customer_profiles,order_access,commerce_settings FROM anon,authenticated;
--> statement-breakpoint
GRANT SELECT ON customer_profiles,order_access,commerce_settings TO anon,authenticated;
--> statement-breakpoint
CREATE INDEX order_customer_idx ON order_access(customer_id);
--> statement-breakpoint
CREATE INDEX checkout_expiry_idx ON order_access(reservation_expires_at) WHERE payment_stage='created';
