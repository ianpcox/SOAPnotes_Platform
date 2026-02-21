# SOAP Notes Cross-Team Communication Architecture

## Executive Summary

This architecture enables secure, HIPAA-compliant sharing of SOAP (Subjective, Objective, Assessment, Plan) notes between medical providers and wellness advisors within LifePact Health's telehealth platform. The system ensures appropriate access controls, audit trails, and real-time collaboration while maintaining patient privacy and regulatory compliance.

---

## 1. System Overview

### 1.1 Purpose
Enable seamless documentation sharing between:
- **Medical Providers** (licensed clinicians) - Create and manage clinical SOAP notes
- **Wellness Advisors** (non-clinical support) - Access relevant patient information for care coordination

### 1.2 Key Requirements
- HIPAA compliance and PHI protection
- Role-based access control (RBAC)
- Audit logging for all access
- Real-time updates and notifications
- Version control for documentation
- Secure API-based communication
- Mobile and web accessibility

---

## 2. High-Level Architecture

> **Note:** For interactive Mermaid diagrams including C4 architecture models, see [Architecture_Diagrams_Mermaid.md](./Architecture_Diagrams_Mermaid.md)

### 2.1 ASCII Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        Client Applications                        │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │   Provider   │  │   Wellness   │  │   Patient    │          │
│  │     Web      │  │   Advisor    │  │    Portal    │          │
│  │   Portal     │  │     App      │  │              │          │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘          │
└─────────┼──────────────────┼──────────────────┼─────────────────┘
          │                  │                  │
          └──────────────────┼──────────────────┘
                             │
          ┌──────────────────▼──────────────────┐
          │      API Gateway / Load Balancer     │
          │    (Authentication & Rate Limiting)  │
          └──────────────────┬──────────────────┘
                             │
          ┌──────────────────▼──────────────────┐
          │         Application Services          │
          │  ┌──────────────┐  ┌──────────────┐ │
          │  │   SOAP Note  │  │ Notification │ │
          │  │   Service    │  │   Service    │ │
          │  └──────┬───────┘  └──────┬───────┘ │
          │  ┌──────▼─────────────────▼───────┐ │
          │  │    Access Control Service       │ │
          │  └──────┬─────────────────┬───────┘ │
          └─────────┼─────────────────┼──────────┘
                    │                 │
          ┌─────────▼─────────────────▼──────────┐
          │         Data Layer                     │
          │  ┌──────────────┐  ┌──────────────┐  │
          │  │   Primary    │  │   Audit Log  │  │
          │  │   Database   │  │   Database   │  │
          │  │  (Encrypted) │  │  (Immutable) │  │
          │  └──────────────┘  └──────────────┘  │
          │  ┌──────────────┐  ┌──────────────┐  │
          │  │   Cache      │  │   Search     │  │
          │  │  (Redis)     │  │   Index      │  │
          │  └──────────────┘  └──────────────┘  │
          └───────────────────────────────────────┘
