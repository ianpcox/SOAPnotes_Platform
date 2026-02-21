# Documentation Index

Complete index of all documentation files in the SOAP Notes Cross-Team Communication System.

---

## Quick Navigation

- [Core Architecture](#core-architecture)
- [Security & Compliance](#security--compliance)
- [Agentic Ordering System](#agentic-ordering-system)
- [Training & Operations](#training--operations)
- [API & Database](#api--database)
- [Visual Diagrams](#visual-diagrams)

---

## Core Architecture

### [SOAP_Notes_Architecture.md](./SOAP_Notes_Architecture.md)
**Main architecture document** - Comprehensive system design covering:
- System overview and requirements
- High-level architecture
- Component architecture (API Gateway, Services, Data Layer)
- Data models and schemas
- Technology stack recommendations
- Implementation phases
- Monitoring and maintenance

**Use when:** You need to understand the overall system design, components, and architecture decisions.

---

### [Architecture_Diagrams_Mermaid.md](./Architecture_Diagrams_Mermaid.md)
**Visual architecture diagrams** - Mermaid format diagrams including:
- C4 Architecture Models (System Context, Container, Component levels)
- Complete system architecture diagrams
- Data flow and sequence diagrams
- Database schema (ER diagrams)
- Security and authentication flows
- Deployment architecture
- Workflow and state diagrams

**Use when:** You need visual representations of the system architecture, data flows, or component interactions.

---

## Security & Compliance

### [Security_Compliance.md](./Security_Compliance.md)
**Security and HIPAA compliance** - Comprehensive security documentation:
- HIPAA requirements and safeguards
- Authentication and authorization
- Data encryption (at rest and in transit)
- Access control and data filtering
- Audit logging
- Incident response procedures
- Compliance monitoring

**Use when:** You need to understand security requirements, compliance measures, or audit procedures.

---

### [Workflow_Diagrams.md](./Workflow_Diagrams.md)
**Process workflows** - Visual workflow documentation showing:
- Provider creates and shares notes
- Wellness advisor views filtered notes
- Task assignment and completion
- Real-time collaboration
- Search and discovery
- Audit and compliance flows

**Use when:** You need to understand step-by-step processes, workflows, or user interactions.

---

## Agentic Ordering System

### [Agentic_Ordering_System.md](./Agentic_Ordering_System.md)
**Automated pharmacy ordering** - Complete architecture for agentic ordering:
- System architecture for automated ordering
- Pharmacy agent implementations
- Browser automation and web scraping
- Order management and tracking
- Error handling and escalation
- Integration with SOAP notes

**Use when:** You need to understand how automated product ordering works, implement ordering agents, or integrate ordering with SOAP notes.

---

### [Agentic_Ordering_Diagrams.md](./Agentic_Ordering_Diagrams.md)
**Ordering system diagrams** - Visual diagrams for agentic ordering:
- C4 architecture models
- Ordering workflow sequences
- Error handling flows
- Agent decision trees
- Database schema diagrams

**Use when:** You need visual representations of the ordering system architecture and workflows.

---

### [agentic_ordering_database.sql](./agentic_ordering_database.sql)
**Ordering database schema** - Database schema for the ordering system:
- Order and order item tables
- Pharmacy provider and credential management
- Agent action logging
- Screenshot storage
- Escalation tracking

**Use when:** You need to set up the ordering database, understand the data model, or create migrations.

---

## Training & Operations

### [Protocol_Schedules.md](./Protocol_Schedules.md)
**Standard operating procedures** - Protocols and schedules for system usage:
- Medical provider protocols and workflows
- Wellness advisor protocols and schedules
- Daily/weekly/monthly task schedules
- Task assignment protocols
- Communication guidelines
- Compliance and audit protocols
- Training and onboarding procedures

**Use when:** You need to understand operational procedures, create training materials, or establish workflows.

---

### [Loom_Video_Scripts.md](./Loom_Video_Scripts.md)
**Training video scripts** - Scripts for creating training videos:
- Medical provider training (creating and sharing SOAP notes)
- Wellness advisor training (viewing notes and adding context)
- System overview and workflows
- Task management training
- Search and discovery features
- Production notes and best practices

**Use when:** You need to create training videos, develop onboarding materials, or produce user documentation.

---

## API & Database

### [API_Specification.md](./API_Specification.md)
**Complete API documentation** - REST API reference:
- All REST API endpoints
- Request/response formats
- Authentication and authorization
- Error handling
- Rate limiting
- Webhook events
- Example requests and responses

**Use when:** You need to integrate with the API, understand endpoint specifications, or implement API clients.

---

### [database_migrations.sql](./database_migrations.sql)
**SOAP notes database schema** - Database schema and migrations:
- Complete table definitions
- Indexes for performance
- Triggers for audit logging
- Row-level security policies
- Views for common queries
- Sample data for testing

**Use when:** You need to set up the database, understand the data model, or create migrations.

---

## Visual Diagrams

### Architecture Diagrams
- [Architecture_Diagrams_Mermaid.md](./Architecture_Diagrams_Mermaid.md) - SOAP notes system diagrams
- [Agentic_Ordering_Diagrams.md](./Agentic_Ordering_Diagrams.md) - Ordering system diagrams
- [Workflow_Diagrams.md](./Workflow_Diagrams.md) - Process workflow diagrams

---

## Documentation by Role

### For Medical Providers
1. [Protocol_Schedules.md](./Protocol_Schedules.md) - Section: Medical Provider Protocols
2. [Loom_Video_Scripts.md](./Loom_Video_Scripts.md) - Video 1: Creating and Sharing SOAP Notes
3. [API_Specification.md](./API_Specification.md) - Endpoints for creating and managing notes

### For Wellness Advisors
1. [Protocol_Schedules.md](./Protocol_Schedules.md) - Section: Wellness Advisor Protocols
2. [Loom_Video_Scripts.md](./Loom_Video_Scripts.md) - Videos 2, 4: Viewing Notes and Task Management
3. [Workflow_Diagrams.md](./Workflow_Diagrams.md) - Wellness advisor workflows

### For Developers
1. [SOAP_Notes_Architecture.md](./SOAP_Notes_Architecture.md) - Complete architecture
2. [API_Specification.md](./API_Specification.md) - API reference
3. [database_migrations.sql](./database_migrations.sql) - Database schema
4. [Agentic_Ordering_System.md](./Agentic_Ordering_System.md) - Ordering system architecture
5. [Test_Plan_MVP.md](./Test_Plan_MVP.md) - Test strategy and implementation

### For Security/Compliance Teams
1. [Security_Compliance.md](./Security_Compliance.md) - Complete security documentation
2. [SOAP_Notes_Architecture.md](./SOAP_Notes_Architecture.md) - Section: Security Architecture
3. [Protocol_Schedules.md](./Protocol_Schedules.md) - Section: Compliance Protocols

### For System Administrators
1. [SOAP_Notes_Architecture.md](./SOAP_Notes_Architecture.md) - Section: Deployment and Infrastructure
2. [Security_Compliance.md](./Security_Compliance.md) - Section: Monitoring and Maintenance
3. [Protocol_Schedules.md](./Protocol_Schedules.md) - Section: Maintenance Protocols

---

## Getting Started

### New to the System?
1. Start with [README.md](./README.md) for an overview
2. Read [SOAP_Notes_Architecture.md](./SOAP_Notes_Architecture.md) for architecture
3. Review [Protocol_Schedules.md](./Protocol_Schedules.md) for operational procedures
4. Watch training videos using [Loom_Video_Scripts.md](./Loom_Video_Scripts.md)

### Implementing the System?
1. Review [SOAP_Notes_Architecture.md](./SOAP_Notes_Architecture.md) for design
2. Set up database using [database_migrations.sql](./database_migrations.sql)
3. Implement API using [API_Specification.md](./API_Specification.md)
4. Configure security using [Security_Compliance.md](./Security_Compliance.md)

### Adding Ordering Functionality?
1. Review [Agentic_Ordering_System.md](./Agentic_Ordering_System.md)
2. Set up ordering database using [agentic_ordering_database.sql](./agentic_ordering_database.sql)
3. Review diagrams in [Agentic_Ordering_Diagrams.md](./Agentic_Ordering_Diagrams.md)

---

## Document Status

All documentation is current as of the latest update. PDF versions are available for:
- README.pdf
- SOAP_Notes_Architecture.pdf
- API_Specification.pdf
- Security_Compliance.pdf
- Architecture_Diagrams_Mermaid.pdf
- Workflow_Diagrams.pdf
- Protocol_Schedules.pdf
- Loom_Video_Scripts.pdf

---

## Contributing to Documentation

When updating documentation:
1. Update the relevant markdown file
2. Regenerate PDF if needed
3. Update this index if adding new documents
4. Update cross-references in related documents
5. Update README.md if adding major features

---

Last Updated: January 2026
