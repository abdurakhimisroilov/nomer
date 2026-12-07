-- CreateEnum
CREATE TYPE "DeliveryMethod" AS ENUM ('TASHKENT', 'REGIONAL');

-- CreateEnum
CREATE TYPE "DeliveryStatus" AS ENUM ('AWAITING_CONFIRMATION', 'PREPARING', 'READY', 'COURIER_ASSIGNED', 'IN_TRANSIT', 'SENT_BY_POST', 'DELIVERED', 'ISSUE');

-- CreateEnum
CREATE TYPE "OwnershipStatus" AS ENUM ('PENDING', 'IN_PROGRESS', 'VERIFIED', 'FAILED');

-- CreateEnum
CREATE TYPE "OrderStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'CANCELLED');

-- CreateTable
CREATE TABLE "Order" (
    "id" TEXT NOT NULL,
    "ref" SERIAL NOT NULL,
    "listingId" TEXT,
    "number" VARCHAR(9) NOT NULL,
    "numberPrice" BIGINT NOT NULL,
    "userId" TEXT NOT NULL,
    "deliveryMethod" "DeliveryMethod" NOT NULL,
    "deliveryFee" BIGINT,
    "deliveryFeeConfirmed" BOOLEAN NOT NULL DEFAULT false,
    "fullName" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "region" TEXT,
    "district" TEXT,
    "address" TEXT NOT NULL,
    "instructions" TEXT,
    "postalService" TEXT,
    "deliveryStatus" "DeliveryStatus" NOT NULL DEFAULT 'AWAITING_CONFIRMATION',
    "trackingNumber" TEXT,
    "courierName" TEXT,
    "courierPhone" TEXT,
    "customerComment" TEXT,
    "internalNote" TEXT,
    "ownershipStatus" "OwnershipStatus" NOT NULL DEFAULT 'PENDING',
    "ownershipNote" TEXT,
    "status" "OrderStatus" NOT NULL DEFAULT 'ACTIVE',
    "deliveredAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "OrderEvent" (
    "id" TEXT NOT NULL,
    "orderId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "value" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "OrderEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Order_ref_key" ON "Order"("ref");

-- CreateIndex
CREATE INDEX "Order_status_createdAt_idx" ON "Order"("status", "createdAt");

-- CreateIndex
CREATE INDEX "Order_userId_idx" ON "Order"("userId");

-- CreateIndex
CREATE INDEX "Order_deliveryStatus_idx" ON "Order"("deliveryStatus");

-- CreateIndex
CREATE INDEX "OrderEvent_orderId_createdAt_idx" ON "OrderEvent"("orderId", "createdAt");

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "OrderEvent" ADD CONSTRAINT "OrderEvent_orderId_fkey" FOREIGN KEY ("orderId") REFERENCES "Order"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Public order numbers start at 5001
ALTER SEQUENCE "Order_ref_seq" RESTART WITH 5001;
