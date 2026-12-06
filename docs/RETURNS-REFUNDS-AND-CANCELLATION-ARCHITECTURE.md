# NovaCart – Returns, Refunds & Cancellation Architecture

**Project:** NovaCart  
**Document:** Returns, Refunds & Cancellation Architecture  
**Version:** 1.0.0  
**Architecture:** Modular Monolith  
**Backend:** Node.js + Express.js  
**Database:** MongoDB  
**Queue:** BullMQ + Redis  
**Payment Gateway:** Razorpay (Planned)  
**Status:** Initial Workflow Specification

---

# 1. Introduction

## 1.1 Purpose

This document defines the architecture for order cancellations, product returns, refund processing, and reverse logistics in NovaCart.

As a multi-vendor marketplace, NovaCart must support independent return and cancellation workflows for products belonging to different sellers.

## 1.2 Objectives

- Allow customers to request eligible order cancellations.
- Allow customers to request product returns.
- Allow sellers to review eligible return requests.
- Allow administrators to intervene in disputes.
- Support full and partial refunds.
- Manage reverse shipping and pickup workflows.
- Track returned product conditions.
- Handle inventory restocking safely.
- Maintain accurate financial ledger entries.
- Prevent duplicate refunds and cancellation operations.
- Maintain a complete audit history.

---

# 2. Core Concepts

These operations are related but have different responsibilities.

| Operation | Meaning |
|---|---|
| Cancellation | Stops an order or an eligible portion before fulfillment is completed |
| Return | Customer sends a delivered product back |
| Refund | Money is returned to the customer |
| Reverse Logistics | Process of collecting and transporting returned products |
| Restocking | Returning an eligible product to sellable inventory |

A cancellation does not always require a physical return.

A return does not automatically mean that a refund has been completed.

Refund completion must be confirmed through the payment provider or the applicable payment settlement process.

---

# 3. Architecture Overview

The Returns module will coordinate with Orders, Payments, Inventory, Shipping, Notifications, and Financial Ledger modules.

```text id="x6j2ke"
Customer
   |
   v
Cancellation / Return Request
   |
   v
Returns Service
   |
   +-------------------+
   |                   |
   v                   v
Order Service     Seller Review
   |                   |
   +---------+---------+
             |
             v
        Admin Review
        (If Required)
             |
             v
       Decision Approved
             |
       +-----+------+
       |            |
       v            v
   Cancellation   Reverse
   Processing     Logistics
       |            |
       v            v
   Inventory     Product
   Adjustment    Inspection
       |            |
       +------+-----+
              |
              v
        Refund Service
              |
              v
        Financial Ledger
              |
              v
        Customer Notification
```

The Returns module coordinates workflows but does not directly own payment, inventory, or shipping records.

---

# 4. Cancellation Policy Architecture

Cancellation eligibility depends on the current order or seller-suborder status and the platform's configured policy.

## 4.1 Cancellation Eligibility

Possible rules:

- An order can be cancelled before shipment.
- A shipped order may require a return workflow instead.
- A delivered order must use the return process where eligible.
- An already cancelled order cannot be cancelled again.
- An order with an ongoing refund must not receive duplicate refund processing.
- Cancellation eligibility must be checked against the latest backend state.

The exact cancellation window and exceptions must be configurable.

## 4.2 Cancellation Request Information

A cancellation request may contain:

- Order ID.
- Seller suborder ID, where applicable.
- Order item IDs.
- Cancellation reason.
- Additional comments.
- Requested quantity.
- Request timestamp.

Customers must not be allowed to submit arbitrary refund amounts.

## 4.3 Cancellation Statuses

| Status | Description |
|---|---|
| REQUESTED | Cancellation request submitted |
| UNDER_REVIEW | Request is being reviewed |
| APPROVED | Cancellation approved |
| REJECTED | Cancellation rejected |
| PROCESSING | Cancellation and financial adjustments are processing |
| COMPLETED | Cancellation workflow completed |
| FAILED | Processing failed and requires recovery |

Status transitions must be validated by the backend.

## 4.4 Cancellation Workflow

```text id="a3zdqp"
Customer Requests Cancellation
             |
             v
    Check Eligibility
             |
       +-----+------+
       |            |
       v            v
    Eligible     Ineligible
       |            |
       v            v
   Review /      Reject Request
   Approval
       |
       v
  Cancel Eligible Items
       |
       v
  Release Inventory
       |
       v
  Calculate Refund
       |
       v
  Initiate Refund
       |
       v
  Confirm Refund Status
       |
       v
  Cancellation Completed
```

Inventory release must be coordinated with the order and reservation state. The system must never release the same reservation twice.

---

