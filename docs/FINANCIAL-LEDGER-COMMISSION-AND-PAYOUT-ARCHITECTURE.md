# NovaCart – Financial Ledger, Commission & Payout Architecture

**Project:** NovaCart  
**Document:** Financial Ledger, Commission & Payout Architecture  
**Version:** 1.0.0  
**Architecture:** Modular Monolith  
**Backend:** Node.js + Express.js  
**Database:** MongoDB  
**Payment Gateway:** Razorpay (Planned)  
**Queue:** BullMQ + Redis  
**Currency:** INR (Indian Rupee)  
**Status:** Initial Financial Architecture Specification

---

# 1. Introduction

## 1.1 Purpose

This document defines the financial architecture of NovaCart.

As a multi-vendor marketplace, NovaCart must manage financial transactions involving customers, sellers, and the platform.

The financial system will track:

- Customer payments.
- Seller earnings.
- Platform commissions.
- Refund adjustments.
- Seller balances.
- Payouts and settlements.
- Financial transaction history.
- Reconciliation records.

## 1.2 Objectives

1. Maintain accurate financial records.
2. Calculate platform commissions.
3. Track seller earnings.
4. Maintain a reliable financial ledger.
5. Handle refunds and financial adjustments.
6. Manage seller payout eligibility.
7. Prevent duplicate financial transactions.
8. Support financial reconciliation.
9. Maintain immutable transaction history.
10. Provide auditable financial reports.

---

# 2. Financial Architecture Overview

NovaCart will use a ledger-based financial architecture.

Every important financial operation must generate corresponding financial ledger entries.

The ledger will act as the internal record of financial movements.

```text
Customer Payment
       |
       v
Payment Verification
       |
       v
Order Financial Processing
       |
       v
Commission Calculation
       |
       v
Financial Ledger
       |
       +------------------+
       |                  |
       v                  v
 Platform Earnings   Seller Earnings
                          |
                          v
                   Settlement Eligibility
                          |
                          v
                     Seller Payout
```

The payment gateway remains authoritative for external payment transaction status.

The NovaCart financial ledger records the platform's internal accounting representation of those transactions.

---

# 3. Financial Modules

The financial architecture will contain the following modules:

| Module | Responsibility |
|---|---|
| Payments | Customer payment processing |
| Commission | Platform commission calculation |
| Ledger | Financial transaction records |
| Seller Earnings | Seller balance and earnings |
| Refunds | Refund-related financial adjustments |
| Settlements | Seller settlement eligibility |
| Payouts | Seller payment transfers |
| Reconciliation | Comparison of internal and external records |

Each module must have clearly defined responsibilities.

---

# 4. Financial Data Principles

The following rules are mandatory.

## 4.1 Store Money in Integer Minor Units

All monetary values must be stored as integer paise.

Example:

```javascript
const amountInRupees = 1500;
const amountInPaise = 150000;
```

Avoid floating-point calculations for financial values.

## 4.2 Immutable Financial Records

Once a financial ledger entry has been posted, it must not be directly edited or deleted.

Corrections must be made through compensating entries.

## 4.3 Idempotency

Every financial operation must support idempotency.

A duplicate webhook or background job must not create duplicate ledger entries or payouts.

## 4.4 Transactional Consistency

Related financial records must be written atomically where possible using MongoDB transactions.

Financial processing must be safe under concurrent requests.

## 4.5 Auditability

Every financial movement must have:

- A unique transaction reference.
- Related order or payment reference.
- Relevant seller reference, where applicable.
- Amount.
- Transaction type.
- Timestamp.
- Source event.
- Idempotency reference.

---

# 5. Double-Entry Ledger Architecture

NovaCart should use a double-entry accounting model for its internal financial ledger.

Each posted journal transaction must contain balanced debit and credit entries.

The total debit amount must equal the total credit amount.

```text
Total Debits = Total Credits
```

## 5.1 Example Ledger Accounts

