# NovaCart – Database Design & Data Modeling

**Project:** NovaCart  
**Document:** Database Design  
**Version:** 1.0.0  
**Database:** MongoDB  
**ODM:** Mongoose  
**Backend Language:** JavaScript  
**Architecture:** Modular Monolith  
**Status:** Initial Database Specification

---

# 1. Introduction

## 1.1 Purpose

This document defines the database architecture and data modeling strategy for NovaCart.

It describes:

- Database collections.
- Document structures.
- Field definitions.
- Data types.
- Relationships.
- Embedded documents.
- Referenced documents.
- Indexing strategy.
- Data validation.
- Data integrity.
- Database performance considerations.

## 1.2 Database Technology

Primary database: MongoDB

ODM: Mongoose

MongoDB will be responsible for storing all persistent application data.

## 1.3 Database Design Principles

1. Follow domain-based data ownership.
2. Use references for independently managed entities.
3. Use embedded documents for tightly coupled data.
4. Avoid unnecessary document duplication.
5. Maintain historical snapshots for transactions.
6. Use indexes for frequently executed queries.
7. Prevent duplicate business identifiers.
8. Maintain data consistency.
9. Use transactions for critical multi-document operations.
10. Design schemas around actual application access patterns.

---

# 2. Database Collection Overview

NovaCart will initially contain the following collections.

## 2.1 User Management

| Collection | Purpose |
|---|---|
| users | Customer, seller and admin account identities |
| sessions | Refresh-token sessions |
| addresses | Saved delivery addresses |
| sellerProfiles | Seller business information |
| sellerApplications | Seller onboarding applications |

## 2.2 Product Management

| Collection | Purpose |
|---|---|
| categories | Product category hierarchy |
| brands | Brand information |
| products | Product information |
| productVariants | Individual sellable variants |
| productMedia | Product images and media |

## 2.3 Shopping Management

| Collection | Purpose |
|---|---|
| carts | Customer shopping carts |
| wishlists | Saved products |
| coupons | Discount campaigns |

## 2.4 Inventory Management

| Collection | Purpose |
|---|---|
| inventories | Available and reserved stock |
| inventoryReservations | Temporary stock reservations |
| inventoryMovements | Stock movement history |

## 2.5 Order Management

| Collection | Purpose |
|---|---|
| orders | Customer orders |
| payments | Payment transactions |
| refunds | Refund transactions |
| shipments | Shipment and tracking information |
| returns | Return and replacement requests |

## 2.6 Customer Engagement

| Collection | Purpose |
|---|---|
| reviews | Product ratings and feedback |
| notifications | User notifications |
| supportTickets | Customer support requests |

## 2.7 Platform Management

| Collection | Purpose |
|---|---|
| auditLogs | Important administrative activities |
| outboxEvents | Reliable event publishing |
| idempotencyKeys | Duplicate request prevention |

---

# 3. Common Database Standards

## 3.1 Primary Identifier

All primary documents will use MongoDB ObjectId.

Example:

`_id: ObjectId`

## 3.2 Common Timestamps

Most collections should contain:

- createdAt
- updatedAt

Mongoose timestamps will be enabled wherever appropriate.

## 3.3 Data Types

| Type | Usage |
|---|---|
| ObjectId | Document references |
| String | Names, descriptions, identifiers |
| Number | Quantity, ratings, prices in minor units |
| Boolean | Status flags |
| Date | Timestamps and expiry dates |
| Array | Multiple values |
| Object | Embedded documents |
| Mixed | Only when flexible data is genuinely required |

## 3.4 Monetary Values

All monetary calculations will use integer minor units wherever practical.

Example:

₹1,499.99 = 149999 paise.

Do not use floating-point arithmetic for financial calculations.

Every monetary value must have an associated currency code, such as INR.

---

# 4. User Collection

**Collection:** users

Purpose: Store account identities and authentication-related information.

## Schema

| Field | Type | Required |
|---|---|---|
| _id | ObjectId | Yes |
| name | String | Yes |
| email | String | Yes |
| phone | String | No |
| passwordHash | String | Yes |
| role | String | Yes |
| accountStatus | String | Yes |
| emailVerified | Boolean | Yes |
| phoneVerified | Boolean | Yes |
| lastLoginAt | Date | No |
| createdAt | Date | Yes |
| updatedAt | Date | Yes |