```

### 2.2 C4 Architecture Models

The system architecture is documented using the C4 model at multiple levels:

- **Level 1 - System Context:** Shows the SOAP Notes system and its relationships with users and external systems
- **Level 2 - Container Diagram:** Shows the high-level technical building blocks (web apps, APIs, databases)
- **Level 3 - Component Diagrams:** Shows components within key services (SOAP Note Service, Access Control Service)

See [Architecture_Diagrams_Mermaid.md](./Architecture_Diagrams_Mermaid.md) for complete C4 diagrams and additional architecture visualizations.

---

## 3. Component Architecture

### 3.1 API Gateway Layer
**Purpose:** Single entry point for all requests

**Responsibilities:**
- Authentication/Authorization (JWT tokens, OAuth 2.0)
- Rate limiting and throttling
- Request routing
- SSL/TLS termination
- Request/response logging

**Technology:** AWS API Gateway, Kong, or similar

### 3.2 Application Services

#### 3.2.1 SOAP Note Service
**Core functionality:**
- CRUD operations for SOAP notes
- Version control and history
- Template management
- Note sharing and permissions
- Search and filtering

**Key Endpoints:**
```
POST   /api/v1/soap-notes              # Create new SOAP note
GET    /api/v1/soap-notes/{id}         # Retrieve SOAP note
PUT    /api/v1/soap-notes/{id}         # Update SOAP note
DELETE /api/v1/soap-notes/{id}         # Soft delete
GET    /api/v1/soap-notes/{id}/history # Version history
GET    /api/v1/patients/{id}/soap-notes # Patient's notes
POST   /api/v1/soap-notes/{id}/share   # Share with team
```

#### 3.2.2 Access Control Service
**Purpose:** Enforce role-based permissions

**Responsibilities:**
- Role verification (Provider, Wellness Advisor, Patient)
- Permission checks (read, write, share)
- Data filtering based on role
- HIPAA minimum necessary rule enforcement

**Role Permissions:**
- **Medical Provider:** Full access to all SOAP notes they create or are shared with
- **Wellness Advisor:** Read-only access to non-sensitive portions (filtered view)
- **Patient:** Access to their own notes (read-only, with optional restrictions)

#### 3.2.3 Notification Service
**Purpose:** Real-time updates and alerts

**Features:**
- Push notifications for new notes
- Email alerts for critical updates
- In-app notifications
- WebSocket connections for real-time updates

---

## 4. Data Model

### 4.1 SOAP Note Schema

```json
{
  "id": "uuid",
  "patientId": "uuid",
  "createdBy": {
    "userId": "uuid",
    "role": "medical_provider",
    "name": "Dr. Jane Smith"
  },
  "createdAt": "2026-01-23T10:30:00Z",
  "updatedAt": "2026-01-23T10:30:00Z",
  "version": 1,
  "status": "draft|final|archived",
  
  "soap": {
    "subjective": {
      "chiefComplaint": "string",
      "historyOfPresentIllness": "string",
      "patientReportedSymptoms": ["string"],
      "patientConcerns": "string",
      "wellnessAdvisorNotes": "string"  // Notes from wellness advisor
    },
    "objective": {
      "vitalSigns": {
        "bloodPressure": "120/80",
        "heartRate": 72,
        "temperature": 98.6,
        "weight": 180,
        "height": 70
      },
      "physicalExamination": "string",
      "labResults": [
        {
          "testName": "Testosterone",
          "value": 450,
          "unit": "ng/dL",
          "referenceRange": "300-1000",
          "date": "2026-01-20"
        }
      ],
      "diagnosticTests": ["string"]
    },
    "assessment": {
      "diagnosis": ["string"],
      "clinicalImpression": "string",
      "differentialDiagnosis": ["string"],
      "riskFactors": ["string"]
    },
    "plan": {
      "treatmentPlan": {
        "medications": [
          {
            "name": "Testosterone Cypionate",
            "dosage": "100mg",
            "frequency": "weekly",
            "route": "IM injection"
          }
        ],
        "peptideProtocols": ["string"],
        "lifestyleModifications": ["string"],
        "supplements": ["string"]
      },
      "followUp": {
        "nextAppointment": "2026-02-23",
        "labsRequired": ["string"],
        "wellnessAdvisorTasks": [
          {
            "task": "Follow up on injection training",
            "assignedTo": "wellness_advisor_id",
            "dueDate": "2026-01-30"
          }
        ]
      },
      "patientEducation": "string",
      "referrals": ["string"]
    }
  },
  
  "sharing": {
    "sharedWith": [
      {
        "userId": "uuid",
        "role": "wellness_advisor",
        "name": "John Doe",
        "sharedAt": "2026-01-23T10:35:00Z",
        "permissions": ["read"],
        "viewedAt": "2026-01-23T11:00:00Z"
      }
    ],
    "visibility": "private|team|patient"
  },
  
  "tags": ["hormone_optimization", "follow_up"],
  "attachments": [
    {
      "id": "uuid",
      "type": "image|document|lab_result",
      "url": "s3://secure-bucket/path",
      "uploadedAt": "2026-01-23T10:30:00Z"
    }
  ],
  
  "metadata": {
    "encounterType": "initial|follow_up|consultation",
    "encounterDate": "2026-01-23",
    "duration": 30,
    "location": "telehealth"
  }
}
```

### 4.2 Filtered View for Wellness Advisors

Wellness advisors receive a filtered version that excludes sensitive clinical details:

```json
{
  "id": "uuid",
  "patientId": "uuid",
  "createdAt": "2026-01-23T10:30:00Z",
  
  "soap": {
    "subjective": {
      "wellnessAdvisorNotes": "string",  // Their own notes
      "patientConcerns": "string"        // General concerns only
    },
    "objective": {
      "labResults": [
        {
          "testName": "Testosterone",
          "status": "below_optimal",     // Status, not exact value
          "date": "2026-01-20"
        }
      ]
    },
    "assessment": {
      "generalStatus": "improving|stable|needs_attention"
    },
    "plan": {
      "treatmentPlan": {
        "medications": [
          {
            "name": "Testosterone Cypionate",
            "frequency": "weekly"
            // Dosage details excluded
          }
        ],
        "lifestyleModifications": ["string"],
        "supplements": ["string"]
      },
      "followUp": {
        "wellnessAdvisorTasks": [
          {
            "task": "Follow up on injection training",
            "assignedTo": "wellness_advisor_id",
            "dueDate": "2026-01-30",
            "status": "pending"
          }
        ],
        "nextAppointment": "2026-02-23"
      }
    }
  }
}
```

### 4.3 Database Schema (PostgreSQL)

```sql
-- SOAP Notes Table
CREATE TABLE soap_notes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID NOT NULL REFERENCES patients(id),
    created_by UUID NOT NULL REFERENCES users(id),
    status VARCHAR(20) NOT NULL DEFAULT 'draft',
    version INTEGER NOT NULL DEFAULT 1,
    parent_note_id UUID REFERENCES soap_notes(id), -- For versioning
    soap_data JSONB NOT NULL,
    sharing_config JSONB,
    tags TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE,
    CONSTRAINT valid_status CHECK (status IN ('draft', 'final', 'archived'))
);

