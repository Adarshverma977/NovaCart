# NovaCart – Payment & Order Workflow

**Project:** NovaCart  
**Document:** Payment & Order Workflow  
**Version:** 1.0.0  
**Payment Gateway:** Razorpay (Planned)  
**Architecture:** MERN Modular Monolith  
**Database:** MongoDB  
**Background Jobs:** BullMQ + Redis  
**Status:** Initial Workflow Specification

---

# 1. Introduction

## 1.1 Purpose

This document defines the complete order and payment lifecycle of NovaCart.

It explains how products move from the shopping cart to checkout, how inventory is reserved, how payments are processed, and how orders are fulfilled.

## 1.2 Core Objectives

1. Implement a secure checkout process.
2. Prevent inventory overselling.
3. Support multiple sellers in a single customer order.
4. Integrate a payment gateway.
5. Verify payment results securely.
6. Handle payment failures and retries.
7. Support order cancellation.
8. Support returns and refunds.
9. Maintain complete transaction history.
10. Ensure reliable order processing.

---

# 2. High-Level Order Lifecycle

The complete customer transaction follows this lifecycle:

```text
Product Selection
       |
       v
    Add to Cart
       |
       v
    Checkout
       |
       v
 Validate Cart
       |
       v
 Calculate Pricing
       |
       v
 Reserve Inventory
       |
       v
 Create Pending Order
       |
       v
 Create Payment Order
       |
       v
 Payment Gateway
       |
       v
 Customer Completes Payment
       |
       v
 Verify Payment
       |
       v
 Gateway Webhook Verification
       |
       v
 Confirm Order
       |
       v
 Seller Fulfillment
       |
       v
 Shipment
       |
       v
 Delivery
       |
       v
 Completed Order
```

Payment failure and cancellation follow separate recovery workflows.

---

# 3. Multi-Vendor Order Architecture

NovaCart is a multi-vendor marketplace.

A single customer cart may contain products from multiple sellers.

Example:

| Product | Seller | Amount |
|---|---|---:|
| Smartphone | Seller A | ₹20,000 |
| Headphones | Seller B | ₹2,000 |
| Keyboard | Seller C | ₹1,500 |
| **Total** | | **₹23,500** |

The customer completes one checkout and makes one payment for the combined order.

However, each seller must manage only their own fulfillment responsibilities.

## 3.1 Parent Order

The parent order represents the customer's complete purchase.

Example:

```json
{
  "orderNumber": "NC-2026-00001",
  "customerId": "customer_id",
  "totalAmount": 23500,
  "paymentStatus": "PAID",
  "orderStatus": "CONFIRMED"
}
```

## 3.2 Seller Suborders

The parent order is divided into seller-specific suborders.

Example:

```text
Parent Order: NC-2026-00001
       |
       |---- Seller A Suborder
       |       |---- Smartphone
       |       |---- Shipment A
       |
       |---- Seller B Suborder
       |       |---- Headphones
       |       |---- Shipment B
       |
       |---- Seller C Suborder
               |---- Keyboard
               |---- Shipment C
```

Each seller suborder has its own fulfillment lifecycle.

**Important architectural decision:** Parent orders and seller suborders must be represented explicitly in the data model. A single order status is not sufficient to represent independent seller fulfillment.

---

# 4. Checkout Workflow

Checkout is responsible for validating the cart and preparing an order.

## 4.1 Checkout Steps

1. Customer opens checkout.
2. Backend retrieves the customer's cart.
3. Backend validates all cart items.
4. Backend checks product and variant availability.
5. Backend verifies seller status.
6. Backend retrieves current product prices.
7. Backend calculates discounts.
8. Backend validates the delivery address.
9. Backend calculates shipping charges and taxes.
10. Backend calculates the final payable amount.
11. Backend returns a checkout quote.

## 4.2 Pricing Calculation

The backend calculates:

```text
Subtotal
- Product Discounts
- Coupon Discounts
+ Shipping Charges
+ Taxes
= Final Payable Amount
```

