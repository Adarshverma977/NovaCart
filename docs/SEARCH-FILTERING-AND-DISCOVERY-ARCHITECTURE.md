# NovaCart – Search, Filtering & Discovery Architecture

**Project:** NovaCart  
**Document:** Search, Filtering & Discovery Architecture  
**Version:** 1.0.0  
**Search Engine:** MongoDB Search / Text Indexes (Initial Implementation)  
**Backend:** Node.js + Express.js  
**Database:** MongoDB  
**Caching:** Redis  
**Architecture:** Modular Monolith  
**Status:** Initial Search Specification

---

# 1. Introduction

## 1.1 Purpose

This document defines the product search, filtering, sorting, autocomplete, discovery, and search optimization architecture for NovaCart.

The objective is to help customers discover relevant products quickly and efficiently.

## 1.2 Search Objectives

1. Provide fast product search.
2. Support keyword-based searching.
3. Support category and brand filtering.
4. Support price-range filtering.
5. Support product attribute filtering.
6. Support sorting and pagination.
7. Provide search suggestions.
8. Support relevant product discovery.
9. Optimize frequently used searches.
10. Keep search results consistent with product availability and visibility rules.

---

# 2. Search Architecture

NovaCart will initially use MongoDB indexing and querying capabilities.

A dedicated search engine such as Elasticsearch or OpenSearch may be introduced later if measured requirements justify it.

## 2.1 Initial Architecture

```text
Customer Search Request
         |
         v
Search API
         |
         v
Search Controller
         |
         v
Search Service
         |
         v
Search Repository
         |
         v
MongoDB Indexes
         |
         v
Filtered Product Results
         |
         v
Redis Cache (where applicable)
         |
         v
Customer Response
```

## 2.2 Search Module Structure

```text
modules/
  search/
    search.routes.js
    search.controller.js
    search.service.js
    search.repository.js
    search.validation.js
    search.constants.js
```

The Search module will coordinate product discovery without taking ownership of product catalog data.

The Products module remains the source of truth for product information.

---

# 3. Searchable Product Data

Customers should be able to search using relevant product information.

Searchable fields may include:

- Product name.
- Product description.
- Brand name.
- Category name.
- Product tags.
- SKU where appropriate.
- Selected product attributes.

Not every field needs equal search importance.

Product names and brand names should receive higher relevance than long descriptions.

Sensitive seller information and unpublished product data must never appear in public search results.

---

# 4. Keyword Search

## 4.1 Basic Search

Customers should be able to search using terms such as:

- Smartphone.
- Laptop.
- Wireless Headphones.
- Running Shoes.
- Samsung Galaxy.
- Men's T-Shirt.

Example API:

```http
GET /api/v1/search?q=wireless+headphones
```

The backend will:

1. Validate the search query.
2. Normalize the query where appropriate.
3. Apply published and active product filters.
4. Execute the indexed search.
5. Apply sorting and pagination.
6. Return matching products.

## 4.2 Search Query Rules

- Trim unnecessary whitespace.
- Enforce a maximum query length.
- Reject malformed input.
- Normalize case where appropriate.
- Avoid constructing raw MongoDB filters from user input.
- Restrict searchable fields.
- Exclude unpublished products.

## 4.3 Empty Search

If the query is empty, the API should either reject it or return a defined discovery response.

The frontend may show popular categories, trending searches, or featured products instead of sending an empty search request.

---

# 5. Search Indexing Strategy

MongoDB indexes will support frequently used search operations.

## 5.1 Text Index

An initial text index may cover:

- Product name.
- Product description.
- Product tags.

Example:

```javascript
productSchema.index(
  {
    name: "text",
    description: "text",
    tags: "text"
  },
  {
    weights: {
      name: 10,
      tags: 5,
      description: 1
    }
  }
);
```

The exact fields and weights should be finalized after testing real search queries.

## 5.2 Supporting Indexes

Potential indexes:

```javascript
productSchema.index({
  status: 1,
  categoryId: 1,
  createdAt: -1
});

productSchema.index({
  status: 1,
  brandId: 1
});

productSchema.index({
  status: 1,
  price: 1
});

productSchema.index({
  status: 1,
  averageRating: -1
});
```

Indexes must be selected based on actual query patterns.

Avoid creating excessive indexes because every additional index increases storage and write overhead.

---

# 6. Product Filtering

Customers must be able to narrow search results using filters.

## 6.1 Category Filter

Examples:

- Electronics.
- Fashion.
- Home & Kitchen.
- Beauty.
- Sports.