-- Sharing Permissions Table
CREATE TABLE soap_note_sharing (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    soap_note_id UUID NOT NULL REFERENCES soap_notes(id),
    shared_with_user_id UUID NOT NULL REFERENCES users(id),
    permissions TEXT[] NOT NULL, -- ['read', 'comment']
    shared_by UUID NOT NULL REFERENCES users(id),
    shared_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    viewed_at TIMESTAMP WITH TIME ZONE,
    UNIQUE(soap_note_id, shared_with_user_id)
);

-- Audit Log Table
CREATE TABLE audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    entity_type VARCHAR(50) NOT NULL,
    entity_id UUID NOT NULL,
    action VARCHAR(50) NOT NULL, -- 'create', 'read', 'update', 'delete', 'share'
    user_id UUID NOT NULL REFERENCES users(id),
    user_role VARCHAR(50) NOT NULL,
    ip_address INET,
    user_agent TEXT,
    changes JSONB,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_soap_notes_patient ON soap_notes(patient_id);
CREATE INDEX idx_soap_notes_created_by ON soap_notes(created_by);
CREATE INDEX idx_soap_notes_status ON soap_notes(status);
CREATE INDEX idx_soap_note_sharing_note ON soap_note_sharing(soap_note_id);
CREATE INDEX idx_audit_logs_entity ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_timestamp ON audit_logs(timestamp);

