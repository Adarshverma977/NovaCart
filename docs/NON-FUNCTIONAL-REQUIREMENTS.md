# NovaCart – Non-Functional Requirements (NFR)

**Project:** NovaCart  
**Document Type:** Non-Functional Requirements  
**Version:** 1.0.0  
**Architecture:** Modular Monolith  
**Technology:** MERN Stack  
**Language:** JavaScript  
**Status:** Initial Specification

---

# 1. Introduction

## 1.1 Purpose

This document defines the quality attributes, engineering standards, operational requirements, and performance expectations of NovaCart.

It establishes how the system should perform under normal and peak workloads while maintaining security, reliability, scalability, and maintainability.

## 1.2 Scope

This document covers:

1. Performance
2. Scalability
3. Availability
4. Reliability
5. Security
6. Database Performance
7. Concurrency Management
8. Maintainability
9. Observability
10. Logging and Monitoring
11. Backup and Recovery
12. Fault Tolerance
13. API Standards
14. Code Quality
15. Deployment and Infrastructure

---

# 2. Performance Requirements

**Requirement ID:** NFR-PERF

## 2.1 API Response Time

The backend should provide fast and consistent API responses.

Target response times under the defined baseline workload:

| Operation | Target |
|---|---|
| Simple GET APIs | Under 200 ms |
| Authentication APIs | Under 400 ms |
| Product listing APIs | Under 300 ms |
| Product search APIs | Under 500 ms |
| Cart operations | Under 300 ms |
| Checkout operations | Under 1 second |
| Dashboard analytics | Under 1 second |

These targets exclude external payment gateway and third-party provider latency.

Performance targets should be measured at the API layer using p95 latency.

## 2.2 Database Performance

- Frequently accessed fields must have appropriate indexes.
- Queries must retrieve only required fields.
- Avoid unnecessary database queries.
- Prevent N+1 query problems.
- Use pagination for large datasets.
- Use projections and aggregation pipelines where appropriate.
- Monitor slow database queries.
- Avoid unnecessary document population.

## 2.3 Caching Requirements

The system should implement caching for frequently accessed data.

Potential caching candidates:

- Product details.
- Category listings.
- Brand listings.
- Homepage sections.
- Popular products.
- Search suggestions.
- Public configuration data.

Redis will be considered for distributed caching.

Cache invalidation must happen when relevant source data changes.

Cart, inventory, payment, and order information must not rely on stale cache values for authoritative business decisions.

## 2.4 Image Performance

- Product images should be delivered through CDN infrastructure.
- Images should use optimized formats such as WebP or AVIF where supported.
- Generate multiple image sizes.
- Support lazy loading.
- Avoid unnecessarily large image payloads.
- Use appropriate caching headers.

---

# 3. Scalability Requirements

**Requirement ID:** NFR-SCALE

## 3.1 Application Scalability

The application should support horizontal scaling.

Requirements:

- Application instances should remain stateless where possible.
- Session information should be stored outside individual application instances.
- Shared cache infrastructure should be used.
- Background processing should be separated from request handling.
- Database connection pooling must be configured.
- Application instances should support load balancing.

## 3.2 Modular Architecture

NovaCart will use a Modular Monolith architecture.

Each module must:

- Have a clearly defined responsibility.
- Maintain controlled dependencies.
- Expose well-defined service interfaces.
- Avoid unnecessary direct access to other modules' internal implementation.
- Support future extraction into independent services if required.

## 3.3 Database Scalability

- Design schemas for expected access patterns.
- Create indexes for frequent queries.
- Avoid unnecessary document growth.
- Implement pagination.
- Monitor collection sizes.
- Evaluate read replicas when read traffic increases.
- Consider sharding only when justified by workload.

## 3.4 Background Processing

Long-running operations should not block HTTP requests.

Potential background tasks:

- Email delivery.
- Notification delivery.
- Order confirmation messages.
- Invoice generation.
- Image processing.
- Search indexing.
- Inventory reservation expiry.
- Analytics aggregation.
- Refund status synchronization.

A queue-based architecture should be introduced using a suitable job-processing system.

---

# 4. Availability Requirements

**Requirement ID:** NFR-AVAIL

## 4.1 Availability Target

The long-term availability target is 99.9% for production deployments.

This is a design target, not a guaranteed SLA.

## 4.2 Availability Requirements

- The application should recover from temporary failures.
- Health-check endpoints must be available.
- Database connectivity must be monitored.
- Critical external dependencies must have appropriate timeouts.
- Application crashes should be detected.
- Failed instances should be replaceable.
- Deployment should minimize downtime.

