# NovaCart – Final Architecture Audit & Implementation Roadmap

**Project:** NovaCart  
**Document:** Final Architecture Audit & Implementation Roadmap  
**Version:** 1.0.0  
**Architecture:** Modular Monolith  
**Stack:** MERN (JavaScript)  
**Database:** MongoDB  
**Status:** Initial Architecture Baseline

---

# 1. Introduction

## 1.1 Purpose

This document establishes the final architecture baseline and implementation roadmap for NovaCart.

It consolidates the requirements, architecture decisions, database design, API design, security, testing, deployment, and business workflows documented in Documents 01–21.

The objective is to ensure that implementation starts with a consistent and technically sound foundation.

## 1.2 Project Objectives

NovaCart will be a multi-vendor e-commerce marketplace where:

- Customers can discover and purchase products.
- Multiple sellers can register and manage their stores.
- Sellers can independently manage products, inventory, and orders.
- Customers can pay for products through an integrated payment gateway.
- Administrators can manage marketplace operations.
- The platform can manage commissions, refunds, and seller settlements.
- Customers and sellers receive relevant notifications.
- The platform provides analytics and reporting.

---

# 2. Final Technology Stack

## 2.1 Frontend

| Technology | Purpose |
|---|---|
| HTML5 | Application structure |
| CSS3 | Styling and responsive design |
| JavaScript ES Modules | Application logic |
| React | UI development |
| Vite | Build tooling |
| React Router | Routing |
| Redux Toolkit | Client-side state management |
| TanStack Query | Server-state management |
| Axios | HTTP requests |
| React Hook Form | Form management |
| Zod | Form validation |
| Framer Motion | UI animations |
| GSAP | Advanced animations |
| Recharts | Analytics charts |
| Lucide React | Icons |
| Vitest | Frontend testing |
| React Testing Library | Component testing |

**Frontend rule:** Use normal CSS. Do not introduce Tailwind CSS or TypeScript.

## 2.2 Backend

| Technology | Purpose |
|---|---|
| Node.js | Runtime |
| Express.js | Backend framework |
| JavaScript ES Modules | Backend code |
| MongoDB | Primary database |
| Mongoose | ODM |
| Zod | Request validation |
| JWT | Access authentication |
| Argon2id / bcrypt | Password hashing |
| Redis | Caching and queue infrastructure |
| BullMQ | Background jobs |
| Winston / Pino | Logging |
| Jest | Backend testing |
| Supertest | API testing |
| Swagger / OpenAPI | API documentation |

## 2.3 External Services

| Service | Planned Purpose |
|---|---|
| Razorpay | Customer payment gateway |
| Cloudinary or AWS S3 | Media storage |
| Email provider | Transactional emails |
| Payout provider | Seller settlements |
| Shipping provider | Shipment and reverse logistics |

External providers must be finalized after reviewing their capabilities, costs, and business eligibility.

---

# 3. Final Architecture Decision

## 3.1 Architecture Pattern

**Modular Monolith**

NovaCart will initially run as one deployable backend application organized into independent business modules.

Each module will have defined responsibilities and controlled communication with other modules.

## 3.2 Architecture Principles

1. Clear module boundaries.
2. Controller-service-repository separation.
3. Reusable shared infrastructure.
4. Centralized error handling.
5. Consistent API responses.
6. Backend-enforced authorization.
7. Transactional database operations where required.
8. Event-driven communication for important asynchronous workflows.
9. Reliable background processing.
10. No unnecessary distributed-system complexity.

## 3.3 High-Level Architecture

```text
                 React Frontend
                       |
                       v
                  API Layer
                       |
                       v
                Express Backend
                       |
       +---------------+---------------+
       |               |               |
       v               v               v
    Customer         Seller           Admin
    Modules          Modules          Modules
       |               |               |
       +---------------+---------------+
                       |
                       v
                Business Modules
                       |
       +---------------+---------------+
       |               |               |
       v               v               v
    MongoDB          Redis         External Services
                                      |
                             +--------+--------+
                             |        |        |
                             v        v        v
                          Payment   Email    Shipping
                          Gateway  Provider  Provider
```

---

# 4. Final Backend Module Inventory

The following modules form the initial backend scope.

