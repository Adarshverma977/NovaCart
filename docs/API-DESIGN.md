# NovaCart – REST API Design & Specification

**Project:** NovaCart  
**Document:** API Design  
**Version:** 1.0.0  
**API Style:** RESTful  
**API Version:** v1  
**Base URL:** /api/v1  
**Backend:** Node.js + Express.js  
**Language:** JavaScript  
**Validation:** Zod  
**Authentication:** JWT + Refresh Sessions  
**Status:** Initial API Specification

---

# 1. Introduction

## 1.1 Purpose

This document defines the complete REST API architecture for NovaCart.

It specifies:

- API endpoints.
- HTTP methods.
- Request parameters.
- Request body structures.
- Response structures.
- Authentication requirements.
- Authorization requirements.
- HTTP status codes.
- Pagination.
- Filtering and sorting.
- Error handling.
- Rate limiting.
- API versioning.

## 1.2 API Design Principles

1. Follow RESTful conventions.
2. Use meaningful endpoint names.
3. Use appropriate HTTP methods.
4. Maintain consistent response structures.
5. Validate all incoming requests.
6. Apply authentication to protected endpoints.
7. Apply role-based authorization.
8. Use pagination for collection endpoints.
9. Implement idempotency for critical operations.
10. Never expose internal implementation details.

---

# 2. API Base Configuration

## 2.1 Base URL

Development:

`http://localhost:5000/api/v1`

Production:

`https://api.novacart.com/api/v1`

The production domain is a planned placeholder.

## 2.2 HTTP Methods

| Method | Purpose |
|---|---|
| GET | Retrieve resources |
| POST | Create resources or execute operations |
| PUT | Replace a resource |
| PATCH | Partially update a resource |
| DELETE | Delete or deactivate a resource |

## 2.3 Common Headers

```http
Content-Type: application/json
Accept: application/json
Authorization: Bearer <access_token>
X-Request-ID: <request_id>
Idempotency-Key: <unique_key>
```

The Authorization header is required for protected APIs.

Idempotency-Key is required for designated critical operations.

---

# 3. Standard API Response Structure

## 3.1 Success Response

```json
{
  "success": true,
  "message": "Product retrieved successfully",
  "data": {
    "id": "product_id",
    "name": "Smartphone"
  },
  "meta": null
}
```

## 3.2 Collection Response

```json
{
  "success": true,
  "message": "Products retrieved successfully",
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "totalItems": 100,
    "totalPages": 5,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

## 3.3 Error Response

```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "email",
      "message": "Invalid email address"
    }
  ],
  "requestId": "request_id"
}
```

Sensitive internal information must never be returned in production error responses.

---

# 4. Authentication APIs

**Base Path:** `/auth`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | /auth/register | Register customer | Public |
| POST | /auth/login | Login | Public |
| POST | /auth/refresh | Refresh access token | Refresh session |
| POST | /auth/logout | Logout current session | Authenticated |
| POST | /auth/logout-all | Logout all sessions | Authenticated |
| POST | /auth/forgot-password | Request password reset | Public |
| POST | /auth/reset-password | Reset password | Reset token |
| POST | /auth/verify-email | Verify email | Verification token |
| POST | /auth/resend-verification | Resend verification | Public |
| GET | /auth/me | Get current user | Authenticated |
| GET | /auth/sessions | Get active sessions | Authenticated |
| DELETE | /auth/sessions/:id | Revoke a session | Authenticated |

## Registration Request

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "phone": "9876543210",
  "password": "StrongPassword123"
}
```

## Login Request

```json
{
  "email": "john@example.com",
  "password": "StrongPassword123"
}
```

## Authentication Rules

- Passwords must be securely hashed.
- Email addresses must be unique.
- Access tokens must be short-lived.
- Refresh tokens must be rotated.
- Refresh tokens should be stored in secure, HttpOnly cookies.
- Logout must revoke the current session.
- Login and password recovery must be rate-limited.

---

# 5. User APIs

