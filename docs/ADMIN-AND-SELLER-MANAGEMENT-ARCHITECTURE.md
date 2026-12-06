# NovaCart – Admin & Seller Management Architecture

**Project:** NovaCart  
**Document:** Admin & Seller Management Architecture  
**Version:** 1.0.0  
**Architecture:** Modular Monolith  
**Backend:** Node.js + Express.js  
**Database:** MongoDB  
**Frontend:** React + Vite  
**Status:** Initial Architecture Specification

---

# 1. Introduction

## 1.1 Purpose

This document defines how NovaCart will manage sellers, administrators, marketplace operations, seller onboarding, product moderation, and seller-related business activities.

NovaCart is a multi-vendor marketplace. Therefore, the platform must support multiple sellers who can independently manage their products and fulfill their assigned orders.

Administrators will have centralized control over marketplace operations.

## 1.2 Main Objectives

- Manage seller registration and onboarding.
- Verify seller information and submitted documents.
- Approve or reject seller applications.
- Provide a seller dashboard.
- Provide an admin dashboard.
- Manage product approval and moderation.
- Manage seller accounts and permissions.
- Monitor seller orders and performance.
- Manage marketplace commissions.
- Support seller settlements and payout tracking.
- Maintain administrative audit logs.

---

# 2. User Roles and Responsibilities

NovaCart will initially support four primary roles.

| Role | Responsibilities |
|---|---|
| CUSTOMER | Browse products, purchase products, manage orders |
| SELLER | Manage store, products, inventory, and assigned orders |
| ADMIN | Manage marketplace operations and sellers |
| SUPPORT | Handle customer and seller support requests |

## 2.1 Customer

Customers can:

- Browse marketplace products.
- Add products to cart.
- Place orders.
- Track orders.
- Request returns.
- Submit reviews.
- Manage personal information.

## 2.2 Seller

Sellers can:

- Manage their store profile.
- Create and manage products.
- Manage product variants.
- Update inventory.
- View seller-specific orders.
- Process assigned orders.
- View sales reports.
- View commission and payout information.

## 2.3 Admin

Administrators can:

- Manage users.
- Review seller applications.
- Approve or reject sellers.
- Suspend seller accounts.
- Moderate products.
- Manage categories and brands.
- Monitor orders and payments.
- Manage commissions.
- Monitor returns and refunds.
- View marketplace analytics.
- Review audit logs.

## 2.4 Support

Support users can:

- View assigned support tickets.
- Communicate with customers.
- Communicate with sellers.
- Review permitted order information.
- Escalate complex cases.

Support users must not automatically receive full administrative privileges.

---

# 3. Seller Onboarding Workflow

Seller onboarding is the process through which a registered customer applies to become a seller.

## 3.1 Seller Registration

The user must:

1. Create a NovaCart account.
2. Verify their email.
3. Open the seller registration page.
4. Submit the seller application.
5. Provide the required business information.
6. Submit required documents.

## 3.2 Seller Application Information

Suggested application fields:

**Personal Information**
- Full name.
- Email address.
- Phone number.

**Business Information**
- Business name.
- Business type.
- Business address.
- Business registration information, where applicable.

**Store Information**
- Store name.
- Store description.
- Store logo.
- Store contact information.

**Verification Documents**
- Applicable identity documents.
- Applicable business documents.
- Applicable tax registration details.

The exact documents required must be determined according to the seller's business type and applicable legal requirements.

Sensitive documents must be stored securely and must not be publicly accessible.

## 3.3 Seller Application Status

| Status | Description |
|---|---|
| DRAFT | Application not submitted |
| PENDING | Submitted and awaiting review |
| UNDER_REVIEW | Admin is reviewing the application |
| APPROVED | Seller application approved |
| REJECTED | Application rejected |
| SUSPENDED | Seller access suspended |
| WITHDRAWN | Application withdrawn |

## 3.4 Seller Approval Workflow

```text
Customer Account
       |
       v
Seller Application
       |
       v
Application Submitted
       |
       v
Admin Review
       |
       +------------------+
       |                  |
       v                  v
    Approved           Rejected
       |                  |
       v                  v
Seller Profile       Rejection Reason
 Created             Sent to Applicant
       |
       v
Seller Dashboard Access
```

Admin actions must be recorded in audit logs.

---

# 4. Seller Profile Management

Every approved seller must have a seller profile.

