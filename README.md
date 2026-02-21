# SOAP Notes Cross-Team Communication System

## Overview

This architecture provides a comprehensive solution for secure, HIPAA-compliant sharing of SOAP (Subjective, Objective, Assessment, Plan) notes between medical providers and wellness advisors within a telehealth platform. The system ensures appropriate access controls, audit trails, and real-time collaboration while maintaining patient privacy and regulatory compliance.

## Documentation

> **📚 All documentation has been organized into the [`docs/`](./docs/) directory. See [docs/README.md](./docs/README.md) for the complete index.**

## Architecture Documents

### 1. [SOAP Notes Architecture](./docs/architecture/SOAP_Notes_Architecture.md)
**Main architecture document** covering:
- System overview and requirements
- High-level architecture diagrams
- Component architecture (API Gateway, Services, Data Layer)
- Data models and schemas
- Technology stack recommendations
- Implementation phases
- Monitoring and maintenance

### 1a. [Architecture Diagrams (Mermaid)](./docs/architecture/Architecture_Diagrams_Mermaid.md)
**Visual architecture diagrams** in Mermaid format including:
- C4 Architecture Models (System Context, Container, Component levels)
- Complete system architecture diagrams
- Data flow and sequence diagrams
- Database schema (ER diagrams)
- Security and authentication flows
- Deployment architecture
- Workflow and state diagrams

### 2. [API Specification](./docs/architecture/API_Specification.md)
**Complete API documentation** including:
- All REST API endpoints
- Request/response formats
- Authentication and authorization
- Error handling
- Rate limiting
- Webhook events
- Example requests and responses

### 3. [database_migrations.sql](./database_migrations.sql)
**Database schema and migrations** with:
- Complete table definitions
- Indexes for performance
- Triggers for audit logging
- Row-level security policies
- Views for common queries
- Sample data for testing

### 4. [Security & Compliance](./docs/architecture/Security_Compliance.md)
**Security and HIPAA compliance** covering:
- HIPAA requirements and safeguards
- Authentication and authorization
- Data encryption (at rest and in transit)
- Access control and data filtering
- Audit logging
- Incident response
- Compliance monitoring

### 5. [Workflow Diagrams](./docs/architecture/Workflow_Diagrams.md)
**Visual workflow documentation** showing:
- Provider creates and shares notes
- Wellness advisor views filtered notes
- Task assignment and completion
- Real-time collaboration
- Search and discovery
- Audit and compliance flows

### 6. [Agentic Ordering System](./docs/architecture/Agentic_Ordering_System.md)
**Agentic product ordering system** for automated pharmacy ordering:
- System architecture for automated ordering
- Pharmacy agent implementations
- Browser automation and web scraping
- Order management and tracking
- Error handling and escalation
- Integration with SOAP notes

### 6a. [Agentic Ordering Diagrams](./docs/architecture/Agentic_Ordering_Diagrams.md)
**Visual diagrams for agentic ordering** including:
- C4 architecture models
- Ordering workflow sequences
- Error handling flows
- Agent decision trees
- Database schema diagrams

### 6b. [agentic_ordering_database.sql](./agentic_ordering_database.sql)
**Database schema for ordering system** with:
- Order and order item tables
- Pharmacy provider and credential management
- Agent action logging
- Screenshot storage
- Escalation tracking

### 7. [Protocol Schedules](./docs/operations/Protocol_Schedules.md)
**Standard operating procedures and protocols** including:
- Medical provider protocols and workflows
- Wellness advisor protocols and schedules
- Daily/weekly/monthly task schedules
- Task assignment protocols
- Communication guidelines
- Compliance and audit protocols
- Training and onboarding procedures

### 7a. [Loom Video Scripts](./docs/operations/Loom_Video_Scripts.md)
**Training video scripts** for creating Loom videos:
- Medical provider training (creating and sharing SOAP notes)
- Wellness advisor training (viewing notes and adding context)
- System overview and workflows
- Task management training
- Search and discovery features
- Production notes and best practices

