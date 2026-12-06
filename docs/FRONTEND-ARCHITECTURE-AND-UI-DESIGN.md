# NovaCart – Frontend Architecture & UI Design

**Project:** NovaCart  
**Document:** Frontend Architecture & UI Design  
**Version:** 1.0.0  
**Frontend:** React + Vite  
**Language:** JavaScript (ES6+)  
**Styling:** CSS3  
**Routing:** React Router  
**State Management:** Redux Toolkit  
**Server State:** TanStack Query  
**API Communication:** Axios  
**Animation:** Framer Motion + GSAP (where appropriate)  
**Status:** Initial Frontend Design Specification

---

# 1. Introduction

## 1.1 Purpose

This document defines the frontend architecture, component organization, user interfaces, routing, state management, and integration strategy for NovaCart.

The frontend must provide a consistent, responsive, accessible, and production-oriented experience.

## 1.2 Frontend Objectives

1. Build a premium e-commerce storefront.
2. Provide a smooth shopping experience.
3. Support customer authentication and account management.
4. Provide a dedicated seller dashboard.
5. Provide a dedicated admin dashboard.
6. Maintain reusable UI components.
7. Ensure responsive layouts.
8. Integrate securely with backend APIs.
9. Maintain predictable state management.
10. Optimize rendering and application performance.

---

# 2. Technology Stack

| Technology | Purpose |
|---|---|
| React | UI development |
| Vite | Development server and build tool |
| JavaScript | Application language |
| React Router | Client-side routing |
| Redux Toolkit | Global client state |
| TanStack Query | Server state and caching |
| Axios | HTTP requests |
| CSS3 | Styling |
| Framer Motion | UI animations |
| GSAP | Advanced animations where required |
| React Hook Form | Form management |
| Zod | Frontend form validation |
| Lucide React | Icons |
| Recharts | Dashboard charts |
| Vitest | Frontend unit testing |
| React Testing Library | Component testing |

TypeScript and Tailwind CSS are not part of the initial implementation stack.

---

# 3. Application Architecture

NovaCart frontend will contain three primary application areas.

## 3.1 Customer Storefront

Used by customers for shopping.

Main sections:

- Home page.
- Product listing.
- Product details.
- Search results.
- Categories.
- Brand pages.
- Cart.
- Wishlist.
- Checkout.
- Payment result.
- Order history.
- Order tracking.
- Customer profile.
- Address management.
- Returns and refunds.
- Notifications.
- Support.

## 3.2 Seller Dashboard

Used by approved sellers.

Main sections:

- Seller overview.
- Product management.
- Add/edit product.
- Variant management.
- Inventory management.
- Seller orders.
- Order fulfillment.
- Shipment management.
- Sales analytics.
- Payout history.
- Seller profile.
- Store settings.

## 3.3 Admin Dashboard

Used by authorized administrators.

Main sections:

- Platform overview.
- User management.
- Seller management.
- Seller applications.
- Product moderation.
- Category management.
- Brand management.
- Order monitoring.
- Payment monitoring.
- Refund management.
- Coupon management.
- Platform analytics.
- Support management.
- Audit logs.
- System settings.

---

# 4. High-Level Frontend Architecture

```text
                 NovaCart Frontend
                         |
             React Application (Vite)
                         |
          -------------------------------
          |              |              |
          v              v              v
      Customer         Seller          Admin
      Storefront      Dashboard      Dashboard
          |              |              |
          ---------------|---------------
                         |
                 Shared Components
                         |
                 State Management
                  Redux Toolkit
                         |
                  Server State
                 TanStack Query
                         |
                   API Services
                       Axios
                         |
                  Express Backend
                         |
                    REST APIs
```

Each application area will have separate layouts, routes, and feature modules.

Shared components and utilities will be reused wherever appropriate.

---

# 5. Recommended Folder Structure