## Role Values

- CUSTOMER
- SELLER
- ADMIN
- SUPPORT

## Account Status

- ACTIVE
- INACTIVE
- SUSPENDED
- BLOCKED

## Indexes

- Unique email.
- Unique phone using a partial index when phone is optional.
- Role and accountStatus.

Email addresses must be normalized before persistence.

Password hashes must never be exposed in API responses.

---

# 5. Session Collection

**Collection:** sessions

Purpose: Maintain refresh-token sessions and device information.

| Field | Type | Required |
|---|---|---|
| _id | ObjectId | Yes |
| userId | ObjectId | Yes |
| tokenHash | String | Yes |
| deviceInfo | String | No |
| ipAddress | String | No |
| expiresAt | Date | Yes |
| revokedAt | Date | No |
| createdAt | Date | Yes |
| updatedAt | Date | Yes |

## Indexes

- userId.
- Unique tokenHash.
- TTL index on expiresAt.

Expired sessions must also be checked during authentication because TTL deletion is asynchronous.

---

# 6. Address Collection

**Collection:** addresses

Purpose: Store customer delivery addresses.

| Field | Type | Required |
|---|---|---|
| _id | ObjectId | Yes |
| userId | ObjectId | Yes |
| fullName | String | Yes |
| phone | String | Yes |
| addressLine1 | String | Yes |
| addressLine2 | String | No |
| landmark | String | No |
| city | String | Yes |
| state | String | Yes |
| postalCode | String | Yes |
| country | String | Yes |
| addressType | String | Yes |
| isDefault | Boolean | Yes |
| createdAt | Date | Yes |
| updatedAt | Date | Yes |

Address types:

- HOME
- WORK
- OTHER

Indexes:

- userId.
- Compound index on userId and isDefault.

A customer must only access their own addresses.

---

# 7. Seller Profile Collection

**Collection:** sellerProfiles

Purpose: Maintain seller business information.

| Field | Type | Required |
|---|---|---|
| _id | ObjectId | Yes |
| userId | ObjectId | Yes |
| businessName | String | Yes |
| businessType | String | Yes |
| businessEmail | String | Yes |
| businessPhone | String | Yes |
| gstNumber | String | No |
| businessAddress | Object | Yes |
| bankAccountReference | String | No |
| verificationStatus | String | Yes |
| commissionRate | Number | Yes |
| createdAt | Date | Yes |
| updatedAt | Date | Yes |

Verification statuses:

- PENDING
- APPROVED
- REJECTED
- SUSPENDED

Sensitive banking information should be handled through a secure payment/payout provider rather than storing raw financial credentials unnecessarily.

Indexes:

- Unique userId.
- verificationStatus.

---

# 8. Seller Applications Collection

**Collection:** sellerApplications

Purpose: Handle seller onboarding and approval.

Fields:

- userId
- businessName
- businessType
- contactDetails
- submittedDocuments
- applicationStatus
- reviewedBy
- reviewNotes
- submittedAt
- reviewedAt
- createdAt
- updatedAt

Application statuses:

- PENDING
- UNDER_REVIEW
- APPROVED
- REJECTED

Indexes:

- userId.
- applicationStatus.

---

# 9. Category Collection

**Collection:** categories

Purpose: Maintain hierarchical product categories.

Fields:

- _id
- name
- slug
- description
- parentCategoryId
- image
- displayOrder
- isActive
- createdAt
- updatedAt

Example hierarchy:

Electronics
- Mobiles
- Laptops
- Tablets
- Accessories

Fashion
- Men's Fashion
- Women's Fashion
- Footwear

Indexes:

- Unique slug.
- parentCategoryId.
- isActive and displayOrder.

Category relationships will use references.

---

# 10. Brand Collection

**Collection:** brands

Purpose: Maintain product brand information.

Fields:

- _id
- name
- slug
- description
- logo
- isActive
- createdAt
- updatedAt

Indexes:

- Unique slug.
- isActive.

---

# 11. Product Collection

**Collection:** products

Purpose: Store core product information.

