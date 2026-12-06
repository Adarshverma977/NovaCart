# NovaCart – Analytics & Reporting Architecture

**Project:** NovaCart  
**Document:** Analytics & Reporting Architecture  
**Version:** 1.0.0  
**Architecture:** Modular Monolith  
**Backend:** Node.js + Express.js  
**Database:** MongoDB  
**Caching:** Redis  
**Frontend:** React + Recharts  
**Status:** Initial Architecture Specification

---

# 1. Introduction

## 1.1 Purpose

This document defines the analytics and reporting architecture for NovaCart.

The analytics system will help customers, sellers, and administrators understand relevant platform activity and business performance.

It will provide dashboards, reports, key performance indicators (KPIs), and historical insights.

## 1.2 Objectives

- Provide customer activity insights where useful.
- Provide seller sales and product reports.
- Provide administrators with marketplace-wide analytics.
- Monitor revenue and order performance.
- Track product performance.
- Analyze sales trends.
- Provide date-based filtering.
- Support efficient MongoDB aggregation queries.
- Reduce expensive repeated database queries through caching.
- Maintain accurate and consistent financial metrics.

---

# 2. Analytics Architecture

NovaCart will initially use MongoDB as the primary source for analytics.

The analytics module will read data from existing business collections rather than becoming the owner of orders, products, payments, or inventory.

## 2.1 High-Level Architecture

```text
Business Modules
      |
      v
MongoDB Collections
      |
      v
Analytics Service
      |
      v
Aggregation Pipelines
      |
      v
Metrics and Reports
      |
      v
Redis Cache
      |
      v
Analytics APIs
      |
      v
React Dashboards
```

## 2.2 Data Sources

| Module | Analytics Data |
|---|---|
| Users | Registration and customer growth |
| Sellers | Seller growth and activity |
| Products | Product performance |
| Orders | Order volume and status |
| Payments | Payment performance |
| Refunds | Refund metrics |
| Inventory | Stock availability |
| Reviews | Product ratings |
| Seller Ledger | Seller earnings and adjustments |
| Payouts | Seller settlement information |

The source collections remain authoritative for their respective business data.

---

# 3. Analytics Categories

NovaCart will support three primary analytics areas.

## 3.1 Customer Analytics

Customer-facing analytics will focus on personal shopping activity.

Possible dashboard information:

- Total orders placed.
- Completed orders.
- Cancelled orders.
- Total spending.
- Recent purchases.
- Frequently purchased categories.
- Wishlist activity.

Customers must only access their own analytics.

## 3.2 Seller Analytics

Seller analytics will help sellers understand their store performance.

Dashboard metrics:

- Total sales.
- Total orders.
- Pending orders.
- Completed orders.
- Cancelled orders.
- Total products.
- Active products.
- Low-stock products.
- Top-selling products.
- Average order value.
- Return rate.
- Commission deductions.
- Refund adjustments.
- Net eligible earnings.
- Payout history.

Seller reports must only include data belonging to the authenticated seller.

## 3.3 Admin Analytics

Admin analytics will provide marketplace-wide business insights.

Dashboard metrics:

- Total registered customers.
- Total active customers.
- Total sellers.
- Pending seller applications.
- Total products.
- Active products.
- Total orders.
- Completed orders.
- Cancelled orders.
- Gross merchandise value.
- Captured payment amount.
- Refund amount.
- Platform commission revenue.
- Seller settlement amount.
- Average order value.
- Top-performing categories.
- Top-selling products.
- Sales trends.
- Seller performance.

---

# 4. Key Performance Indicators (KPIs)

KPIs must have clear definitions to avoid inconsistent calculations across dashboards.

## 4.1 Total Orders

Number of valid orders created during the selected period.

Cancelled or failed orders should be separately reported rather than silently mixed into successful order counts.

## 4.2 Gross Merchandise Value (GMV)

GMV represents the value of merchandise sold during a selected period according to the platform's defined business policy.

A consistent policy must specify treatment of discounts, cancellations, returns, taxes, and shipping.