```text
client/
│
├── public/
│
├── src/
│   │
│   ├── app/
│   │   ├── store.js
│   │   ├── queryClient.js
│   │   └── providers.jsx
│   │
│   ├── assets/
│   │   ├── images/
│   │   ├── icons/
│   │   └── fonts/
│   │
│   ├── components/
│   │   ├── common/
│   │   ├── buttons/
│   │   ├── forms/
│   │   ├── feedback/
│   │   ├── loaders/
│   │   └── navigation/
│   │
│   ├── layouts/
│   │   ├── StoreLayout.jsx
│   │   ├── AuthLayout.jsx
│   │   ├── SellerLayout.jsx
│   │   └── AdminLayout.jsx
│   │
│   ├── features/
│   │   ├── auth/
│   │   ├── home/
│   │   ├── products/
│   │   ├── categories/
│   │   ├── search/
│   │   ├── cart/
│   │   ├── wishlist/
│   │   ├── checkout/
│   │   ├── orders/
│   │   ├── payments/
│   │   ├── profile/
│   │   ├── addresses/
│   │   ├── reviews/
│   │   ├── notifications/
│   │   ├── seller/
│   │   └── admin/
│   │
│   ├── hooks/
│   │
│   ├── routes/
│   │   ├── AppRouter.jsx
│   │   ├── ProtectedRoute.jsx
│   │   └── RoleRoute.jsx
│   │
│   ├── services/
│   │   ├── apiClient.js
│   │   ├── authService.js
│   │   ├── productService.js
│   │   ├── cartService.js
│   │   ├── orderService.js
│   │   └── paymentService.js
│   │
│   ├── store/
│   │   └── slices/
│   │
│   ├── styles/
│   │   ├── global.css
│   │   ├── variables.css
│   │   ├── utilities.css
│   │   └── animations.css
│   │
│   ├── utils/
│   │
│   ├── constants/
│   │
│   ├── App.jsx
│   └── main.jsx
│
├── .env.example
├── package.json
└── vite.config.js
```

The structure may evolve as implementation progresses, but feature modules must remain organized and maintainable.

---

# 6. Routing Architecture

React Router will manage client-side navigation.

## 6.1 Public Routes

| Route | Page |
|---|---|
| / | Home |
| /products | Product Listing |
| /products/:slug | Product Details |
| /categories/:slug | Category |
| /brands/:slug | Brand |
| /search | Search Results |
| /login | Login |
| /register | Registration |
| /forgot-password | Forgot Password |
| /reset-password | Reset Password |

## 6.2 Customer Protected Routes

| Route | Page |
|---|---|
| /cart | Shopping Cart |
| /checkout | Checkout |
| /checkout/payment | Payment |
| /payment/success | Payment Success |
| /payment/failure | Payment Failure |
| /account | Account Overview |
| /account/profile | Profile |
| /account/addresses | Addresses |
| /account/orders | Order History |
| /account/orders/:id | Order Details |
| /account/wishlist | Wishlist |
| /account/returns | Returns |
| /account/notifications | Notifications |

## 6.3 Seller Routes

| Route | Page |
|---|---|
| /seller/dashboard | Overview |
| /seller/products | Product Management |
| /seller/products/new | Add Product |
| /seller/products/:id/edit | Edit Product |
| /seller/inventory | Inventory |
| /seller/orders | Orders |
| /seller/orders/:id | Order Details |
| /seller/shipments | Shipments |
| /seller/analytics | Analytics |
| /seller/payouts | Payouts |
| /seller/settings | Settings |

## 6.4 Admin Routes

| Route | Page |
|---|---|
| /admin/dashboard | Overview |
| /admin/users | Users |
| /admin/sellers | Sellers |
| /admin/seller-applications | Applications |
| /admin/products | Products |
| /admin/categories | Categories |
| /admin/brands | Brands |
| /admin/orders | Orders |
| /admin/payments | Payments |
| /admin/refunds | Refunds |
| /admin/coupons | Coupons |
| /admin/analytics | Analytics |
| /admin/support | Support |
| /admin/audit-logs | Audit Logs |
| /admin/settings | Settings |

Frontend route protection is only a navigation and user-experience measure. Backend authorization remains mandatory for every protected operation.

---

# 7. Layout Architecture

## StoreLayout

Contains:

- Customer header.
- Search bar.
- Navigation.
- Category menu.
- Main content.
- Footer.
- Shopping cart indicator.

## AuthLayout

Contains:

- Authentication form.
- Branding.
- Supporting illustrations or content.
- Responsive layout.

## SellerLayout

Contains:

- Seller sidebar.
- Seller header.
- Dashboard navigation.
- Main content.
- Account menu.

## AdminLayout

Contains:

- Admin sidebar.
- Admin header.
- Dashboard navigation.
- Main content.
- Notifications and account controls.

---

# 8. State Management Strategy

NovaCart will use Redux Toolkit and TanStack Query for different responsibilities.

## 8.1 Redux Toolkit

Use Redux Toolkit for shared client-side application state.

Planned slices:

| Slice | Responsibility |
|---|---|
| authSlice | Current authentication state |
| cartSlice | Optimistic/local cart UI state where needed |
| wishlistSlice | Wishlist interaction state where needed |
| uiSlice | Drawers, modals, menus |
| filterSlice | Complex shared filter state where needed |

The backend remains authoritative for persisted cart and wishlist data.

Do not duplicate all server data in Redux.

## 8.2 TanStack Query

Use TanStack Query for server state.

Examples:

- Product listing.
- Product details.
- Categories.
- Brands.
- Customer orders.
- Seller orders.
- Dashboard analytics.
- Notifications.
- Inventory information.

Responsibilities:

- API data fetching.
- Caching.
- Cache invalidation.
- Background refetching.
- Mutation lifecycle.
- Loading and error states.