# 5. Return Management Architecture

Returns allow customers to request the return of products they have already received.

## 5.1 Return Eligibility

Return eligibility may depend on:

- Product return policy.
- Delivery date.
- Return window.
- Product category.
- Product condition.
- Product-specific restrictions.
- Previous return history.
- Applicable legal requirements.

Return rules must be configurable by product or category where required.

The platform must display the applicable return policy before purchase.

## 5.2 Return Request Information

A return request may contain:

- Customer ID.
- Order ID.
- Seller suborder ID.
- Order item ID.
- Product ID.
- Requested quantity.
- Return reason.
- Customer description.
- Supporting images, where required.
- Request timestamp.

Uploaded images must be validated and securely stored.

## 5.3 Return Reasons

Examples:

- Damaged product.
- Defective product.
- Wrong product received.
- Missing item.
- Product not as described.
- Size or fit issue.
- Changed mind, where policy permits.
- Other.

## 5.4 Return Statuses

| Status | Description |
|---|---|
| REQUESTED | Customer submitted return request |
| UNDER_REVIEW | Request is being reviewed |
| APPROVED | Return approved |
| REJECTED | Return rejected |
| PICKUP_SCHEDULED | Reverse pickup scheduled |
| PICKED_UP | Product collected |
| IN_TRANSIT | Product moving to return destination |
| RECEIVED | Product received by seller or return center |
| INSPECTION_PENDING | Product awaiting inspection |
| INSPECTED | Inspection completed |
| REFUND_PENDING | Refund processing initiated |
| COMPLETED | Return workflow completed |
| CANCELLED | Return request cancelled |
| FAILED | Workflow failed and requires recovery |

A separate inspection result should be stored instead of overloading the return status.

## 5.5 Return Workflow

```text id="b9x7ac"
Customer Requests Return
           |
           v
   Eligibility Validation
           |
           v
       Review Request
           |
      +----+----+
      |         |
      v         v
   Approved   Rejected
      |
      v
 Pickup / Drop-off
      |
      v
 Product Received
      |
      v
 Product Inspection
      |
      v
 Refund Eligibility Check
      |
      v
 Refund Processing
      |
      v
 Refund Confirmation
      |
      v
 Return Completed
```

---

# 6. Seller and Admin Review

## 6.1 Seller Responsibilities

Sellers may:

- View return requests for their own suborders.
- Review customer-provided reasons.
- View supporting evidence.
- Approve or reject requests where permitted.
- Provide rejection reasons.
- Update eligible inspection information.
- Coordinate return handling.

Sellers must not approve requests outside their ownership.

## 6.2 Admin Responsibilities

Administrators may:

- Review disputed return requests.
- Override eligible decisions according to policy.
- Handle escalated cases.
- Review seller behavior.
- Investigate suspicious return activity.
- Resolve operational disputes.

All administrative overrides must include a reason and create an audit record.

## 6.3 Decision Rules

The backend must validate:

- Return eligibility.
- Seller ownership.
- Request status.
- Applicable policy.
- Requested quantity.
- Previously refunded quantity.
- Existing return requests.

The frontend must never be trusted to determine final eligibility.

---

# 7. Partial Return and Refund Support

NovaCart must support partial returns because a single order may contain multiple products and quantities.

Example:

```text id="7xv4bd"
Parent Order: NC-1001

Seller A:
  Product A = ₹1,000
  Product B = ₹500

Seller B:
  Product C = ₹2,000

Customer requests return:
  Product A only

Result:
  Product A -> Return workflow
  Product B -> Unaffected
  Product C -> Unaffected
```

Rules:

- Return requests must reference specific order items.
- Requested quantities cannot exceed eligible quantities.
- Previously returned quantities must be considered.
- Refund calculations must use original order snapshots.
- Shipping and discount adjustments must follow documented policy.
- Multiple return requests must not create duplicate refunds.

---

# 8. Refund Architecture

The Refund module coordinates the refund process using the original payment information.

## 8.1 Refund Types

- Full refund.
- Partial refund.
- Item-level refund.
- Seller-suborder-level refund.
- Cancellation-related refund.
- Return-related refund.
- Authorized manual adjustment.

## 8.2 Refund Statuses

| Status | Description |
|---|---|
| REQUESTED | Refund requested |
| PENDING | Awaiting processing |
| PROCESSING | Refund submitted to provider |
| COMPLETED | Provider confirms refund success |
| FAILED | Refund failed |
| CANCELLED | Refund cancelled where permitted |

## 8.3 Refund Workflow

