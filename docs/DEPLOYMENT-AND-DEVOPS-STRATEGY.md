# NovaCart – Deployment & DevOps Strategy

**Project:** NovaCart  
**Document:** Deployment & DevOps Strategy  
**Version:** 1.0.0  
**Architecture:** Modular Monolith  
**Backend:** Node.js + Express.js  
**Frontend:** React + Vite  
**Database:** MongoDB  
**Cache & Queue:** Redis  
**Containerization:** Docker  
**CI/CD:** GitHub Actions  
**Status:** Initial DevOps Specification

---

# 1. Introduction

## 1.1 Purpose

This document defines the infrastructure, deployment architecture, environment management, containerization, CI/CD pipeline, monitoring, backup, and production deployment strategy for NovaCart.

The objective is to deploy NovaCart reliably and maintain it through a repeatable and secure deployment process.

## 1.2 DevOps Objectives

1. Standardize development and production environments.
2. Containerize application services.
3. Automate testing and deployment.
4. Secure environment variables and credentials.
5. Establish staging and production environments.
6. Configure HTTPS and reverse proxy.
7. Monitor application health.
8. Maintain database backups.
9. Support rollback and recovery.
10. Minimize deployment-related downtime.

---

# 2. Deployment Environments

NovaCart will use three environments.

## 2.1 Development

Purpose:
- Local development.
- Feature implementation.
- Debugging.
- Unit and integration testing.

Services:
- React development server.
- Node.js backend.
- Local MongoDB.
- Local Redis.
- Local background workers.

## 2.2 Staging

Purpose:
- Pre-production verification.
- Integration testing.
- Payment sandbox testing.
- QA acceptance.
- Deployment validation.

Staging should be as close to production configuration as practical.

## 2.3 Production

Purpose:
- Serve real customers, sellers, and administrators.
- Process actual orders and payments.
- Store business-critical information.

Production must use secure credentials, HTTPS, monitoring, backups, and controlled deployment procedures.

---

# 3. High-Level Deployment Architecture

```text
                   Users
                     |
                     v
                 Internet
                     |
                     v
                  DNS
                     |
                     v
               CDN / WAF
                     |
                     v
               Nginx Proxy
                     |
           +---------+---------+
           |                   |
           v                   v
      React Frontend       Express API
                               |
                  +------------+------------+
                  |            |            |
                  v            v            v
               MongoDB       Redis       Workers
                                           |
                                           v
                                      BullMQ Jobs
                                           |
                    +----------------------+----------------+
                    |                      |                |
                    v                      v                v
                 Razorpay              Cloudinary       Email Provider
```

This architecture is a logical deployment model. The exact hosting topology will depend on the selected infrastructure provider and traffic requirements.

---

# 4. Hosting Strategy

NovaCart will initially use managed services wherever practical.

## 4.1 Frontend Hosting

The React application will be built into static production assets.

Possible hosting options:

- Vercel.
- Netlify.
- Cloudflare Pages.
- Cloud storage with CDN.

Requirements:
- HTTPS.
- SPA route fallback.
- Environment-specific API URL.
- Asset caching.
- Compression.
- CDN delivery.

## 4.2 Backend Hosting

The Express application will run in a Node.js-compatible environment.

Possible hosting options:

- AWS.
- DigitalOcean.
- Render.
- Railway.
- Other container-compatible hosting providers.

Requirements:
- Persistent application process.
- Health checks.
- Secure environment configuration.
- Log collection.
- Worker process support.
- Controlled restarts.
- Horizontal scaling when required.

## 4.3 Database Hosting

MongoDB Atlas or a properly managed MongoDB deployment will be used.

Requirements:
- Replica set support for transactions.
- Authentication.
- Network restrictions.
- Automated backups.
- Monitoring.
- Appropriate database indexes.
- Secure connection strings.

## 4.4 Redis Hosting

Redis will support:

- Caching.
- Rate limiting.
- BullMQ queues.
- Background job coordination.

Production Redis must use authentication, private networking where available, persistence according to requirements, and monitoring.

---

# 5. Docker Strategy

Docker will provide consistent environments across development, testing, and deployment.

## 5.1 Containerized Services

Planned containers:

- Frontend.
- Backend API.
- Background workers.
- MongoDB for local development.
- Redis.

Production databases may use managed services instead of application-managed containers.

## 5.2 Dockerfile Requirements

Backend Docker image should:

- Use a supported Node.js LTS base image.
- Install production dependencies appropriately.
- Run as a non-root user.
- Exclude development files.
- Exclude secrets.
- Use a predictable working directory.
- Support health checks.
- Handle graceful shutdown.

