-- 0002_order_idempotency.sql — safe retries for order creation.
ALTER TABLE "Order" ADD COLUMN idempotencyKey TEXT;
CREATE UNIQUE INDEX "Order_idempotencyKey_key" ON "Order" (idempotencyKey);