### 8. [Test Plan MVP](./docs/testing/Test_Plan_MVP.md)
**Comprehensive test plan** based on test pyramid for MVP to UAT:
- Unit tests (70% - 700-1000 tests)
- Integration tests (25% - 250-350 tests)
- End-to-end tests (5% - 50-100 tests)
- Test coverage requirements
- Test data factories and fixtures
- CI/CD integration
- MVP test checklist

### 8a. [MVP Test Checklist](./docs/testing/MVP_Test_Checklist.md)
**Test execution checklist** for MVP readiness:
- Critical path test checklist
- Pre-UAT requirements
- Test execution commands
- Coverage verification
- Test results template

### 8b. Test Implementations
**Actual test code** in `tests/` directory:
- `tests/unit/` - Unit test implementations
- `tests/integration/` - Integration test implementations
- `tests/e2e/` - End-to-end test implementations
- `tests/fixtures/` - Test data factories and seeders
- `tests/config/` - Test configuration files

### 9. Canonical Structure & PDF Uploads
**Located in [`docs/canonical-structure/`](./docs/canonical-structure/)**:
- [Canonical Data Structure](./docs/canonical-structure/CANONICAL_DATA_STRUCTURE.md) - Complete structure definition
- [Canonical Structure Schema](./docs/canonical-structure/canonical-structure-schema.json) - JSON Schema for validation
- [PDF Form Mapping](./docs/canonical-structure/PDF_FORM_MAPPING.md) - PDF field mappings
- [Structure Update Guide](./docs/canonical-structure/CANONICAL_STRUCTURE_UPDATE_GUIDE.md) - Update procedures
- [PDF Uploads Guide](./docs/canonical-structure/README_PDF_UPLOADS.md) - PDF upload documentation
- [Structure Files Guide](./docs/canonical-structure/README_CANONICAL_STRUCTURE_FILES.md) - File format guide
- [Structure Summary](./docs/canonical-structure/CANONICAL_STRUCTURE_SUMMARY.md) - Implementation summary

## Key Features

### Role-Based Access Control
- **Medical Providers:** Full access to create, read, update, and share SOAP notes
- **Wellness Advisors:** Read-only access to filtered views (sensitive data removed)
- **Patients:** Access to their own notes (optional, with restrictions)

### Data Filtering
Wellness advisors automatically receive filtered views that:
- Remove exact lab values (show status only)
- Remove detailed diagnosis codes
- Remove sensitive clinical information
- Include relevant context for care coordination
- Show assigned tasks and follow-up requirements

### Security & Compliance
- HIPAA-compliant architecture
- End-to-end encryption (at rest and in transit)
- Comprehensive audit logging
- Role-based permissions
- Minimum necessary rule enforcement
- Regular security monitoring

### Real-Time Collaboration
- WebSocket connections for instant updates
- Push notifications for new notes
- Task assignment and tracking
- Comment threads on notes
- Version control and history

### Agentic Product Ordering
- Automated pharmacy ordering from SOAP notes
- Multi-pharmacy support (CVS, Walgreens, Amazon Pharmacy)
- Browser automation for web-based ordering
- Order tracking and confirmation
- Error handling and human escalation
- Complete audit trails

## System Components

```
┌─────────────────────────────────────────┐
│         Client Applications              │
│  (Web Portal, Mobile App, Patient UI)   │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│         API Gateway                      │
│  (Authentication, Rate Limiting)         │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│      Application Services                │
│  • SOAP Note Service                    │
│  • Access Control Service                │
│  • Notification Service                  │
│  • Task Management Service               │
└─────────────────┬───────────────────────┘
                  │
┌─────────────────▼───────────────────────┐
│         Data Layer                       │
│  • PostgreSQL (Primary Database)         │
│  • Redis (Cache & Sessions)              │
│  • Elasticsearch (Search)                │
│  • S3 (File Storage)                     │
└─────────────────────────────────────────┘
```