Frontend production image should contain optimized static assets and serve them through a suitable web server or CDN.

## 5.3 Docker Compose

Docker Compose will be used for local multi-service development.

Example service layout:

```text
docker-compose.yml
  |
  |---- backend
  |
  |---- frontend
  |
  |---- mongodb
  |
  |---- redis
  |
  |---- worker
```

Compose configuration should use environment variables and persistent volumes for local database data.

---

# 6. Environment Configuration

NovaCart will maintain separate environment configurations.

| Environment | Configuration |
|---|---|
| Development | .env |
| Testing | .env.test |
| Staging | Hosting secrets |
| Production | Secure secret manager |

Important environment variables:

```env
NODE_ENV=production
PORT=5000

MONGODB_URI=
REDIS_URL=

JWT_ACCESS_SECRET=
JWT_ACCESS_EXPIRES_IN=15m

RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=

CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=

CLIENT_URL=
```

Rules:

1. Never commit secrets to Git.
2. Never place backend secrets in frontend environment variables.
3. Rotate credentials when exposure is suspected.
4. Restrict access to production secrets.
5. Validate configuration during application startup.
6. Maintain `.env.example` with placeholder values.

---

# 7. CI/CD Pipeline

GitHub Actions will automate quality checks and deployment.

## 7.1 Continuous Integration

Every pull request should trigger:

1. Dependency installation.
2. Code formatting checks.
3. ESLint.
4. Backend unit tests.
5. Backend integration tests.
6. Frontend tests.
7. Frontend production build.
8. Dependency security scanning.

## 7.2 Continuous Deployment

After successful CI checks:

- Merge approved changes.
- Build production artifacts.
- Build and tag Docker images where applicable.
- Deploy to staging.
- Run deployment health checks.
- Approve production release.
- Deploy production version.
- Verify critical application endpoints.

## 7.3 CI/CD Workflow

```text
Developer Push
      |
      v
GitHub Repository
      |
      v
GitHub Actions
      |
      v
Install Dependencies
      |
      v
Lint + Automated Tests
      |
      v
Production Build
      |
      v
Build Docker Images
      |
      v
Deploy to Staging
      |
      v
Health Checks
      |
      v
Approval
      |
      v
Production Deployment
      |
      v
Post-Deployment Verification
```

---

# 8. Reverse Proxy and Nginx

Nginx may be used as a reverse proxy in a self-managed deployment.

Responsibilities:

- Route incoming traffic.
- Forward API requests.
- Serve static assets where appropriate.
- Support TLS termination.
- Apply request size limits.
- Configure compression.
- Support appropriate caching headers.

Example routing:

```text
https://novacart.example/
        |
        v
   React Frontend

https://api.novacart.example/
        |
        v
   Express Backend
```

The actual domains will be configured after domain registration.

---

# 9. Domain and SSL Configuration

Production must use HTTPS.

Requirements:

- Register and configure the domain.
- Configure DNS records.
- Issue valid TLS certificates.
- Redirect HTTP to HTTPS.
- Renew certificates automatically.
- Configure secure cookie settings.
- Configure CORS for approved frontend origins.

Production authentication cookies must use appropriate Secure, HttpOnly, and SameSite settings based on deployment topology.

---

# 10. Database Deployment and Migrations

Production database changes must follow a controlled process.

Requirements:

1. Review schema changes.
2. Test migrations in staging.
3. Back up critical data before risky migrations.
4. Use backward-compatible migrations where possible.
5. Avoid destructive changes without an approved plan.
6. Monitor migration execution.
7. Validate database integrity afterward.

MongoDB index creation and migration behavior must be planned for large collections.

---

# 11. Background Worker Deployment

BullMQ workers will run as separate processes from the API where appropriate.

Worker responsibilities:

- Email delivery.
- Notifications.
- Reservation expiration.
- Payment reconciliation.
- Refund processing.
- Shipment updates.
- Report generation.

Deployment requirements:

- Graceful shutdown.
- Job retry configuration.
- Failed-job monitoring.
- Duplicate processing protection.
- Queue health monitoring.
- Controlled worker concurrency.

Critical jobs must be idempotent.

---

# 12. Monitoring and Observability

NovaCart will implement monitoring across application and infrastructure layers.

## 12.1 Application Monitoring

Monitor:

- API response time.
- Error rate.
- Request throughput.
- Authentication failures.
- Payment failures.
- Checkout failures.
- Background job failures.

## 12.2 Infrastructure Monitoring

Monitor:

- CPU utilization.
- Memory usage.
- Disk usage.
- Database connections.
- Redis memory.
- Network activity.
- Container health.