Example:

| Component | Amount |
|---|---:|
| Product Subtotal | ₹25,000 |
| Product Discount | -₹2,000 |
| Coupon Discount | -₹500 |
| Shipping | ₹100 |
| Taxes | ₹900 |
| **Final Amount** | **₹23,500** |

The frontend must never determine the authoritative payable amount.

The backend must use current database values.

---

# 5. Inventory Reservation Workflow

Inventory reservation prevents multiple customers from purchasing the same available stock.

## 5.1 Why Reservation Is Required

Suppose a product has only one unit available.

Two customers attempt to purchase it simultaneously.

Without atomic inventory management, both requests might read the same available quantity and both proceed.

This can cause overselling.

## 5.2 Reservation Process

1. Checkout confirmation begins.
2. Backend validates requested quantities.
3. Backend atomically checks available stock.
4. Backend increases reserved stock.
5. Backend creates inventory reservation records.
6. Backend creates the pending order.
7. Reservation expiration is scheduled.

Example:

```text
Total Stock:       10
Reserved Stock:     3
Available Stock:    7
```

After reserving two units:

```text
Total Stock:       10
Reserved Stock:     5
Available Stock:    5
```

## 5.3 Atomic Inventory Update

The stock update must be atomic.

Conceptual MongoDB operation:

```javascript
await Inventory.updateOne(
  {
    variantId,
    $expr: {
      $gte: [
        { $subtract: ["$totalStock", "$reservedStock"] },
        requestedQuantity
      ]
    }
  },
  {
    $inc: {
      reservedStock: requestedQuantity
    }
  }
);
```

The actual implementation must check the matched/modified result and handle concurrent requests correctly.

For multiple variants, the reservation process must be transactional or use a carefully designed compensation strategy.

## 5.4 Reservation Expiration

Each reservation has an expiration time.

Example:

```text
Reservation Created: 10:00 AM
Reservation Expires: 10:15 AM
```

If payment is not completed within the configured period:

1. Reservation expiration job runs.
2. Reservation status is checked.
3. If still active, reserved stock is released.
4. Reservation is marked EXPIRED.
5. Pending order is marked EXPIRED or CANCELLED according to policy.

A delayed job must never release stock that has already been committed to a paid order.

---

# 6. Order Creation Workflow

After successful checkout validation and inventory reservation:

1. Backend creates the parent order.
2. Backend creates seller-specific suborders.
3. Backend stores item snapshots.
4. Backend stores shipping address snapshot.
5. Backend stores pricing breakdown.
6. Backend links inventory reservations.
7. Backend initializes payment status.
8. Backend creates an order expiration deadline.

Initial statuses:

```text
Order Status: PENDING_PAYMENT
Payment Status: PENDING
```

## 6.1 Order Snapshot

Orders must preserve historical information.

Example:

```json
{
  "productName": "Smartphone",
  "variantName": "8GB RAM / 128GB",
  "sku": "PHONE-001",
  "quantity": 1,
  "unitPrice": 20000,
  "discount": 1000,
  "tax": 900,
  "total": 19900
}
```

If the seller changes the product price later, the historical order must remain unchanged.

All monetary amounts must use integer minor units (paise for INR), not floating-point arithmetic.

---

# 7. Payment Gateway Integration

NovaCart will initially use Razorpay as its payment gateway.

## 7.1 Payment Architecture

```text
Customer
   |
   v
NovaCart Frontend
   |
   v
NovaCart Backend
   |
   v
Create Payment Order
   |
   v
Razorpay API
   |
   v
Razorpay Checkout
   |
   v
Customer Completes Payment
   |
   v
Payment Result
   |
   v
Backend Verification
   |
   v
Webhook Verification
   |
   v
Update Payment and Order
```

The backend communicates with Razorpay using secure server-side credentials.

Secret keys must never be exposed to the frontend.

## 7.2 Payment Creation

