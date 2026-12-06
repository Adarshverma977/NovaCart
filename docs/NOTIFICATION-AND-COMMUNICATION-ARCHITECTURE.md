# NovaCart – Notification & Communication Architecture

**Project:** NovaCart  
**Document:** Notification & Communication Architecture  
**Version:** 1.0.0  
**Backend:** Node.js + Express.js  
**Database:** MongoDB  
**Queue:** BullMQ + Redis  
**Communication Channels:** Email, In-App Notifications  
**Future Channel:** SMS / Push Notifications  
**Architecture:** Modular Monolith  
**Status:** Initial Notification Specification

---

# 1. Introduction

## 1.1 Purpose

This document defines the notification and communication architecture for NovaCart.

The system will deliver important information to customers, sellers, and administrators through appropriate communication channels.

## 1.2 Objectives

1. Notify customers about important order events.
2. Send payment and refund updates.
3. Notify sellers about new orders.
4. Notify administrators about important operational events.
5. Provide an in-app notification center.
6. Support email notifications.
7. Manage user notification preferences.
8. Process notifications asynchronously.
9. Handle temporary delivery failures.
10. Prevent duplicate notifications.

---

# 2. Notification Architecture

NovaCart will use an event-driven notification architecture.

Business modules will publish events when important activities occur. The Notification module will consume relevant events and deliver notifications through configured channels.

## 2.1 High-Level Architecture

```text
Business Modules
       |
       v
   Domain Events
       |
       v
  Transactional Outbox
       |
       v
  Event Dispatcher
       |
       v
Notification Service
       |
       v
  Notification Queue
       |
       v
  BullMQ Workers
       |
       +----------------+
       |                |
       v                v
    Email          In-App Store
   Provider          MongoDB
       |                |
       v                v
 Customer Inbox   Notification Center
```

## 2.2 Notification Module Structure

```text
modules/
  notifications/
    notification.routes.js
    notification.controller.js
    notification.service.js
    notification.repository.js
    notification.validation.js
    notification.model.js
    notification.constants.js
    notification.mapper.js
```

The module will own notification records, preferences, templates coordination, and delivery status.

---

# 3. Notification Types

NovaCart will support the following notification categories.

## 3.1 Account Notifications

- Account registration confirmation.
- Email verification.
- Password reset.
- Password changed.
- New login or suspicious session alert where appropriate.
- Account status updates.

## 3.2 Order Notifications

- Order placed.
- Order confirmed.
- Order cancelled.
- Order partially cancelled.
- Order shipped.
- Shipment out for delivery.
- Order delivered.
- Return request received.
- Return approved or rejected.

## 3.3 Payment Notifications

- Payment successful.
- Payment failed.
- Payment pending.
- Refund initiated.
- Refund successful.
- Refund failed.

## 3.4 Seller Notifications

- New seller application.
- Seller application approved.
- Seller application rejected.
- New seller suborder.
- Product approval or rejection.
- Low inventory warning.
- Return request received.
- Refund-related action required.

## 3.5 Admin Notifications

- New seller application.
- Suspicious account activity.
- Important payment processing failures.
- Unusual operational errors.
- Inventory or order processing issues.
- Support escalation.

---

# 4. Communication Channels

## 4.1 Email Notifications

Email will be used for important transactional communications.

Examples:

- Account verification.
- Password reset.
- Order confirmation.
- Payment confirmation.
- Shipment updates.
- Refund confirmation.
- Seller application updates.

An external email provider will be integrated through an email adapter.

## 4.2 In-App Notifications

Customers, sellers, and administrators will receive notifications inside their dashboards.

Examples:

- New order update.
- Product approval status.
- Return status.
- Account activity.
- Refund update.

In-app notifications will be stored in MongoDB.

## 4.3 SMS Notifications

SMS may be introduced later for selected high-priority transactional updates.

This channel will require an appropriate provider, user consent, delivery-cost planning, and applicable regulatory compliance.

## 4.4 Push Notifications