**Base Path:** `/users`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | /users/profile | Get profile | Customer |
| PATCH | /users/profile | Update profile | Customer |
| PATCH | /users/change-password | Change password | Customer |
| DELETE | /users/account | Request account deletion | Customer |
| GET | /users/addresses | Get addresses | Customer |
| POST | /users/addresses | Add address | Customer |
| GET | /users/addresses/:id | Get address | Customer |
| PATCH | /users/addresses/:id | Update address | Customer |
| DELETE | /users/addresses/:id | Delete address | Customer |
| PATCH | /users/addresses/:id/default | Set default address | Customer |

All customer operations must enforce resource ownership.

---

# 6. Seller APIs

**Base Path:** `/sellers`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | /sellers/applications | Apply as seller | Customer |
| GET | /sellers/application | Get application | Customer |
| PATCH | /sellers/profile | Update seller profile | Seller |
| GET | /sellers/profile | Get seller profile | Seller |
| GET | /sellers/dashboard | Seller dashboard | Seller |
| GET | /sellers/analytics | Seller analytics | Seller |
| GET | /sellers/orders | Get seller orders | Seller |
| GET | /sellers/payouts | Get payout history | Seller |

Seller approval will be handled by the admin module.

---

# 7. Category APIs

**Base Path:** `/categories`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | /categories | Get all categories | Public |
| GET | /categories/:slug | Get category details | Public |
| GET | /categories/:id/children | Get child categories | Public |
| POST | /categories | Create category | Admin |
| PATCH | /categories/:id | Update category | Admin |
| DELETE | /categories/:id | Deactivate category | Admin |

Categories should support hierarchical relationships.

---

# 8. Brand APIs

**Base Path:** `/brands`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | /brands | Get brands | Public |
| GET | /brands/:slug | Get brand details | Public |
| POST | /brands | Create brand | Admin |
| PATCH | /brands/:id | Update brand | Admin |
| DELETE | /brands/:id | Deactivate brand | Admin |

---

# 9. Product APIs

**Base Path:** `/products`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | /products | Get products | Public |
| GET | /products/:slug | Get product details | Public |
| POST | /products | Create product | Seller |
| PATCH | /products/:id | Update product | Seller |
| DELETE | /products/:id | Archive product | Seller |
| GET | /products/:id/variants | Get variants | Public |
| POST | /products/:id/variants | Add variant | Seller |
| PATCH | /products/:id/variants/:variantId | Update variant | Seller |
| DELETE | /products/:id/variants/:variantId | Deactivate variant | Seller |
| POST | /products/:id/media | Upload media | Seller |
| DELETE | /products/:id/media/:mediaId | Remove media | Seller |

Product ownership must be verified for seller operations.

Products may require admin approval before publication.

## Product Listing Query Parameters

```http
GET /products?page=1&limit=20&category=mobiles&brand=samsung&minPrice=10000&maxPrice=50000&sortBy=price&sortOrder=asc
```

Supported filters:

- page
- limit
- search
- category
- brand
- seller
- minPrice
- maxPrice
- rating
- availability
- sortBy
- sortOrder

Only supported sorting fields should be accepted.

---

# 10. Search APIs

**Base Path:** `/search`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | /search/products | Search products | Public |
| GET | /search/suggestions | Search suggestions | Public |
| GET | /search/popular | Popular searches | Public |

Example:

```http
GET /search/products?q=iphone&page=1&limit=20
```

Future capabilities:

- Fuzzy search.
- Autocomplete.
- Search history.
- Personalized results.
- Search analytics.

---

# 11. Cart APIs

**Base Path:** `/cart`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | /cart | Get cart | Customer |
| POST | /cart/items | Add item | Customer |
| PATCH | /cart/items/:variantId | Update quantity | Customer |
| DELETE | /cart/items/:variantId | Remove item | Customer |
| DELETE | /cart | Clear cart | Customer |
| POST | /cart/validate | Validate cart | Customer |

## Add to Cart Request