Suggested seller profile information:

- Seller user ID.
- Business name.
- Store name.
- Store description.
- Store logo.
- Contact details.
- Business address.
- Verification status.
- Seller account status.
- Commission configuration reference.
- Created timestamp.
- Updated timestamp.

Seller profiles must be linked to the corresponding user account.

A seller must only be able to modify permitted fields belonging to their own profile.

Sensitive verification fields must require appropriate authorization.

---

# 5. Seller Dashboard Architecture

The seller dashboard will provide a centralized workspace for sellers.

## 5.1 Dashboard Overview

The dashboard should display:

- Total products.
- Active products.
- Pending products.
- Total seller orders.
- Pending fulfillment orders.
- Completed orders.
- Total sales.
- Commission deductions.
- Refund adjustments.
- Available payout balance.

Financial values must be calculated from authoritative order, payment, commission, and settlement records.

## 5.2 Product Management

Sellers can:

- Create products.
- Edit their own products.
- Upload product images.
- Manage product variants.
- Update product prices.
- Update inventory.
- Submit products for moderation.
- Archive permitted products.

Sellers cannot directly modify another seller's products.

## 5.3 Order Management

Sellers must only see their own seller-specific suborders.

Available operations may include:

- View new orders.
- Accept or process eligible orders.
- Update fulfillment status.
- Add shipment information.
- Request cancellation where permitted.
- Respond to return requests.

Seller order actions must follow the order lifecycle defined in the Payment and Order Workflow document.

A seller must not be able to change the payment status directly.

## 5.4 Inventory Management

Sellers can:

- View available inventory.
- Update stock quantities.
- View low-stock products.
- Review inventory movement history.

Inventory updates must use backend validation and atomic stock operations.

Sellers must not be allowed to bypass active inventory reservations.

## 5.5 Seller Reports

The dashboard may display:

- Daily sales.
- Weekly sales.
- Monthly sales.
- Product performance.
- Order performance.
- Return rates.
- Commission deductions.
- Settlement history.

Reports must respect seller ownership and data isolation.

---

# 6. Admin Dashboard Architecture

The admin dashboard is the central marketplace management interface.

## 6.1 Dashboard Overview

The admin dashboard should display:

- Total registered users.
- Total active sellers.
- Pending seller applications.
- Total products.
- Pending product approvals.
- Total orders.
- Total sales.
- Payment status overview.
- Refund overview.
- Marketplace commission revenue.
- Operational alerts.

Dashboard values must be derived from trusted backend data.

## 6.2 User Management

Admin can:

- View registered users.
- Search users.
- Filter users by role.
- View user account status.
- Suspend eligible accounts.
- Reactivate accounts.
- Review relevant account activity.

Critical administrative actions must be audited.

## 6.3 Seller Management

Admin can:

- View all sellers.
- Review seller profiles.
- Review applications.
- Approve applications.
- Reject applications with reasons.
- Suspend sellers.
- Reactivate sellers.
- View seller performance.
- Review seller order activity.

Suspending a seller must not silently delete existing orders or financial records.

Existing customer obligations, shipments, returns, and refunds must continue through controlled workflows.

## 6.4 Product Moderation

Products may require approval before becoming publicly visible.

Admin can:

- View pending products.
- Review product information.
- Review images.
- Approve products.
- Reject products with reasons.
- Request corrections.
- Remove prohibited listings.
- Suspend products.

Product moderation must preserve an audit history.

---

# 7. Product Approval Workflow

```text
Seller Creates Product
         |
         v
  Product Submitted
         |
         v
  Pending Moderation
         |
         v
    Admin Review
         |
    +----+-----+
    |          |
    v          v
 Approved   Rejected
    |          |
    v          v
Published   Seller Receives
            Rejection Reason
```

Product status must be validated by the backend.

Only eligible and approved products should appear in public marketplace listings.

---

# 8. Commission Management

NovaCart may earn revenue by charging sellers a commission on eligible sales.

## 8.1 Commission Configuration

Commission rules may support:

- Global default commission.
- Category-specific commission.
- Seller-specific commission.
- Product-specific commission, if required.

The system must define which rule takes priority.

Suggested priority:

1. Product-specific rule.
2. Seller-specific rule.
3. Category-specific rule.
4. Global default rule.

The actual priority policy must be configurable and documented before implementation.

## 8.2 Commission Calculation

Example:

