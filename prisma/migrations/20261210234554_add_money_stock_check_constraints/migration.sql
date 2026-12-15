-- R1, R13, R14: database-level guard rails for money, stock, and capacity.
-- Money is integer kobo and can never be negative.
ALTER TABLE "DeliveryZone"
    ADD CONSTRAINT "DeliveryZone_feeKobo_nonnegative" CHECK ("feeKobo" >= 0);

ALTER TABLE "Dish"
    ADD CONSTRAINT "Dish_price1KgKobo_nonnegative" CHECK ("price1KgKobo" >= 0),
    ADD CONSTRAINT "Dish_price2KgKobo_nonnegative" CHECK ("price2KgKobo" >= 0);

ALTER TABLE "Product"
    ADD CONSTRAINT "Product_priceKobo_nonnegative" CHECK ("priceKobo" >= 0),
    ADD CONSTRAINT "Product_stockQuantity_nonnegative" CHECK ("stockQuantity" >= 0),
    ADD CONSTRAINT "Product_lowStockThreshold_nonnegative" CHECK ("lowStockThreshold" >= 0);

ALTER TABLE "Order"
    ADD CONSTRAINT "Order_subtotalKobo_nonnegative" CHECK ("subtotalKobo" >= 0),
    ADD CONSTRAINT "Order_deliveryFeeKobo_nonnegative" CHECK ("deliveryFeeKobo" >= 0),
    ADD CONSTRAINT "Order_totalKobo_nonnegative" CHECK ("totalKobo" >= 0);

ALTER TABLE "SubOrder"
    ADD CONSTRAINT "SubOrder_subtotalKobo_nonnegative" CHECK ("subtotalKobo" >= 0);

ALTER TABLE "SubOrderItem"
    ADD CONSTRAINT "SubOrderItem_unitPriceKobo_nonnegative" CHECK ("unitPriceKobo" >= 0),
    ADD CONSTRAINT "SubOrderItem_lineTotalKobo_nonnegative" CHECK ("lineTotalKobo" >= 0),
    ADD CONSTRAINT "SubOrderItem_quantity_positive" CHECK ("quantity" > 0);

ALTER TABLE "CartItem"
    ADD CONSTRAINT "CartItem_quantity_positive" CHECK ("quantity" > 0);

ALTER TABLE "Payment"
    ADD CONSTRAINT "Payment_amountKobo_nonnegative" CHECK ("amountKobo" >= 0);

ALTER TABLE "Refund"
    ADD CONSTRAINT "Refund_amountKobo_nonnegative" CHECK ("amountKobo" >= 0);

ALTER TABLE "DeliveryJob"
    ADD CONSTRAINT "DeliveryJob_cashCollectedKobo_nonnegative"
        CHECK ("cashCollectedKobo" IS NULL OR "cashCollectedKobo" >= 0);

ALTER TABLE "RefundPolicyRule"
    ADD CONSTRAINT "RefundPolicyRule_maxAmountKobo_nonnegative"
        CHECK ("maxAmountKobo" IS NULL OR "maxAmountKobo" >= 0);

ALTER TABLE "RefundClaim"
    ADD CONSTRAINT "RefundClaim_requestedAmountKobo_nonnegative"
        CHECK ("requestedAmountKobo" >= 0);

ALTER TABLE "ClaimDecision"
    ADD CONSTRAINT "ClaimDecision_amountKobo_nonnegative"
        CHECK ("amountKobo" IS NULL OR "amountKobo" >= 0);

-- R14: capacity and reservations are never negative, and never over-booked.
ALTER TABLE "DeliveryWindowCapacity"
    ADD CONSTRAINT "DeliveryWindowCapacity_capacity_nonnegative" CHECK ("capacity" >= 0),
    ADD CONSTRAINT "DeliveryWindowCapacity_reserved_nonnegative" CHECK ("reserved" >= 0),
    ADD CONSTRAINT "DeliveryWindowCapacity_reserved_within_capacity"
        CHECK ("reserved" <= "capacity");

-- R34: rate-limit counters are never negative.
ALTER TABLE "RateLimit"
    ADD CONSTRAINT "RateLimit_count_nonnegative" CHECK ("count" >= 0);
