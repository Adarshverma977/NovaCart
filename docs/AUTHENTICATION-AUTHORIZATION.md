# NovaCart – Authentication & Authorization Design

**Project:** NovaCart  
**Document:** Authentication & Authorization Design  
**Version:** 1.0.0  
**Authentication:** JWT + Refresh Sessions  
**Authorization:** Role-Based Access Control (RBAC)  
**Backend:** Node.js + Express.js  
**Database:** MongoDB + Mongoose  
**Validation:** Zod  
**Status:** Initial Security Design

---

# 1. Introduction

## 1.1 Purpose

This document defines the authentication and authorization architecture for NovaCart.

It describes how users authenticate, how sessions are maintained, how access tokens are validated, and how permissions are enforced.

## 1.2 Security Objectives

1. Protect user accounts.
2. Prevent unauthorized access.
3. Secure authentication sessions.
4. Implement role-based access control.
5. Protect sensitive customer and seller data.
6. Prevent token theft and replay where practical.
7. Support secure logout and session revocation.
8. Maintain authentication audit history.

---

# 2. Authentication vs Authorization

## 2.1 Authentication

Authentication verifies the identity of a user.

Example:

A customer enters an email and password. The backend verifies the credentials and establishes an authenticated session.

**Interview definition:** Authentication is the process of verifying who a user is.

## 2.2 Authorization

Authorization determines what an authenticated user is allowed to access or perform.

Example:

A seller can manage their own products, but cannot approve another seller's products.

**Interview definition:** Authorization is the process of determining what an authenticated user is allowed to do.

---

# 3. User Roles

NovaCart supports the following roles:

| Role | Description |
|---|---|
| CUSTOMER | Purchases products |
| SELLER | Manages products and seller operations |
| ADMIN | Manages the marketplace |
| SUPPORT | Handles authorized customer support operations |

Roles are stored in the user record.

A user must not be allowed to assign or modify their own privileged role through normal profile APIs.

Seller registration and approval are separate workflows.

---

# 4. Authentication Architecture

NovaCart will use:

- JWT access tokens.
- Refresh tokens.
- Secure HttpOnly cookies.
- Server-side session records.
- Password hashing.
- Authentication middleware.
- Role-based authorization middleware.

## 4.1 Access Token

An access token is a short-lived JWT used to authenticate API requests.

Planned properties:

| Property | Value |
|---|---|
| Type | JWT |
| Lifetime | 10–15 minutes |
| Storage | In-memory on frontend where practical |
| Transmission | Authorization Bearer header |
| Purpose | API authentication |

Example payload:

```json
{
  "sub": "user_id",
  "sid": "session_id",
  "role": "CUSTOMER",
  "type": "access",
  "iat": 1790000000,
  "exp": 1790000900
}
```

The token must be signed using a securely managed secret or private key.

Sensitive personal information must not be included in the JWT payload.

## 4.2 Refresh Token

A refresh token is used to obtain a new access token after the previous access token expires.

Planned properties:

| Property | Value |
|---|---|
| Type | Opaque random token |
| Lifetime | 7–30 days |
| Storage | Secure HttpOnly cookie |
| Database | Hashed token stored in session record |
| Rotation | Every successful refresh |
| Revocation | Supported |

An opaque refresh token is preferred because it allows server-side session management and straightforward revocation.

---

# 5. Token Storage Strategy

## Access Token

The frontend should keep the access token in application memory where practical.

Avoid storing long-lived authentication credentials in localStorage because JavaScript-accessible storage increases exposure during XSS attacks.

## Refresh Token

The refresh token must be stored in a cookie with:

```http
HttpOnly
Secure
SameSite
Path
```

Cookie configuration must be selected according to the frontend and API deployment topology.

For cross-site deployments, cookie and CORS configuration must be handled carefully.

Refresh endpoints must include appropriate CSRF protection when cookie-based cross-site requests are possible.

---

# 6. Authentication Flow

## 6.1 Registration Flow

1. User submits registration details.
2. Backend validates the request using Zod.
3. Backend checks whether the email already exists.
4. Password is hashed using Argon2id or bcrypt.
5. User record is created with the CUSTOMER role.
6. Email verification process is initiated.
7. Backend returns an appropriate registration response.

The registration API must never accept an arbitrary privileged role from the client.

## 6.2 Login Flow

1. User submits email and password.
2. Backend validates the request.
3. Backend finds the user by normalized email.
4. Backend verifies the password hash.
5. Backend checks account status and login eligibility.
6. Backend creates a session record.
7. Backend generates an access token.
8. Backend creates a refresh token.
9. Backend stores only the refresh token hash in the session record.
10. Backend sets the refresh token cookie.
11. Backend returns the access token and safe user information.

## 6.3 Refresh Token Flow