-- Full-text search index
CREATE INDEX idx_soap_notes_search ON soap_notes USING GIN (to_tsvector('english', soap_data::text));
```

---

## 5. API Design

### 5.1 Create SOAP Note

**Endpoint:** `POST /api/v1/soap-notes`

**Request:**
```json
{
  "patientId": "uuid",
  "soap": {
    "subjective": { ... },
    "objective": { ... },
    "assessment": { ... },
    "plan": { ... }
  },
  "tags": ["hormone_optimization"],
  "shareWith": ["wellness_advisor_uuid"]
}
```

**Response:**
```json
{
  "id": "uuid",
  "status": "draft",
  "createdAt": "2026-01-23T10:30:00Z",
  "sharedWith": [
    {
      "userId": "wellness_advisor_uuid",
      "name": "John Doe",
      "notified": true
    }
  ]
}
```

### 5.2 Retrieve SOAP Note (Role-Based Filtering)

**Endpoint:** `GET /api/v1/soap-notes/{id}`

**Headers:**
```
Authorization: Bearer <jwt_token>
X-User-Role: wellness_advisor
```

**Response (Wellness Advisor):**
- Returns filtered view automatically
- Excludes sensitive clinical details
- Includes only relevant information

**Response (Medical Provider):**
- Returns full SOAP note
- Includes all clinical details

### 5.3 Share SOAP Note with Team

**Endpoint:** `POST /api/v1/soap-notes/{id}/share`

**Request:**
```json
{
  "userId": "wellness_advisor_uuid",
  "permissions": ["read", "comment"],
  "notify": true
}
```

**Response:**
```json
{
  "shared": true,
  "sharedWith": {
    "userId": "wellness_advisor_uuid",
    "name": "John Doe",
    "permissions": ["read", "comment"],
    "notified": true
  }
}
```

### 5.4 Get Patient's SOAP Notes (Filtered by Role)

**Endpoint:** `GET /api/v1/patients/{patientId}/soap-notes`

**Query Parameters:**
- `status`: draft|final|archived
- `limit`: number of results
- `offset`: pagination offset
- `sort`: created_at|updated_at

**Response:**
```json
{
  "notes": [
    {
      "id": "uuid",
      "createdAt": "2026-01-23T10:30:00Z",
      "createdBy": "Dr. Jane Smith",
      "status": "final",
      "summary": "Initial consultation for hormone optimization"
    }
  ],
  "total": 15,
  "limit": 10,
  "offset": 0
}
```

---

## 6. Security & Compliance Architecture

### 6.1 HIPAA Compliance

**Encryption:**
- **At Rest:** AES-256 encryption for database
- **In Transit:** TLS 1.3 for all API communications
- **Field-Level:** Sensitive PHI fields encrypted separately

**Access Controls:**
- Role-based access control (RBAC)
- Minimum necessary rule enforcement
- Automatic data filtering by role
- Time-based access restrictions

**Audit Logging:**
- All access logged (who, what, when, why)
- Immutable audit trail
- Regular compliance audits
- Automated anomaly detection

### 6.2 Authentication & Authorization

**Flow:**
1. User authenticates via OAuth 2.0 / OIDC
2. JWT token issued with role and permissions
3. API Gateway validates token
4. Access Control Service enforces permissions
5. Data filtered based on role before response

**Token Claims:**
```json
{
  "sub": "user_uuid",
  "role": "wellness_advisor",
  "permissions": ["soap_notes:read", "patients:read"],
  "exp": 1234567890
}
```

### 6.3 Data Privacy

**Wellness Advisor Restrictions:**
- Cannot view exact lab values (only status indicators)
- Cannot view detailed diagnosis codes
- Cannot access full medical history
- Can only view notes explicitly shared with them
- All access logged and monitored

**Patient Access:**
- Patients can view their own notes
- Option to restrict sensitive information
- Audit trail of patient access

---

## 7. Communication Workflow

### 7.1 Provider Creates SOAP Note

```
1. Medical Provider creates SOAP note via web portal
2. System saves note with status="draft"
3. Provider finalizes note (status="final")
4. If note includes wellness advisor tasks:
   a. System automatically shares note with assigned wellness advisor
   b. Notification sent to wellness advisor
   c. Wellness advisor receives filtered view
5. Wellness advisor can view and comment (if permitted)
6. Provider receives notification of wellness advisor's review
```

### 7.2 Wellness Advisor Workflow

```
1. Wellness advisor logs in
2. Dashboard shows:
   - New SOAP notes shared with them
   - Assigned tasks from SOAP notes
   - Patient updates requiring attention
3. Wellness advisor clicks on note
4. System returns filtered view (role-based)
5. Wellness advisor can:
   - View relevant information
   - Add notes to "subjective.wellnessAdvisorNotes"
   - Update task status
   - Request clarification from provider
6. All actions logged in audit trail
```

### 7.3 Real-Time Updates

**WebSocket Connection:**
```javascript
// Client connects to WebSocket
ws://api.lifepacthealth.com/notifications