| Module | Responsibility |
|---|---|
| Auth | Registration, login, sessions |
| Users | User profiles and addresses |
| Sellers | Seller onboarding and profiles |
| Admin | Marketplace administration |
| Categories | Product categories |
| Brands | Brand management |
| Products | Product catalog |
| Variants | Product variations and SKUs |
| Media | Image and file management |
| Search | Product search and discovery |
| Cart | Shopping cart |
| Wishlist | Saved products |
| Inventory | Stock management |
| Coupons | Discounts and promotions |
| Checkout | Checkout validation |
| Orders | Parent orders and seller suborders |
| Payments | Customer payment processing |
| Shipping | Forward shipment tracking |
| Returns | Return and cancellation workflows |
| Refunds | Refund processing |
| Reviews | Product ratings and reviews |
| Notifications | Email and in-app notifications |
| Analytics | Reports and dashboards |
| Commission | Platform commission calculations |
| Ledger | Financial transaction records |
| Payouts | Seller settlements |
| Support | Customer and seller support |
| Audit | Administrative and financial audit records |

Modules must not be implemented as independent microservices in the initial release.

---

# 5. Architecture Audit – Important Corrections

The following items must be resolved before implementation.

## 5.1 Seller Suborder Database Model

**Issue:** The initial database design contains an orders collection but does not explicitly define the seller-specific suborder representation required by the multi-vendor workflow.

**Required correction:**

Introduce a dedicated `sellerOrders` collection or formally select an equivalent embedded model.

Recommended initial approach: a dedicated `sellerOrders` collection.

Each seller order should reference:

- Parent order ID.
- Seller ID.
- Customer ID.
- Relevant order items.
- Pricing snapshot.
- Fulfillment status.
- Shipment reference.
- Return references.
- Cancellation information.

This allows independent seller fulfillment and seller-level reporting.

## 5.2 Order and Payment Status Separation

Order status and payment status must remain separate.

Examples:

- Payment: CAPTURED.
- Parent order: CONFIRMED.
- Seller order: PROCESSING.
- Shipment: IN_TRANSIT.

A shipment update must not directly change payment status.

Each module owns its own state transitions.

## 5.3 API Namespace Consistency

The API design must use consistent namespaces.

Recommended structure:

```text
/api/v1/auth/*
/api/v1/users/*
/api/v1/seller/*
/api/v1/admin/*
/api/v1/products/*
/api/v1/categories/*
/api/v1/cart/*
/api/v1/checkout/*
/api/v1/orders/*
/api/v1/payments/*
/api/v1/returns/*
/api/v1/refunds/*
/api/v1/notifications/*
/api/v1/customer/analytics/*
/api/v1/seller/analytics/*
/api/v1/admin/analytics/*
```

Seller order management should use a single consistent route convention, preferably:

`/api/v1/seller/orders`

It must operate on seller-specific suborders.

## 5.4 Payment Verification and Webhooks

Payment verification must not rely only on the frontend callback.

Required workflow:

1. Backend creates payment gateway order.
2. Customer completes payment.
3. Frontend receives gateway callback.
4. Backend verifies the callback signature where applicable.
5. Gateway webhook is independently verified.
6. Payment state is updated idempotently.
7. Order processing follows authoritative payment state.

Webhook processing must use the provider-required raw request body for signature verification.

## 5.5 Financial Ledger Consistency

The financial design must distinguish:

- Customer payment.
- Gateway clearing.
- Seller payable.
- Platform commission.
- Refund payable.
- Seller payout.
- Gateway fees.
- Financial adjustments.

Every posted journal transaction must balance.

Ledger entries must be immutable.

Corrections must use compensating entries.

The financial model must be validated before production use.

## 5.6 Seller Payout and Payment Gateway Separation

Customer payment collection and seller payout processing are separate workflows.

Do not assume that collecting customer money automatically transfers money to sellers.

Payout processing must include:

- Seller eligibility.
- Balance validation.
- Amount reservation.
- Provider request.
- Idempotency.
- Webhook verification.
- Reconciliation.

## 5.7 Refresh Token Rotation

Refresh token rotation must handle concurrent requests safely.

The backend must prevent:

- Reuse of invalidated refresh tokens.
- Duplicate session rotation.
- Race conditions.
- Unauthorized session renewal.