```text id="3r5m9f"
Refund Eligibility Confirmed
            |
            v
   Calculate Refund Amount
            |
            v
    Validate Original Payment
            |
            v
    Create Refund Record
            |
            v
   Submit Refund to Provider
            |
            v
   Verify Provider Response
            |
       +----+----+
       |         |
       v         v
   Success    Failure
       |         |
       v         v
  Update Ledger  Retry / Review
       |
       v
  Notify Customer
```

## 8.4 Refund Calculation

The refund amount must be based on the original order and payment snapshots.

Example:

```text id="c0h0e8"
Product Price          = ₹1,000
Applied Discount       = ₹100
Eligible Refund Amount = ₹900
```

This is an illustrative calculation. The actual result depends on the platform's discount, tax, shipping, and refund policies.

## 8.5 Refund Safety Rules

- Refund cannot exceed the refundable captured amount.
- Refund must reference the original payment.
- Partial refunds must be supported.
- Duplicate refund requests must be prevented.
- Provider refund references must be stored.
- Provider webhook signatures must be verified.
- Provider responses must be reconciled.
- Refund ledger entries must be generated correctly.
- Refund records must preserve the original transaction relationship.

A frontend success message must never be treated as proof of a completed refund.

---

# 9. Reverse Logistics Architecture

Reverse logistics manages the movement of returned products from customers to sellers or designated return centers.

## 9.1 Reverse Logistics Operations

- Return pickup request.
- Pickup scheduling.
- Pickup confirmation.
- Return shipment creation.
- Tracking updates.
- Return destination confirmation.
- Product receipt.
- Inspection.

## 9.2 Reverse Shipment Information

Suggested fields:

- Return ID.
- Carrier reference.
- Pickup address snapshot.
- Return destination.
- Tracking number.
- Shipment status.
- Pickup timestamp.
- Delivery timestamp.
- Tracking events.

## 9.3 Reverse Shipment Statuses

| Status | Description |
|---|---|
| CREATED | Reverse shipment created |
| PICKUP_SCHEDULED | Pickup scheduled |
| PICKED_UP | Product collected |
| IN_TRANSIT | Product in transit |
| DELIVERED | Product delivered to return destination |
| FAILED | Shipment operation failed |
| CANCELLED | Reverse shipment cancelled |

The shipping module remains responsible for carrier integration and tracking.

---

# 10. Product Inspection and Restocking

A returned product must not automatically become available for sale.

The product must be inspected according to applicable business rules.

## 10.1 Inspection Outcomes

- SELLABLE
- DAMAGED
- DEFECTIVE
- INCOMPLETE
- REQUIRES_REPAIR
- DISPOSED

## 10.2 Restocking Rules

| Inspection Outcome | Inventory Action |
|---|---|
| SELLABLE | May be restocked |
| DAMAGED | Do not restock as new |
| DEFECTIVE | Do not restock as new |
| INCOMPLETE | Hold for review |
| REQUIRES_REPAIR | Hold until resolved |
| DISPOSED | No restocking |

## 10.3 Inventory Safety

- Restocking must be an explicit inventory movement.
- Only authorized operations can increase sellable stock.
- Duplicate return processing must not increase stock twice.
- Inventory movement history must be preserved.
- Returned stock must be distinguished from available stock until inspection is complete.

---

# 11. Database Design

The architecture will use existing order, payment, refund, shipment, inventory, and ledger collections.

Suggested return-related collection:

## 11.1 `returns`

Suggested fields:

- returnReference
- customerId
- orderId
- sellerOrderId
- items
- returnReason
- customerDescription
- evidence
- status
- inspectionStatus
- sellerDecision
- adminDecision
- reverseShipmentId
- refundId
- requestedAt
- resolvedAt
- createdAt
- updatedAt

Each item should reference the original order item and store the requested quantity.

## 11.2 `cancellationRequests`

Suggested fields:

- cancellationReference
- customerId
- orderId
- sellerOrderId
- items
- reason
- status
- refundId
- requestedAt
- resolvedAt
- createdAt
- updatedAt

## 11.3 Existing Related Collections

- `orders`
- `sellerOrders` or equivalent seller suborder representation
- `payments`
- `refunds`
- `shipments`
- `inventories`
- `inventoryReservations`
- `inventoryMovements`
- `ledgerTransactions`
- `ledgerEntries`
- `notifications`
- `auditLogs`

All financial and inventory adjustments must reference the original business operation.

---

# 12. API Design

## 12.1 Customer APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/returns` | Create return request |
| GET | `/api/v1/returns` | Get own return requests |
| GET | `/api/v1/returns/:id` | Get return details |
| POST | `/api/v1/returns/:id/cancel` | Cancel eligible return request |
| POST | `/api/v1/orders/:id/cancellations` | Request order cancellation |