## 4.3 Health Checks

The system should expose:

- Liveness endpoint.
- Readiness endpoint.
- Dependency health information.

Example:

GET /health/live

GET /health/ready

Liveness verifies that the application process is running.

Readiness verifies that the application is ready to receive traffic.

---

# 5. Reliability Requirements

**Requirement ID:** NFR-RELIABILITY

## 5.1 Data Reliability

- Important business data must be persisted safely.
- Database operations must handle failures.
- Critical state transitions must be validated.
- Financial transactions must be traceable.
- Order records must preserve historical snapshots.
- Inventory changes must be auditable.

## 5.2 Transaction Management

MongoDB transactions should be used where multiple related database changes must succeed or fail together.

Important use cases:

- Inventory reservation.
- Order creation.
- Payment state updates.
- Refund processing.
- Seller-related financial records.

External payment gateway operations must not be treated as part of a MongoDB transaction.

A saga or equivalent recovery strategy should coordinate multi-system workflows.

## 5.3 Idempotency

Critical operations must support idempotent execution.

Examples:

- Payment webhook processing.
- Order creation.
- Inventory reservation.
- Refund initiation.
- Checkout submission.

Repeated requests with the same idempotency key must not create duplicate business effects.

## 5.4 Failure Handling

- Implement centralized error handling.
- Configure appropriate request timeouts.
- Retry only eligible transient failures.
- Use exponential backoff with jitter where appropriate.
- Avoid infinite retry loops.
- Use dead-letter handling for failed background jobs.
- Record critical failures for investigation.

---

# 6. Security Requirements

**Requirement ID:** NFR-SEC

## 6.1 Authentication Security

- Passwords must be hashed using Argon2id or an appropriately configured bcrypt implementation.
- Passwords must never be stored in plain text.
- Access tokens must have limited lifetimes.
- Refresh tokens must be securely managed and rotated.
- Logout must revoke relevant sessions.
- Password reset tokens must expire.
- Authentication endpoints must be rate-limited.

## 6.2 Authorization Security

- Apply Role-Based Access Control (RBAC).
- Verify resource ownership.
- Apply least-privilege principles.
- Restrict administrative operations.
- Enforce seller-specific access restrictions.
- Never rely exclusively on frontend authorization.

## 6.3 API Security

The application must protect against:

- Cross-Site Scripting (XSS).
- Cross-Site Request Forgery (CSRF), where applicable.
- NoSQL injection.
- Brute-force attacks.
- Broken access control.
- Mass assignment vulnerabilities.
- Insecure direct object references.
- Denial-of-service attacks.
- Malicious file uploads.

## 6.4 HTTP Security

- Use HTTPS in production.
- Configure secure HTTP headers.
- Use Helmet for Express applications.
- Configure CORS using an explicit allowlist.
- Set appropriate cookie security attributes.
- Limit request payload sizes.
- Validate and sanitize untrusted input.

## 6.5 Payment Security

- Use trusted payment gateway providers.
- Never store raw card details.
- Verify payment signatures.
- Validate payment amounts on the backend.
- Verify webhook authenticity.
- Prevent duplicate payment processing.
- Store gateway references instead of sensitive payment credentials.

## 6.6 Secret Management

Sensitive values must not be committed to Git.

Examples:

- Database credentials.
- JWT secrets.
- Payment gateway secrets.
- Email provider credentials.
- Cloud storage credentials.
- Redis credentials.

Use environment variables and a secure secrets-management solution in production.

---

# 7. Database Requirements

**Requirement ID:** NFR-DB

## 7.1 Database Technology

Primary database: MongoDB.

## 7.2 Database Standards

- Use Mongoose schemas.
- Define required fields.
- Configure appropriate validation.
- Add unique indexes where necessary.
- Add compound indexes for common query patterns.
- Use timestamps.
- Avoid unnecessary denormalization.
- Define retention policies for temporary data.
- Maintain database migration and schema-change procedures.

## 7.3 Indexing Strategy

Important collections requiring index planning:

- Users.
- Sellers.
- Products.
- Categories.
- Product variants.
- Inventory.
- Carts.
- Orders.
- Payments.
- Reviews.
- Coupons.
- Notifications.

Indexes must be selected based on actual query patterns rather than added indiscriminately.

## 7.4 Data Integrity

- Use database constraints and indexes where supported.
- Validate references.
- Prevent duplicate SKUs.
- Prevent duplicate transaction references.
- Protect inventory consistency.
- Maintain historical order and payment records.