API:

`POST /api/v1/payments/create`

Request:

```json
{
  "orderId": "order_id"
}
```

Backend responsibilities:

1. Authenticate customer.
2. Verify order ownership.
3. Verify order is eligible for payment.
4. Retrieve payable amount from the database.
5. Create gateway payment order.
6. Store gateway order reference.
7. Return the required checkout details.

The gateway amount must match the persisted order amount.

## 7.3 Customer Payment

The frontend opens the payment gateway checkout.

The customer selects a supported payment method and completes the payment.

Possible outcomes:

- Payment successful.
- Payment failed.
- Payment cancelled.
- Payment pending.

A frontend success callback is not sufficient proof of payment.

---

# 8. Payment Verification

Payment verification is a critical security requirement.

## 8.1 Client Callback Verification

After the gateway checkout completes, the frontend sends the returned payment details to the backend.

The backend verifies the gateway signature using the correct server-side secret and expected order reference.

A valid callback signature is one verification signal, not a substitute for checking the authoritative payment state.

## 8.2 Webhook Verification

Razorpay sends webhook events to NovaCart.

Example events may include:

- payment.authorized
- payment.captured
- payment.failed
- order.paid
- refund.processed

The backend must:

1. Receive the raw webhook request body.
2. Verify the webhook signature.
3. Identify the event.
4. Check whether the event was already processed.
5. Validate the payment and order references.
6. Validate the amount and currency.
7. Update the payment state safely.
8. Update the corresponding order state.
9. Commit inventory when payment is confirmed.
10. Record the webhook processing result.

Webhook events must be idempotent because gateways may retry delivery.

The webhook route must use the raw request body required for signature verification.

## 8.3 Source of Truth

The backend's verified gateway state and persisted transaction records are authoritative.

The frontend must never directly mark an order as PAID.

The system must handle callback and webhook events arriving in either order.

---

# 9. Payment State Management

Payment statuses:

| Status | Description |
|---|---|
| PENDING | Payment not completed |
| AUTHORIZED | Payment authorized |
| CAPTURED | Payment successfully captured |
| FAILED | Payment failed |
| CANCELLED | Payment cancelled |
| REFUND_PENDING | Refund initiated |
| PARTIALLY_REFUNDED | Partial refund completed |
| REFUNDED | Full refund completed |

A payment state transition must be validated before updating the database.

Duplicate or out-of-order events must not cause invalid state changes.

---

# 10. Order State Management

Parent order statuses:

| Status | Description |
|---|---|
| PENDING_PAYMENT | Awaiting payment |
| CONFIRMED | Payment confirmed |
| PROCESSING | Fulfillment started |
| PARTIALLY_SHIPPED | Some suborders shipped |
| SHIPPED | All applicable suborders shipped |
| PARTIALLY_DELIVERED | Some suborders delivered |
| DELIVERED | All applicable suborders delivered |
| CANCELLED | Order cancelled |
| RETURN_REQUESTED | Return requested |
| PARTIALLY_RETURNED | Some items returned |
| RETURNED | All applicable items returned |
| COMPLETED | Order lifecycle completed |

Seller suborders maintain their own fulfillment status.

Parent status must be derived or updated from the state of its suborders and applicable business rules.

---

# 11. Successful Payment Workflow

When a payment is confirmed:

1. Verify payment status.
2. Verify amount and currency.
3. Mark payment as CAPTURED.
4. Mark parent order as CONFIRMED.
5. Mark seller suborders as CONFIRMED.
6. Convert inventory reservations into committed stock deductions.
7. Record inventory movements.
8. Publish order confirmation event.
9. Queue customer notification.
10. Queue seller notification.
11. Clear purchased items from the customer's cart.

All critical database updates must be coordinated using appropriate MongoDB transactions.

External notification delivery must happen asynchronously.

A transactional outbox should be used to avoid losing important events when a database transaction commits but message publication fails.

---

# 12. Payment Failure Workflow

