# NovaCart – System Architecture & Technical Design

**Project:** NovaCart  
**Document:** System Architecture  
**Version:** 1.0.0  
**Architecture Style:** Modular Monolith  
**Backend:** Node.js + Express.js  
**Frontend:** React.js  
**Database:** MongoDB  
**Language:** JavaScript (ES Modules)  
**ODM:** Mongoose  
**Status:** Initial Architecture Specification

---

# 1. Introduction

## 1.1 Purpose

This document defines the overall system architecture of NovaCart.

It explains how the frontend, backend, database, internal modules, external services, and infrastructure components interact with one another.

The architecture is designed to support:

- Maintainability.
- Scalability.
- Security.
- Performance.
- Data consistency.
- Independent module development.
- Future microservices migration.

## 1.2 Architectural Approach

NovaCart will follow a **Modular Monolith Architecture**.

The application will run as a single backend deployment initially, but its internal codebase will be divided into independent business modules.

Each module will have:

- Clearly defined responsibilities.
- Dedicated routes.
- Controllers.
- Services.
- Models.
- Validators.
- Business rules.
- Module-specific utilities where required.

Modules will communicate through well-defined service interfaces rather than directly accessing each other's internal implementation.

---

# 2. High-Level System Architecture

## 2.1 Architecture Overview

NovaCart consists of the following major layers:

1. Client Layer
2. API Layer
3. Middleware Layer
4. Business Logic Layer
5. Data Access Layer
6. Database Layer
7. External Services Layer
8. Background Processing Layer
9. Infrastructure Layer

## 2.2 System Architecture Diagram

```mermaid
flowchart TB
    U[Customer / Seller / Admin]

    U --> FE[React Frontend]

    FE --> API[Express API Gateway]

    API --> MW[Middleware Layer]

    MW --> AUTH[Authentication & Authorization]
    MW --> VALID[Request Validation]
    MW --> RL[Rate Limiting]

    AUTH --> MOD[Business Modules]
    VALID --> MOD
    RL --> MOD

    MOD --> USER[User Module]
    MOD --> CAT[Catalog Module]
    MOD --> CART[Cart Module]
    MOD --> INV[Inventory Module]
    MOD --> ORDER[Order Module]
    MOD --> PAY[Payment Module]
    MOD --> SHIP[Shipping Module]
    MOD --> RETURN[Return Module]

    MOD --> SERVICE[Shared Services]

    SERVICE --> DAL[Data Access Layer]

    DAL --> DB[(MongoDB)]

    SERVICE --> REDIS[(Redis Cache)]

    MOD --> QUEUE[Background Job Queue]

    QUEUE --> WORKER[Background Workers]

    WORKER --> EMAIL[Email / SMS]
    WORKER --> CDN[Media Processing]
    WORKER --> SEARCH[Search Index]
    
    MOD --> PG[Payment Gateway]
    MOD --> STORAGE[Cloud Storage]
```

---

# 3. Frontend Architecture

## 3.1 Technology Stack

| Technology | Responsibility |
|---|---|
| React.js | UI development |
| JavaScript | Application logic |
| Vite | Development and build tooling |
| React Router | Client-side routing |
| Redux Toolkit | Global state management |
| RTK Query | API data fetching and caching |
| Axios | HTTP communication where required |
| CSS3 | Styling |
| Framer Motion | UI animations |
| GSAP | Advanced animations |

## 3.2 Frontend Application Areas

The frontend will contain three primary interfaces.

### Customer Application

- Homepage.
- Product listing.
- Product details.
- Search.
- Cart.
- Wishlist.
- Checkout.
- Payment.
- Order history.
- Profile.
- Reviews.

### Seller Dashboard

- Seller registration.
- Seller profile.
- Product management.
- Inventory management.
- Order management.
- Sales analytics.
- Payout information.

### Admin Dashboard

- Platform overview.
- User management.
- Seller approval.
- Product moderation.
- Category management.
- Order monitoring.
- Payment monitoring.
- Coupon management.
- Analytics.
- Support management.

---

# 4. Backend Architecture

## 4.1 Technology Stack

| Technology | Responsibility |
|---|---|
| Node.js | Runtime environment |
| Express.js | Backend framework |
| JavaScript | Backend programming |
| MongoDB | Primary database |
| Mongoose | ODM |
| Zod | Request validation |
| JWT | Access authentication |
| Argon2id / bcrypt | Password hashing |
| Redis | Caching and shared state |
| BullMQ | Background job processing |
| Nodemailer | Email delivery |
| Multer | File upload handling |
| Cloudinary / S3 | Media storage |
| Swagger | API documentation |
| Winston / Pino | Structured logging |
| Jest | Unit testing |
| Supertest | API integration testing |

## 4.2 Backend Architectural Layers

### Layer 1: Routes

Responsibilities:

