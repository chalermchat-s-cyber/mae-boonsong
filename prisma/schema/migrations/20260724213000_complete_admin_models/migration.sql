CREATE TYPE "profile_status" AS ENUM ('ACTIVE', 'SUSPENDED');
CREATE TYPE "media_source" AS ENUM ('CATALOG', 'UPLOAD');
CREATE TYPE "subscription_status" AS ENUM ('ACTIVE', 'PAUSED', 'CANCELLED');

ALTER TABLE "profiles"
  ADD COLUMN "email" TEXT,
  ADD COLUMN "status" "profile_status" NOT NULL DEFAULT 'ACTIVE',
  ADD COLUMN "subscriber" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "auth_provider" TEXT,
  ADD COLUMN "last_login_at" TIMESTAMPTZ(6),
  ADD COLUMN "last_device" TEXT;

CREATE UNIQUE INDEX "profiles_email_key" ON "profiles"("email");
CREATE INDEX "profiles_status_idx" ON "profiles"("status");

CREATE TABLE "product_categories" (
  "id" TEXT NOT NULL,
  "label" TEXT NOT NULL,
  "name_th" TEXT NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "product_categories_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "product_categories_active_sort_order_idx"
  ON "product_categories"("active", "sort_order");

CREATE TABLE "product_life_stages" (
  "id" TEXT NOT NULL,
  "name_th" TEXT NOT NULL,
  "sort_order" INTEGER NOT NULL DEFAULT 0,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "product_life_stages_pkey" PRIMARY KEY ("id")
);
CREATE INDEX "product_life_stages_active_sort_order_idx"
  ON "product_life_stages"("active", "sort_order");

ALTER TABLE "products"
  ADD COLUMN "category_id" TEXT,
  ADD COLUMN "life_stage_id" TEXT;
CREATE INDEX "products_category_id_active_idx"
  ON "products"("category_id", "active");
CREATE INDEX "products_life_stage_id_active_idx"
  ON "products"("life_stage_id", "active");
ALTER TABLE "products"
  ADD CONSTRAINT "products_category_id_fkey"
  FOREIGN KEY ("category_id") REFERENCES "product_categories"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "products"
  ADD CONSTRAINT "products_life_stage_id_fkey"
  FOREIGN KEY ("life_stage_id") REFERENCES "product_life_stages"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "media_assets" (
  "id" UUID NOT NULL,
  "bucket" TEXT NOT NULL,
  "path" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "mime_type" TEXT NOT NULL,
  "size_bytes" BIGINT NOT NULL,
  "width" INTEGER,
  "height" INTEGER,
  "alt_text" TEXT,
  "source" "media_source" NOT NULL DEFAULT 'UPLOAD',
  "uploaded_by" UUID,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "media_assets_size_nonnegative" CHECK ("size_bytes" >= 0),
  CONSTRAINT "media_assets_uploaded_by_fkey"
    FOREIGN KEY ("uploaded_by") REFERENCES "profiles"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "media_assets_bucket_path_key"
  ON "media_assets"("bucket", "path");
CREATE INDEX "media_assets_source_created_at_idx"
  ON "media_assets"("source", "created_at" DESC);
CREATE INDEX "media_assets_uploaded_by_idx" ON "media_assets"("uploaded_by");

CREATE TABLE "subscriptions" (
  "id" UUID NOT NULL,
  "customer_id" UUID NOT NULL,
  "status" "subscription_status" NOT NULL DEFAULT 'ACTIVE',
  "interval_weeks" INTEGER NOT NULL,
  "next_order_at" TIMESTAMPTZ(6) NOT NULL,
  "delivery" JSONB NOT NULL,
  "last_processed_at" TIMESTAMPTZ(6),
  "cancelled_at" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "subscriptions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "subscriptions_interval_weeks_positive" CHECK ("interval_weeks" > 0),
  CONSTRAINT "subscriptions_customer_id_fkey"
    FOREIGN KEY ("customer_id") REFERENCES "profiles"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "subscriptions_customer_id_status_idx"
  ON "subscriptions"("customer_id", "status");
CREATE INDEX "subscriptions_status_next_order_at_idx"
  ON "subscriptions"("status", "next_order_at");

CREATE TABLE "subscription_items" (
  "id" BIGSERIAL NOT NULL,
  "subscription_id" UUID NOT NULL,
  "product_id" TEXT NOT NULL,
  "variant_id" UUID NOT NULL,
  "quantity" INTEGER NOT NULL,
  "unit_price" INTEGER NOT NULL,
  "snapshot" JSONB NOT NULL DEFAULT '{}',
  CONSTRAINT "subscription_items_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "subscription_items_quantity_positive" CHECK ("quantity" > 0),
  CONSTRAINT "subscription_items_unit_price_nonnegative" CHECK ("unit_price" >= 0),
  CONSTRAINT "subscription_items_subscription_id_fkey"
    FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "subscription_items_product_id_fkey"
    FOREIGN KEY ("product_id") REFERENCES "products"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "subscription_items_variant_id_fkey"
    FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id")
    ON DELETE RESTRICT ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "subscription_items_subscription_id_variant_id_key"
  ON "subscription_items"("subscription_id", "variant_id");
CREATE INDEX "subscription_items_product_id_variant_id_idx"
  ON "subscription_items"("product_id", "variant_id");

ALTER TABLE "orders" ADD COLUMN "subscription_id" UUID;
CREATE INDEX "orders_subscription_id_idx" ON "orders"("subscription_id");
ALTER TABLE "orders"
  ADD CONSTRAINT "orders_subscription_id_fkey"
  FOREIGN KEY ("subscription_id") REFERENCES "subscriptions"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

CREATE TABLE "admin_audit_logs" (
  "id" BIGSERIAL NOT NULL,
  "actor_id" UUID,
  "action" TEXT NOT NULL,
  "entity_type" TEXT NOT NULL,
  "entity_id" TEXT,
  "before" JSONB,
  "after" JSONB,
  "ip_address" INET,
  "user_agent" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "admin_audit_logs_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "admin_audit_logs_actor_id_fkey"
    FOREIGN KEY ("actor_id") REFERENCES "profiles"("id")
    ON DELETE SET NULL ON UPDATE CASCADE
);
CREATE INDEX "admin_audit_logs_actor_id_created_at_idx"
  ON "admin_audit_logs"("actor_id", "created_at" DESC);
CREATE INDEX "admin_audit_logs_entity_type_entity_id_created_at_idx"
  ON "admin_audit_logs"("entity_type", "entity_id", "created_at" DESC);

-- Mirror only non-authoritative identity fields from Supabase Auth.
UPDATE "profiles" AS p
SET
  "email" = u.email,
  "auth_provider" = u.raw_app_meta_data ->> 'provider',
  "last_login_at" = u.last_sign_in_at
FROM auth.users AS u
WHERE p.id = u.id;

CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.profiles (
    id, email, display_name, auth_provider, last_login_at
  )
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data ->> 'display_name', ''),
    NEW.raw_app_meta_data ->> 'provider',
    NEW.last_sign_in_at
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    auth_provider = EXCLUDED.auth_provider,
    last_login_at = EXCLUDED.last_login_at;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION private.handle_new_user() FROM PUBLIC, anon, authenticated;

ALTER TABLE "product_categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "product_life_stages" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "media_assets" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "subscriptions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "subscription_items" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "admin_audit_logs" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "taxonomy_categories_read_active"
  ON "product_categories" FOR SELECT TO anon, authenticated
  USING (active OR public.is_staff());
CREATE POLICY "taxonomy_life_stages_read_active"
  ON "product_life_stages" FOR SELECT TO anon, authenticated
  USING (active OR public.is_staff());
CREATE POLICY "media_assets_read_staff"
  ON "media_assets" FOR SELECT TO authenticated
  USING (public.is_staff());
CREATE POLICY "subscriptions_read_own_or_staff"
  ON "subscriptions" FOR SELECT TO authenticated
  USING ("customer_id" = (SELECT auth.uid()) OR public.is_staff());
CREATE POLICY "subscription_items_read_own_or_staff"
  ON "subscription_items" FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM "subscriptions"
    WHERE "subscriptions"."id" = "subscription_items"."subscription_id"
      AND (
        "subscriptions"."customer_id" = (SELECT auth.uid())
        OR public.is_staff()
      )
  ));
CREATE POLICY "admin_audit_logs_read_staff"
  ON "admin_audit_logs" FOR SELECT TO authenticated
  USING (public.is_staff());

REVOKE ALL ON "product_categories", "product_life_stages", "media_assets",
  "subscriptions", "subscription_items", "admin_audit_logs"
  FROM anon, authenticated;
GRANT SELECT ON "product_categories", "product_life_stages" TO anon, authenticated;
GRANT SELECT ON "media_assets", "subscriptions", "subscription_items",
  "admin_audit_logs" TO authenticated;
