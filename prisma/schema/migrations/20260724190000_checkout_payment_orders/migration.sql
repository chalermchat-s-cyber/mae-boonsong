-- Checkout, inventory, payment and order lifecycle.
CREATE TYPE "order_status" AS ENUM (
  'PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED'
);
CREATE TYPE "payment_method" AS ENUM ('BANK', 'PROMPTPAY');
CREATE TYPE "payment_status" AS ENUM ('SUBMITTED', 'APPROVED', 'REJECTED');

CREATE TABLE "product_variants" (
  "id" UUID NOT NULL,
  "product_id" TEXT NOT NULL,
  "external_id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "detail" TEXT,
  "price" INTEGER NOT NULL,
  "stock_on_hand" INTEGER NOT NULL DEFAULT 0,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "product_variants_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "product_variants_product_id_fkey"
    FOREIGN KEY ("product_id") REFERENCES "products"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "product_variants_stock_nonnegative"
    CHECK ("stock_on_hand" >= 0),
  CONSTRAINT "product_variants_price_nonnegative"
    CHECK ("price" >= 0)
);
CREATE UNIQUE INDEX "product_variants_product_id_external_id_key"
  ON "product_variants"("product_id", "external_id");
CREATE INDEX "product_variants_product_id_active_idx"
  ON "product_variants"("product_id", "active");

-- This application had no production order rows before checkout was enabled.
DROP INDEX IF EXISTS "stock_movements_product_id_variant_id_created_at_idx";
ALTER TABLE "stock_movements" ALTER COLUMN "variant_id" TYPE UUID USING "variant_id"::uuid;
ALTER TABLE "stock_movements"
  ADD CONSTRAINT "stock_movements_variant_id_fkey"
  FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;
CREATE INDEX "stock_movements_variant_id_created_at_idx"
  ON "stock_movements"("variant_id", "created_at" DESC);

ALTER TABLE "orders" DROP COLUMN "payment";
ALTER TABLE "orders" ADD COLUMN "promo_code" TEXT;
ALTER TABLE "orders" ADD COLUMN "subscription" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "orders" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "orders" ALTER COLUMN "status" TYPE "order_status"
  USING UPPER("status")::"order_status";
ALTER TABLE "orders" ALTER COLUMN "status" SET DEFAULT 'PENDING';

ALTER TABLE "order_items" ALTER COLUMN "variant_id" TYPE UUID USING "variant_id"::uuid;
ALTER TABLE "order_items" ADD COLUMN "image" TEXT NOT NULL DEFAULT '';
ALTER TABLE "order_items" ADD COLUMN "original_unit_price" INTEGER;
UPDATE "order_items" SET "original_unit_price" = "unit_price"
  WHERE "original_unit_price" IS NULL;
ALTER TABLE "order_items" ALTER COLUMN "original_unit_price" SET NOT NULL;
ALTER TABLE "order_items"
  ADD CONSTRAINT "order_items_variant_id_fkey"
  FOREIGN KEY ("variant_id") REFERENCES "product_variants"("id")
  ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "promotions" ADD COLUMN "usage_limit" INTEGER;
ALTER TABLE "promotions" ADD COLUMN "usage_count" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "promotions" ADD COLUMN "starts_at" TIMESTAMPTZ(6);
ALTER TABLE "promotions" ADD COLUMN "ends_at" TIMESTAMPTZ(6);

CREATE TABLE "payments" (
  "id" UUID NOT NULL,
  "order_id" BIGINT NOT NULL,
  "method" "payment_method" NOT NULL,
  "status" "payment_status" NOT NULL DEFAULT 'SUBMITTED',
  "amount" INTEGER NOT NULL,
  "slip_path" TEXT NOT NULL,
  "original_name" TEXT NOT NULL,
  "mime_type" TEXT NOT NULL,
  "reviewed_by" UUID,
  "reviewed_at" TIMESTAMPTZ(6),
  "review_note" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "payments_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "payments_order_id_fkey"
    FOREIGN KEY ("order_id") REFERENCES "orders"("id")
    ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT "payments_amount_positive" CHECK ("amount" > 0)
);
CREATE INDEX "payments_order_id_created_at_idx"
  ON "payments"("order_id", "created_at" DESC);
CREATE INDEX "payments_status_created_at_idx"
  ON "payments"("status", "created_at");

CREATE TABLE "order_status_history" (
  "id" BIGSERIAL NOT NULL,
  "order_id" BIGINT NOT NULL,
  "status" "order_status" NOT NULL,
  "actor_id" UUID,
  "actor_name" TEXT NOT NULL,
  "note" TEXT,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "order_status_history_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "order_status_history_order_id_fkey"
    FOREIGN KEY ("order_id") REFERENCES "orders"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "order_status_history_order_id_created_at_idx"
  ON "order_status_history"("order_id", "created_at");

CREATE TABLE "promotion_redemptions" (
  "id" BIGSERIAL NOT NULL,
  "promotion_code" TEXT NOT NULL,
  "order_id" BIGINT NOT NULL,
  "customer_id" UUID NOT NULL,
  "discount_amount" INTEGER NOT NULL,
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "promotion_redemptions_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "promotion_redemptions_promotion_code_fkey"
    FOREIGN KEY ("promotion_code") REFERENCES "promotions"("code")
    ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT "promotion_redemptions_order_id_fkey"
    FOREIGN KEY ("order_id") REFERENCES "orders"("id")
    ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE UNIQUE INDEX "promotion_redemptions_order_id_key"
  ON "promotion_redemptions"("order_id");
CREATE INDEX "promotion_redemptions_promotion_code_customer_id_idx"
  ON "promotion_redemptions"("promotion_code", "customer_id");

ALTER TABLE "product_variants" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "payments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "order_status_history" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "promotion_redemptions" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "product_variants_read_active"
  ON "product_variants" FOR SELECT TO anon, authenticated
  USING (active OR public.is_staff());
CREATE POLICY "payments_read_own_or_staff"
  ON "payments" FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM "orders"
    WHERE "orders"."id" = "payments"."order_id"
      AND ("orders"."customer_id" = (SELECT auth.uid()) OR public.is_staff())
  ));
CREATE POLICY "order_status_history_read_own_or_staff"
  ON "order_status_history" FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM "orders"
    WHERE "orders"."id" = "order_status_history"."order_id"
      AND ("orders"."customer_id" = (SELECT auth.uid()) OR public.is_staff())
  ));

REVOKE ALL ON "product_variants", "payments", "order_status_history",
  "promotion_redemptions" FROM anon, authenticated;
GRANT SELECT ON "product_variants" TO anon, authenticated;
GRANT SELECT ON "payments", "order_status_history" TO authenticated;
