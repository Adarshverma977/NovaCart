# NovaCart – Security Architecture & Threat Model

**Project:** NovaCart  
**Document:** Security Architecture & Threat Model  
**Version:** 1.0.0  
**Architecture:** Modular Monolith  
**Backend:** Node.js + Express.js  
**Frontend:** React + Vite  
**Database:** MongoDB  
**Authentication:** JWT + Refresh Token Sessions  
**Validation:** Zod  
**Status:** Initial Security Specification

---

# 1. Introduction

## 1.1 Purpose

This document defines the security architecture, threat model, access control policies, authentication protection, payment security, data protection, and security testing requirements for NovaCart.

The objective is to protect the application against unauthorized access, data breaches, fraud, malicious requests, and operational security failures.

## 1.2 Security Objectives

1. Protect customer and seller accounts.
2. Prevent unauthorized access.
3. Protect sensitive personal information.
4. Secure payment processing.
5. Prevent inventory manipulation.
6. Protect administrative operations.
7. Prevent common web application vulnerabilities.
8. Secure external service integrations.
9. Maintain audit records.
10. Support incident detection and recovery.

---

# 2. Security Architecture

NovaCart will follow a defense-in-depth security approach.

Multiple security layers will protect the application instead of relying on a single mechanism.

```text
              Internet
                  |
                  v
             HTTPS / TLS
                  |
                  v
          CDN / WAF / Firewall
                  |
                  v
           Express Security
             Middleware
                  |
          +-------+-------+
          |               |
          v               v
     Authentication   Rate Limiting
          |
          v
     Authorization
          |
          v
     Request Validation
          |
          v
      Business Services
          |
          v
       Database Layer
          |
          v
       MongoDB / Redis
```

Additional security layers:

- Secure session management.
- Payment signature verification.
- Audit logging.
- Input validation.
- File upload restrictions.
- Dependency vulnerability scanning.
- Backup encryption.

---

# 3. Threat Modeling

Threat modeling identifies potential attacks before implementation.

NovaCart will use the STRIDE threat-modeling approach.

## 3.1 STRIDE Categories

| Threat | Description | Example |
|---|---|---|
| Spoofing | Pretending to be another identity | Stolen user session |
| Tampering | Unauthorized data modification | Changing product price |
| Repudiation | Denying an action | Denying an order modification |
| Information Disclosure | Unauthorized information access | Exposing customer addresses |
| Denial of Service | Making the service unavailable | API flooding |
| Elevation of Privilege | Gaining unauthorized permissions | Customer accessing admin APIs |

## 3.2 Important Threat Scenarios

### Customer Account Threats

- Credential theft.
- Brute-force login attempts.
- Session hijacking.
- Unauthorized password reset.
- Account enumeration.

### Seller Threats

- Accessing another seller's products.
- Modifying another seller's inventory.
- Viewing another seller's orders.
- Uploading malicious files.
- Manipulating product prices.

### Payment Threats

- Fake payment success callbacks.
- Forged webhooks.
- Duplicate payment processing.
- Amount manipulation.
- Unauthorized refund requests.
- Replay attacks.

### Admin Threats

- Privilege escalation.
- Unauthorized seller approval.
- Unauthorized refund processing.
- Admin account compromise.
- Sensitive data exposure.

---

# 4. Authentication Security

Authentication will follow Document 09.

## 4.1 Password Security

Requirements:

- Hash passwords using Argon2id or bcrypt.
- Never store plain-text passwords.
- Never log passwords.
- Validate password requirements.
- Use secure password reset tokens.
- Expire password reset tokens.
- Prevent token reuse.
- Apply login rate limiting.

Password hashing parameters must be selected according to current security recommendations and production infrastructure capacity.

## 4.2 JWT Security

Access tokens:

- Short-lived.
- Signed using a secure algorithm.
- Validated on protected endpoints.
- Must include appropriate expiration.
- Must not contain unnecessary sensitive information.

Refresh tokens:

- Use cryptographically secure random values.
- Store only hashes in the database.
- Rotate after successful refresh.
- Revoke when required.
- Detect reuse of rotated tokens.

## 4.3 Session Security

- Use HttpOnly cookies for refresh tokens.
- Enable Secure cookies in production.
- Configure SameSite according to deployment topology.
- Implement session revocation.
- Support logout from all devices.
- Detect suspicious session behavior where appropriate.

---

# 5. Authorization and RBAC

NovaCart will implement Role-Based Access Control.

Supported roles:

- CUSTOMER
- SELLER
- ADMIN
- SUPPORT

## 5.1 Permission Principles