| Field | Type | Required |
|---|---|---|
| _id | ObjectId | Yes |
| sellerId | ObjectId | Yes |
| categoryId | ObjectId | Yes |
| brandId | ObjectId | No |
| name | String | Yes |
| slug | String | Yes |
| description | String | Yes |
| highlights | Array | No |
| specifications | Object | No |
| tags | Array | No |
| status | String | Yes |
| averageRating | Number | Yes |
| totalReviews | Number | Yes |
| createdAt | Date | Yes |
| updatedAt | Date | Yes |

Product statuses:

- DRAFT
- PENDING_APPROVAL
- ACTIVE
- REJECTED
- ARCHIVED

Indexes:

- Unique slug.
- sellerId.
- categoryId and status.
- brandId.
- Text/search indexes based on search requirements.

Products must be approved according to platform moderation rules before being publicly available.

---

# 12. Product Variant Collection

**Collection:** productVariants

Purpose: Represent individual purchasable variants.

Example:

Product: Nike Running Shoes

Variants:

- Size 7 / Black
- Size 8 / Black
- Size 9 / Black
- Size 8 / White

Fields:

- _id
- productId
- sellerId
- sku
- attributes
- sellingPrice
- mrp
- currency
- weight
- dimensions
- isActive
- createdAt
- updatedAt

Indexes:

- Unique SKU.
- productId.
- sellerId.

Every purchasable variant must have a unique SKU.

Price values will use integer minor units.

---

# 13. Product Media Collection

**Collection:** productMedia

Purpose: Store references to product images and media assets.

Fields:

- _id
- productId
- variantId
- mediaUrl
- publicId
- mediaType
- altText
- displayOrder
- isPrimary
- createdAt
- updatedAt

Indexes:

- productId.
- variantId.
- productId and displayOrder.

Actual image files will be stored in cloud object storage or a media CDN.

MongoDB will store metadata and storage references.

---

# 14. Cart Collection

**Collection:** carts

Purpose: Maintain customer shopping carts.

Fields:

- _id
- userId
- items
- couponId
- createdAt
- updatedAt

Embedded cart item structure:

- productId
- variantId
- sellerId
- quantity
- addedAt

Indexes:

- Unique userId.

Cart prices will be recalculated using current backend product pricing during checkout.

A cart is not an inventory reservation.

---

# 15. Wishlist Collection

**Collection:** wishlists

Purpose: Maintain saved products for customers.

Fields:

- _id
- userId
- items
- createdAt
- updatedAt

Wishlist item:

- productId
- addedAt

Indexes:

- Unique userId.

---

# 16. Coupon Collection

**Collection:** coupons

Purpose: Manage promotional discounts.

Fields:

- _id
- code
- description
- discountType
- discountValue
- maximumDiscount
- minimumOrderAmount
- usageLimit
- perUserLimit
- usedCount
- applicableCategories
- applicableProducts
- applicableSellers
- startDate
- expiryDate
- isActive
- createdAt
- updatedAt

Discount types:

- PERCENTAGE
- FIXED_AMOUNT

Indexes:

- Unique normalized code.
- isActive and expiryDate.

Coupon usage must be tracked separately through order or coupon-redemption records to enforce per-user limits reliably.

---

# 17. Inventory Collection

**Collection:** inventories

Purpose: Maintain stock information for each sellable variant.

Fields:

- _id
- variantId
- sellerId
- totalStock
- reservedStock
- availableStock
- lowStockThreshold
- updatedAt

Formula:

availableStock = totalStock - reservedStock

Indexes:

- Unique variantId.
- sellerId.

Inventory updates must use atomic database operations.

The availableStock value must remain consistent with the inventory calculation.

---

# 18. Inventory Reservations Collection

**Collection:** inventoryReservations

Purpose: Temporarily reserve stock during checkout.

Fields:

- _id
- orderId
- userId
- items
- status
- expiresAt
- confirmedAt
- releasedAt
- createdAt
- updatedAt

Embedded reservation item:

- variantId
- sellerId
- quantity

Statuses:

- ACTIVE
- CONFIRMED
- RELEASED
- EXPIRED

Indexes:

- orderId.
- status and expiresAt.
- userId.

Reservation expiry must be handled by a background worker with safe, idempotent release operations.

---

# 19. Inventory Movements Collection

**Collection:** inventoryMovements

Purpose: Maintain an audit trail of inventory changes.

Fields:

