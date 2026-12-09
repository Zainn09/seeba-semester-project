-- 0001_init.sql — Stocky initial schema
-- Hand-written DDL (mirrors prisma/schema.prisma).
-- Applied by `npm run migrate` (scripts/migrate.mjs).

CREATE TABLE IF NOT EXISTS User (
  id           TEXT PRIMARY KEY,
  email        TEXT NOT NULL UNIQUE,
  name         TEXT NOT NULL,
  passwordHash TEXT NOT NULL,
  role         TEXT NOT NULL DEFAULT 'CUSTOMER',
  createdAt    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt    DATETIME NOT NULL
);

CREATE TABLE IF NOT EXISTS Category (
  id   TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS Product (
  id                TEXT PRIMARY KEY,
  name              TEXT NOT NULL,
  slug              TEXT NOT NULL UNIQUE,
  description       TEXT NOT NULL DEFAULT '',
  priceCents        INTEGER NOT NULL,
  sku               TEXT NOT NULL UNIQUE,
  imageUrl          TEXT,
  stockQuantity     INTEGER NOT NULL DEFAULT 0,
  lowStockThreshold INTEGER NOT NULL DEFAULT 10,
  isActive          BOOLEAN NOT NULL DEFAULT 1,
  createdAt         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt         DATETIME NOT NULL,
  categoryId        TEXT NOT NULL,
  CONSTRAINT Product_categoryId_fkey FOREIGN KEY (categoryId) REFERENCES Category (id)
);

CREATE INDEX IF NOT EXISTS Product_categoryId_idx ON Product (categoryId);
CREATE INDEX IF NOT EXISTS Product_isActive_priceCents_idx ON Product (isActive, priceCents);

CREATE TABLE IF NOT EXISTS "Order" (
  id            TEXT PRIMARY KEY,
  orderNumber   TEXT NOT NULL UNIQUE,
  status        TEXT NOT NULL DEFAULT 'PENDING',
  customerName  TEXT NOT NULL,
  customerEmail TEXT NOT NULL,
  totalCents    INTEGER NOT NULL,
  createdAt     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updatedAt     DATETIME NOT NULL,
  userId        TEXT,
  CONSTRAINT Order_userId_fkey FOREIGN KEY (userId) REFERENCES User (id)
);

CREATE INDEX IF NOT EXISTS Order_status_createdAt_idx ON "Order" (status, createdAt);

CREATE TABLE IF NOT EXISTS OrderItem (
  id             TEXT PRIMARY KEY,
  quantity       INTEGER NOT NULL,
  unitPriceCents INTEGER NOT NULL,
  orderId        TEXT NOT NULL,
  productId      TEXT NOT NULL,
  CONSTRAINT OrderItem_orderId_fkey FOREIGN KEY (orderId) REFERENCES "Order" (id) ON DELETE CASCADE,
  CONSTRAINT OrderItem_productId_fkey FOREIGN KEY (productId) REFERENCES Product (id)
);

CREATE INDEX IF NOT EXISTS OrderItem_orderId_idx ON OrderItem (orderId);

CREATE TABLE IF NOT EXISTS StockMovement (
  id        TEXT PRIMARY KEY,
  change    INTEGER NOT NULL,
  reason    TEXT NOT NULL,
  note      TEXT NOT NULL DEFAULT '',
  createdAt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  productId TEXT NOT NULL,
  userId    TEXT,
  CONSTRAINT StockMovement_productId_fkey FOREIGN KEY (productId) REFERENCES Product (id),
  CONSTRAINT StockMovement_userId_fkey FOREIGN KEY (userId) REFERENCES User (id)
);

CREATE INDEX IF NOT EXISTS StockMovement_productId_createdAt_idx ON StockMovement (productId, createdAt);