GMV must not be confused with platform revenue.

## 4.3 Average Order Value (AOV)

Average Order Value:

```text
AOV = Eligible Order Value / Eligible Order Count
```

The eligible order population and order-value definition must be consistent across reports.

## 4.4 Platform Commission Revenue

Platform commission represents the commission earned by NovaCart from eligible seller transactions.

It is not equal to total customer payment value.

Commission calculations must use recorded commission transactions.

## 4.5 Refund Rate

```text
Refund Rate =
(Number of Orders with Refunds / Eligible Orders) × 100
```

The reporting policy should clarify whether this metric counts orders, refunded items, or refund transactions.

## 4.6 Seller Return Rate

```text
Return Rate =
(Returned Eligible Items / Eligible Sold Items) × 100
```

The exact return eligibility and reporting window must be standardized.

## 4.7 Conversion Rate

```text
Conversion Rate =
(Number of Completed Purchases / Number of Qualified Visitors) × 100
```

Reliable conversion tracking requires a defined visitor/session analytics system.

If visitor tracking is not implemented, conversion rate must not be presented as an accurate metric.

---

# 5. Seller Reports

Sellers will receive reports for their own marketplace activity.

## 5.1 Sales Report

Information:

- Total sales.
- Sales by date.
- Sales by product.
- Sales by category.
- Completed orders.
- Cancelled orders.
- Returned items.

## 5.2 Product Performance Report

Information:

- Product name.
- Product ID.
- Units sold.
- Gross sales.
- Return count.
- Average rating.
- Current inventory.

## 5.3 Earnings Report

Information:

- Gross seller sales.
- Platform commission.
- Refund adjustments.
- Other applicable adjustments.
- Net eligible earnings.
- Pending settlement.
- Completed payouts.

Financial reports must be calculated from authoritative financial records rather than estimated from product prices.

## 5.4 Inventory Report

Information:

- Total active variants.
- Available stock.
- Reserved stock.
- Low-stock variants.
- Out-of-stock variants.

Inventory reports must use the inventory module's authoritative stock fields.

---

# 6. Admin Reports

## 6.1 Marketplace Sales Report

Information:

- Total order value.
- GMV.
- Captured payments.
- Refunds.
- Commission revenue.
- Sales by date.
- Sales by category.

## 6.2 Seller Performance Report

Information:

- Seller name.
- Total orders.
- Sales value.
- Completed orders.
- Return rate.
- Average rating.
- Active product count.

## 6.3 Customer Growth Report

Information:

- Total registrations.
- New registrations by date.
- Active customer count.
- Repeat purchasing customers.

The definition of an active customer must be explicitly documented.

## 6.4 Product Performance Report

Information:

- Top-selling products.
- Lowest-performing products.
- Most-reviewed products.
- Highest-rated products.
- Out-of-stock products.

Reports must account for pagination and configurable date ranges.

---

# 7. Analytics API Design

All analytics APIs will use the existing `/api/v1` API versioning convention.

## 7.1 Customer Analytics APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/customer/analytics/overview` | Customer overview |
| GET | `/api/v1/customer/analytics/orders` | Order history metrics |
| GET | `/api/v1/customer/analytics/spending` | Spending summary |

## 7.2 Seller Analytics APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/seller/analytics/overview` | Seller overview |
| GET | `/api/v1/seller/analytics/sales` | Sales report |
| GET | `/api/v1/seller/analytics/products` | Product performance |
| GET | `/api/v1/seller/analytics/orders` | Order report |
| GET | `/api/v1/seller/analytics/earnings` | Earnings report |
| GET | `/api/v1/seller/analytics/inventory` | Inventory report |

## 7.3 Admin Analytics APIs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/admin/analytics/overview` | Marketplace overview |
| GET | `/api/v1/admin/analytics/sales` | Marketplace sales |
| GET | `/api/v1/admin/analytics/orders` | Order analytics |
| GET | `/api/v1/admin/analytics/revenue` | Platform revenue |
| GET | `/api/v1/admin/analytics/sellers` | Seller performance |
| GET | `/api/v1/admin/analytics/customers` | Customer growth |
| GET | `/api/v1/admin/analytics/products` | Product performance |

