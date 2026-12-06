# NovaCart – Backend Architecture & Coding Standards

**Project:** NovaCart  
**Document:** Backend Architecture & Coding Standards  
**Version:** 1.0.0  
**Backend:** Node.js + Express.js  
**Language:** JavaScript (ES Modules)  
**Database:** MongoDB + Mongoose  
**Validation:** Zod  
**Architecture:** Modular Monolith  
**Caching:** Redis  
**Background Jobs:** BullMQ  
**Testing:** Jest + Supertest  
**Status:** Initial Backend Engineering Specification

---

# 1. Introduction

## 1.1 Purpose

This document defines the backend architecture, folder structure, coding conventions, module responsibilities, error handling, validation, logging, and development standards for NovaCart.

The objective is to build a maintainable, secure, scalable, and production-oriented backend.

## 1.2 Backend Engineering Objectives

1. Maintain a modular backend architecture.
2. Separate business logic from HTTP handling.
3. Keep modules independently organized.
4. Implement consistent error handling.
5. Validate all incoming requests.
6. Maintain secure configuration management.
7. Support database transactions.
8. Implement reliable background jobs.
9. Maintain comprehensive testing.
10. Follow consistent coding standards.

---

# 2. Architecture Pattern

NovaCart will follow a **Modular Monolith Architecture**.

The application will initially run as one deployable backend application, internally divided into independent business modules.

## 2.1 Why Modular Monolith?

Advantages:

- Simpler deployment than microservices.
- Easier local development.
- Shared database transactions.
- Lower infrastructure complexity.
- Clear separation of business domains.
- Easier debugging and testing.
- Future extraction of selected modules remains possible.

Microservices will not be introduced until there is a measurable technical or organizational requirement.

## 2.2 Architecture Overview

```text
              Express Application
                      |
                 API Routes
                      |
                  Middleware
                      |
                 Controllers
                      |
                   Services
                      |
                  Repositories
                      |
                   Database
                      |
                   MongoDB
```

Supporting infrastructure:

```text
Redis
  |
  |---- Caching
  |
  |---- BullMQ Queues
              |
           Workers
              |
       Background Tasks

External Services:
  |---- Razorpay
  |---- Cloudinary / S3
  |---- Email Provider
  |---- Shipping Provider
```

---

# 3. Backend Folder Structure

Recommended structure:

```text
server/
│
├── src/
│   │
│   ├── config/
│   │   ├── env.js
│   │   ├── database.js
│   │   ├── redis.js
│   │   ├── logger.js
│   │   └── services.js
│   │
│   ├── modules/
│   │   │
│   │   ├── auth/
│   │   │   ├── auth.routes.js
│   │   │   ├── auth.controller.js
│   │   │   ├── auth.service.js
│   │   │   ├── auth.validation.js
│   │   │   └── auth.repository.js
│   │   │
│   │   ├── users/
│   │   ├── sellers/
│   │   ├── categories/
│   │   ├── brands/
│   │   ├── products/
│   │   ├── cart/
│   │   ├── wishlist/
│   │   ├── inventory/
│   │   ├── coupons/
│   │   ├── checkout/
│   │   ├── orders/
│   │   ├── payments/
│   │   ├── refunds/
│   │   ├── shipments/
│   │   ├── returns/
│   │   ├── reviews/
│   │   ├── notifications/
│   │   ├── support/
│   │   └── admin/
│   │
│   ├── middlewares/
│   │   ├── authenticate.js
│   │   ├── authorize.js
│   │   ├── validate.js
│   │   ├── errorHandler.js
│   │   ├── notFound.js
│   │   ├── rateLimiter.js
│   │   └── requestId.js
│   │
│   ├── database/
│   │   ├── models/
│   │   ├── migrations/
│   │   └── seeders/
│   │
│   ├── shared/
│   │   ├── errors/
│   │   ├── constants/
│   │   ├── utils/
│   │   ├── validators/
│   │   └── types/
│   │
│   ├── infrastructure/
│   │   ├── payment/
│   │   ├── storage/
│   │   ├── email/
│   │   ├── shipping/
│   │   └── queue/
│   │
│   ├── jobs/
│   │   ├── queues/
│   │   ├── workers/
│   │   └── schedulers/
│   │
│   ├── events/
│   │   ├── eventBus.js
│   │   └── handlers/
│   │
│   ├── app.js
│   └── server.js
│
├── tests/
│   ├── unit/
│   ├── integration/
│   └── fixtures/
│
├── logs/
├── .env
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

Each module will contain only the files relevant to its business responsibility.

The structure can evolve when a module becomes sufficiently complex.

---

# 4. Module Internal Architecture

Each business module should follow a consistent structure.

Example: Products module.

```text
products/
│
├── product.routes.js
├── product.controller.js
├── product.service.js
├── product.repository.js
├── product.validation.js
├── product.model.js
├── product.constants.js
└── product.mapper.js
```

Not every module must contain every file. Introduce additional layers only when they provide a meaningful benefit.

## 4.1 Routes

Responsibilities:

- Define HTTP endpoints.
- Attach middleware.
- Connect routes to controllers.
- Declare access requirements.

Routes must not contain business logic.

## 4.2 Controllers

Responsibilities:

- Read request parameters.
- Read validated request data.
- Call service methods.
- Set HTTP status codes.
- Return standardized responses.

Controllers must remain thin.

## 4.3 Services

Responsibilities:

- Implement business rules.
- Coordinate multiple repositories.
- Enforce business-level authorization.
- Manage transaction boundaries.
- Coordinate external services.
- Publish domain events where appropriate.

Services must not depend directly on Express request or response objects.

## 4.4 Repositories

Responsibilities:

- Perform database operations.
- Encapsulate Mongoose queries.
- Provide reusable data access methods.
- Keep database query details out of controllers.

Repositories should not contain HTTP-specific logic.

## 4.5 Models

Responsibilities:

- Define MongoDB schemas.
- Define field types.
- Configure indexes.
- Define schema-level constraints.
- Provide model-level behavior where appropriate.

Business workflows should remain in services.

## 4.6 Validation

Responsibilities:

- Define Zod schemas.
- Validate request bodies.
- Validate query parameters.
- Validate route parameters.
- Reject invalid input.

Validation must happen before controller execution.

---

# 5. Request Lifecycle

A typical request follows this flow:

```text
Client Request
      |
      v
Request ID Middleware
      |
      v
Security Middleware
      |
      v
Rate Limiting
      |
      v
Authentication
      |
      v
Authorization
      |
      v
Zod Validation
      |
      v
Route Controller
      |
      v
Business Service
      |
      v
Repository
      |
      v
MongoDB
      |
      v
Response
```

Not every endpoint requires authentication or every middleware.

Middleware ordering must be explicitly defined.

Payment webhook routes require raw-body handling before JSON parsing so the gateway signature can be verified correctly.

---

# 6. Controller-Service-Repository Pattern

NovaCart will use separation of responsibilities.

Example conceptual flow:

```javascript
// product.controller.js

export const getProducts = async (req, res, next) => {
  try {
    const result = await productService.getProducts(
      req.validated.query
    );

    return res.status(200).json({
      success: true,
      message: "Products retrieved successfully",
      data: result.items,
      meta: result.meta
    });
  } catch (error) {
    next(error);
  }
};
```

Service:

```javascript
// product.service.js

export const getProducts = async (filters) => {
  const result = await productRepository.findMany(filters);

  return {
    items: result.items,
    meta: result.meta
  };
};
```

Repository:

```javascript
// product.repository.js