## Quick Start

### Prerequisites
- PostgreSQL 12+
- Redis (for caching and sessions)
- Node.js 18+ or Python 3.10+ (for API services)
- Docker (optional, for containerization)

### Database Setup
```bash
# Run migrations
psql -U postgres -d lifepact_db -f database_migrations.sql
```

### API Development
See [docs/architecture/API_Specification.md](./docs/architecture/API_Specification.md) for complete endpoint documentation.

### Example: Create SOAP Note
```bash
curl -X POST https://api.lifepacthealth.com/v1/soap-notes \
  -H "Authorization: Bearer <jwt_token>" \
  -H "Content-Type: application/json" \
  -d '{
    "patientId": "550e8400-e29b-41d4-a716-446655440000",
    "soap": {
      "subjective": { ... },
      "objective": { ... },
      "assessment": { ... },
      "plan": { ... }
    },
    "shareWith": ["wellness_advisor_uuid"]
  }'
```

## Data Model Highlights

### SOAP Note Structure
- **Subjective:** Patient-reported symptoms, concerns, wellness advisor notes
- **Objective:** Vital signs, lab results, physical examination
- **Assessment:** Diagnosis, clinical impression, risk factors
- **Plan:** Treatment plan, medications, follow-up, wellness advisor tasks

### Key Tables (SOAP Notes System)
- `soap_notes` - Main SOAP note storage
- `soap_note_sharing` - Sharing permissions
- `soap_note_tasks` - Task assignments
- `audit_logs` - Comprehensive audit trail
- `access_logs` - HIPAA-compliant access logging

### Key Tables (Ordering System)
- `orders` - Order records linked to SOAP notes
- `order_items` - Individual products in orders
- `pharmacy_providers` - Supported pharmacy websites
- `pharmacy_credentials` - Encrypted pharmacy login credentials
- `agent_actions` - Log of all agent automation actions
- `screenshots` - Audit trail screenshots
- `order_escalations` - Human intervention requests

## Security Considerations

### Encryption
- **At Rest:** AES-256 encryption for database
- **In Transit:** TLS 1.3 for all communications
- **Field-Level:** Sensitive PHI fields encrypted separately

### Access Control
- JWT-based authentication
- Role-based permissions
- Automatic data filtering by role
- Minimum necessary rule enforcement

### Audit Logging
- All access logged (who, what, when, where, why)
- Immutable audit trail
- 6-year retention (HIPAA requirement)
- Real-time monitoring and alerts

## Implementation Phases

### Phase 1: Core System (Weeks 1-4)
- Basic CRUD operations
- Database schema
- Authentication and authorization
- Role-based access control

### Phase 2: Sharing & Permissions (Weeks 5-6)
- Sharing functionality
- Permission management
- Filtered views by role
- Notification system

### Phase 3: Advanced Features (Weeks 7-8)
- Version control
- Search and filtering
- Real-time updates
- Mobile app integration

### Phase 4: Compliance & Security (Weeks 9-10)
- Comprehensive audit logging
- HIPAA compliance verification
- Security testing
- Performance optimization

### Phase 5: Agentic Ordering (Weeks 11-16)
- Order Management Service
- Browser automation layer
- Pharmacy agent implementations
- Error handling and escalation
- Integration with SOAP notes
- Testing and optimization

## Monitoring & Maintenance

### Key Metrics
- API response times
- Error rates
- Access patterns by role
- Audit log volume
- Database performance

### Regular Tasks
- Daily: Security monitoring
- Weekly: Access log review
- Monthly: Security updates, compliance review
- Quarterly: Access review, penetration testing
- Annually: HIPAA audit, security training

## Use Cases

### Use Case 1: Provider Creates Note with Tasks
1. Provider completes consultation
2. Creates SOAP note with treatment plan
3. Assigns task to wellness advisor
4. System shares note automatically
5. Wellness advisor receives notification
6. Advisor views filtered note and completes task