// Server sends updates
{
  "type": "soap_note_shared",
  "soapNoteId": "uuid",
  "patientName": "John Doe",
  "createdBy": "Dr. Jane Smith",
  "timestamp": "2026-01-23T10:30:00Z"
}
```

---

## 8. Technology Stack Recommendations

### 8.1 Backend
- **API Framework:** Node.js (Express/Fastify) or Python (FastAPI/Django)
- **Database:** PostgreSQL with JSONB support
- **Cache:** Redis for session management and caching
- **Search:** Elasticsearch or PostgreSQL full-text search
- **Message Queue:** RabbitMQ or AWS SQS for async notifications

### 8.2 Frontend
- **Web Portal:** React or Vue.js
- **Mobile:** React Native or Flutter
- **State Management:** Redux or Zustand
- **Real-time:** Socket.io or WebSockets

### 8.3 Infrastructure
- **Cloud Provider:** AWS, Azure, or GCP
- **Containerization:** Docker + Kubernetes
- **CI/CD:** GitHub Actions, GitLab CI, or Jenkins
- **Monitoring:** Prometheus + Grafana
- **Logging:** ELK Stack (Elasticsearch, Logstash, Kibana)

### 8.4 Security
- **API Gateway:** AWS API Gateway or Kong
- **Secrets Management:** AWS Secrets Manager or HashiCorp Vault
- **Encryption:** AWS KMS or similar
- **WAF:** CloudFlare or AWS WAF

---

## 9. Implementation Phases

### Phase 1: Core SOAP Note System (Weeks 1-4)
- Basic CRUD operations
- Database schema and migrations
- Authentication and authorization
- Role-based access control

### Phase 2: Sharing & Permissions (Weeks 5-6)
- Sharing functionality
- Permission management
- Filtered views by role
- Notification system

### Phase 3: Advanced Features (Weeks 7-8)
- Version control and history
- Search and filtering
- Real-time updates
- Mobile app integration

### Phase 4: Compliance & Security (Weeks 9-10)
- Comprehensive audit logging
- HIPAA compliance verification
- Security penetration testing
- Performance optimization

---

## 10. Monitoring & Maintenance

### 10.1 Key Metrics
- API response times
- Error rates
- Access patterns by role
- Audit log volume
- Database performance

### 10.2 Alerts
- Unauthorized access attempts
- Unusual access patterns
- System downtime
- High error rates
- Database connection issues

### 10.3 Regular Tasks
- Audit log review (weekly)
- Security updates (monthly)
- Performance optimization (quarterly)
- Compliance audits (annually)

---

## 11. Example Use Cases

### Use Case 1: Provider Creates Note with Wellness Tasks
1. Provider completes patient consultation
2. Creates SOAP note with treatment plan
3. Assigns task to wellness advisor: "Follow up on injection training"
4. System shares note with wellness advisor
5. Wellness advisor receives notification
6. Wellness advisor views filtered note and sees assigned task
7. Wellness advisor completes task and updates status
8. Provider receives notification of completion

### Use Case 2: Wellness Advisor Adds Context
1. Wellness advisor speaks with patient during follow-up
2. Patient reports improvement in energy levels
3. Wellness advisor adds note to existing SOAP note's subjective section
4. Provider reviews wellness advisor's notes
5. Provider updates treatment plan based on new information

### Use Case 3: Cross-Referencing Notes
1. Provider creates new SOAP note
2. System automatically links to previous notes
3. Provider can view patient's note history
4. Wellness advisor can see relevant context from previous encounters
5. Both roles maintain appropriate access levels

---

## 12. Future Enhancements

- AI-powered note generation from voice transcripts
- Automated task assignment based on treatment plans
- Integration with lab systems for automatic objective data
- Patient portal for viewing their own notes
- Analytics dashboard for care team performance
- Mobile app for on-the-go note creation
- Integration with EHR systems
- Multi-language support

---

## 13. Related Systems

### 13.1 Agentic Ordering System

The SOAP Notes system integrates with an **Agentic Product Ordering System** that automatically orders products (medications, supplements) from pharmacy websites based on SOAP note treatment plans.

**Key Integration Points:**
- Order Management Service monitors SOAP notes for new/updated treatment plans
- Extracts medication and product information from the Plan section
- Creates order requests and manages order lifecycle
- Links orders back to SOAP notes for tracking
- Updates order status in real-time

**Documentation:**
- [Agentic_Ordering_System.md](./Agentic_Ordering_System.md) - Complete ordering system architecture
- [Agentic_Ordering_Diagrams.md](./Agentic_Ordering_Diagrams.md) - Visual diagrams
- [agentic_ordering_database.sql](./agentic_ordering_database.sql) - Database schema

**Integration Flow:**
1. Provider creates SOAP note with medication in Plan section
2. Order Management Service detects new prescription
3. System extracts product information
4. Agentic ordering engine places order with pharmacy
5. Order confirmation linked to SOAP note
6. Provider and patient notified

---

This architecture provides a secure, scalable, and compliant foundation for cross-team SOAP note communication while maintaining appropriate access controls and audit capabilities.