Example:

```http
GET /api/v1/products?category=electronics
```

## 6.2 Brand Filter

Examples:

- Samsung.
- Apple.
- Nike.
- Adidas.

Example:

```http
GET /api/v1/products?brand=samsung
```

## 6.3 Price Range Filter

Customers should be able to specify minimum and maximum prices.

Example:

```http
GET /api/v1/products?minPrice=500&maxPrice=2000
```

The backend must validate that:

- Values are valid non-negative numbers.
- Minimum price does not exceed maximum price.
- Values fall within supported business limits.

## 6.4 Rating Filter

Examples:

- 4 stars and above.
- 3 stars and above.

Example:

```http
GET /api/v1/products?minRating=4
```

Only published and eligible product rating information should be used.

## 6.5 Availability Filter

Customers may choose to view:

- In-stock products.
- Out-of-stock products, if the business decides to display them.

Out-of-stock products must not be purchasable.

## 6.6 Attribute Filters

Category-specific attributes may be supported.

Examples:

**Mobile Phones**
- RAM.
- Storage.
- Screen size.
- Battery capacity.

**Fashion**
- Size.
- Color.
- Material.
- Fit.

**Laptops**
- Processor.
- RAM.
- Storage.
- Graphics.

Attribute filters must be defined according to category-specific product attributes rather than accepting arbitrary database field names.

---

# 7. Sorting Strategy

Customers should be able to sort products using:

| Sort Option | Behavior |
|---|---|
| Relevance | Most relevant search results |
| Price Low to High | Ascending price |
| Price High to Low | Descending price |
| Newest First | Latest published products |
| Highest Rated | Higher-rated products |
| Popularity | Products with stronger popularity signals |

Example:

```http
GET /api/v1/products?sort=price_asc
```

Sorting rules:

- Use an allowlist of supported sort fields.
- Never pass raw sort objects from the client.
- Use deterministic tie-breakers.
- Add appropriate indexes for common sort patterns.
- Define how missing ratings or popularity values are handled.

---

# 8. Pagination

Product listing and search APIs must support pagination.

Example:

```http
GET /api/v1/search?q=laptop&page=1&limit=20
```

Response example:

```json
{
  "success": true,
  "message": "Search results retrieved",
  "data": [],
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "totalPages": 8,
    "hasNextPage": true,
    "hasPreviousPage": false
  }
}
```

Pagination rules:

1. Set a default page size.
2. Enforce a maximum page size.
3. Validate page and limit values.
4. Use stable ordering.
5. Consider cursor-based pagination for large datasets.

---

# 9. Autocomplete and Search Suggestions

NovaCart should provide search suggestions while the customer types.

Example:

```text
Customer types: "sams"

Suggestions:
- Samsung Mobile Phones
- Samsung Galaxy
- Samsung Tablets
- Samsung Smart TVs
```

## 9.1 Suggestion API

```http
GET /api/v1/search/suggestions?q=sams
```

## 9.2 Suggestion Requirements

- Return a limited number of suggestions.
- Keep response payload small.
- Use indexed data.
- Apply input validation.
- Exclude inactive or unpublished products.
- Apply rate limiting.
- Avoid unnecessary database queries.

## 9.3 Frontend Behavior

- Trigger requests after a short typing delay.
- Use debouncing.
- Cancel or ignore stale requests.
- Show a loading state.
- Display an empty state when no suggestions exist.
- Support keyboard navigation.
- Allow customers to select suggestions.

---

# 10. Search Relevance

Search results should prioritize the most relevant products.

Potential ranking signals:

1. Product name match.
2. Brand match.
3. Category match.
4. Tag match.
5. Description match.
6. Product popularity.
7. Customer rating.
8. Product availability.

Relevance should remain understandable and consistent.

Popularity or commercial ranking must not override product eligibility or visibility rules.

The initial implementation may use MongoDB text search and simple deterministic ranking.

More advanced relevance tuning can be introduced after observing actual search behavior.

---

# 11. Product Discovery

Search is not the only way customers discover products.

NovaCart may provide:

## 11.1 Trending Products

Products receiving strong recent customer engagement.

## 11.2 Popular Products

Products with strong sales or popularity signals.

## 11.3 Recently Added Products

Recently published products.

## 11.4 Featured Products

Products selected by authorized administrators.

## 11.5 Related Products

Products related through:

- Category.
- Brand.
- Tags.
- Attributes.

## 11.6 Similar Products

Products with similar attributes or product characteristics.

All discovery sections must respect product publication, availability, and seller eligibility rules.