```json
{
  "productId": "product_id",
  "variantId": "variant_id",
  "quantity": 2
}
```

The backend must validate:

- Product availability.
- Variant availability.
- Quantity limits.
- Seller status.
- Product publication status.

Cart operations must not directly reserve inventory.

---

# 12. Wishlist APIs

**Base Path:** `/wishlist`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | /wishlist | Get wishlist | Customer |
| POST | /wishlist/items | Add product | Customer |
| DELETE | /wishlist/items/:productId | Remove product | Customer |
| DELETE | /wishlist | Clear wishlist | Customer |

---

# 13. Coupon APIs

**Base Path:** `/coupons`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | /coupons | Get active coupons | Public |
| POST | /coupons/validate | Validate coupon | Customer |
| POST | /coupons | Create coupon | Admin |
| PATCH | /coupons/:id | Update coupon | Admin |
| DELETE | /coupons/:id | Deactivate coupon | Admin |

## Coupon Validation Request

```json
{
  "code": "WELCOME10",
  "cartId": "cart_id"
}
```

Coupon eligibility and discount calculations must always happen on the backend.

Coupon usage limits must be enforced during order placement, not merely during validation.

---

# 14. Inventory APIs

**Base Path:** `/inventory`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | /inventory | Get seller inventory | Seller |
| GET | /inventory/:variantId | Get variant stock | Authorized |
| PATCH | /inventory/:variantId | Update stock | Seller |
| POST | /inventory/adjustments | Adjust stock | Authorized |
| GET | /inventory/movements | Get stock history | Seller/Admin |

Customers must not be allowed to directly modify inventory.

---

# 15. Checkout APIs

**Base Path:** `/checkout`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | /checkout/validate | Validate checkout | Customer |
| POST | /checkout/quote | Calculate checkout price | Customer |
| POST | /checkout/confirm | Create pending order and reserve stock | Customer |

## Checkout Request

```json
{
  "addressId": "address_id",
  "couponCode": "WELCOME10",
  "items": [
    {
      "variantId": "variant_id",
      "quantity": 2
    }
  ]
}
```

The backend must independently validate prices, stock, coupons, seller status and delivery eligibility.

The client must never be trusted to provide the final payable amount.

Checkout confirmation must require an Idempotency-Key.

---

# 16. Order APIs

**Base Path:** `/orders`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | /orders | Get customer orders | Customer |
| GET | /orders/:id | Get order details | Owner/Admin |
| GET | /orders/:id/tracking | Get tracking | Owner/Admin |
| POST | /orders/:id/cancel | Cancel order | Owner |
| GET | /orders/:id/invoice | Download invoice | Owner |
| GET | /seller/orders | Get seller orders | Seller |
| GET | /seller/orders/:id | Get seller order details | Seller |
| PATCH | /seller/orders/:id/status | Update fulfillment status | Seller |

For multi-vendor orders, seller-specific fulfillment must be handled independently.

Cancellation eligibility must depend on the current order state and business policy.

---

# 17. Payment APIs

**Base Path:** `/payments`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | /payments/create | Create payment order | Customer |
| POST | /payments/verify | Verify payment result | Customer |
| GET | /payments/:id | Get payment details | Owner/Admin |
| POST | /payments/webhooks/razorpay | Receive gateway webhook | Gateway |
| GET | /payments/order/:orderId | Get order payment status | Owner/Admin |

## Payment Creation Request

```json
{
  "orderId": "order_id"
}
```

The backend must retrieve the amount from the persisted order.

## Payment Security

- Verify payment signatures.
- Verify webhook signatures using the raw request body as required by the gateway.
- Deduplicate webhook events.
- Validate payment amount and currency.
- Prevent duplicate captures.
- Maintain payment audit history.
- Never trust frontend payment success alone.

Webhook endpoints use gateway signature verification rather than customer JWT authentication.

---

# 18. Refund APIs