export const findMany = async (filters) => {
  // Database query implementation.
};
```

These examples illustrate responsibility separation, not the complete production implementation.

---

# 7. Error Handling Architecture

NovaCart will use centralized error handling.

## 7.1 Custom Application Error

A shared application error class should support:

- Error message.
- HTTP status code.
- Error code.
- Optional validation details.
- Operational error classification.

## 7.2 Error Categories

| Error | HTTP Status |
|---|---|
| Validation Error | 400 |
| Authentication Error | 401 |
| Authorization Error | 403 |
| Resource Not Found | 404 |
| Conflict | 409 |
| Business Rule Violation | 422 |
| Rate Limit Exceeded | 429 |
| Internal Server Error | 500 |
| External Service Failure | 502 |
| Service Unavailable | 503 |

## 7.3 Centralized Error Middleware

Responsibilities:

1. Catch application errors.
2. Normalize unexpected errors.
3. Log relevant diagnostic information.
4. Return a consistent response.
5. Hide internal stack traces in production.
6. Preserve request IDs for troubleshooting.

Expected response:

```json
{
  "success": false,
  "message": "Something went wrong",
  "code": "INTERNAL_SERVER_ERROR",
  "requestId": "request_id"
}
```

Stack traces must never be returned to clients in production.

---

# 8. Request Validation with Zod

All untrusted input must be validated.

Validation categories:

- Request body.
- Route parameters.
- Query parameters.
- External webhook payloads.
- Environment variables.

Example:

```javascript
import { z } from "zod";

export const createProductSchema = z.object({
  name: z.string().trim().min(3).max(150),
  description: z.string().trim().min(10),
  price: z.number().int().positive(),
  categoryId: z.string().min(1)
});
```

Validation principles:

1. Reject unexpected or invalid data.
2. Normalize input where appropriate.
3. Avoid trusting frontend validation.
4. Validate ObjectId values.
5. Restrict allowed sorting fields.
6. Apply length and size limits.
7. Use safe schemas for external provider payloads.

---

# 9. Database Access Standards

MongoDB access will use Mongoose.

Rules:

- Use appropriate schema indexes.
- Avoid unbounded queries.
- Use pagination.
- Select only required fields.
- Avoid unnecessary population.
- Use lean queries for read-only operations where appropriate.
- Validate ownership before sensitive updates.
- Use atomic updates for inventory.
- Use transactions for critical multi-document workflows.
- Handle duplicate key errors.
- Avoid floating-point monetary values.

Database transactions must not remain open during external network calls.

---

# 10. Transaction Management

Important workflows may require MongoDB transactions.

Examples:

- Checkout inventory reservation.
- Parent order and suborder creation.
- Payment confirmation.
- Inventory commitment.
- Refund record updates.
- Order cancellation.

Requirements:

1. Keep transactions short.
2. Use sessions consistently.
3. Handle transaction retries safely.
4. Avoid external API calls inside transactions.
5. Ensure operations are idempotent.
6. Record important domain events using a transactional outbox.

MongoDB transaction support requires an appropriate replica set or sharded deployment.

---

# 11. Authentication and Authorization Standards

Authentication will follow Document 09.

Backend standards:

- Use short-lived access tokens.
- Rotate refresh tokens.
- Store refresh token hashes.
- Support session revocation.
- Secure password hashing.
- Apply authentication middleware.
- Apply role-based authorization.
- Verify resource ownership.
- Protect sensitive actions.
- Audit privileged operations.

The backend must never trust role information supplied directly by a request body.

---

# 12. Configuration Management

Application configuration must be centralized.

Example environment variables:

```env
NODE_ENV=development
PORT=5000

MONGODB_URI=mongodb://localhost:27017/novacart

REDIS_URL=redis://localhost:6379

JWT_ACCESS_SECRET=replace_with_secure_secret
JWT_ACCESS_EXPIRES_IN=15m

REFRESH_TOKEN_EXPIRES_IN=7d

RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