---

# 8. Concurrency Requirements

**Requirement ID:** NFR-CONCURRENCY

## 8.1 Inventory Concurrency

The system must support simultaneous purchase requests without overselling.

Requirements:

- Use atomic database operations.
- Verify available inventory during reservation.
- Prevent negative stock.
- Use appropriate transaction boundaries.
- Handle concurrent checkout attempts.
- Release expired reservations safely.

## 8.2 Payment Concurrency

- Handle simultaneous payment callbacks safely.
- Prevent duplicate payment captures.
- Prevent duplicate refunds.
- Validate order-payment relationships.
- Maintain consistent payment state transitions.

## 8.3 Order Concurrency

- Prevent duplicate order creation.
- Handle simultaneous cancellation requests.
- Validate allowed order transitions.
- Prevent conflicting updates from multiple actors.

---

# 9. Maintainability Requirements

**Requirement ID:** NFR-MAINT

## 9.1 Code Organization

- Follow modular architecture.
- Use consistent naming conventions.
- Separate routes, controllers, services, models, validators, and middleware.
- Keep business logic out of route handlers.
- Avoid unnecessary code duplication.
- Prefer small, focused functions.

## 9.2 Documentation

Maintain documentation for:

- Project architecture.
- API endpoints.
- Database schemas.
- Business rules.
- Environment variables.
- Deployment procedures.
- Testing procedures.
- Important architectural decisions.

## 9.3 Version Control

- Use Git.
- Maintain meaningful commit messages.
- Use feature branches.
- Protect the main branch.
- Review important changes before merging.

## 9.4 Code Quality

- Follow ESLint rules.
- Use Prettier for formatting.
- Avoid unused variables and unnecessary dependencies.
- Keep functions readable.
- Use centralized constants.
- Maintain reusable utilities.

---

# 10. Observability Requirements

**Requirement ID:** NFR-OBS

## 10.1 Logging

The application must maintain structured logs.

Log levels:

- ERROR
- WARN
- INFO
- DEBUG

Important events:

- Authentication failures.
- Authorization failures.
- Order creation.
- Payment state changes.
- Inventory adjustments.
- Refund operations.
- Background job failures.
- External service failures.

Sensitive information must never appear in logs.

## 10.2 Monitoring

Monitor:

- API response times.
- Request error rates.
- Database response times.
- CPU usage.
- Memory usage.
- Active connections.
- Background queue failures.
- Payment processing failures.
- Inventory reservation failures.

## 10.3 Request Tracing

Each incoming request should have a correlation ID.

The correlation ID should be propagated through relevant internal service calls and background jobs.

This will help trace failures across the application.

## 10.4 Alerting

Critical alerts should be generated for:

- Application downtime.
- Database connectivity failures.
- Abnormal error rates.
- Payment processing failures.
- Queue backlogs.
- Unexpected inventory inconsistencies.

---

# 11. Backup and Disaster Recovery

**Requirement ID:** NFR-DR

## 11.1 Backup Requirements

- Perform automated database backups.
- Use encrypted backup storage.
- Restrict backup access.
- Define backup retention policies.
- Regularly verify backup integrity.
- Test restoration procedures.

## 11.2 Recovery Objectives

Initial production design targets:

| Metric | Target |
|---|---|
| RPO | 15 minutes |
| RTO | 4 hours |

RPO means the maximum acceptable amount of data loss measured in time.

RTO means the target time to restore service after a major failure.

These targets require appropriate infrastructure and backup configuration.

## 11.3 Disaster Recovery

- Maintain documented recovery procedures.
- Identify critical infrastructure dependencies.
- Restore database backups in a controlled environment.
- Verify restored data.
- Validate critical application workflows after recovery.

---

# 12. API Requirements

**Requirement ID:** NFR-API

## 12.1 API Standards

- Use RESTful API conventions.
- Use consistent HTTP methods.
- Use meaningful HTTP status codes.
- Maintain consistent response formats.
- Validate all incoming requests.
- Use pagination for large collections.
- Version APIs when breaking changes are introduced.

## 12.2 API Documentation

Use OpenAPI/Swagger to document:

- Endpoints.
- Request parameters.
- Request bodies.
- Response schemas.
- Authentication requirements.
- Error responses.
- Validation rules.

## 12.3 Rate Limiting

Implement rate limits for sensitive operations.

Examples:

- Login.
- Registration.
- Password recovery.
- OTP requests.
- Search endpoints.
- Public APIs.