**Base Path:** `/refunds`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | /refunds/request | Request refund | Customer |
| GET | /refunds/:id | Get refund details | Owner/Admin |
| GET | /refunds | List refunds | Admin |
| POST | /refunds/:id/approve | Approve refund | Admin |
| POST | /refunds/:id/reject | Reject refund | Admin |
| POST | /refunds/:id/process | Initiate refund | Admin |

Refund amounts must be validated against eligible captured payments.

---

# 19. Shipping APIs

**Base Path:** `/shipments`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | /shipments/:id | Get shipment | Owner/Admin |
| POST | /shipments | Create shipment | Authorized |
| PATCH | /shipments/:id/status | Update shipment status | Authorized |
| GET | /shipments/:id/tracking | Get tracking events | Owner/Admin |
| POST | /shipments/webhooks/:provider | Shipping webhook | Provider |

Provider webhooks must be authenticated and processed idempotently.

---

# 20. Return APIs

**Base Path:** `/returns`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | /returns | Create return request | Customer |
| GET | /returns | Get customer returns | Customer |
| GET | /returns/:id | Get return details | Owner/Admin |
| PATCH | /returns/:id/cancel | Cancel eligible request | Owner |
| POST | /returns/:id/approve | Approve return | Admin |
| POST | /returns/:id/reject | Reject return | Admin |
| PATCH | /returns/:id/status | Update return status | Authorized |

Return eligibility must be checked against order history and return policies.

---

# 21. Review APIs

**Base Path:** `/reviews`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | /reviews/product/:productId | Get product reviews | Public |
| POST | /reviews | Create review | Customer |
| PATCH | /reviews/:id | Update own review | Owner |
| DELETE | /reviews/:id | Delete own review | Owner |
| POST | /reviews/:id/report | Report review | Customer |
| PATCH | /reviews/:id/moderate | Moderate review | Admin |

Review creation must validate purchase eligibility.

---

# 22. Notification APIs

**Base Path:** `/notifications`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| GET | /notifications | Get notifications | Authenticated |
| PATCH | /notifications/:id/read | Mark as read | Owner |
| PATCH | /notifications/read-all | Mark all as read | Owner |
| DELETE | /notifications/:id | Delete notification | Owner |

---

# 23. Support APIs

**Base Path:** `/support`

| Method | Endpoint | Description | Access |
|---|---|---|---|
| POST | /support/tickets | Create ticket | Customer |
| GET | /support/tickets | Get own tickets | Customer |
| GET | /support/tickets/:id | Get ticket details | Owner/Support |
| POST | /support/tickets/:id/messages | Add message | Owner/Support |
| PATCH | /support/tickets/:id/status | Update ticket status | Support |

---

# 24. Admin APIs

**Base Path:** `/admin`

| Method | Endpoint | Description |
|---|---|---|
| GET | /admin/dashboard | Platform overview |
| GET | /admin/users | List users |
| GET | /admin/users/:id | User details |
| PATCH | /admin/users/:id/status | Update account status |
| GET | /admin/sellers | List sellers |
| GET | /admin/sellers/applications | Pending applications |
| POST | /admin/sellers/:id/approve | Approve seller |
| POST | /admin/sellers/:id/reject | Reject seller |
| PATCH | /admin/sellers/:id/status | Update seller status |
| GET | /admin/products | Manage products |
| POST | /admin/products/:id/approve | Approve product |
| POST | /admin/products/:id/reject | Reject product |
| GET | /admin/orders | Monitor orders |
| GET | /admin/payments | Monitor payments |
| GET | /admin/analytics | Platform analytics |
| GET | /admin/audit-logs | View audit history |

All admin APIs require ADMIN authorization.

High-impact operations must also generate audit records.

---

# 25. API Pagination

Collection endpoints must support pagination.

Example:

```http
GET /products?page=1&limit=20
```

Parameters:

| Parameter | Description | Default |
|---|---|---|
| page | Page number | 1 |
| limit | Items per page | 20 |
| sortBy | Sort field | createdAt |
| sortOrder | asc or desc | desc |

Maximum page size: 100.