| Account | Purpose |
|---|---|
| Gateway Clearing | Funds recorded as received through payment gateway |
| Seller Payable | Amount owed to sellers |
| Platform Commission Revenue | Platform commission earned |
| Refund Payable | Refund amount owed to customers |
| Payout Clearing | Seller payout processing |
| Gateway Fees Expense | Applicable payment gateway fees |
| Adjustment Account | Authorized financial corrections |

The exact account chart must be finalized with the intended accounting and settlement model.

## 5.2 Example: Customer Payment

Suppose a customer pays ₹1,000.

Illustrative accounting entries:

| Account | Debit | Credit |
|---|---:|---:|
| Gateway Clearing | ₹1,000 | — |
| Order Payment Clearing | — | ₹1,000 |

This records the payment received by the platform's payment processing flow.

## 5.3 Example: Commission Allocation

Suppose:

- Order value: ₹1,000
- Platform commission: ₹100
- Seller share: ₹900

Illustrative allocation:

| Account | Debit | Credit |
|---|---:|---:|
| Order Payment Clearing | ₹1,000 | — |
| Platform Commission Revenue | — | ₹100 |
| Seller Payable | — | ₹900 |

Total debits and credits are both ₹1,000.

Actual journal timing must follow the finalized payment capture, fulfillment, refund, and settlement policies.

---

# 6. Commission Management

NovaCart earns revenue by charging sellers a commission on eligible sales.

## 6.1 Commission Rules

The system may support:

- Global commission.
- Category-specific commission.
- Seller-specific commission.
- Product-specific commission.

Suggested rule priority:

1. Product-specific commission.
2. Seller-specific commission.
3. Category-specific commission.
4. Global default commission.

The selected rule and its version must be recorded for each applicable transaction.

## 6.2 Commission Calculation

Example:

```text
Product Selling Price = ₹2,000
Commission Rate       = 10%

Platform Commission   = ₹200
Seller Gross Share    = ₹1,800
```

This example excludes applicable taxes, shipping charges, discounts, gateway fees, and refund adjustments.

## 6.3 Commission Calculation Rules

- Calculate commission on the configured eligible amount.
- Store commission rate and calculated amount.
- Use integer paise for all calculations.
- Define rounding rules.
- Preserve historical commission values.
- Record refund-related commission reversals.
- Prevent unauthorized commission configuration changes.

## 6.4 Commission Snapshot

Every financial transaction must preserve:

- Applied commission rule ID.
- Applied commission rate.
- Commission base amount.
- Commission amount.
- Seller share.
- Calculation timestamp.

Historical transactions must not change when commission configuration changes.

---

# 7. Seller Earnings Management

Seller earnings represent the amount payable to a seller after applicable financial allocations and adjustments.

## 7.1 Seller Earnings Components

Seller earnings may include:

- Eligible product sales.
- Shipping adjustments, where applicable.
- Platform commission deductions.
- Refund adjustments.
- Other authorized financial adjustments.

## 7.2 Seller Balance Categories

NovaCart should distinguish between:

| Balance | Meaning |
|---|---|
| Pending Earnings | Earnings not yet eligible for settlement |
| Available Earnings | Earnings eligible for payout |
| Processing Payout | Amount currently being transferred |
| Paid Earnings | Amount successfully settled |
| Adjustments | Refunds and other financial corrections |

These balances should be derived from ledger entries and payout records.

A mutable cached balance may be maintained for performance, but the ledger must remain authoritative.

## 7.3 Seller Earnings Example

```text
Eligible Seller Sales       = ₹10,000
Platform Commission         = ₹1,000
Refund Adjustment           = ₹500

Net Seller Earnings         = ₹8,500
```

The actual payout eligibility may be lower if orders are still within their settlement holding period.

---

# 8. Seller Settlement Eligibility

A successful customer payment does not automatically make the seller's earnings available for payout.

Settlement eligibility must consider:

- Order fulfillment status.
- Delivery confirmation.
- Return eligibility window.
- Pending return requests.
- Refunds.
- Disputes or chargebacks.
- Seller account status.
- Applicable business rules.

## 8.1 Settlement Workflow

```text
Payment Captured
       |
       v
Order Fulfillment
       |
       v
Order Delivered
       |
       v
Eligibility Evaluation
       |
       +------------------+
       |                  |
       v                  v
   Eligible           Not Eligible
       |                  |
       v                  v
Available Balance    Pending Balance
       |
       v
Payout Processing
```

The holding period and release rules must be configurable.

---

# 9. Seller Payout Architecture

Seller payouts transfer eligible earnings to the seller's registered bank account or another approved settlement destination.

## 9.1 Payout Methods

The initial payout method may use a suitable payout provider or supported banking integration.

The provider must be selected after reviewing:

- Availability.
- Business eligibility.
- Supported payout methods.
- Fees.
- API capabilities.
- Compliance requirements.
- Webhook support.

No payout provider is finalized in this document.

## 9.2 Payout Workflow

```text
Available Seller Balance
          |
          v
   Payout Request
          |
          v
 Eligibility Validation
          |
          v
  Amount Reservation
          |
          v
 Payout Provider Request
          |
     +----+-----+
     |          |
     v          v
  Success    Failure
     |          |
     v          v
  Completed  Release or
             Reconcile
```

## 9.3 Payout Statuses

| Status | Description |
|---|---|
| REQUESTED | Payout requested |
| PENDING | Awaiting processing |
| PROCESSING | Provider is processing payout |
| COMPLETED | Payout successfully completed |
| FAILED | Payout failed |
| ON_HOLD | Payout temporarily blocked |
| CANCELLED | Payout cancelled before completion |

State transitions must be validated by the backend.

## 9.4 Payout Safety Rules

- Validate seller identity and payout destination.
- Verify available balance.
- Reserve funds before processing.
- Use idempotency keys.
- Prevent duplicate payout requests.
- Verify provider responses and webhooks.
- Do not mark payouts completed based only on frontend callbacks.
- Release reservations safely after confirmed failure.
- Reconcile uncertain provider outcomes before retrying.

---

# 10. Refund Accounting

Refunds must create corresponding financial ledger entries.

Refunds may be:

- Full refunds.
- Partial refunds.
- Item-level refunds.
- Seller-suborder-level refunds.

## 10.1 Refund Example

Suppose a customer receives a ₹1,000 refund.

Illustrative accounting entry:

| Account | Debit | Credit |
|---|---:|---:|
| Seller Payable / Relevant Refund Allocation | ₹900 | — |
| Platform Commission Reversal | ₹100 | — |
| Refund Payable | — | ₹1,000 |

The allocation depends on the original transaction and the platform's refund policy.

## 10.2 Refund Rules

- Refunds must reference the original payment.
- Partial refunds must be supported.
- Duplicate refund requests must be prevented.
- Refund amounts cannot exceed the refundable amount.
- Commission adjustments must follow the configured policy.
- Refund status must be tracked independently.
- Ledger entries must not be deleted after refunds.

---

# 11. Financial Database Design

Suggested collections:

## 11.1 `ledgerAccounts`

Stores internal financial accounts.

Suggested fields:

- accountCode
- accountName
- accountType
- currency
- status
- createdAt
- updatedAt

## 11.2 `ledgerTransactions`

Stores journal transaction headers.

Suggested fields:

- transactionReference
- transactionType
- sourceType
- sourceId
- idempotencyKey
- currency
- status
- description
- postedAt
- createdAt

## 11.3 `ledgerEntries`

Stores individual debit and credit entries.

Suggested fields:

- transactionId
- accountId
- sellerId
- entryType
- amount
- currency
- createdAt

`entryType` must be either DEBIT or CREDIT.

Every posted transaction must balance.

## 11.4 `commissionRules`

Stores commission configuration.

Suggested fields:

- ruleName
- scope
- scopeReference
- commissionRate
- effectiveFrom
- effectiveUntil
- status
- createdBy
- createdAt

## 11.5 `commissionTransactions`

Stores calculated commission snapshots.

Suggested fields:

- sellerId
- orderId
- sellerOrderId
- commissionRuleId
- commissionRate
- commissionBaseAmount
- commissionAmount
- sellerShareAmount
- status
- createdAt

## 11.6 `sellerLedgerEntries`

This may be implemented as a seller-specific view or sub-ledger derived from the main ledger.

It must not create a second independent financial source of truth.

## 11.7 `payouts`

Suggested fields:

- sellerId
- payoutReference
- amount
- currency
- status
- destinationReference
- providerReference
- idempotencyKey
- failureReason
- requestedAt
- completedAt

Sensitive bank account details must not be stored unnecessarily.

## 11.8 `payoutReconciliations`

Suggested fields:

- payoutId
- providerReference
- internalStatus
- providerStatus
- reconciliationStatus
- discrepancyReason
- checkedAt

## 11.9 Database Relationships

```text
Seller
  |
  +---- Seller Orders
  |
  +---- Commission Transactions
  |
  +---- Ledger Entries
  |
  +---- Payouts
          |
          +---- Payout Reconciliations

Payment
  |
  +---- Ledger Transaction
          |
          +---- Ledger Entries

Refund
  |
  +---- Ledger Transaction
          |
          +---- Ledger Entries
```

All relationships must use stable database references.

---

# 12. Financial Transaction Processing

Financial processing must be atomic and idempotent.

Recommended workflow:

1. Receive a verified business event.
2. Validate event identity and source.
3. Check idempotency key.
4. Load the original financial records.
5. Calculate applicable financial allocation.
6. Create a ledger transaction.
7. Create balanced ledger entries.
8. Update relevant derived balances or reservations.
9. Record processing completion.
10. Publish follow-up events through the transactional outbox.

MongoDB transactions should be used where supported.

External provider calls must not be performed inside long-running database transactions.

Use a recoverable state machine or saga-style workflow when an operation spans MongoDB and an external payout provider.

---

# 13. Reconciliation Architecture

Reconciliation compares NovaCart's internal financial records with external payment and payout provider records.

## 13.1 Payment Reconciliation

Compare:

- Internal payment records.
- Gateway payment records.
- Captured amounts.
- Refund amounts.
- Gateway transaction references.

## 13.2 Payout Reconciliation

Compare:

- Internal payout records.
- Provider payout records.
- Transfer references.
- Amounts.
- Final payout statuses.

## 13.3 Reconciliation Statuses

| Status | Meaning |
|---|---|
| MATCHED | Internal and provider records match |
| MISMATCHED | Financial details differ |
| MISSING_INTERNAL | Provider record has no internal match |
| MISSING_PROVIDER | Internal record has no provider match |
| PENDING_REVIEW | Requires investigation |

## 13.4 Reconciliation Workflow

```text
Fetch Provider Records
          |
          v
Match Internal Records
          |
          v
 Compare Amounts and Status
          |
     +----+-----+
     |          |
     v          v
  Matched    Mismatch
     |          |
     v          v
  Completed  Investigation
```

Reconciliation must not silently modify financial records.

Any correction must generate an authorized adjustment or compensating ledger transaction.

---

# 14. Financial APIs

Proposed endpoints:

## 14.1 Seller Financial APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/seller/earnings/summary` | Earnings overview |
| GET | `/api/v1/seller/earnings/transactions` | Financial history |
| GET | `/api/v1/seller/commissions` | Commission history |
| GET | `/api/v1/seller/payouts` | Payout history |
| POST | `/api/v1/seller/payouts` | Request payout |
| GET | `/api/v1/seller/payouts/:id` | Payout details |