Rate limits should be configurable and should work across multiple application instances.

---

# 13. Testing Requirements

**Requirement ID:** NFR-TEST

## 13.1 Unit Testing

Test individual:

- Services.
- Utilities.
- Validators.
- Business logic functions.
- Pricing calculations.
- Permission checks.

## 13.2 Integration Testing

Test:

- API endpoints.
- Database operations.
- Authentication workflows.
- Cart operations.
- Checkout workflows.
- Payment integration.
- Inventory reservation.
- Order lifecycle.

## 13.3 End-to-End Testing

Validate complete customer journeys:

1. Registration.
2. Login.
3. Product discovery.
4. Add to cart.
5. Checkout.
6. Payment.
7. Order confirmation.
8. Delivery tracking.
9. Return request.
10. Refund completion.

## 13.4 Performance Testing

Use appropriate load-testing tools to evaluate:

- Concurrent users.
- Request throughput.
- API latency.
- Database load.
- Checkout performance.
- Inventory contention.

## 13.5 Security Testing

Test:

- Authentication bypass.
- Unauthorized resource access.
- Input injection.
- Token misuse.
- Rate-limit enforcement.
- File upload validation.
- Webhook signature verification.

---

# 14. Deployment Requirements

**Requirement ID:** NFR-DEPLOY

## 14.1 Environment Management

Maintain separate environments:

- Development.
- Testing.
- Staging.
- Production.

Each environment must use appropriate configuration and credentials.

## 14.2 Deployment Standards

- Build reproducible application artifacts.
- Validate environment configuration.
- Run automated tests before deployment.
- Apply database changes safely.
- Support rollback procedures.
- Monitor application health after deployment.

## 14.3 Containerization

Docker should be used to package application services consistently.

Docker Compose may be used for local development infrastructure.

## 14.4 CI/CD

Implement automated pipelines for:

- Code quality checks.
- Linting.
- Automated tests.
- Build verification.
- Deployment.
- Post-deployment health checks.

---

# 15. Accessibility and Compatibility

**Requirement ID:** NFR-ACCESS

- APIs must support consistent JSON communication.
- The backend must support modern browsers through the frontend application.
- Date and time values should use a consistent UTC storage strategy.
- Currency calculations must use precise monetary representations.
- User-facing messages should support localization in the future.
- API contracts should remain backward-compatible where practical.

---

# 16. Resource Management

**Requirement ID:** NFR-RESOURCE

- Configure database connection pooling.
- Set appropriate request timeouts.
- Limit upload sizes.
- Limit request body sizes.
- Avoid memory-intensive synchronous operations.
- Stream large file operations where appropriate.
- Monitor memory consumption.
- Gracefully handle shutdown signals.
- Close database connections during graceful shutdown.

---

# 17. Engineering Quality Targets

The following targets will guide implementation and testing.

| Area | Target |
|---|---|
| Architecture | Modular Monolith |
| Backend Language | JavaScript |
| API Style | REST |
| Validation | Zod |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | JWT + Refresh Sessions |
| Caching | Redis |
| Background Jobs | Queue-based processing |
| Testing | Jest + Supertest |
| API Documentation | Swagger / OpenAPI |
| Containerization | Docker |
| CI/CD | Automated pipelines |
| Logging | Structured logging |
| Security | OWASP-aligned practices |
| Image Delivery | CDN |
| Monitoring | Metrics, logs and alerts |

---

# 18. Non-Functional Acceptance Criteria

The application will be considered ready for production-oriented evaluation when:

1. Performance targets have been tested under a defined workload.
2. Authentication and authorization are secure.
3. Critical business operations maintain data consistency.
4. Concurrent inventory reservations prevent overselling.
5. Payment processing handles duplicate events safely.
6. APIs implement validation and centralized error handling.
7. Database queries are appropriately indexed.
8. Automated tests cover critical workflows.
9. Application logs support debugging.
10. Health checks and monitoring are configured.
11. Backup and recovery procedures have been tested.
12. Deployment and rollback procedures are documented.

---

# 19. Final Statement

This Non-Functional Requirements document establishes the engineering quality standards for NovaCart.

All implementation decisions should consider performance, scalability, reliability, security, maintainability, and operational requirements.

The targets defined in this document will be validated through testing and gradually strengthened as the platform evolves.

---

**Document:** 05-NON-FUNCTIONAL-REQUIREMENTS.md  
**Version:** 1.0.0  
**Status:** Initial Specification  
**Project:** NovaCart