- Define API endpoints.
- Map HTTP methods.
- Apply route-level middleware.
- Connect requests to controllers.

### Layer 2: Middleware

Responsibilities:

- Authentication.
- Authorization.
- Request validation.
- Rate limiting.
- Request logging.
- Error handling.
- Request correlation IDs.

### Layer 3: Controllers

Responsibilities:

- Receive HTTP requests.
- Extract validated input.
- Call service methods.
- Return appropriate HTTP responses.

Controllers should not contain complex business logic.

### Layer 4: Services

Responsibilities:

- Execute business logic.
- Apply business rules.
- Coordinate modules.
- Manage transactions.
- Integrate external services.

### Layer 5: Models

Responsibilities:

- Define MongoDB schemas.
- Configure indexes.
- Define schema-level validation.
- Define relationships and references.
- Maintain database-level document structure.

### Layer 6: Validators

Responsibilities:

- Validate request bodies.
- Validate query parameters.
- Validate route parameters.
- Reject invalid inputs.

### Layer 7: Utilities

Responsibilities:

- Common helper functions.
- Token generation.
- Price calculations.
- Date formatting.
- File utilities.
- Common error classes.

---

# 5. Backend Module Architecture

NovaCart will contain the following business modules.

| Module | Responsibility |
|---|---|
| Auth | Registration, login, sessions |
| Users | Customer profile and addresses |
| Sellers | Seller onboarding and management |
| Admin | Administrative operations |
| Categories | Category hierarchy |
| Brands | Brand management |
| Products | Product listings |
| Variants | SKU and product variants |
| Media | Image and file management |
| Search | Product discovery |
| Cart | Shopping cart |
| Wishlist | Saved products |
| Inventory | Stock and reservations |
| Coupons | Discounts and promotions |
| Checkout | Checkout orchestration |
| Orders | Order lifecycle |
| Payments | Payment and refunds |
| Shipping | Delivery management |
| Returns | Return and replacement |
| Reviews | Ratings and feedback |
| Notifications | Email, SMS and in-app |
| Analytics | Business analytics |
| Support | Customer support tickets |
| Audit | Activity and audit records |

Each module will maintain its own internal structure.

---

# 6. Module Communication Architecture

## 6.1 Communication Strategy

Modules will communicate through service interfaces.

Example:

```text
Checkout Module
      |
      v
Checkout Service
      |
      +----> Cart Service
      |
      +----> Product Service
      |
      +----> Coupon Service
      |
      +----> Inventory Service
      |
      +----> Order Service
      |
      +----> Payment Service
```

## 6.2 Communication Rules

- Avoid circular dependencies.
- Do not import another module's internal models unnecessarily.
- Use exported service interfaces.
- Keep business logic inside the responsible module.
- Use background events for asynchronous operations.
- Use transactions for related database changes.
- Use idempotency for retryable business operations.

## 6.3 Event-Driven Internal Communication

NovaCart will use internal domain events for selected operations.

Examples:

| Event | Trigger |
|---|---|
| UserRegistered | New customer registration |
| SellerApproved | Seller approval |
| ProductPublished | Product publication |
| OrderCreated | Order creation |
| PaymentCaptured | Successful payment |
| OrderShipped | Shipment dispatch |
| OrderDelivered | Successful delivery |
| RefundCompleted | Refund completion |

Events can trigger:

- Notifications.
- Analytics updates.
- Search indexing.
- Invoice generation.
- Background tasks.

Critical database state changes must not depend solely on an unreliable in-memory event.

Use a transactional outbox pattern for important events that must reliably reach background processing.

---

# 7. Authentication Architecture

## 7.1 Authentication Strategy

NovaCart will use JWT-based authentication with access tokens and refresh sessions.

### Access Token

- Short-lived.
- Used for protected API requests.
- Contains user identity and relevant claims.
- Must be verified by backend middleware.

### Refresh Token

- Longer-lived.
- Used to obtain new access tokens.
- Stored securely.
- Rotated during refresh.
- Revocable through session management.

## 7.2 Authentication Workflow

```mermaid
sequenceDiagram
    participant U as User
    participant FE as React Frontend
    participant API as Express Backend
    participant DB as MongoDB

    U->>FE: Enter credentials
    FE->>API: POST /auth/login
    API->>DB: Find user
    DB-->>API: User information
    API->>API: Verify password
    API->>API: Generate tokens
    API->>DB: Store refresh session
    API-->>FE: Access token + secure refresh cookie
    FE-->>U: Login successful

    FE->>API: Protected API request
    API->>API: Verify access token
    API-->>FE: Authorized response
```

## 7.3 Authorization

Role-Based Access Control will be implemented.

Initial roles:

- CUSTOMER
- SELLER
- ADMIN
- SUPPORT

Authorization must also verify resource ownership and permissions.