Cursor-based pagination should be introduced for large or frequently changing datasets where appropriate.

---

# 26. API Filtering and Sorting

Example:

```http
GET /products?category=mobiles&brand=samsung&minPrice=10000&maxPrice=50000&sortBy=price&sortOrder=asc
```

Supported filters depend on the resource.

Rules:

- Validate all filter parameters.
- Allowlist sortable fields.
- Reject unsupported sorting options.
- Avoid unsafe MongoDB query construction.
- Optimize frequently used filter combinations with indexes.

---

# 27. HTTP Status Codes

| Code | Meaning |
|---|---|
| 200 | OK |
| 201 | Created |
| 202 | Accepted |
| 204 | No Content |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden |
| 404 | Not Found |
| 409 | Conflict |
| 422 | Unprocessable Entity |
| 429 | Too Many Requests |
| 500 | Internal Server Error |
| 502 | Bad Gateway |
| 503 | Service Unavailable |

---

# 28. API Rate Limiting

Different limits must be configured for different API categories.

| API Category | Rate Limiting |
|---|---|
| Login | Strict |
| Registration | Strict |
| Password Recovery | Strict |
| OTP Requests | Strict |
| Product Listing | Moderate |
| Search | Moderate |
| Cart | Moderate |
| Checkout | Strict |
| Payment Creation | Strict |
| Webhooks | Provider-specific verification |

Rate limiting must use shared infrastructure such as Redis in multi-instance production deployments.

Limits should be configurable based on deployment capacity and abuse patterns.

---

# 29. API Authentication and Authorization Matrix

| Role | Permissions |
|---|---|
| Public | Browse public products and categories |
| Customer | Profile, cart, wishlist, checkout, orders |
| Seller | Own products, inventory, seller orders |
| Admin | Platform management |
| Support | Authorized support operations |

Important rules:

- Customers cannot access other customers' data.
- Sellers cannot modify another seller's products.
- Sellers cannot access unrelated seller financial records.
- Support users cannot perform unrestricted admin operations.
- Admin actions must be audited.

Authorization must be enforced at the backend service/resource level.

---

# 30. API Versioning Strategy

Initial API version:

`/api/v1`

Example:

`/api/v1/products`

Breaking API changes should be introduced through a new version.

Backward-compatible changes may be introduced within the existing version.

---

# 31. API Documentation Strategy

Swagger / OpenAPI will be used.

API documentation must contain:

- Endpoint description.
- HTTP method.
- Authentication requirements.
- Request parameters.
- Request body.
- Response schema.
- Error responses.
- Authorization requirements.
- Example requests and responses.

The OpenAPI specification will be maintained alongside backend code.

---

# 32. API Testing Strategy

Every API module must have appropriate tests.

Testing categories:

1. Successful requests.
2. Invalid request payloads.
3. Missing authentication.
4. Unauthorized roles.
5. Resource ownership violations.
6. Invalid identifiers.
7. Duplicate requests.
8. Database failures.
9. External service failures.
10. Concurrent requests.

Tools:

- Postman.
- Jest.
- Supertest.

Critical checkout, inventory and payment workflows require integration tests.

---

# 33. API Acceptance Criteria

API design will be considered ready for implementation when:

1. All business modules have endpoint definitions.
2. HTTP methods are finalized.
3. Authentication requirements are defined.
4. Authorization rules are defined.
5. Request and response formats are standardized.
6. Pagination and filtering are documented.
7. Error responses are standardized.
8. Rate limiting requirements are established.
9. Payment webhook security is documented.
10. Idempotency requirements are documented.
11. API documentation strategy is established.
12. Critical workflows have test scenarios.

---

# 34. Final Statement

This document establishes the REST API contract for NovaCart.

Backend implementation, frontend integration, API testing, and Swagger documentation must follow these API specifications.

Any changes to the API contract must be documented and reflected in the API documentation.

**Document:** 08-API-DESIGN.md  
**Version:** 1.0.0  
**Status:** Initial API Specification  
**Project:** NovaCart