CLIENT_URL=http://localhost:5173
```

`.env.example` must contain placeholders, never real credentials.

Configuration rules:

1. Validate environment variables at startup.
2. Fail fast when required configuration is missing.
3. Never commit `.env`.
4. Never log secret values.
5. Use a proper secret manager in production.
6. Separate development, testing, and production configuration.

---

# 13. Logging Architecture

NovaCart will use Winston or Pino.

Logging levels:

| Level | Purpose |
|---|---|
| error | Application failures |
| warn | Potential issues |
| info | Important operational events |
| http | HTTP request information |
| debug | Development diagnostics |

Log useful metadata:

- Timestamp.
- Log level.
- Request ID.
- Module name.
- Operation.
- Error code.
- Relevant entity identifiers.

Never log:

- Passwords.
- Access tokens.
- Refresh tokens.
- Payment secrets.
- Full card details.
- Sensitive personal information unnecessarily.

Production logs should support centralized collection and monitoring.

---

# 14. Redis and Caching Standards

Redis will be used for:

- Product caching.
- Category caching.
- Rate limiting.
- BullMQ queues.
- Short-lived coordination data.
- Selected session-related operations where required.

Caching strategy:

- Cache-aside pattern.
- Explicit TTL.
- Cache invalidation after relevant updates.
- Namespaced cache keys.
- Avoid caching sensitive user data without a clear security design.

Redis must not silently become the only source of truth for critical order or payment records.

---

# 15. Background Job Architecture

BullMQ will process asynchronous tasks.

Planned queues:

- notificationQueue
- emailQueue
- inventoryQueue
- orderQueue
- paymentQueue
- refundQueue
- shipmentQueue
- reportQueue

Worker responsibilities:

- Process jobs.
- Validate job payloads.
- Retry transient failures.
- Apply exponential backoff where appropriate.
- Prevent duplicate side effects.
- Record failed jobs.
- Support operational recovery.

Jobs must not assume that a previous attempt did not partially complete.

---

# 16. External Service Integration

External providers must be isolated behind infrastructure adapters.

Examples:

```text
infrastructure/
│
├── payment/
│   ├── paymentGateway.interface.js
│   └── razorpay.adapter.js
│
├── storage/
│   ├── storage.interface.js
│   └── cloudinary.adapter.js
│
├── email/
│   └── email.adapter.js
│
└── shipping/
    └── shipping.adapter.js