- _id
- variantId
- sellerId
- movementType
- quantity
- referenceType
- referenceId
- reason
- performedBy
- createdAt

Movement types:

- STOCK_IN
- STOCK_OUT
- RESERVED
- RELEASED
- RETURNED
- ADJUSTMENT

Indexes:

- variantId and createdAt.
- referenceType and referenceId.
- sellerId and createdAt.

Movement records should be immutable after creation.

---

# 20. Order Collection

**Collection:** orders

Purpose: Store customer order information.

Fields:

- _id
- orderNumber
- userId
- items
- shippingAddressSnapshot
- billingAddressSnapshot
- pricing
- paymentStatus
- orderStatus
- shipmentStatus
- idempotencyKey
- placedAt
- createdAt
- updatedAt

Order item snapshot:

- productId
- variantId
- sellerId
- productName
- sku
- productImage
- selectedAttributes
- quantity
- unitPrice
- discountAmount
- taxAmount
- totalAmount

Pricing object:

- subtotal
- itemDiscount
- couponDiscount
- shippingFee
- taxAmount
- grandTotal
- currency

Order statuses:

- PENDING_PAYMENT
- CONFIRMED
- PROCESSING
- SHIPPED
- DELIVERED
- CANCELLED
- RETURN_REQUESTED
- RETURNED
- REFUNDED

Indexes:

- Unique orderNumber.
- userId and createdAt.
- orderStatus and createdAt.
- sellerId through order item access patterns.
- paymentStatus.

Order items and address details must be stored as historical snapshots so that future product or address changes do not modify previous orders.

For multi-seller orders, seller-specific fulfillment records must be maintained separately or through a clearly defined seller-order model.

---

# 21. Payment Collection

**Collection:** payments

Purpose: Maintain payment transaction records.

Fields:

- _id
- orderId
- userId
- gateway
- gatewayOrderId
- gatewayPaymentId
- amount
- currency
- paymentMethod
- paymentStatus
- idempotencyKey
- failureReason
- paidAt
- createdAt
- updatedAt

Payment statuses:

- CREATED
- PENDING
- AUTHORIZED
- CAPTURED
- FAILED
- CANCELLED
- REFUNDED
- PARTIALLY_REFUNDED

Indexes:

- orderId.
- userId and createdAt.
- gatewayPaymentId.
- gatewayOrderId.
- idempotencyKey.

Gateway identifiers must have appropriate uniqueness constraints where applicable.

Webhook event identifiers must also be stored and deduplicated.

---

# 22. Refund Collection

**Collection:** refunds

Purpose: Maintain refund processing information.

Fields:

- _id
- paymentId
- orderId
- userId
- refundAmount
- currency
- gatewayRefundId
- refundReason
- refundStatus
- initiatedBy
- processedAt
- createdAt
- updatedAt

Statuses:

- REQUESTED
- PROCESSING
- COMPLETED
- FAILED

Indexes:

- paymentId.
- orderId.
- gatewayRefundId.
- refundStatus.

Refund processing must be idempotent and must prevent refunding more than the eligible amount.

---

# 23. Shipment Collection

**Collection:** shipments

Purpose: Manage shipping and delivery.

Fields:

- _id
- orderId
- sellerId
- shippingProvider
- trackingNumber
- trackingUrl
- shipmentStatus
- shippedAt
- estimatedDeliveryAt
- deliveredAt
- trackingEvents
- createdAt
- updatedAt

Shipment statuses:

- CREATED
- PICKED_UP
- IN_TRANSIT
- OUT_FOR_DELIVERY
- DELIVERED
- FAILED
- RETURN_TO_ORIGIN

Tracking events may be embedded because they are tightly associated with an individual shipment.

Indexes:

- orderId.
- sellerId and shipmentStatus.
- trackingNumber.

---

# 24. Return Collection

**Collection:** returns

Purpose: Handle return and replacement requests.

Fields:

- _id
- orderId
- userId
- items
- returnReason
- description
- evidenceImages
- returnType
- returnStatus
- approvedBy
- resolution
- createdAt
- updatedAt

Return types:

- REFUND
- REPLACEMENT

Return statuses:

- REQUESTED
- APPROVED
- REJECTED
- PICKUP_SCHEDULED
- PICKED_UP
- RECEIVED
- COMPLETED
- CANCELLED