## 14.2 Admin Financial APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/admin/financial/overview` | Financial overview |
| GET | `/api/v1/admin/financial/ledger` | Ledger history |
| GET | `/api/v1/admin/financial/commissions` | Commission records |
| GET | `/api/v1/admin/financial/payouts` | Payout management |
| PATCH | `/api/v1/admin/financial/payouts/:id/hold` | Hold payout |
| GET | `/api/v1/admin/financial/reconciliation` | Reconciliation records |
| POST | `/api/v1/admin/financial/adjustments` | Authorized adjustment |

These endpoints must enforce strict authorization and input validation.

Financial adjustment APIs must require a reason and generate audit records.

---

# 15. Background Jobs

BullMQ will support asynchronous financial processing.

Suggested jobs:

- `processCommission`
- `releaseSellerEarnings`
- `processSellerPayout`
- `reconcilePayments`
- `reconcilePayouts`
- `processRefundAdjustment`
- `retryUncertainPayout`
- `verifyFinancialConsistency`

Jobs must be idempotent and recoverable.

Financial jobs must not blindly retry operations that may already have succeeded externally.

---

# 16. Security Requirements

- Protect financial APIs using RBAC.
- Restrict seller financial data to the authenticated seller.
- Protect payout destination information.
- Never store payment card details.
- Protect provider credentials.
- Verify provider webhook signatures.
- Use idempotency keys.
- Prevent duplicate payouts.
- Keep ledger entries immutable.
- Record financial adjustments.
- Audit privileged operations.
- Apply rate limits to payout requests.
- Validate all monetary amounts on the backend.
- Do not trust client-supplied balances or commission values.

---

# 17. Testing Strategy

Important test scenarios:

## Ledger Tests

- Every posted journal transaction balances.
- Duplicate financial events do not create duplicate entries.
- Posted ledger entries cannot be edited or deleted.
- Reversal entries correctly compensate original entries.
- Invalid financial transactions are rejected.

## Commission Tests

- Global commission calculation.
- Category-specific commission.
- Seller-specific commission.
- Product-specific commission.
- Commission rule priority.
- Historical commission preservation.
- Rounding and paise calculations.

## Payout Tests

- Payout request validation.
- Insufficient balance handling.
- Concurrent payout prevention.
- Duplicate payout prevention.
- Provider success handling.
- Provider failure handling.
- Uncertain provider outcome handling.
- Payout reconciliation.

## Refund Tests

- Full refund.
- Partial refund.
- Item-level refund.
- Duplicate refund prevention.
- Commission reversal.
- Refund ledger balancing.

---

# 18. Acceptance Criteria

- [ ] Financial architecture is documented.
- [ ] Financial data principles are defined.
- [ ] Double-entry ledger model is defined.
- [ ] Financial account categories are proposed.
- [ ] Commission calculation rules are documented.
- [ ] Seller earnings model is defined.
- [ ] Settlement eligibility rules are documented.
- [ ] Payout workflow is documented.
- [ ] Refund accounting is documented.
- [ ] Financial database collections are proposed.
- [ ] Idempotency and transaction requirements are defined.
- [ ] Payment reconciliation is documented.
- [ ] Payout reconciliation is documented.
- [ ] Financial APIs are proposed.
- [ ] Background jobs are defined.
- [ ] Security requirements are documented.
- [ ] Testing scenarios are defined.

---

# 19. Final Statement

This document establishes the initial financial architecture for NovaCart.

The financial system must prioritize correctness, traceability, idempotency, and auditability.

The ledger must remain the authoritative internal financial record. Seller balances, commission summaries, and payout eligibility must be derived from reliable financial transactions.

Before production deployment, the accounting model, tax treatment, settlement rules, payment-provider capabilities, and applicable regulatory requirements must be reviewed and validated with qualified financial and compliance professionals.

**Document:** 20-FINANCIAL-LEDGER-COMMISSION-AND-PAYOUT-ARCHITECTURE.md  
**Version:** 1.0.0  
**Status:** Initial Financial Architecture Specification  
**Project:** NovaCart