```text
Product Selling Price = ₹1,000
Commission Rate       = 10%

Platform Commission   = ₹100
Seller Gross Share    = ₹900
```

This example excludes taxes, shipping adjustments, refunds, and other applicable deductions.

## 8.3 Commission Rules

- Store monetary amounts in integer minor units (paise).
- Preserve the commission rate and amount applied to each transaction.
- Do not recalculate historical commissions using newly configured rates.
- Record adjustments caused by refunds or cancellations.
- Keep financial records auditable.

Commission configuration changes must be restricted to authorized administrators.

---

# 9. Seller Payout and Settlement Management

Seller payouts represent the transfer of eligible earnings to sellers.

The payout system should maintain:

- Seller earnings.
- Commission deductions.
- Refund adjustments.
- Settlement eligibility.
- Payout requests or scheduled settlements.
- Payout status.
- Transaction references.
- Settlement history.

Suggested payout statuses:

| Status | Description |
|---|---|
| PENDING | Awaiting processing |
| PROCESSING | Settlement is being processed |
| COMPLETED | Settlement completed |
| FAILED | Settlement failed |
| ON_HOLD | Settlement temporarily blocked |
| CANCELLED | Settlement cancelled |

Payouts must not be treated as equivalent to customer payment capture.

A successful customer payment does not automatically mean that seller funds are immediately eligible for payout.

Settlement eligibility must account for order completion, applicable return windows, refunds, disputes, and business rules.

Detailed financial ledger and payout implementation will be specified separately.

---

# 10. Multi-Vendor Order Isolation

NovaCart supports orders containing products from multiple sellers.

Therefore, each seller must operate only on their assigned seller-specific suborders.

Example:

```text
Customer places one order
          |
          v
     Parent Order
          |
     +----+----+
     |         |
     v         v
 Seller A   Seller B
 Suborder   Suborder
     |         |
     v         v
Shipment A  Shipment B
```

Rules:

- One parent order may contain multiple seller suborders.
- Sellers can access only their own suborders.
- Each seller manages their own fulfillment.
- Each seller shipment is tracked independently.
- Parent order status is derived from relevant suborder states.
- Refunds and cancellations must support item-level or seller-suborder-level operations where applicable.

The database and API specifications must explicitly represent this parent-order/suborder relationship.

---

# 11. Role-Based Access Control

All sensitive operations must be protected by backend authorization.

Suggested permission groups:

| Permission | Customer | Seller | Support | Admin |
|---|---|---|---|---|
| View own profile | Yes | Yes | Yes | Yes |
| Manage own products | No | Yes | No | Yes |
| View own orders | Yes | Yes | Limited | Yes |
| Manage seller orders | No | Own only | Limited | Yes |
| Approve sellers | No | No | No | Yes |
| Moderate products | No | No | No | Yes |
| Manage commissions | No | No | No | Yes |
| Manage payouts | No | Limited view | No | Yes |
| View audit logs | No | No | Limited | Yes |

Additional permissions should be introduced only when operational requirements justify them.

Frontend route protection is not a substitute for backend authorization.

---

# 12. Suggested API Design

## 12.1 Seller APIs

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/seller/applications` | Submit seller application |
| GET | `/api/v1/seller/profile` | Get seller profile |
| PATCH | `/api/v1/seller/profile` | Update seller profile |
| GET | `/api/v1/seller/dashboard` | Get seller dashboard |
| GET | `/api/v1/seller/orders` | Get seller suborders |
| GET | `/api/v1/seller/products` | Get seller products |
| GET | `/api/v1/seller/inventory` | Get seller inventory |
| GET | `/api/v1/seller/reports` | Get seller reports |
| GET | `/api/v1/seller/payouts` | Get payout history |

## 12.2 Admin APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/admin/dashboard` | Admin dashboard |
| GET | `/api/v1/admin/users` | List users |
| PATCH | `/api/v1/admin/users/:id/status` | Update user status |
| GET | `/api/v1/admin/sellers` | List sellers |
| GET | `/api/v1/admin/seller-applications` | List applications |
| PATCH | `/api/v1/admin/seller-applications/:id/approve` | Approve application |
| PATCH | `/api/v1/admin/seller-applications/:id/reject` | Reject application |
| PATCH | `/api/v1/admin/sellers/:id/status` | Update seller status |
| GET | `/api/v1/admin/products/pending` | Get pending products |
| PATCH | `/api/v1/admin/products/:id/approve` | Approve product |
| PATCH | `/api/v1/admin/products/:id/reject` | Reject product |
| GET | `/api/v1/admin/commissions` | View commission configuration |
| PATCH | `/api/v1/admin/commissions` | Update commission configuration |
| GET | `/api/v1/admin/payouts` | View payout records |
| GET | `/api/v1/admin/audit-logs` | View audit logs |