---

# 8. Product Catalog Architecture

## 8.1 Product Relationship

```mermaid
flowchart TD
    CATEGORY[Category]
    BRAND[Brand]
    SELLER[Seller]
    PRODUCT[Product]
    VARIANT[Product Variant]
    INVENTORY[Inventory]
    MEDIA[Product Media]

    CATEGORY --> PRODUCT
    BRAND --> PRODUCT
    SELLER --> PRODUCT
    PRODUCT --> VARIANT
    VARIANT --> INVENTORY
    PRODUCT --> MEDIA
```

## 8.2 Design Principles

- Products and variants will be separate logical entities.
- Each sellable variant will have a unique SKU.
- Inventory will be maintained at variant/SKU level.
- Product media will be managed separately.
- Product specifications will support category-specific attributes.
- Product changes must not modify historical order snapshots.

---

# 9. Cart and Checkout Architecture

## 9.1 Checkout Flow

```mermaid
flowchart TD
    A[Customer Initiates Checkout]
    B[Retrieve Cart]
    C[Validate Products]
    D[Validate Prices]
    E[Validate Coupon]
    F[Validate Delivery Address]
    G[Calculate Final Amount]
    H[Reserve Inventory]
    I[Create Pending Order]
    J[Initiate Payment]

    A --> B --> C --> D --> E --> F --> G --> H --> I --> J
```

## 9.2 Checkout Principles

- Backend is the source of truth for pricing.
- Stock must be validated again during checkout.
- Inventory reservation must be atomic.
- Checkout requests must support idempotency.
- Order creation must be coordinated with inventory reservation.
- Payment gateway operations must be handled separately from database transactions.
- Expired checkout reservations must be released.

---

# 10. Payment Architecture

## 10.1 Payment Integration

A payment gateway such as Razorpay will be integrated.

The backend will be responsible for:

- Creating gateway orders.
- Sending payment details to the frontend.
- Verifying payment signatures.
- Receiving payment webhooks.
- Updating payment status.
- Handling duplicate webhook events.
- Initiating refunds.
- Reconciling payment records.

## 10.2 Payment Flow

```mermaid
sequenceDiagram
    participant C as Customer
    participant FE as Frontend
    participant API as Backend
    participant DB as MongoDB
    participant PG as Payment Gateway

    C->>FE: Confirm order
    FE->>API: Request payment
    API->>DB: Validate pending order
    API->>PG: Create gateway order
    PG-->>API: Gateway order ID
    API-->>FE: Payment initialization data

    FE->>PG: Complete payment
    PG-->>FE: Payment result

    PG->>API: Payment webhook
    API->>API: Verify webhook signature
    API->>DB: Idempotently update payment
    API->>DB: Confirm order and inventory
    API-->>PG: Webhook acknowledgment
```

The payment workflow must use durable event processing and recovery mechanisms.

A frontend success callback alone must never be treated as proof of successful payment.

---

# 11. Inventory Architecture

## 11.1 Inventory Management

Inventory will use:

- Atomic stock updates.
- Reservation records.
- Expiration timestamps.
- Inventory movement history.
- Transaction-safe operations.

## 11.2 Inventory States

```text
TOTAL STOCK
    |
    +---- RESERVED STOCK
    |
    +---- AVAILABLE STOCK
```

Formula:

Available Stock = Total Stock - Reserved Stock

## 11.3 Inventory Reservation

The system must prevent:

- Negative stock.
- Duplicate reservations.
- Overselling.
- Invalid stock restoration.
- Expired reservation consumption.

---

# 12. Database Architecture

## 12.1 Primary Database

MongoDB will be the primary persistence layer.

## 12.2 Main Collections

```text
users
sellers
sellerApplications
categories
brands
products
productVariants
productMedia
inventories
inventoryReservations
inventoryMovements
carts
wishlists
coupons
orders
orderItems
payments
refunds
shipments
returns
reviews
notifications
supportTickets
auditLogs
sessions
outboxEvents
```

## 12.3 Database Design Principles

- Use ObjectId references where appropriate.
- Embed data when it is tightly coupled and benefits from document locality.
- Reference independently managed entities.
- Use indexes for common queries.
- Use compound indexes for frequent filter combinations.
- Use unique indexes for business identifiers.
- Maintain order snapshots.
- Use MongoDB transactions for critical multi-document operations where supported.

## 12.4 Data Ownership

Every business module must have clear ownership of its collections and data operations.

Cross-module data access must follow documented interfaces.

---

# 13. Caching Architecture

## 13.1 Redis Integration

Redis will be used for:

- Product caching.
- Category caching.
- Search suggestions.
- Rate-limit counters.
- Shared session-related state where appropriate.
- Temporary reservation coordination where required.
- Background job processing.

## 13.2 Cache Strategy

Use cache-aside for suitable read-heavy resources.