1. Deny access by default.
2. Grant only required permissions.
3. Validate ownership of resources.
4. Never trust frontend role checks.
5. Verify permissions on the backend.
6. Protect privileged operations.
7. Record sensitive administrative actions.

## 5.2 Resource Ownership

Examples:

- A customer can access only their own orders.
- A seller can access only their own products.
- A seller can manage only their own inventory.
- A seller can view only their assigned suborders.
- An admin can perform approved administrative operations.
- Support access must be limited to explicitly granted responsibilities.

Authorization must be checked at the resource level, not only at the route level.

---

# 6. API Security

All APIs must follow secure request-handling practices.

## 6.1 Input Validation

Use Zod to validate:

- Request body.
- Query parameters.
- Route parameters.
- Webhook payloads.
- External service responses where appropriate.

Never assume frontend validation is sufficient.

## 6.2 NoSQL Injection Prevention

Requirements:

- Avoid passing raw user input directly into MongoDB filters.
- Construct database queries from validated fields.
- Restrict allowed filter and sort properties.
- Reject unexpected operators.
- Avoid unsafe dynamic query construction.

## 6.3 Rate Limiting

Apply rate limits to sensitive endpoints.

Examples:

- Login.
- Registration.
- Password reset.
- OTP verification if implemented.
- Product search.
- Checkout.
- Payment operations.
- Support form submissions.

Use stricter limits for authentication and recovery endpoints.

Rate limits must be configured with awareness of proxies and shared network addresses.

## 6.4 Security Headers

Use Helmet and appropriate HTTP security headers.

Requirements include:

- Content Security Policy.
- X-Content-Type-Options.
- Referrer-Policy.
- Frame protection through suitable CSP directives.
- Strict Transport Security in HTTPS production deployments.

Header configuration must be compatible with frontend assets and external providers.

## 6.5 CORS

- Maintain an explicit origin allowlist.
- Avoid unrestricted credentialed CORS.
- Restrict allowed methods.
- Restrict allowed headers.
- Configure credentials only when necessary.

CORS is not a replacement for authentication or authorization.

---

# 7. CSRF and XSS Protection

## 7.1 Cross-Site Request Forgery

If authentication uses cookies, state-changing requests must be protected against CSRF.

Protection strategy may include:

- SameSite cookie policy.
- CSRF tokens where required.
- Origin and Referer validation.
- Restricted CORS configuration.

The final approach depends on the frontend and API domain topology.

## 7.2 Cross-Site Scripting

Protection requirements:

- Avoid rendering untrusted HTML.
- Escape user-generated content.
- Sanitize HTML where rich text is supported.
- Use Content Security Policy.
- Avoid unsafe DOM manipulation.
- Validate uploaded content.

React escaping helps but does not automatically protect unsafe HTML rendering or every third-party integration.

---

# 8. Payment Security

Payment processing is one of the highest-risk areas.

## 8.1 Payment Rules

- Payment orders must be created by the backend.
- Amounts must be calculated by the backend.
- Never trust frontend payment status.
- Never expose payment secrets.
- Verify payment signatures.
- Verify webhook signatures.
- Process duplicate webhook events idempotently.
- Reconcile payment state with the gateway.
- Maintain payment audit records.

## 8.2 Webhook Security

Webhook requirements:

1. Receive the original raw request body.
2. Verify the provider signature.
3. Validate event type and payload.
4. Record the provider event ID.
5. Reject or safely ignore duplicate events.
6. Apply valid state transitions.
7. Persist important changes reliably.
8. Return appropriate responses.

## 8.3 Payment Data Protection

NovaCart should use a payment gateway's hosted or tokenized payment flow.

The application must not store raw card numbers, CVV values, or other prohibited payment authentication data.

---

# 9. Inventory and Order Security

Inventory and order data must be protected from manipulation.

Requirements:

- Use atomic stock updates.
- Prevent negative inventory.
- Validate reservation ownership.
- Validate reservation expiration.
- Prevent duplicate order creation.
- Use idempotency keys for critical operations.
- Validate seller ownership of suborders.
- Restrict order status transitions.
- Maintain inventory movement records.

The backend must recalculate product prices, discounts, taxes, and shipping charges during checkout.

---

# 10. File Upload Security

NovaCart may support:

- Product images.
- Seller documents.
- User profile images.
- Return-related images.

Security requirements:

1. Validate allowed file types.
2. Validate actual file content where practical.
3. Restrict file size.
4. Generate safe filenames.
5. Reject executable content.
6. Avoid trusting filename extensions.
7. Store files in controlled object storage.
8. Use access controls for private documents.
9. Scan uploads where appropriate.
10. Avoid serving untrusted uploads as executable content.

Use Cloudinary or S3 through a controlled storage adapter.

---