Indexes:

- orderId.
- userId and createdAt.
- returnStatus.

Return eligibility must be validated against product and order policies.

---

# 25. Review Collection

**Collection:** reviews

Purpose: Store customer product feedback.

Fields:

- _id
- userId
- productId
- orderId
- rating
- title
- comment
- images
- isVerifiedPurchase
- moderationStatus
- createdAt
- updatedAt

Indexes:

- productId and createdAt.
- userId and createdAt.
- Unique userId + productId + orderId where one review per purchased product per order is required.

Only eligible customers should be allowed to submit verified-purchase reviews.

---

# 26. Notification Collection

**Collection:** notifications

Purpose: Maintain user notifications.

Fields:

- _id
- userId
- type
- title
- message
- data
- isRead
- readAt
- createdAt

Notification types:

- ORDER
- PAYMENT
- SHIPPING
- REFUND
- PROMOTION
- ACCOUNT
- SYSTEM

Indexes:

- userId and createdAt.
- userId and isRead.

---

# 27. Support Ticket Collection

**Collection:** supportTickets

Purpose: Manage customer support requests.

Fields:

- _id
- ticketNumber
- userId
- orderId
- subject
- description
- category
- priority
- status
- assignedTo
- messages
- createdAt
- updatedAt

Statuses:

- OPEN
- IN_PROGRESS
- WAITING_FOR_CUSTOMER
- RESOLVED
- CLOSED

Messages can be embedded initially, with a separate collection considered if message volume grows substantially.

Indexes:

- Unique ticketNumber.
- userId and createdAt.
- status and priority.
- assignedTo.

---

# 28. Audit Log Collection

**Collection:** auditLogs

Purpose: Record important administrative and business actions.

Fields:

- _id
- actorId
- actorRole
- action
- resourceType
- resourceId
- metadata
- ipAddress
- correlationId
- createdAt

Examples:

- SELLER_APPROVED
- PRODUCT_REJECTED
- INVENTORY_ADJUSTED
- ORDER_CANCELLED
- REFUND_APPROVED
- ADMIN_ROLE_UPDATED

Audit logs must be append-only and access-controlled.

Avoid storing passwords, tokens, or other sensitive credentials.

Indexes:

- actorId and createdAt.
- resourceType and resourceId.
- action and createdAt.

---

# 29. Outbox Events Collection

**Collection:** outboxEvents

Purpose: Reliably publish important domain events.

Fields:

- _id
- eventType
- aggregateType
- aggregateId
- payload
- status
- attempts
- nextAttemptAt
- processedAt
- createdAt

Statuses:

- PENDING
- PROCESSING
- PUBLISHED
- FAILED

Indexes:

- status and nextAttemptAt.
- aggregateType and aggregateId.

Outbox records should be created in the same database transaction as the associated critical business state change.

---

# 30. Idempotency Keys Collection

**Collection:** idempotencyKeys

Purpose: Prevent duplicate execution of important API operations.

Fields:

- _id
- key
- userId
- operation
- requestHash
- responseStatus
- responseBody
- status
- expiresAt
- createdAt
- updatedAt

Indexes:

- Unique key + operation + userId.
- TTL index on expiresAt.

The system must reject reuse of an idempotency key with a different request payload.

---

# 31. Database Relationship Overview

```mermaid
erDiagram
    USERS ||--o{ ADDRESSES : owns
    USERS ||--o{ SESSIONS : maintains
    USERS ||--o| SELLER_PROFILES : has
    USERS ||--o{ ORDERS : places
    USERS ||--|| CARTS : maintains
    USERS ||--|| WISHLISTS : maintains

    CATEGORIES ||--o{ PRODUCTS : contains
    BRANDS ||--o{ PRODUCTS : identifies
    SELLER_PROFILES ||--o{ PRODUCTS : lists

    PRODUCTS ||--o{ PRODUCT_VARIANTS : has
    PRODUCTS ||--o{ PRODUCT_MEDIA : contains
    PRODUCT_VARIANTS ||--|| INVENTORIES : tracks

    USERS ||--o{ INVENTORY_RESERVATIONS : creates

    ORDERS ||--o{ PAYMENTS : has
    ORDERS ||--o{ SHIPMENTS : contains
    ORDERS ||--o{ RETURNS : receives
    PAYMENTS ||--o{ REFUNDS : generates

    USERS ||--o{ REVIEWS : writes
    PRODUCTS ||--o{ REVIEWS : receives

    USERS ||--o{ NOTIFICATIONS : receives
    USERS ||--o{ SUPPORT_TICKETS : creates
```