## 12.3 Logging

Use structured application logs.

Each request should include a request ID to help trace related events.

Never log passwords, access tokens, refresh tokens, payment secrets, or unnecessary sensitive personal information.

## 12.4 Alerting

Alerts should be configured for:

- Elevated API error rate.
- Application downtime.
- Database connectivity failure.
- Redis failure.
- Payment processing anomalies.
- Queue backlog.
- Backup failure.
- Unusual resource consumption.

---

# 13. Backup and Disaster Recovery

Database backups are essential because NovaCart stores business-critical records.

## 13.1 Backup Strategy

Requirements:

- Automated database backups.
- Defined backup retention.
- Encrypted backups.
- Restricted backup access.
- Backup integrity verification.
- Periodic restore testing.

## 13.2 Recovery Objectives

Initial targets from the project NFR:

- Recovery Point Objective (RPO): 15 minutes.
- Recovery Time Objective (RTO): 4 hours.

These are planning targets, not guaranteed service levels. The chosen database plan, backup method, and operational setup must be validated against them.

## 13.3 Disaster Recovery

In case of major failure:

1. Identify the incident.
2. Assess data integrity.
3. Restore required infrastructure.
4. Restore database from an appropriate backup.
5. Verify critical collections.
6. Restart application services.
7. Validate payment and order consistency.
8. Confirm customer-facing workflows.
9. Document the incident.

Payment and order records may require reconciliation with external gateway records after recovery.

---

# 14. Deployment Strategy

NovaCart will initially use a controlled deployment strategy.

## 14.1 Initial Deployment

- Deploy frontend.
- Deploy backend API.
- Deploy workers.
- Connect managed MongoDB.
- Connect managed Redis.
- Configure payment sandbox.
- Configure storage.
- Verify health checks.

## 14.2 Rolling Deployment

When multiple application instances are available, rolling deployment may be used.

Requirements:

- Health checks.
- Graceful shutdown.
- Backward-compatible changes.
- Controlled traffic switching.
- Rollback support.

## 14.3 Rollback Strategy

If a deployment fails:

1. Stop further rollout.
2. Inspect deployment logs.
3. Restore the previous application version.
4. Verify service health.
5. Check database compatibility.
6. Reconcile any partially completed critical workflows.

Database rollback must not be assumed to be as simple as application rollback. Destructive schema changes require separate recovery planning.

---

# 15. Production Security Checklist

- [ ] HTTPS enabled.
- [ ] Secure cookies configured.
- [ ] Secrets stored securely.
- [ ] Production database access restricted.
- [ ] Redis access restricted.
- [ ] CORS allowlist configured.
- [ ] Rate limiting enabled.
- [ ] Security headers enabled.
- [ ] Payment webhook verification enabled.
- [ ] File upload restrictions configured.
- [ ] Non-root containers used.
- [ ] Dependencies scanned.
- [ ] Logs reviewed for sensitive information.
- [ ] Backup encryption enabled.
- [ ] Admin access protected.
- [ ] Monitoring and alerts configured.

---

# 16. Cost and Infrastructure Management

Infrastructure should grow according to measured requirements.

Initial priorities:

1. Use managed database hosting where practical.
2. Avoid unnecessary servers.
3. Use CDN caching for static assets.
4. Configure appropriate resource limits.
5. Monitor storage and bandwidth usage.
6. Review Redis and database plans periodically.
7. Avoid excessive logging costs.
8. Scale workers according to queue demand.

Do not introduce Kubernetes or complex orchestration until operational needs justify it.

---

# 17. Production Readiness Checklist

Before the first production release:

- [ ] Frontend production build verified.
- [ ] Backend production build/runtime verified.
- [ ] Docker images tested.
- [ ] Environment variables configured.
- [ ] Database deployed securely.
- [ ] Redis configured securely.
- [ ] Worker processes deployed.
- [ ] DNS configured.
- [ ] SSL certificates active.
- [ ] CI/CD pipeline verified.
- [ ] Database backups enabled.
- [ ] Restore procedure tested.
- [ ] Monitoring configured.
- [ ] Error logging configured.
- [ ] Payment gateway production configuration verified.
- [ ] Webhook endpoint verified.
- [ ] Rollback plan tested.
- [ ] Critical E2E workflows passed.

---

# 18. Final Statement

This document establishes the infrastructure and deployment standards for NovaCart.

All environments, containers, deployments, monitoring systems, backups, and production releases must follow these standards.

**Document:** 14-DEPLOYMENT-AND-DEVOPS-STRATEGY.md  
**Version:** 1.0.0  
**Status:** Initial DevOps Specification  
**Project:** NovaCart