All endpoints must enforce authentication, role-based authorization, and resource-level access restrictions.

---

# 8. Date Filtering

Analytics APIs should support date filtering.

Supported filters:

- Today.
- Yesterday.
- Last 7 days.
- Last 30 days.
- Last 90 days.
- This month.
- Last month.
- Custom date range.

Example:

```http
GET /api/v1/seller/analytics/sales?from=2026-12-01&to=2026-12-06
```

Rules:

- Validate date formats.
- Define a consistent timezone policy.
- Use UTC for stored timestamps.
- Avoid accepting invalid or excessively large date ranges.
- Apply pagination to detailed reports.

---

# 9. MongoDB Aggregation Strategy

MongoDB aggregation pipelines will be used for analytical calculations.

Common operations:

- `$match`
- `$group`
- `$project`
- `$sort`
- `$lookup`
- `$unwind`
- `$count`
- `$facet`

Example conceptual sales aggregation:

```javascript
[
  {
    $match: {
      sellerId: sellerId,
      createdAt: {
        $gte: startDate,
        $lte: endDate
      }
    }
  },
  {
    $group: {
      _id: null,
      totalOrders: { $sum: 1 },
      totalSales: { $sum: "$eligibleSalesAmount" }
    }
  }
]
```

This is illustrative pseudocode. The actual field names and collection structure must match the final database schema.

## 9.1 Aggregation Best Practices

- Filter records early using `$match`.
- Use suitable indexes.
- Avoid unnecessary `$lookup` operations.
- Return only required fields.
- Paginate detailed reports.
- Avoid unbounded aggregation queries.
- Use pre-aggregated summaries when necessary.
- Review query execution plans for expensive pipelines.

---

# 10. Database Indexing

Analytics performance depends on suitable indexes.

Potential indexes:

```javascript
// Orders
{ createdAt: -1 }
{ customerId: 1, createdAt: -1 }
{ sellerId: 1, createdAt: -1 }
{ status: 1, createdAt: -1 }

// Payments
{ status: 1, createdAt: -1 }
{ orderId: 1 }

// Products
{ sellerId: 1, status: 1 }
{ categoryId: 1, status: 1 }

// Reviews
{ productId: 1, createdAt: -1 }

// Seller ledger
{ sellerId: 1, createdAt: -1 }

// Payouts
{ sellerId: 1, status: 1, createdAt: -1 }
```

These are candidate indexes. Actual compound indexes must be finalized using real query patterns and `explain()` analysis.

---

# 11. Redis Caching Strategy

Analytics dashboards may generate expensive aggregation queries.

Redis will cache frequently requested analytics results.

Examples:

- Admin dashboard overview.
- Seller dashboard summary.
- Daily sales summaries.
- Top-selling products.
- Category performance.

Suggested cache keys:

```text
analytics:admin:overview
analytics:admin:sales:daily
analytics:seller:{sellerId}:overview
analytics:seller:{sellerId}:sales:{dateRange}
analytics:customer:{customerId}:overview
```

## 11.1 Cache Invalidation

Cache entries must be invalidated or refreshed when relevant business events occur.

Examples:

- Order completed.
- Payment captured.
- Refund completed.
- Inventory updated.
- Product status changed.
- Seller account status changed.

Cache keys must include appropriate user and seller identifiers to prevent cross-user data leakage.

Cached financial metrics must not become the authoritative source for accounting.

---

# 12. Pre-Aggregated Analytics

For the initial release, MongoDB aggregation queries and Redis caching may be sufficient.

If the marketplace grows, NovaCart may introduce pre-aggregated daily or monthly summaries.

Possible summary collections:

- `dailySalesSummaries`
- `sellerDailySummaries`
- `productPerformanceSummaries`
- `categoryPerformanceSummaries`

Summary records must be derived from authoritative business data.