---

# 32. Embedding vs Referencing Strategy

## 32.1 Embedded Documents

Use embedding for:

- Cart items.
- Wishlist items.
- Order item snapshots.
- Shipping address snapshots.
- Billing address snapshots.
- Shipment tracking events.
- Support ticket messages initially.

Reason:

These records are closely associated with their parent document and are commonly accessed together.

## 32.2 Referenced Documents

Use references for:

- Users.
- Sellers.
- Products.
- Categories.
- Brands.
- Variants.
- Inventory.
- Orders.
- Payments.
- Refunds.
- Shipments.
- Reviews.

Reason:

These entities have independent lifecycles and are frequently accessed independently.

---

# 33. Database Indexing Strategy

Indexes must be designed around real application queries.

Important indexing requirements:

1. Unique email.
2. Unique product slug.
3. Unique category slug.
4. Unique brand slug.
5. Unique SKU.
6. Unique order number.
7. Unique payment gateway reference where applicable.
8. User order history indexes.
9. Product category and status indexes.
10. Inventory variant lookup.
11. Notification read-status indexes.
12. Session expiry indexes.
13. Coupon lookup indexes.
14. Shipment tracking indexes.
15. Audit history indexes.

Compound index field order must be chosen based on actual query filters, sorting, and selectivity.

Indexes should be reviewed using MongoDB query execution statistics.

---

# 34. Data Integrity Rules

The following rules must always be enforced:

1. A user email must be unique.
2. A SKU must be unique.
3. An order number must be unique.
4. An inventory record must belong to a valid variant.
5. A cart must belong to an authenticated user.
6. A customer can only access their own orders.
7. A seller can only manage authorized products.
8. A payment must reference a valid order.
9. A refund must reference a valid payment.
10. Inventory must never become negative.
11. Order item prices must remain historically unchanged.
12. Duplicate payment webhook events must not create duplicate financial effects.
13. Reviews must follow purchase eligibility rules.
14. Coupon limits must be enforced atomically.
15. Critical status transitions must be validated.

---

# 35. Database Security

- Restrict database network access.
- Use authenticated database connections.
- Apply least-privilege database permissions.
- Use encrypted connections.
- Never expose MongoDB credentials.
- Validate all incoming data.
- Avoid unsafe dynamic queries.
- Protect sensitive user information.
- Maintain backup encryption.
- Apply retention policies.
- Audit privileged operations.

---

# 36. Database Backup Strategy

Initial requirements:

- Automated database backups.
- Point-in-time recovery where supported.
- Encrypted backup storage.
- Defined backup retention.
- Regular restoration testing.
- Restricted backup permissions.

Backup configuration must align with the RPO and RTO defined in the NFR document.

---

# 37. Database Migration Strategy

All schema changes must follow a controlled process.

Requirements:

- Maintain migration scripts.
- Document schema changes.
- Avoid destructive migrations without a recovery plan.
- Support backward-compatible changes where practical.
- Test migrations before production execution.
- Maintain rollback or forward-recovery procedures.

Mongoose schema definitions and database migrations must be treated as separate responsibilities.

---

# 38. Database Acceptance Criteria

Database design will be considered ready for implementation when:

1. All primary collections are defined.
2. Relationships are documented.
3. Embedded and referenced data are identified.
4. Required fields are defined.
5. Indexes are planned.
6. Unique constraints are identified.
7. Critical business rules are documented.
8. Financial data handling is defined.
9. Inventory consistency rules are defined.
10. Backup and recovery requirements are documented.
11. Security requirements are established.
12. Database migrations are planned.

---

# 39. Final Statement

This document establishes the initial MongoDB database design for NovaCart.

The actual Mongoose schemas will be implemented after the database architecture and relationships have been reviewed.

All critical operations must maintain data integrity, consistency, and security.

**Document:** 07-DATABASE-DESIGN.md  
**Version:** 1.0.0  
**Status:** Initial Database Specification  
**Project:** NovaCart