# 11. Data Protection and Privacy

NovaCart stores customer, seller, and business information.

## 11.1 Sensitive Information

Examples:

- Email addresses.
- Phone numbers.
- Delivery addresses.
- Password hashes.
- Session information.
- Seller verification documents.
- Order history.

## 11.2 Protection Requirements

- Use HTTPS.
- Restrict database access.
- Encrypt backups.
- Protect secrets.
- Avoid unnecessary data collection.
- Limit access to personal data.
- Avoid logging sensitive information.
- Define retention and deletion policies.
- Provide appropriate account and privacy controls.

## 11.3 Data Access

Access to personal data must follow least-privilege principles.

Support and administrative access must be limited and auditable.

---

# 12. Redis and Infrastructure Security

Redis must not be exposed publicly without appropriate security controls.

Requirements:

- Authentication.
- Private network access.
- Restricted firewall rules.
- Appropriate TLS support where available.
- Access controls.
- Resource limits.
- Monitoring.
- Secure configuration.

MongoDB requirements:

- Authentication enabled.
- Network access restricted.
- TLS enabled for remote connections.
- Least-privilege database users.
- Backups protected.
- Database credentials stored securely.

---

# 13. Dependency and Supply Chain Security

NovaCart uses third-party packages.

Security requirements:

- Review package dependencies.
- Use supported package versions.
- Monitor known vulnerabilities.
- Remove unused dependencies.
- Review package updates.
- Protect package lockfiles.
- Avoid installing untrusted packages.
- Run automated dependency scans.

Production deployments must use reviewed dependency versions.

---

# 14. Logging and Audit Security

Security events should be logged where appropriate.

Examples:

- Failed login attempts.
- Password changes.
- Session revocation.
- Permission changes.
- Seller approval or suspension.
- Product moderation.
- Refund approval.
- Admin actions.
- Payment verification failures.

Audit logs should include:

- Actor identifier.
- Action.
- Target resource.
- Timestamp.
- Outcome.
- Request ID.
- Relevant metadata.

Do not include passwords, raw tokens, payment secrets, or unnecessary personal information in logs.

Audit records should be protected against unauthorized modification.

---

# 15. Security Incident Response

NovaCart should maintain a documented incident response process.

## 15.1 Incident Categories

- Account compromise.
- Data exposure.
- Payment fraud.
- Unauthorized access.
- Service abuse.
- Malware or malicious uploads.
- Infrastructure compromise.

## 15.2 Response Process

1. Detect and report the incident.
2. Classify severity.
3. Contain affected systems.
4. Revoke compromised credentials or sessions.
5. Investigate relevant logs.
6. Restore affected services safely.
7. Assess data integrity.
8. Communicate according to applicable obligations.
9. Document root cause.
10. Implement preventive controls.

Security incidents involving personal data or payments must be handled according to applicable legal and contractual requirements.

---

# 16. Security Testing

Security testing must be part of the regular QA process.

Test categories:

- Authentication bypass.
- Authorization bypass.
- Broken object-level authorization.
- NoSQL injection.
- XSS.
- CSRF.
- Rate-limit bypass.
- Session reuse.
- File upload attacks.
- Payment webhook forgery.
- Replay attacks.
- Privilege escalation.
- Sensitive information exposure.

Security testing must be performed in authorized test environments.

---

# 17. Security Acceptance Criteria

NovaCart security architecture will be considered ready for production review when:

- [ ] Passwords are securely hashed.
- [ ] Access tokens have limited lifetimes.
- [ ] Refresh token rotation is implemented.
- [ ] Session revocation works.
- [ ] RBAC is enforced by the backend.
- [ ] Resource ownership is verified.
- [ ] All request inputs are validated.
- [ ] NoSQL injection protections are implemented.
- [ ] Rate limiting is configured.
- [ ] Security headers are configured.
- [ ] CORS is restricted.
- [ ] CSRF protections are appropriate for cookie usage.
- [ ] XSS protections are implemented.
- [ ] Payment signatures are verified.
- [ ] Webhook processing is idempotent.
- [ ] File uploads are restricted and validated.
- [ ] Secrets are securely managed.
- [ ] Database access is restricted.
- [ ] Audit logging is implemented.
- [ ] Backups are protected.
- [ ] Security tests pass.

---

# 18. Final Statement

This document establishes the security architecture and threat mitigation standards for NovaCart.

Every module must follow the security requirements defined here. Security must be considered during design, implementation, testing, deployment, and maintenance.

**Document:** 15-SECURITY-ARCHITECTURE-AND-THREAT-MODEL.md  
**Version:** 1.0.0  
**Status:** Initial Security Specification  
**Project:** NovaCart