```

Benefits:

- Easier provider replacement.
- Easier mocking in tests.
- Reduced coupling.
- Centralized error handling.
- Clear external service boundaries.

External failures must be handled without corrupting local order state.

---

# 17. Domain Events and Module Communication

Modules should communicate through clearly defined service interfaces and domain events.

Example events:

- UserRegistered
- SellerApproved
- ProductPublished
- InventoryReserved
- OrderCreated
- PaymentCaptured
- OrderConfirmed
- ShipmentDispatched
- OrderDelivered
- RefundCompleted

Important events must use a transactional outbox pattern when reliable publication is required.

Avoid circular module dependencies.

A module must not directly modify another module's database records without an explicitly defined service boundary.

---

# 18. Security Middleware

Planned security middleware:

- Helmet.
- CORS.
- Authentication.
- Authorization.
- Zod validation.
- Rate limiting.
- Request ID.
- Centralized error handling.

Additional requirements:

- HTTPS in production.
- Secure cookies.
- CSRF protection where required.
- Safe MongoDB query construction.
- Request payload size limits.
- File upload restrictions.
- Webhook signature verification.
- Dependency vulnerability monitoring.

---

# 19. API Response Standards

All API responses must follow Document 08.

Success response:

```json
{
  "success": true,
  "message": "Operation completed successfully",
  "data": {},
  "meta": null
}
```

Error response:

```json
{
  "success": false,
  "message": "Validation failed",
  "code": "VALIDATION_ERROR",
  "errors": [],
  "requestId": "request_id"
}
```

Responses must not expose database internals or secret configuration.

---

# 20. Coding Standards

## Naming Conventions

| Element | Convention | Example |
|---|---|---|
| Variables | camelCase | productName |
| Functions | camelCase | createProduct |
| Classes | PascalCase | AppError |
| Constants | UPPER_SNAKE_CASE | MAX_PAGE_SIZE |
| Files | descriptive kebab-case | product.service.js |
| Collections | plural | products |
| Routes | lowercase plural | /products |

## JavaScript Standards

1. Use ES Modules.
2. Prefer const by default.
3. Use let when reassignment is required.
4. Avoid var.
5. Use async/await for asynchronous workflows.
6. Handle promise rejections.
7. Avoid deeply nested conditionals.
8. Prefer small, focused functions.
9. Use early returns when appropriate.
10. Avoid unnecessary abstractions.
11. Keep business logic readable.
12. Avoid TypeScript in this project.

## Code Quality

- Use ESLint.
- Use Prettier.
- Maintain consistent formatting.
- Remove unused code.
- Avoid duplicate business logic.
- Write meaningful comments.
- Keep functions focused.
- Use descriptive error messages.

---

# 21. Testing Standards

Testing tools:

- Jest.
- Supertest.

Testing levels:

## Unit Tests

Test individual services, utilities, and business rules.

## Integration Tests

Test API routes, middleware, database operations, and module interactions.

## Workflow Tests

Test complete business workflows:

- Registration and login.
- Seller application.
- Product creation.
- Inventory updates.
- Checkout.
- Payment verification.
- Order fulfillment.
- Cancellation.
- Returns and refunds.

Critical workflows must include concurrency, retry, and failure-path tests.

---

# 22. API Documentation Standards

Swagger / OpenAPI will document backend endpoints.

Each API specification must include:

- Summary.
- Description.
- Method.
- Path.
- Authentication.
- Permissions.
- Request schema.
- Response schema.
- Error responses.
- Example payloads.

API documentation must remain synchronized with implementation.

---

# 23. Performance and Scalability Standards

1. Add indexes for common queries.
2. Paginate large collections.
3. Optimize aggregation pipelines.
4. Avoid N+1 database access patterns.
5. Use Redis where beneficial.
6. Offload heavy tasks to workers.
7. Optimize image delivery through a CDN.
8. Monitor database query performance.
9. Use connection pooling appropriately.
10. Scale application instances based on measured demand.

Do not introduce unnecessary infrastructure before the application requires it.

---

# 24. Git and Development Workflow

Recommended branch strategy:

- main: stable production-ready code.
- develop: integration branch where required.
- feature/*: individual features.
- fix/*: bug fixes.

Commit message examples:

```text
feat(auth): implement customer registration
feat(products): add product listing API
fix(cart): prevent duplicate cart items
refactor(orders): separate order service logic
test(payments): add webhook verification tests
docs(api): update payment endpoint specification
```

Every feature should include appropriate tests and documentation updates.

---

# 25. Backend Acceptance Criteria

The backend architecture is ready for implementation when:

1. Modular monolith architecture is established.
2. Folder structure is finalized.
3. Module boundaries are documented.
4. Controller-service-repository responsibilities are defined.
5. Centralized error handling is planned.
6. Zod validation is established.
7. Database access conventions are documented.
8. Transaction strategy is defined.
9. Authentication and authorization standards are established.
10. Configuration management is documented.
11. Logging strategy is defined.
12. Redis and BullMQ responsibilities are defined.
13. External service adapters are planned.
14. Testing standards are documented.
15. Coding conventions are established.

---

# 26. Final Statement

This document establishes the backend engineering architecture and coding standards for NovaCart.

All backend modules, APIs, services, repositories, middleware, integrations, and tests must follow these standards.

**Document:** 12-BACKEND-ARCHITECTURE-AND-CODING-STANDARDS.md  
**Version:** 1.0.0  
**Status:** Initial Backend Engineering Specification  
**Project:** NovaCart