---

# 12. Redis Search Caching

Redis may cache frequently requested search and discovery results.

Potential cache keys:

```text
search:query:<normalized-query>:<filters>
search:suggestions:<normalized-query>
products:category:<category-id>
products:trending
products:featured
```

Caching requirements:

- Use a defined TTL.
- Normalize cache keys.
- Include relevant filters in the key.
- Invalidate or expire affected caches after catalog updates.
- Avoid caching sensitive user-specific data.
- Monitor cache hit rates.

Cache contents must never be treated as the authoritative source of product or inventory data.

Checkout must always verify current prices and inventory.

---

# 13. Search Analytics

NovaCart may collect search analytics to improve product discovery.

Potential metrics:

- Search query frequency.
- Zero-result search frequency.
- Suggestion selection rate.
- Search result click-through rate.
- Search-to-cart conversion.
- Search-to-purchase conversion.

Analytics requirements:

- Avoid collecting unnecessary personal information.
- Apply appropriate retention policies.
- Protect analytics access.
- Use aggregated data where possible.

Search analytics may help identify missing product listings and improve relevance.

---

# 14. Search API Design

Proposed endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/v1/search` | Search products |
| GET | `/api/v1/search/suggestions` | Autocomplete |
| GET | `/api/v1/search/trending` | Trending searches |
| GET | `/api/v1/products` | Filtered product listing |
| GET | `/api/v1/products/featured` | Featured products |
| GET | `/api/v1/products/popular` | Popular products |
| GET | `/api/v1/products/:id/related` | Related products |

All endpoints must follow the standard API response and validation conventions from Documents 08 and 12.

---

# 15. Performance Optimization

Search performance will be improved through:

- Appropriate MongoDB indexes.
- Query optimization.
- Limited result sizes.
- Efficient projections.
- Redis caching.
- Debounced autocomplete requests.
- Stable pagination.
- Avoiding unnecessary population.
- Monitoring slow queries.

Initial performance objectives should follow Document 05 and be measured under realistic datasets and workloads.

---

# 16. Future Search Engine Integration

MongoDB will be the initial search solution.

If search requirements become more advanced, NovaCart may evaluate:

- Elasticsearch.
- OpenSearch.
- MongoDB Atlas Search.

Potential reasons:

- Advanced typo tolerance.
- Better autocomplete.
- Fuzzy matching.
- Advanced relevance ranking.
- Faceted search.
- Complex multilingual search.
- Large-scale search workloads.

## 16.1 Future Architecture

```text
Product Catalog
      |
      v
MongoDB (Source of Truth)
      |
      v
Outbox / Event Processing
      |
      v
Search Indexing Worker
      |
      v
Dedicated Search Engine
      |
      v
Search API
      |
      v
Customer Results
```

MongoDB remains the source of truth.

The search index will be a derived representation and must support reindexing and recovery.

A dedicated search engine will be introduced only when there is a clear business or technical justification.

---

# 17. Search Security

Requirements:

- Validate search input.
- Restrict allowed filters.
- Restrict allowed sort fields.
- Apply rate limiting.
- Prevent NoSQL injection.
- Exclude private product data.
- Respect seller and product visibility rules.
- Limit autocomplete response sizes.
- Avoid leaking internal identifiers or metadata unnecessarily.

Search endpoints should not expose unpublished products to public users.

---

# 18. Acceptance Criteria

The search architecture is ready for implementation when:

- [ ] Keyword search is defined.
- [ ] Searchable fields are finalized.
- [ ] MongoDB indexes are planned.
- [ ] Category filters are defined.
- [ ] Brand filters are defined.
- [ ] Price filters are defined.
- [ ] Rating filters are defined.
- [ ] Attribute filters are defined.
- [ ] Sorting rules are defined.
- [ ] Pagination is defined.
- [ ] Autocomplete behavior is defined.
- [ ] Search relevance rules are defined.
- [ ] Discovery sections are planned.
- [ ] Redis caching strategy is defined.
- [ ] Search analytics are planned.
- [ ] Search security requirements are established.
- [ ] Future search engine integration is documented.

---

# 19. Final Statement

This document establishes the search, filtering, sorting, autocomplete, and product discovery architecture for NovaCart.

All search functionality must follow the catalog visibility, security, performance, and API standards established in the project documentation.

**Document:** 16-SEARCH-FILTERING-AND-DISCOVERY-ARCHITECTURE.md  
**Version:** 1.0.0  
**Status:** Initial Search Specification  
**Project:** NovaCart