## 8.3 Local Component State

Use React useState for temporary local state.

Examples:

- Password visibility.
- Dropdown visibility.
- Modal state.
- Temporary form interaction.
- Local tab selection.

---

# 9. API Integration Architecture

Axios will be used for HTTP communication.

A centralized API client must handle:

- Base URL configuration.
- Request headers.
- Credentials where required.
- Access token attachment.
- Standard error handling.
- Request cancellation where appropriate.
- Refresh token flow.

## Token Refresh Strategy

1. API request receives an authentication failure.
2. Frontend checks whether a refresh is appropriate.
3. A single refresh operation is started.
4. Other eligible failed requests wait for that operation.
5. If refresh succeeds, pending requests retry once.
6. If refresh fails, authentication state is cleared.
7. User is redirected to login when appropriate.

The frontend must prevent infinite refresh/retry loops.

---

# 10. Design System

NovaCart will use a consistent premium e-commerce design system.

## 10.1 Design Direction

- Modern marketplace UI.
- Clean and professional layouts.
- Clear visual hierarchy.
- Consistent spacing.
- High-quality product imagery.
- Subtle shadows.
- Smooth interactions.
- Responsive navigation.
- Accessible controls.

## 10.2 Typography

Use a consistent modern sans-serif font family.

Recommended starting font:

**Inter**

Typography hierarchy:

| Element | Usage |
|---|---|
| H1 | Main page heading |
| H2 | Section heading |
| H3 | Card or subsection heading |
| Body | General content |
| Small | Supporting text |
| Label | Form labels |

Font sizes and weights must be defined centrally.

## 10.3 Color System

Initial design direction:

| Token | Purpose |
|---|---|
| Primary | Brand identity and important actions |
| Secondary | Supporting brand color |
| Background | Main page background |
| Surface | Cards and panels |
| Text Primary | Main content |
| Text Secondary | Supporting content |
| Border | Dividers and outlines |
| Success | Successful operations |
| Warning | Warnings |
| Danger | Errors and destructive actions |
| Info | Informational states |

Exact color values will be finalized during the UI design phase.

## 10.4 Design Tokens

Use CSS variables for reusable design values.

Examples:

- Colors.
- Font families.
- Font sizes.
- Spacing.
- Border radius.
- Shadows.
- Container widths.
- Transitions.
- Z-index layers.

---

# 11. Customer Storefront UI

## 11.1 Homepage

Main sections:

1. Promotional announcement bar.
2. Main navigation header.
3. Search bar.
4. Category navigation.
5. Hero banner.
6. Featured categories.
7. Trending products.
8. Best-selling products.
9. Promotional offers.
10. Recommended products.
11. Brand showcase.
12. Recently viewed products.
13. Newsletter section.
14. Footer.

## 11.2 Product Listing Page

Features:

- Product grid.
- Category filters.
- Brand filters.
- Price range.
- Rating filters.
- Availability filters.
- Sorting.
- Pagination.
- Loading skeletons.
- Empty states.

## 11.3 Product Details Page

Features:

- Product image gallery.
- Product title.
- Brand information.
- Price and discount.
- Variant selection.
- Stock availability.
- Quantity selector.
- Add to cart.
- Buy now.
- Product description.
- Specifications.
- Ratings and reviews.
- Related products.

## 11.4 Shopping Cart

Features:

- Product list.
- Quantity controls.
- Remove item.
- Price summary.
- Coupon input.
- Stock availability.
- Proceed to checkout.

## 11.5 Checkout Page

Features:

- Address selection.
- Order summary.
- Coupon application.
- Shipping details.
- Tax and price breakdown.
- Final amount.
- Payment initiation.

The frontend displays the backend-calculated checkout quote.

---

# 12. Seller Dashboard UI

## Dashboard Overview

Show:

- Total sales.
- Total orders.
- Pending orders.
- Total products.
- Low-stock products.
- Revenue trends.
- Recent orders.
- Best-selling products.

## Product Management

Features:

- Product listing table.
- Search and filters.
- Add product.
- Edit product.
- Variant management.
- Media uploads.
- Product approval status.

## Inventory Management

Features:

- Available stock.
- Reserved stock.
- Total stock.
- Low-stock indicators.
- Stock adjustments.
- Inventory movement history.

## Order Management

Features:

- Seller-specific orders.
- Order details.
- Fulfillment status.
- Shipment information.
- Customer delivery information as permitted.

---

# 13. Admin Dashboard UI

## Dashboard Overview

Show:

- Total customers.
- Total sellers.
- Total products.
- Total orders.
- Gross sales.
- Pending seller applications.
- Pending product approvals.
- Payment and refund summaries.

## User Management

Features:

- Search users.
- Filter by role.
- View user details.
- Suspend/reactivate accounts.