Browser or mobile push notifications may be introduced in a future phase.

They are not required for the initial release.

---

# 5. Notification Event Catalog

The following events will trigger notifications.

| Event | Customer | Seller | Admin |
|---|---|---|---|
| UserRegistered | Yes | — | — |
| EmailVerified | Yes | — | — |
| SellerApplicationSubmitted | — | Yes | Yes |
| SellerApproved | — | Yes | — |
| SellerRejected | — | Yes | — |
| OrderCreated | Yes | Yes | Optional |
| PaymentCaptured | Yes | — | Optional |
| PaymentFailed | Yes | — | Optional |
| OrderConfirmed | Yes | Yes | — |
| ShipmentDispatched | Yes | Yes | — |
| OrderDelivered | Yes | Yes | — |
| ReturnRequested | Yes | Yes | Optional |
| RefundInitiated | Yes | — | Optional |
| RefundCompleted | Yes | — | — |
| ProductApproved | — | Yes | — |
| ProductRejected | — | Yes | — |
| LowInventory | — | Yes | Optional |

The exact recipients and channels will be configured per event.

---

# 6. Notification Data Model

A notification record should support:

- Recipient user ID.
- Notification type.
- Title.
- Message.
- Related entity type.
- Related entity ID.
- Read status.
- Read timestamp.
- Created timestamp.
- Optional metadata.

Example:

```json
{
  "userId": "user_id",
  "type": "ORDER_CONFIRMED",
  "title": "Order Confirmed",
  "message": "Your order has been confirmed.",
  "entityType": "ORDER",
  "entityId": "order_id",
  "isRead": false,
  "readAt": null
}
```

Notification records must not contain unnecessary sensitive information.

---

# 7. Notification Preferences

Users should be able to manage supported notification preferences.

Examples:

- Order updates.
- Payment updates.
- Promotional emails.
- Product announcements.
- Seller operational alerts.

Preference rules:

1. Essential transactional notifications must remain reliable.
2. Promotional communications must respect user consent.
3. Users must be able to unsubscribe from eligible marketing emails.
4. Preference changes must be saved securely.
5. Unavailable channels must not be presented as configurable.
6. Legal and security-related notifications must follow applicable requirements.

---

# 8. Email Template Architecture

Email templates must be reusable and consistent.

Suggested template structure:

```text
infrastructure/
  email/
    templates/
      account/
        email-verification.html
        password-reset.html

      orders/
        order-confirmation.html
        shipment-update.html
        order-delivered.html

      payments/
        payment-success.html
        payment-failed.html
        refund-update.html

      sellers/
        seller-approved.html
        seller-rejected.html
        new-order.html
```

## 8.1 Email Template Standards

- Consistent NovaCart branding.
- Responsive email layout.
- Clear subject lines.
- Plain-text fallback.
- Safe dynamic content escaping.
- No unnecessary personal data.
- Clear action links.
- Valid expiration information for sensitive links.

Templates must not expose internal identifiers or secrets unnecessarily.

---

# 9. Background Processing

Notifications will be delivered asynchronously using BullMQ.

Suggested queues:

```text
notificationQueue
emailQueue
```

Processing workflow:

1. Receive a business event.
2. Validate the event payload.
3. Identify intended recipients.
4. Check notification preferences.
5. Create in-app notification where applicable.
6. Queue email delivery where applicable.
7. Process delivery asynchronously.
8. Record delivery status.
9. Retry eligible failures.
10. Record permanent failures for investigation.

Notification creation and email delivery should be independently recoverable.

---

# 10. Retry and Failure Handling

External email providers may temporarily fail.

Retry strategy:

- Retry temporary network failures.
- Retry provider rate-limit responses according to provider guidance.
- Use exponential backoff.
- Apply a maximum attempt count.
- Record permanent failures.
- Support manual investigation and safe reprocessing.

Permanent failures must not be retried indefinitely.

Duplicate delivery should be minimized through idempotency keys and event-level deduplication.

---

# 11. Notification API Design