## 5.8 Inventory Consistency

Inventory operations must be atomic.

The implementation must handle:

- Concurrent checkout.
- Stock reservation.
- Reservation expiration.
- Payment success.
- Payment failure.
- Cancellation.
- Return restocking.

The same reservation or return must never adjust stock twice.

## 5.9 Notification Reliability

Notifications must originate from reliable business events.

Use the transactional outbox pattern for important events.

Email delivery failure must not roll back a successful order or payment.

## 5.10 Analytics Accuracy

Analytics must use authoritative business records.

GMV, captured payments, refunds, seller earnings, and platform commission must have separate definitions.

Cached analytics must never become the authoritative financial record.

---

# 6. Final Database Collection Inventory

The following is the proposed consolidated collection inventory.

## Authentication and Users

- `users`
- `sessions`
- `addresses`

## Seller Management

- `sellerProfiles`
- `sellerApplications`

## Catalog

- `categories`
- `brands`
- `products`
- `productVariants`
- `productMedia`

## Shopping

- `carts`
- `wishlists`
- `coupons`

## Inventory

- `inventories`
- `inventoryReservations`
- `inventoryMovements`

## Orders and Fulfillment

- `orders`
- `sellerOrders`
- `shipments`

## Payments and Refunds

- `payments`
- `refunds`
- `returns`
- `cancellationRequests`

## Financial Management

- `ledgerAccounts`
- `ledgerTransactions`
- `ledgerEntries`
- `commissionRules`
- `commissionTransactions`
- `payouts`
- `payoutReconciliations`

## Communication

- `notifications`
- `notificationPreferences`

## Marketplace Operations

- `reviews`
- `supportTickets`
- `auditLogs`

## Infrastructure and Reliability

- `outboxEvents`
- `idempotencyKeys`

## Analytics – Future Optimization

- `dailySalesSummaries`
- `sellerDailySummaries`
- `productPerformanceSummaries`
- `categoryPerformanceSummaries`

These analytics summary collections are optional for the initial release.

The exact schema, relationships, indexes, and unique constraints must be finalized in the database implementation specification.

---

# 7. Final Frontend Application Structure

The frontend will contain three primary application areas.

## 7.1 Customer Storefront

Features:

- Home page.
- Product listing.
- Product details.
- Search and filters.
- Cart.
- Wishlist.
- Checkout.
- Payment.
- Order history.
- Order tracking.
- Returns and refunds.
- User profile.
- Notification center.

## 7.2 Seller Dashboard

Features:

- Seller overview.
- Store profile.
- Product management.
- Product moderation status.
- Inventory management.
- Seller orders.
- Shipment management.
- Return requests.
- Sales analytics.
- Commission details.
- Earnings.
- Payout history.
- Notifications.

## 7.3 Admin Dashboard

Features:

- Marketplace overview.
- User management.
- Seller applications.
- Seller management.
- Product moderation.
- Category and brand management.
- Order monitoring.
- Payment monitoring.
- Refund management.
- Commission configuration.
- Payout management.
- Analytics and reporting.
- Support management.
- Audit logs.

---

# 8. Final Backend Folder Structure

Recommended initial structure:

```text
server/
│
├── src/
│   ├── config/
│   │
│   ├── database/
│   │
│   ├── modules/
│   │   ├── auth/
│   │   ├── users/
│   │   ├── sellers/
│   │   ├── admin/
│   │   ├── categories/
│   │   ├── brands/
│   │   ├── products/
│   │   ├── variants/
│   │   ├── media/
│   │   ├── search/
│   │   ├── cart/
│   │   ├── wishlist/
│   │   ├── inventory/
│   │   ├── coupons/
│   │   ├── checkout/
│   │   ├── orders/
│   │   ├── payments/
│   │   ├── shipping/
│   │   ├── returns/
│   │   ├── refunds/
│   │   ├── reviews/
│   │   ├── notifications/
│   │   ├── analytics/
│   │   ├── commission/
│   │   ├── ledger/
│   │   ├── payouts/
│   │   ├── support/
│   │   └── audit/
│   │
│   ├── middlewares/
│   │
│   ├── shared/
│   │   ├── errors/
│   │   ├── constants/
│   │   ├── utils/
│   │   └── validators/
│   │
│   ├── infrastructure/
│   │   ├── cache/
│   │   ├── queues/
│   │   ├── email/
│   │   ├── storage/
│   │   ├── payment/
│   │   └── shipping/
│   │
│   ├── events/
│   │
│   ├── jobs/
│   │
│   ├── docs/
│   │
│   ├── app.js
│   └── server.js
│
├── tests/
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

Each module should use only the internal files it actually requires.

Do not create empty or unnecessary abstractions merely to match the folder structure.

---

# 9. Implementation Roadmap

Implementation will be divided into clearly defined phases.

Each phase must be completed and tested before moving to the next major phase.

## Phase 0 – Project Foundation

**Objective:** Establish the project structure and development environment.

Tasks:

- Initialize Git repository.
- Create client and server directories.
- Initialize React with Vite.
- Initialize Node.js and Express.
- Configure JavaScript ES Modules.
- Configure environment variables.
- Configure ESLint and formatting.
- Configure Git ignore rules.
- Configure development scripts.
- Establish basic documentation structure.

**Deliverable:** Running frontend and backend skeleton.

## Phase 1 – Backend Foundation

**Objective:** Build reliable backend infrastructure.

Tasks:

- Express application setup.
- MongoDB connection.
- Centralized error handling.
- Standard API response utility.
- Request logging.
- Zod validation middleware.
- Security middleware.
- CORS configuration.
- Rate limiting.
- Health-check endpoint.
- Basic test setup.

**Deliverable:** Stable backend foundation.

## Phase 2 – Authentication and User Management

**Objective:** Implement secure user access.

Tasks:

- User model.
- Registration.
- Login.
- Password hashing.
- Email verification.
- JWT access token.
- Refresh token sessions.
- Token rotation.
- Logout.
- Password reset.
- User profile.
- Address management.
- RBAC middleware.

**Deliverable:** Complete authentication and user management.

## Phase 3 – Seller and Admin Foundation

**Objective:** Establish marketplace roles and permissions.

Tasks:

- Seller application.
- Seller profile.
- Seller verification workflow.
- Admin authorization.
- Seller approval and rejection.
- Seller suspension.
- Admin audit logging.
- Seller dashboard APIs.
- Admin dashboard APIs.

**Deliverable:** Functional seller and admin management.

## Phase 4 – Product Catalog

**Objective:** Implement marketplace product management.

Tasks:

- Categories.
- Brands.
- Product model.
- Product variants.
- SKU management.
- Product images.
- Media upload.
- Seller product management.
- Product moderation.
- Product listing.
- Product details.
- Product filters.

**Deliverable:** Working product catalog.

## Phase 5 – Inventory Management

**Objective:** Implement reliable stock operations.

Tasks:

- Inventory model.
- Stock updates.
- Inventory movements.
- Stock reservation.
- Reservation expiration.
- Atomic stock operations.
- Low-stock alerts.
- Inventory tests.

**Deliverable:** Reliable inventory management.

## Phase 6 – Search and Discovery

**Objective:** Make products discoverable.

Tasks:

- Product search.
- MongoDB text indexes.
- Category filtering.
- Brand filtering.
- Price filtering.
- Sorting.
- Pagination.
- Search suggestions.
- Related products.
- Redis caching where useful.

**Deliverable:** Complete product discovery system.

## Phase 7 – Cart and Wishlist

**Objective:** Implement customer shopping functionality.

Tasks:

- Cart management.
- Add and remove items.
- Update quantities.
- Cart validation.
- Price refresh.
- Wishlist management.
- Stock availability checks.

**Deliverable:** Functional cart and wishlist.

## Phase 8 – Checkout and Order Management

**Objective:** Implement multi-vendor order creation.

Tasks:

- Checkout validation.
- Address validation.
- Price calculation.
- Coupon validation.
- Shipping calculation.
- Tax calculation according to configured policy.
- Parent order creation.
- Seller suborder creation.
- Inventory reservation integration.
- Order state management.

**Deliverable:** Reliable multi-vendor checkout and order system.

## Phase 9 – Payment Integration

**Objective:** Integrate the customer payment gateway.

Tasks:

- Razorpay integration.
- Gateway order creation.
- Payment callback verification.
- Webhook signature verification.
- Payment state management.
- Idempotent webhook processing.
- Payment failure handling.
- Payment reconciliation.

**Deliverable:** Working and tested payment workflow.

## Phase 10 – Shipping and Fulfillment

**Objective:** Enable independent seller fulfillment.

Tasks:

- Seller order processing.
- Shipment creation.
- Tracking number management.
- Shipment status updates.
- Delivery confirmation.
- Customer order tracking.
- Shipment notifications.

**Deliverable:** Complete fulfillment workflow.

## Phase 11 – Returns, Cancellations and Refunds

**Objective:** Implement post-purchase operations.

Tasks:

- Cancellation requests.
- Return requests.
- Eligibility validation.
- Seller review.
- Admin escalation.
- Reverse logistics.
- Product inspection.
- Refund processing.
- Refund reconciliation.
- Inventory restocking.

**Deliverable:** Complete after-sales workflow.

## Phase 12 – Financial Ledger, Commission and Payouts

**Objective:** Implement financial accountability.

Tasks:

- Ledger account setup.
- Double-entry journal transactions.
- Commission rules.
- Commission calculation.
- Seller earnings.
- Settlement eligibility.
- Payout processing.
- Refund ledger adjustments.
- Financial reconciliation.

**Deliverable:** Auditable financial management system.

## Phase 13 – Notifications and Communication

**Objective:** Implement platform communication.

Tasks:

- In-app notifications.
- Email integration.
- Email templates.
- Notification preferences.
- BullMQ processing.
- Retry strategy.
- Failed job handling.
- Notification APIs.

**Deliverable:** Reliable notification system.

## Phase 14 – Reviews and Support

**Objective:** Implement customer feedback and support.

Tasks:

- Product reviews.
- Rating calculation.
- Verified purchase checks.
- Review moderation.
- Support tickets.
- Ticket assignment.
- Ticket status management.
- Admin support tools.

**Deliverable:** Reviews and customer support.

## Phase 15 – Analytics and Reporting

**Objective:** Implement business dashboards.

Tasks:

- Customer analytics.
- Seller analytics.
- Admin analytics.
- Sales reports.
- Product performance.
- Commission reports.
- Refund reports.
- Payout reports.
- MongoDB aggregation.
- Redis caching.

**Deliverable:** Functional analytics dashboards.

## Phase 16 – Frontend Integration and UI Polish

**Objective:** Complete all customer, seller, and admin experiences.

Tasks:

- Customer storefront.
- Seller dashboard.
- Admin dashboard.
- API integration.
- Form validation.
- Loading states.
- Error states.
- Empty states.
- Responsive design.
- Accessibility.
- Animations.
- Performance optimization.

**Deliverable:** Complete marketplace frontend.

## Phase 17 – Testing and Quality Assurance

**Objective:** Validate the complete application.

Tasks:

- Backend unit tests.
- Backend integration tests.
- Frontend component tests.
- End-to-end tests.
- Authentication tests.
- Payment tests.
- Inventory concurrency tests.
- Seller isolation tests.
- Refund tests.
- Security tests.
- Performance tests.

**Deliverable:** Tested release candidate.

## Phase 18 – Deployment and Production Readiness

**Objective:** Deploy NovaCart safely.

Tasks:

- Production environment.
- Docker configuration.
- Database deployment.
- Redis deployment.
- CI/CD pipeline.
- HTTPS.
- Domain configuration.
- Production logging.
- Monitoring.
- Backup configuration.
- Restore testing.
- Rollback strategy.
- Production security review.

**Deliverable:** Production-ready deployment.

---

# 10. Phase Dependencies

```text
Project Foundation
        |
        v