If payment fails:

1. Record the failed payment attempt.
2. Keep the order pending only if retry policy allows it.
3. Allow another payment attempt while the reservation remains valid.
4. If the reservation expires, release reserved stock.
5. Mark the order as expired or cancelled according to policy.
6. Notify the customer.

Failed payment attempts must not reduce committed inventory.

Payment retries must use safe idempotency controls and must not create duplicate successful orders.

---

# 13. Seller Fulfillment Workflow

After payment confirmation:

1. Seller receives an order notification.
2. Seller views their suborder.
3. Seller accepts or processes the order.
4. Seller prepares the products.
5. Seller creates or receives shipment details.
6. Shipment tracking is recorded.
7. Seller marks the suborder as shipped when appropriate.

Sellers must not access or modify another seller's suborders.

---

# 14. Shipping and Delivery Workflow

Each seller suborder may have an independent shipment.

Shipment statuses:

```text
PENDING
   |
   v
READY_TO_SHIP
   |
   v
SHIPPED
   |
   v
IN_TRANSIT
   |
   v
OUT_FOR_DELIVERY
   |
   v
DELIVERED
```

Other possible statuses:

- FAILED_DELIVERY
- RTO_INITIATED
- RTO_DELIVERED
- CANCELLED

Shipping provider updates must be authenticated and processed idempotently.

Tracking events must be preserved for order history.

---

# 15. Order Cancellation Workflow

Cancellation eligibility depends on order and shipment status.

Example:

A customer requests cancellation before shipment.

Workflow:

1. Customer submits cancellation request.
2. Backend verifies ownership.
3. Backend checks cancellation policy.
4. Backend validates suborder/item status.
5. Cancellation is approved or rejected.
6. Inventory and payment adjustments are processed as appropriate.
7. Customer receives an update.

After shipment, cancellation may no longer be available. The return workflow may apply instead.

Partial cancellation must be supported where business rules allow it.

---

# 16. Return Workflow

A customer may request a return for eligible delivered items.

Workflow:

```text
Delivered
    |
    v
Return Request
    |
    v
Eligibility Validation
    |
    v
Admin/Seller Review
    |
    v
Return Approved
    |
    v
Reverse Pickup / Return Shipment
    |
    v
Product Inspection
    |
    v
Refund Decision
    |
    v
Refund Processing
```

Return statuses:

- REQUESTED
- APPROVED
- REJECTED
- PICKUP_SCHEDULED
- IN_TRANSIT
- RECEIVED
- INSPECTED
- COMPLETED
- CANCELLED

Returned stock must not automatically become sellable. It must be inspected and its inventory disposition recorded.

---

# 17. Refund Workflow

Refunds may be initiated due to:

- Order cancellation.
- Approved product return.
- Failed fulfillment.
- Duplicate payment.
- Other approved business cases.

## Refund Steps

1. Verify refund eligibility.
2. Calculate the refundable amount.
3. Create refund record.
4. Request refund from the payment gateway.
5. Store gateway refund reference.
6. Wait for authoritative refund confirmation.
7. Update refund status.
8. Update payment refund totals.
9. Update relevant order/suborder financial status.
10. Notify the customer.

Refund statuses:

| Status | Description |
|---|---|
| PENDING | Refund requested |
| PROCESSING | Gateway processing |
| SUCCEEDED | Refund completed |
| FAILED | Refund failed |
| CANCELLED | Refund cancelled |

Partial refunds must be supported.

The sum of completed refunds must never exceed the eligible captured amount.

---

# 18. Idempotency and Duplicate Prevention

Idempotency is essential for payment and checkout reliability.

Critical operations:

- Checkout confirmation.
- Payment creation.
- Payment verification.
- Webhook processing.
- Order cancellation.
- Refund creation.

Each designated operation must use an idempotency strategy.

Example:

```http
Idempotency-Key: unique-client-generated-key
```

Rules:

1. Store idempotency keys with operation context.
2. Scope keys to the authenticated user and operation.
3. Store the request fingerprint.
4. Return the previous result for a valid retry.
5. Reject reuse with a different request payload.
6. Prevent concurrent duplicate processing.

Webhook event IDs must also be stored to prevent duplicate event processing.

---

# 19. Failure Recovery and Compensation

External services cannot participate in MongoDB transactions.

NovaCart must use reliable state transitions and compensation workflows.

Examples:

| Failure | Recovery |
|---|---|
| Inventory reservation fails | Abort checkout |
| Order creation fails | Roll back reservation |
| Payment gateway unavailable | Keep order pending or retry safely |
| Payment fails | Preserve retry window or release reservation |
| Payment succeeds but callback is lost | Reconcile through webhook |
| Webhook processing fails | Retry processing safely |
| Notification fails | Retry through background worker |
| Shipment provider fails | Retry or escalate |

A periodic reconciliation job should compare local payment/order states with gateway records for unresolved transactions.

---

# 20. Background Jobs

BullMQ with Redis will handle asynchronous workflows.

Planned jobs:

- Inventory reservation expiration.
- Payment reconciliation.
- Webhook retry processing.
- Order confirmation notifications.
- Seller order notifications.
- Shipment status synchronization.
- Refund status reconciliation.
- Return reminders.
- Invoice generation.

Jobs must be idempotent and retry-safe.

Failed jobs must be observable and recoverable.

---

# 21. Database Transaction Strategy

MongoDB transactions should be used for critical related database updates when supported by the selected deployment topology.

Examples:

- Reserve multiple inventory items.
- Create parent order and seller suborders.
- Confirm payment and commit inventory.
- Process cancellation and inventory adjustments.
- Update refund records and related financial states.

Transactions must be kept short.

Never keep a database transaction open while waiting for an external payment gateway or shipping provider.

External calls must happen outside database transactions, followed by validated state updates.

---

# 22. Financial Data Integrity

All monetary amounts must be stored as integer minor units.

For INR:

```text
₹100.50 = 10050 paise
```

Financial records must preserve:

- Original order amount.
- Discount amount.
- Tax amount.
- Shipping amount.
- Captured amount.
- Refunded amount.
- Gateway transaction reference.
- Currency.
- Transaction timestamps.

Payment and refund records must be auditable.

Seller settlements and platform commissions will be managed through a separate financial settlement workflow.

---

# 23. Monitoring and Alerts

Monitor the following:

- Payment success rate.
- Payment failure rate.
- Pending orders beyond expiry.
- Inventory reservation expiration.
- Inventory inconsistency.
- Webhook processing failures.
- Duplicate payment attempts.
- Refund processing failures.
- Seller fulfillment delays.
- Reconciliation mismatches.

Critical payment discrepancies must trigger operational alerts.

---

# 24. Acceptance Criteria

The payment and order workflow is ready for implementation when:

1. Checkout validates server-side prices.
2. Inventory reservations prevent overselling.
3. Parent orders and seller suborders are supported.
4. Payment gateway integration is configured securely.
5. Payment signatures are verified.
6. Webhook signatures are verified.
7. Duplicate webhook events are handled safely.
8. Payment retries do not create duplicate successful orders.
9. Paid orders commit reserved inventory.
10. Expired reservations release stock safely.
11. Seller fulfillment is isolated.
12. Shipping events are recorded.
13. Cancellation rules are enforced.
14. Returns and refunds are auditable.
15. Reconciliation and recovery jobs are implemented.
16. Critical transaction tests pass.

---

# 25. Final Statement

This document defines the complete payment and order processing architecture for NovaCart.

All checkout, inventory reservation, order creation, payment verification, seller fulfillment, shipping, cancellation, return and refund workflows must follow this specification.

**Document:** 10-PAYMENT-AND-ORDER-WORKFLOW.md  
**Version:** 1.0.0  
**Status:** Initial Workflow Specification  
**Project:** NovaCart