Proposed endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/notifications` | Get notifications |
| GET | `/api/v1/notifications/unread-count` | Get unread count |
| PATCH | `/api/v1/notifications/:id/read` | Mark one notification as read |
| PATCH | `/api/v1/notifications/read-all` | Mark all as read |
| DELETE | `/api/v1/notifications/:id` | Delete notification |
| GET | `/api/v1/notification-preferences` | Get preferences |
| PATCH | `/api/v1/notification-preferences` | Update preferences |

All endpoints must enforce authentication and recipient ownership.

Pagination must be supported for notification listing.

---

# 12. Notification Center UI

The frontend will provide a notification center.

## 12.1 Customer UI

- Notification bell icon.
- Unread count.
- Notification dropdown.
- Notification listing page.
- Read/unread indicators.
- Related order links.
- Mark as read.
- Mark all as read.

## 12.2 Seller UI

- New order alerts.
- Product approval updates.
- Inventory warnings.
- Return requests.
- Account status updates.

## 12.3 Admin UI

- Seller application alerts.
- Operational alerts.
- Payment and refund alerts.
- Support escalations.

All notification views must respect the authenticated user's permissions.

---

# 13. Real-Time Notification Support

The initial implementation may use normal API polling or refresh-on-navigation behavior.

Real-time delivery may later be introduced using:

- WebSockets.
- Server-Sent Events.

A real-time transport must not replace MongoDB as the persistent source of notification history.

If real-time delivery is added, users must still be able to retrieve missed notifications after reconnecting.

---

# 14. Security and Privacy

Notification security requirements:

- Authenticate notification endpoints.
- Restrict access to recipient-owned notifications.
- Validate notification IDs.
- Escape untrusted content in email templates.
- Avoid sensitive data in messages.
- Secure password reset links.
- Protect email provider credentials.
- Apply rate limits to notification-related endpoints.
- Audit privileged notification actions.
- Respect consent and unsubscribe preferences.

Notifications must never expose another user's order or account information.

---

# 15. Monitoring and Analytics

Monitor:

- Total notifications generated.
- Email delivery success rate.
- Email delivery failure rate.
- Queue backlog.
- Average delivery latency.
- Retry counts.
- Permanently failed jobs.
- Duplicate event detection.

Delivery metrics should be available for operational monitoring.

Avoid collecting unnecessary personal information in analytics.

---

# 16. Testing Strategy

Important test scenarios:

- Create notification after order confirmation.
- Send email after successful payment.
- Notify the correct seller for a seller suborder.
- Prevent notifications from reaching unrelated users.
- Respect notification preferences.
- Mark notifications as read.
- Mark all notifications as read.
- Handle duplicate business events.
- Retry temporary provider failures.
- Stop retrying permanent failures.
- Handle email provider downtime.
- Verify email template content.
- Prevent sensitive information exposure.

Critical notification workflows must have automated integration tests.

---

# 17. Acceptance Criteria

The notification architecture is ready for implementation when:

- [ ] Notification categories are defined.
- [ ] Communication channels are defined.
- [ ] Business events are identified.
- [ ] Recipient rules are defined.
- [ ] Notification data model is documented.
- [ ] Notification preferences are documented.
- [ ] Email templates are planned.
- [ ] BullMQ queues are defined.
- [ ] Retry strategy is established.
- [ ] Idempotency requirements are defined.
- [ ] Notification APIs are documented.
- [ ] Customer, seller, and admin UI requirements are defined.
- [ ] Security and privacy requirements are documented.
- [ ] Monitoring requirements are established.
- [ ] Testing scenarios are defined.

---

# 18. Final Statement

This document establishes the notification and communication architecture for NovaCart.

All notification workflows must follow the project's event-driven architecture, security standards, user preferences, and reliability requirements.

**Document:** 17-NOTIFICATION-AND-COMMUNICATION-ARCHITECTURE.md  
**Version:** 1.0.0  
**Status:** Initial Notification Specification  
**Project:** NovaCart