Workflow:

1. Request arrives.
2. Check Redis.
3. If cache hit, return cached result.
4. If cache miss, query MongoDB.
5. Store eligible result in Redis.
6. Return response.

Cache invalidation must be explicitly defined for every cached resource.

Redis must not replace MongoDB as the authoritative source of financial or inventory records.

---

# 14. Background Processing Architecture

## 14.1 Queue System

BullMQ with Redis will handle asynchronous workloads.

## 14.2 Background Jobs

- Email notifications.
- SMS notifications.
- Order confirmation.
- Invoice generation.
- Image processing.
- Search indexing.
- Expired inventory reservation cleanup.
- Refund status synchronization.
- Analytics aggregation.
- Scheduled maintenance.

## 14.3 Worker Architecture

Workers will execute jobs independently from HTTP request processing.

Requirements:

- Retry policies.
- Exponential backoff.
- Job idempotency.
- Failed job tracking.
- Dead-letter handling.
- Queue monitoring.

---

# 15. External Service Integrations

| Service | Purpose |
|---|---|
| Razorpay | Payment processing |
| Cloudinary / AWS S3 | Media storage |
| Redis | Cache and queues |
| Nodemailer / Email Provider | Transactional email |
| SMS Provider | OTP and notifications |
| Search Engine | Advanced product search |
| Shipping Provider | Shipment management |
| Analytics Provider | Product and business analytics |

All external integrations must be isolated behind service interfaces.

Provider credentials must be stored securely.

---

# 16. Search Architecture

## 16.1 Initial Implementation

The first version will use MongoDB indexes and appropriate text-search capabilities.

## 16.2 Future Implementation

A dedicated search engine such as Elasticsearch or OpenSearch may be introduced when search complexity and workload justify it.

Advanced features may include:

- Fuzzy search.
- Autocomplete.
- Synonym matching.
- Faceted filtering.
- Search ranking.
- Personalized recommendations.
- Visual search.

---

# 17. Error Handling Architecture

## 17.1 Centralized Error Handling

All application errors must flow through centralized Express error-handling middleware.

## 17.2 Error Categories

- ValidationError.
- AuthenticationError.
- AuthorizationError.
- NotFoundError.
- ConflictError.
- BusinessRuleError.
- ExternalServiceError.
- DatabaseError.
- InternalServerError.

## 17.3 Error Handling Principles

- Use consistent error response formats.
- Never expose stack traces in production.
- Log internal technical details securely.
- Return meaningful HTTP status codes.
- Include request correlation IDs where appropriate.

---

# 18. Infrastructure Architecture

## 18.1 Development Environment

- Node.js.
- MongoDB.
- Redis.
- Express.
- React.
- Docker Compose.
- Postman.
- Git and GitHub.

## 18.2 Production Infrastructure

Expected infrastructure components:

- Frontend hosting.
- Backend application hosting.
- MongoDB deployment.
- Redis deployment.
- Load balancer.
- CDN.
- Object storage.
- Background workers.
- Monitoring and logging.
- Backup infrastructure.

Infrastructure choices will be finalized during deployment planning.

---

# 19. Architecture Security Principles

- HTTPS for production communication.
- Secure password hashing.
- JWT verification.
- Refresh token rotation.
- RBAC and resource ownership.
- Input validation.
- Rate limiting.
- Secure file uploads.
- Payment signature verification.
- Secrets management.
- Audit logging.
- Least-privilege access.
- Protection against NoSQL injection.
- Secure CORS configuration.

---

# 20. Architecture Evolution Strategy

NovaCart will initially be implemented as a Modular Monolith.

Future scaling may introduce independently deployed services for:

- Search.
- Notifications.
- Payments.
- Inventory.
- Order processing.
- Analytics.

Microservices will only be considered when justified by actual operational or scaling requirements.

The initial implementation must avoid unnecessary distributed-system complexity.

---

# 21. Final Architecture Principles

NovaCart must follow these architectural principles:

1. Modular Monolith first.
2. Clear separation of concerns.
3. Business logic inside service layers.
4. Centralized validation and error handling.
5. Secure authentication and authorization.
6. Database consistency for critical workflows.
7. Atomic inventory operations.
8. Idempotent payment processing.
9. Asynchronous background processing.
10. Observable and maintainable code.
11. Explicit module ownership.
12. Scalable infrastructure design.

---

# 22. Final Statement

This document establishes the technical architecture of NovaCart.

All backend and frontend implementation decisions must align with this architecture unless a documented architectural decision record approves a change.

The architecture is designed to provide a strong foundation for a production-oriented multi-vendor e-commerce marketplace.

**Document:** 06-SYSTEM-ARCHITECTURE.md  
**Version:** 1.0.0  
**Status:** Initial Architecture Specification  
**Project:** NovaCart