## 12.2 Seller APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/seller/returns` | List seller return requests |
| GET | `/api/v1/seller/returns/:id` | View return details |
| PATCH | `/api/v1/seller/returns/:id/approve` | Approve eligible request |
| PATCH | `/api/v1/seller/returns/:id/reject` | Reject request |
| PATCH | `/api/v1/seller/returns/:id/inspection` | Record inspection |

## 12.3 Admin APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/admin/returns` | View return requests |
| GET | `/api/v1/admin/returns/:id` | View return details |
| PATCH | `/api/v1/admin/returns/:id/resolve` | Resolve escalated request |
| GET | `/api/v1/admin/cancellations` | View cancellation requests |
| GET | `/api/v1/admin/refunds` | View refund records |

## 12.4 Refund APIs

Refund creation and provider processing should generally be internal service operations triggered by approved business workflows.

Any administrative refund action must be protected by strict authorization, validation, idempotency, and audit logging.

---

# 13. Event-Driven Processing

Important events:

- `CancellationRequested`
- `CancellationApproved`
- `CancellationRejected`
- `CancellationCompleted`
- `ReturnRequested`
- `ReturnApproved`
- `ReturnRejected`
- `ReturnPickedUp`
- `ReturnReceived`
- `ReturnInspected`
- `RefundInitiated`
- `RefundCompleted`
- `RefundFailed`
- `InventoryRestocked`

Events should be published through the transactional outbox mechanism.

Consumers must be idempotent.

Event payloads should contain only the information required by consumers.

---

# 14. Background Jobs

BullMQ may handle:

- Return eligibility deadline checks.
- Return pickup reminders.
- Reverse shipment tracking updates.
- Refund status reconciliation.
- Failed refund recovery.
- Return inspection reminders.
- Pending cancellation recovery.
- Inventory restocking recovery.

Jobs must be retryable and safe against duplicate execution.

External provider operations must be reconciled before repeating uncertain requests.

---

# 15. Security and Privacy

- Customers can access only their own return requests.
- Sellers can access only requests related to their seller suborders.
- Admin access must be permission-controlled.
- Validate all requested quantities.
- Prevent refund amount manipulation.
- Secure uploaded return evidence.
- Verify payment provider webhooks.
- Use idempotency for financial operations.
- Audit administrative decisions.
- Avoid exposing customer personal information unnecessarily.
- Protect shipping and pickup addresses.
- Validate all return and cancellation status transitions.

---

# 16. Testing Strategy

Important test scenarios:

## Cancellation Tests

- Eligible cancellation.
- Ineligible cancellation.
- Duplicate cancellation request.
- Partial item cancellation.
- Inventory reservation release.
- Cancellation after shipment.
- Cancellation and refund consistency.

## Return Tests

- Eligible return request.
- Expired return window.
- Invalid return reason.
- Seller ownership validation.
- Admin escalation.
- Partial quantity return.
- Duplicate return request.
- Inspection outcomes.

## Refund Tests

- Full refund.
- Partial refund.
- Duplicate refund prevention.
- Refund amount validation.
- Provider failure.
- Provider webhook verification.
- Refund ledger balancing.
- Refund reconciliation.

## Inventory Tests

- Restock sellable product.
- Do not restock damaged product.
- Duplicate restocking prevention.
- Correct inventory movement creation.
- Concurrent inventory updates.

---

# 17. Acceptance Criteria

- [ ] Cancellation workflow is documented.
- [ ] Return workflow is documented.
- [ ] Return eligibility rules are defined.
- [ ] Seller and admin review responsibilities are defined.
- [ ] Partial returns are supported.
- [ ] Refund lifecycle is documented.
- [ ] Reverse logistics workflow is documented.
- [ ] Product inspection process is documented.
- [ ] Inventory restocking rules are defined.
- [ ] Database design is proposed.
- [ ] Customer, seller, and admin APIs are proposed.
- [ ] Event-driven processing is documented.
- [ ] Background jobs are defined.
- [ ] Security requirements are documented.
- [ ] Testing scenarios are defined.

---

# 18. Final Statement

This document establishes the returns, refunds, and cancellation architecture for NovaCart.

The system must preserve order integrity, seller isolation, financial correctness, and inventory accuracy throughout every cancellation and return workflow.

All refund and inventory operations must be idempotent, auditable, and recoverable.

Final return policies, customer eligibility periods, shipping responsibilities, and refund rules must be configured according to the marketplace's business requirements and applicable consumer protection laws.

**Document:** 21-RETURNS-REFUNDS-AND-CANCELLATION-ARCHITECTURE.md  
**Version:** 1.0.0  
**Status:** Initial Workflow Specification  
**Project:** NovaCart