All endpoints require authentication, role checks, resource ownership validation, and request validation.

The final API paths must be reconciled with the central API Design document before implementation.

---

# 13. Database Considerations

The following collections support this architecture:

- `users`
- `sellerProfiles`
- `sellerApplications`
- `products`
- `productVariants`
- `inventories`
- `orders`
- `payments`
- `refunds`
- `shipments`
- `notifications`
- `auditLogs`

Additional financial collections may be required:

- `commissionRules`
- `commissionTransactions`
- `sellerLedgerEntries`
- `payouts`

The seller suborder relationship must also be explicitly represented. A dedicated `sellerOrders` collection or an equivalent embedded model should be selected during database design refinement.

Every seller-owned resource must have a reliable seller reference.

---

# 14. Audit Logging

Administrative actions must be recorded.

Examples:

- Seller approved.
- Seller rejected.
- Seller suspended.
- Product approved.
- Product rejected.
- Commission configuration updated.
- Payout placed on hold.
- User account suspended.

Suggested audit fields:

- Actor user ID.
- Actor role.
- Action.
- Target entity type.
- Target entity ID.
- Timestamp.
- Reason.
- Relevant metadata.
- Request correlation ID.

Audit records must not contain passwords, access tokens, refresh tokens, or unnecessary sensitive documents.

Audit logs should be protected from unauthorized modification.

---

# 15. Security Requirements

- Enforce RBAC on the backend.
- Validate seller ownership on every seller resource.
- Protect seller documents from public access.
- Restrict admin operations.
- Validate all status transitions.
- Prevent sellers from modifying commission rules.
- Prevent sellers from changing payment status.
- Protect financial records from unauthorized modification.
- Rate-limit sensitive operations.
- Record important admin actions.
- Validate uploaded documents and images.
- Do not trust frontend-supplied seller IDs or role information.
- Use secure storage for verification documents.

---

# 16. Testing Strategy

Important test scenarios:

## Seller Tests

- Seller application submission.
- Seller application approval.
- Seller application rejection.
- Seller profile update.
- Seller cannot access another seller's products.
- Seller cannot access another seller's orders.
- Seller cannot modify payment status.
- Seller cannot modify commission configuration.
- Seller inventory update validation.

## Admin Tests

- Admin can review seller applications.
- Admin can approve eligible sellers.
- Admin can reject applications with a reason.
- Admin can suspend sellers.
- Admin can moderate products.
- Admin can update commission configuration.
- Admin actions create audit records.
- Unauthorized users cannot access admin APIs.

## Financial Tests

- Commission calculation.
- Historical commission preservation.
- Refund-related commission adjustments.
- Seller settlement eligibility.
- Duplicate payout prevention.
- Failed payout handling.

---

# 17. Acceptance Criteria

- [ ] Seller onboarding workflow is documented.
- [ ] Seller application statuses are defined.
- [ ] Seller profile management is documented.
- [ ] Seller dashboard requirements are defined.
- [ ] Admin dashboard requirements are defined.
- [ ] Product moderation workflow is documented.
- [ ] Commission architecture is documented.
- [ ] Seller payout requirements are documented.
- [ ] Parent order and seller suborder isolation is defined.
- [ ] RBAC requirements are documented.
- [ ] Seller and admin APIs are proposed.
- [ ] Audit logging requirements are documented.
- [ ] Security requirements are documented.
- [ ] Testing scenarios are defined.

---

# 18. Final Statement

This document establishes the initial admin and seller management architecture for NovaCart.

The implementation must preserve seller data isolation, secure administrative access, accurate financial records, and independent seller fulfillment workflows.

Detailed seller ledger, commission accounting, and payout processing will be refined in the dedicated financial architecture documentation.

**Document:** 18-ADMIN-AND-SELLER-MANAGEMENT-ARCHITECTURE.md  
**Version:** 1.0.0  
**Status:** Initial Architecture Specification  
**Project:** NovaCart