The system must support correction and reconciliation if events are duplicated, delayed, or processed out of order.

A scheduled reconciliation job may compare summary values with source records.

---

# 13. Analytics Event Tracking

Certain metrics require behavioral events beyond transactional database records.

Potential events:

- Product viewed.
- Search performed.
- Product added to cart.
- Product added to wishlist.
- Checkout started.
- Purchase completed.

These events may support:

- Product popularity.
- Search trends.
- Shopping funnel analysis.
- Conversion rate.
- Customer engagement.

The event collection must respect privacy requirements and applicable consent policies.

Transactional order and payment data must remain authoritative for purchases and financial reporting.

---

# 14. Frontend Dashboard Visualization

NovaCart dashboards will use React and Recharts.

Suggested visualizations:

| Metric | Visualization |
|---|---|
| Sales over time | Line chart |
| Orders by status | Donut chart |
| Revenue by category | Bar chart |
| Top-selling products | Horizontal bar chart |
| Seller performance | Table |
| Customer growth | Area chart |
| Inventory availability | Progress indicators |

Dashboard UI requirements:

- Responsive layout.
- Date range selector.
- Loading skeletons.
- Empty states.
- Error states.
- Currency formatting.
- Clear metric labels.
- Accessible chart descriptions.
- Consistent timezone display.

Charts must display only metrics supported by reliable source data.

---

# 15. Security and Data Privacy

- Enforce role-based access control.
- Restrict seller analytics to seller-owned records.
- Restrict customer analytics to customer-owned records.
- Restrict marketplace-wide reports to authorized administrators.
- Validate date ranges.
- Prevent unauthorized aggregation queries.
- Avoid exposing personal information in reports.
- Apply pagination and query limits.
- Protect financial data.
- Log sensitive administrative report access where appropriate.

---

# 16. Monitoring and Performance

Monitor:

- Analytics API response times.
- Aggregation execution times.
- Redis cache hit rate.
- Cache invalidation failures.
- Expensive database queries.
- Background summary job failures.
- Report generation failures.

Performance improvements should be based on observed bottlenecks rather than premature optimization.

---

# 17. Testing Strategy

Important test scenarios:

- Customer can access only personal analytics.
- Seller can access only seller-owned analytics.
- Admin can access marketplace-wide analytics.
- Date filters return correct results.
- Order cancellations are handled consistently.
- Refunds are reflected correctly.
- Commission revenue is calculated correctly.
- Duplicate events do not inflate summary metrics.
- Cached data is invalidated correctly.
- Unauthorized users cannot access financial reports.
- Aggregation queries handle empty datasets.
- Large reports respect pagination and query limits.

Financial metrics should have tests covering calculation rules and boundary cases.

---

# 18. Acceptance Criteria

- [ ] Analytics architecture is documented.
- [ ] Customer analytics are defined.
- [ ] Seller analytics are defined.
- [ ] Admin analytics are defined.
- [ ] KPIs have documented definitions.
- [ ] Sales and financial reports are defined.
- [ ] Analytics APIs are proposed.
- [ ] Date filtering is documented.
- [ ] MongoDB aggregation strategy is defined.
- [ ] Indexing strategy is documented.
- [ ] Redis caching strategy is defined.
- [ ] Pre-aggregation requirements are documented.
- [ ] Event tracking requirements are defined.
- [ ] Dashboard visualization requirements are defined.
- [ ] Security requirements are documented.
- [ ] Monitoring and testing requirements are defined.

---

# 19. Final Statement

This document establishes the initial analytics and reporting architecture for NovaCart.

Analytics must use authoritative business records, preserve seller and customer data isolation, and provide consistent financial calculations.

The initial implementation should favor MongoDB aggregation and Redis caching. Dedicated analytics infrastructure should be introduced only when actual scale and performance requirements justify it.

**Document:** 19-ANALYTICS-AND-REPORTING-ARCHITECTURE.md  
**Version:** 1.0.0  
**Status:** Initial Architecture Specification  
**Project:** NovaCart