1. Frontend calls the refresh endpoint.
2. Browser sends the refresh token cookie.
3. Backend validates the session and refresh token.
4. Backend verifies the stored token hash.
5. Backend generates a new access token.
6. Backend rotates the refresh token.
7. Backend updates the stored token hash.
8. Backend sends the new refresh token cookie.
9. Backend returns the new access token.

Old refresh tokens must not remain valid after successful rotation.

## 6.4 Logout Flow

1. User requests logout.
2. Backend identifies the current session.
3. Backend revokes the session.
4. Backend clears the refresh token cookie.
5. Future refresh attempts using that session must fail.

## 6.5 Logout All Devices

1. User requests logout from all devices.
2. Backend identifies the user.
3. All active sessions belonging to that user are revoked.
4. Refresh token cookies are cleared on the current browser.
5. Existing access tokens may remain valid until expiry unless an additional access-token revocation strategy is implemented.

---

# 7. Session Management

NovaCart will maintain server-side session records.

Each session should contain:

- User ID.
- Refresh token hash.
- Token family or rotation identifier.
- Created timestamp.
- Last used timestamp.
- Expiration timestamp.
- Revocation timestamp.
- Optional device information.
- Optional IP metadata.

Session records must not store raw refresh tokens.

## Session Rules

1. A user may have multiple active sessions.
2. Users can view active sessions.
3. Users can revoke individual sessions.
4. Logout revokes the current session.
5. Password reset may revoke all existing sessions.
6. Expired sessions must not be refreshed.
7. Refresh token reuse must be detected where possible.

If refresh token reuse is detected, revoke the affected token family or session chain and require reauthentication.

---

# 8. Password Security

Passwords must never be stored in plain text.

## Password Hashing

Use either:

- Argon2id.
- bcrypt.

Password hashing parameters must be configured according to current security guidance and deployment capacity.

## Password Requirements

The initial password policy should:

- Require a minimum length.
- Allow long passwords.
- Reject commonly compromised passwords where practical.
- Avoid arbitrary periodic password changes.
- Never log passwords.
- Never return password hashes in API responses.

## Password Change Flow

1. User provides current password.
2. Backend verifies current password.
3. Backend validates the new password.
4. Backend hashes the new password.
5. Backend updates the password hash.
6. Other active sessions may be revoked according to security policy.

---

# 9. Forgot Password and Reset Password

## Forgot Password

1. User submits registered email.
2. Backend returns a generic response.
3. Backend generates a cryptographically secure reset token.
4. Backend stores only its hash.
5. Backend sends a reset link through email.
6. Reset token expires after a short period.

The response must not reveal whether an email address is registered.

## Reset Password

1. User opens the reset link.
2. Frontend submits reset token and new password.
3. Backend validates the token.
4. Backend checks expiration and token usage.
5. Backend updates the password hash.
6. Backend marks the reset token as used.
7. Backend revokes existing sessions.
8. User is asked to log in again.

Reset tokens must be single-use.

---

# 10. Email Verification

Email verification confirms ownership of an email address.

Flow:

1. User registers.
2. Backend creates a verification token.
3. Verification email is sent.
4. User opens the verification link.
5. Backend validates the token.
6. Email verification status is updated.
7. Verification token is invalidated.

Verification tokens must expire and must not be reusable.

---

# 11. Role-Based Access Control (RBAC)

NovaCart will use Role-Based Access Control.

## 11.1 Role Permissions

| Resource | Customer | Seller | Admin | Support |
|---|---|---|---|---|
| Own Profile | Yes | Yes | Yes | Yes |
| Browse Products | Yes | Yes | Yes | Yes |
| Manage Own Cart | Yes | No | No | No |
| Manage Own Orders | Yes | No | No | No |
| Manage Own Products | No | Yes | Yes | No |
| Manage Inventory | No | Yes | Yes | No |
| Approve Products | No | No | Yes | No |
| Approve Sellers | No | No | Yes | No |
| Manage Users | No | No | Yes | Limited |
| Manage Support Tickets | Own tickets | Own tickets | Yes | Authorized |

This matrix is an initial policy. Individual endpoints must enforce resource ownership and specific permissions.

## 11.2 Authorization Rules

- A customer can access only their own profile, addresses, cart and orders.
- A seller can manage only their own products and inventory.
- A seller cannot approve their own products.
- Support users receive only the permissions required for support operations.
- Admin-only operations require explicit ADMIN authorization.

---

# 12. Middleware Architecture

Authentication and authorization will be implemented as separate middleware responsibilities.

## Authentication Middleware

Responsibilities:

1. Read the access token from the Authorization header.
2. Verify JWT signature.
3. Validate token expiry.
4. Validate token type.
5. Extract user and session identifiers.
6. Attach authenticated identity to the request.
7. Reject invalid or expired tokens.

## Role Authorization Middleware

Responsibilities:

1. Read the authenticated user's role.
2. Compare it with allowed roles.
3. Reject unauthorized roles.
4. Allow the request to continue when permitted.

## Resource Ownership Validation

Role checks alone are not sufficient.

Example:

A SELLER role does not automatically permit access to every seller's product.

The service must verify that the requested product belongs to the authenticated seller.

---

# 13. Authentication Error Handling

| Scenario | HTTP Status |
|---|---|
| Missing access token | 401 |
| Invalid access token | 401 |
| Expired access token | 401 |
| Invalid credentials | 401 |
| Account suspended | 403 |
| Insufficient role permission | 403 |
| Session revoked | 401 |
| Expired refresh token | 401 |
| Invalid reset token | 400 or 401 |
| Resource ownership violation | 403 or privacy-preserving 404 |

Responses must not expose whether a password, token, or account identifier was individually correct.

---

# 14. Security Threats and Prevention

## 14.1 Cross-Site Scripting (XSS)

Prevention:

- Avoid unsafe HTML rendering.
- Sanitize untrusted content where necessary.
- Apply Content Security Policy.
- Keep refresh tokens in HttpOnly cookies.
- Avoid storing long-lived tokens in JavaScript-accessible storage.

## 14.2 Cross-Site Request Forgery (CSRF)

Prevention:

- Configure SameSite cookies appropriately.
- Validate request origin where appropriate.
- Use CSRF tokens when required by the deployment model.
- Restrict credentialed CORS origins.

## 14.3 Brute Force Attacks

Prevention:

- Rate-limit login attempts.
- Apply progressive delays where appropriate.
- Monitor suspicious authentication activity.
- Avoid revealing whether an email exists.

## 14.4 Token Theft and Replay

Prevention:

- Use short-lived access tokens.
- Rotate refresh tokens.
- Store refresh token hashes.
- Detect refresh token reuse.
- Revoke affected sessions.

## 14.5 Privilege Escalation

Prevention:

- Never trust role values supplied by the client.
- Restrict role changes to authorized administrative workflows.
- Verify permissions on the backend.
- Audit privileged operations.

## 14.6 Session Hijacking

Prevention:

- Use HTTPS.
- Secure refresh cookies.
- Provide session revocation.
- Monitor suspicious session activity.
- Require reauthentication for sensitive account changes.

---

# 15. Authentication Audit Logging

Important security events should be recorded.

Events include:

- Successful login.
- Failed login.
- Logout.
- Logout all sessions.
- Password change.
- Password reset.
- Email verification.
- Session creation.
- Session revocation.
- Refresh token reuse detection.
- Privileged role changes.

Audit logs must not contain passwords, raw tokens, or other authentication secrets.

---

# 16. Account Status Management

Supported account statuses:

| Status | Description |
|---|---|
| ACTIVE | Account is operational |
| SUSPENDED | Account access is restricted |
| PENDING_VERIFICATION | Email verification is pending |
| DEACTIVATED | Account is deactivated |
| DELETED | Account deletion process is completed |

The backend must enforce account status during authentication and authorization.

---

# 17. Implementation-Level Security Checklist

- [ ] Password hashing configured.
- [ ] JWT signing keys securely managed.
- [ ] Access token expiry configured.
- [ ] Refresh token generation implemented.
- [ ] Refresh token hashing implemented.
- [ ] Refresh token rotation implemented.
- [ ] Session records implemented.
- [ ] Logout implemented.
- [ ] Logout all sessions implemented.
- [ ] Authentication middleware implemented.
- [ ] Role authorization middleware implemented.
- [ ] Resource ownership checks implemented.
- [ ] Password reset implemented.
- [ ] Email verification implemented.
- [ ] Login rate limiting configured.
- [ ] CSRF strategy configured.
- [ ] CORS configured.
- [ ] Security audit logging implemented.
- [ ] Refresh token reuse detection implemented.
- [ ] Authentication integration tests completed.

---

# 18. Acceptance Criteria

Authentication and authorization will be considered ready when:

1. Users can register and log in securely.
2. Passwords are never stored in plain text.
3. Access tokens expire as configured.
4. Refresh tokens rotate successfully.
5. Revoked sessions cannot refresh.
6. Logout revokes the active session.
7. Users cannot access other users' private data.
8. Sellers cannot modify other sellers' resources.
9. Admin permissions are protected.
10. Password reset tokens are single-use.
11. Email verification works.
12. Critical security events are logged.
13. Authentication and authorization tests pass.

---

# 19. Final Statement

This document establishes the authentication and authorization security architecture for NovaCart.

All authentication, session management, token handling, authorization, and security middleware implementations must follow this specification.

**Document:** 09-AUTHENTICATION-AUTHORIZATION.md  
**Version:** 1.0.0  
**Status:** Initial Security Design  
**Project:** NovaCart