### Use Case 2: Wellness Advisor Adds Context
1. Advisor speaks with patient
2. Patient reports improvement
3. Advisor adds notes to SOAP note
4. Provider reviews and updates plan

### Use Case 3: Cross-Referencing
1. Provider creates new note
2. System links to previous notes
3. Both provider and advisor see relevant history
4. Appropriate access levels maintained

### Use Case 4: Automated Product Ordering
1. Provider creates SOAP note with medication prescription
2. System extracts product information from plan section
3. Order Management Service creates order request
4. Agentic ordering engine selects pharmacy and places order
5. Order confirmation received and linked to SOAP note
6. Provider and patient notified of order status

### Use Case 5: PDF Form Upload and Canonical Structure
1. Provider uploads PDF form via API
2. System automatically parses PDF and extracts form fields
3. Fields mapped to canonical SOAP note structure
4. Data validated against canonical structure
5. SOAP note created from extracted data
6. All data conforms to standard canonical format

## Technology Recommendations

### Backend
- **API Framework:** Node.js (Express/Fastify) or Python (FastAPI/Django)
- **Database:** PostgreSQL with JSONB
- **Cache:** Redis
- **Search:** Elasticsearch or PostgreSQL FTS

### Frontend
- **Web:** React or Vue.js
- **Mobile:** React Native or Flutter
- **Real-time:** WebSockets (Socket.io)

### Infrastructure
- **Cloud:** AWS, Azure, or GCP
- **Containerization:** Docker + Kubernetes
- **CI/CD:** GitHub Actions or GitLab CI
- **Monitoring:** Prometheus + Grafana

## Compliance

This architecture is designed to meet:
- **HIPAA** requirements for PHI protection
- **SOC 2 Type II** security controls
- **HITRUST CSF** (if applicable)

## Documentation Index

> **For a complete, searchable documentation index organized by role and use case, see [docs/implementation/DOCUMENTATION_INDEX.md](./docs/implementation/DOCUMENTATION_INDEX.md)**

> **📚 For complete documentation, see [docs/README.md](./docs/README.md)**

### Core Architecture
- [docs/architecture/SOAP_Notes_Architecture.md](./docs/architecture/SOAP_Notes_Architecture.md) - Complete system architecture
- [docs/architecture/Architecture_Diagrams_Mermaid.md](./docs/architecture/Architecture_Diagrams_Mermaid.md) - Visual architecture diagrams
- [docs/architecture/API_Specification.md](./docs/architecture/API_Specification.md) - API endpoint documentation
- [database_migrations.sql](./database_migrations.sql) - Database schema

### Security & Compliance
- [docs/architecture/Security_Compliance.md](./docs/architecture/Security_Compliance.md) - Security and HIPAA compliance details
- [docs/architecture/Workflow_Diagrams.md](./docs/architecture/Workflow_Diagrams.md) - Process workflows and diagrams

### Agentic Ordering System
- [docs/architecture/Agentic_Ordering_System.md](./docs/architecture/Agentic_Ordering_System.md) - Automated ordering architecture
- [docs/architecture/Agentic_Ordering_Diagrams.md](./docs/architecture/Agentic_Ordering_Diagrams.md) - Ordering system diagrams
- [agentic_ordering_database.sql](./agentic_ordering_database.sql) - Ordering database schema

### Training & Operations
- [docs/operations/Protocol_Schedules.md](./docs/operations/Protocol_Schedules.md) - Standard operating procedures
- [docs/operations/Loom_Video_Scripts.md](./docs/operations/Loom_Video_Scripts.md) - Training video scripts

### Canonical Structure & PDF Uploads
- [docs/canonical-structure/](./docs/canonical-structure/) - All canonical structure documentation

## License

This architecture documentation is provided for implementation purposes. Ensure all HIPAA and regulatory requirements are met before production deployment.

---

**Note:** This is an architecture document. Actual implementation should be reviewed by security, compliance, and legal teams before deployment.