Backend Foundation
        |
        v
Authentication
        |
        v
Seller and Admin
        |
        v
Product Catalog
        |
        v
Inventory
        |
        v
Search and Discovery
        |
        v
Cart and Wishlist
        |
        v
Checkout and Orders
        |
        v
Payment Integration
        |
        v
Shipping and Fulfillment
        |
        v
Returns and Refunds
        |
        v
Financial Ledger and Payouts
        |
        v
Notifications and Support
        |
        v
Analytics
        |
        v
Frontend Integration
        |
        v
Testing and QA
        |
        v
Deployment
```

Some independent workstreams, such as frontend design-system development and automated testing infrastructure, may proceed in parallel when their interfaces are stable.

---

# 11. Development Rules

The following rules will be followed throughout implementation.

## 11.1 Coding Standards

- JavaScript only.
- ES Modules.
- Consistent naming conventions.
- Small and reusable functions.
- Clear module boundaries.
- No unnecessary duplication.
- Centralized error handling.
- Zod request validation.

## 11.2 Backend Standards

- Controllers handle HTTP requests and responses.
- Services contain business logic.
- Repositories handle database operations where appropriate.
- Middleware handles cross-cutting concerns.
- Sensitive business operations remain backend-controlled.
- Financial and inventory operations must be idempotent.

## 11.3 Frontend Standards

- Feature-based folder structure.
- Reusable components.
- Normal CSS.
- Consistent design tokens.
- Responsive layouts.
- Accessible forms.
- Loading and error states.
- Redux Toolkit for appropriate client-side state.
- TanStack Query for server state.

## 11.4 Git Standards

Use meaningful commits.

Examples:

```text
chore: initialize project structure
feat(auth): implement user registration
feat(products): add product management
feat(inventory): implement stock reservation
feat(orders): implement seller suborders
feat(payments): integrate payment gateway
test(orders): add order workflow tests
fix(inventory): prevent duplicate stock release
```

Do not combine unrelated features into one large commit.

---

# 12. Definition of Done

A feature is not considered complete merely because its UI or API works once.

Every feature must satisfy:

- [ ] Requirements implemented.
- [ ] Request validation completed.
- [ ] Authentication and authorization verified.
- [ ] Business logic tested.
- [ ] Error handling implemented.
- [ ] Database operations verified.
- [ ] Relevant automated tests passed.
- [ ] API documentation updated.
- [ ] Frontend integration completed where applicable.
- [ ] Loading, empty, and error states handled.
- [ ] Security requirements checked.
- [ ] Git changes committed.

Critical financial, authentication, inventory, and order workflows require additional failure and concurrency testing.

---

# 13. Final Architecture Readiness Checklist

## Project Architecture

- [ ] Modular Monolith selected.
- [ ] Module responsibilities defined.
- [ ] Backend folder structure defined.
- [ ] Frontend application areas defined.
- [ ] Technology stack finalized.

## Database

- [ ] Collection inventory consolidated.
- [ ] Seller suborders explicitly represented.
- [ ] Financial ledger collections defined.
- [ ] Relationships documented.
- [ ] Indexes reviewed.
- [ ] Unique constraints reviewed.

## APIs

- [ ] API namespaces standardized.
- [ ] Request validation defined.
- [ ] Response format standardized.
- [ ] Error format standardized.
- [ ] Authentication rules defined.
- [ ] Authorization rules defined.

## Business Workflows

- [ ] Authentication workflow.
- [ ] Seller onboarding.
- [ ] Product moderation.
- [ ] Inventory reservation.
- [ ] Multi-vendor checkout.
- [ ] Payment processing.
- [ ] Seller fulfillment.
- [ ] Returns and refunds.
- [ ] Financial ledger.
- [ ] Seller payouts.
- [ ] Notifications.

## Quality and Operations

- [ ] Security strategy.
- [ ] Testing strategy.
- [ ] Logging and monitoring.
- [ ] Background jobs.
- [ ] Deployment strategy.
- [ ] Backup and recovery.
- [ ] Production readiness.

---

# 14. Final Architecture Statement

NovaCart will be developed as a production-oriented multi-vendor e-commerce application using the MERN stack and a Modular Monolith architecture.

The initial implementation will prioritize correctness, security, maintainability, and reliable business workflows.

The architecture must support independent seller fulfillment, accurate financial accounting, secure payment processing, reliable inventory management, and scalable marketplace operations.

Advanced infrastructure will be introduced only when justified by actual business and technical requirements.

**Document:** 22-FINAL-ARCHITECTURE-AUDIT-AND-IMPLEMENTATION-ROADMAP.md  
**Version:** 1.0.0  
**Status:** Initial Architecture Baseline  
**Project:** NovaCart