## Seller Management

Features:

- Seller applications.
- Approve/reject applications.
- Seller status.
- Seller profile review.

## Product Moderation

Features:

- Review submitted products.
- Approve/reject products.
- Review product information.
- Track moderation history.

## Platform Monitoring

Features:

- Orders.
- Payments.
- Refunds.
- Support tickets.
- Audit logs.
- Platform analytics.

---

# 14. Responsive Design Strategy

NovaCart must support:

- Mobile phones.
- Tablets.
- Laptops.
- Desktop screens.

Responsive implementation should use CSS media queries and flexible layouts.

Key requirements:

- Mobile navigation.
- Responsive product grids.
- Touch-friendly controls.
- Adaptable dashboards.
- Responsive forms.
- Accessible modal behavior.
- No unintended horizontal overflow.

Design should be mobile-first where practical.

---

# 15. Loading, Error and Empty States

Every data-driven page must handle:

## Loading State

- Skeleton components.
- Loading indicators.
- Disabled duplicate actions.

## Error State

- Human-readable error messages.
- Retry action where appropriate.
- No exposure of internal server errors.

## Empty State

Examples:

- Empty cart.
- Empty wishlist.
- No orders.
- No search results.
- No seller products.
- No notifications.

Empty states should provide a useful next action.

---

# 16. Animation and Interaction Guidelines

Use animations to improve the user experience, not to distract.

Potential use cases:

- Hero section entrance.
- Product card hover.
- Modal transitions.
- Dropdown transitions.
- Page transitions where appropriate.
- Dashboard content reveal.
- Cart interaction feedback.

Framer Motion will handle common React component animations.

GSAP may be used for more complex timeline-based interactions.

Respect `prefers-reduced-motion`.

Avoid unnecessary animation on frequently updated data tables and forms.

---

# 17. Frontend Performance Optimization

Important strategies:

1. Lazy-load route-level components.
2. Optimize product images.
3. Use appropriate image formats.
4. Use responsive images.
5. Avoid unnecessary component re-renders.
6. Use memoization only when beneficial.
7. Use pagination or virtualization for large datasets.
8. Keep bundles manageable.
9. Cache API responses appropriately.
10. Remove unused dependencies.
11. Use production builds for deployment.
12. Monitor Core Web Vitals.

---

# 18. Frontend Security

Frontend security requirements:

- Never expose backend secrets.
- Never trust frontend role checks.
- Validate user inputs.
- Avoid unsafe HTML rendering.
- Handle authentication errors safely.
- Use HTTPS in production.
- Configure API requests securely.
- Do not store refresh tokens in localStorage.
- Protect cookie-based requests against CSRF where required.
- Sanitize untrusted content when rendering HTML.
- Avoid exposing sensitive customer information.

All authorization decisions must be enforced by the backend.

---

# 19. Accessibility

NovaCart should follow accessible interface practices.

Requirements:

- Semantic HTML.
- Keyboard navigation.
- Visible focus states.
- Accessible form labels.
- Useful error messages.
- Appropriate color contrast.
- Alternative text for meaningful images.
- Accessible dialogs.
- Reduced-motion support.
- Screen-reader-friendly status messages.

---

# 20. Frontend Testing Strategy

Testing tools:

- Vitest.
- React Testing Library.
- Browser-based end-to-end testing in a later phase.

Testing categories:

1. Component rendering.
2. Form validation.
3. User interactions.
4. Route protection.
5. Role-based navigation.
6. API loading states.
7. Error handling.
8. Cart operations.
9. Checkout flow.
10. Payment result handling.

Critical customer journeys must have end-to-end tests.

---

# 21. Environment Configuration

Frontend environment variables:

```env
VITE_API_BASE_URL=http://localhost:5000/api/v1
```

Only public configuration should be exposed through Vite environment variables.

Never place secret API keys or payment gateway secret credentials in frontend environment variables.

---

# 22. Frontend Acceptance Criteria

The frontend architecture is ready for implementation when:

1. Three application areas are defined.
2. Folder structure is established.
3. Route architecture is defined.
4. Layouts are defined.
5. State management responsibilities are separated.
6. API integration strategy is established.
7. Design tokens are planned.
8. Responsive behavior is documented.
9. Security requirements are documented.
10. Accessibility requirements are documented.
11. Performance strategy is documented.
12. Testing strategy is documented.

---

# 23. Final Statement

This document establishes the frontend architecture and UI design foundation for NovaCart.

All customer storefront, seller dashboard, admin dashboard, reusable components, state management, routing, API integration, and responsive design implementations should follow this specification.

**Document:** 11-FRONTEND-ARCHITECTURE-AND-UI-DESIGN.md  
**Version:** 1.0.0  
**Status:** Initial Frontend Design Specification  
**Project:** NovaCart