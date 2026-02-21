# SOAP Notes System - Architecture Diagrams (Mermaid)

This document contains all architectural diagrams for the SOAP Notes Cross-Team Communication System in Mermaid format, including C4 model diagrams.

---

## C4 Architecture Diagrams

### Level 1: System Context Diagram

Shows the SOAP Notes system and its relationships with users and external systems.

```mermaid
C4Context
    title System Context - SOAP Notes Cross-Team Communication System
    
    Person(medical_provider, "Medical Provider", "Licensed clinician who creates and manages SOAP notes")
    Person(wellness_advisor, "Wellness Advisor", "Non-clinical support staff who assist with patient care coordination")
    Person(patient, "Patient", "End user who may access their own notes")
    Person(admin, "System Administrator", "Manages system configuration and compliance")
    
    System(soap_system, "SOAP Notes System", "Enables secure, HIPAA-compliant sharing of patient documentation between medical providers and wellness advisors")
    
    System_Ext(auth_provider, "Authentication Provider", "OAuth 2.0 / OIDC provider for user authentication")
    System_Ext(lab_system, "Lab System", "External laboratory information system")
    System_Ext(notification_service, "Notification Service", "Email and push notification services")
    
    Rel(medical_provider, soap_system, "Creates and manages SOAP notes", "HTTPS")
    Rel(wellness_advisor, soap_system, "Views filtered notes, adds context", "HTTPS")
    Rel(patient, soap_system, "Views own notes (optional)", "HTTPS")
    Rel(admin, soap_system, "Manages system and compliance", "HTTPS")
    
    Rel(soap_system, auth_provider, "Authenticates users", "OAuth 2.0")
    Rel(soap_system, lab_system, "Retrieves lab results (optional)", "API")
    Rel(soap_system, notification_service, "Sends notifications", "API")
    
    UpdateElementStyle(soap_system, $bgColor="#4A90E2", $fontColor="#FFFFFF")
```

---

### Level 2: Container Diagram

Shows the high-level technical building blocks (containers) that make up the SOAP Notes system.

```mermaid
C4Container
    title Container Diagram - SOAP Notes System
    
    Person(medical_provider, "Medical Provider")
    Person(wellness_advisor, "Wellness Advisor")
    Person(patient, "Patient")
    
    System_Boundary(soap_system, "SOAP Notes System") {
        Container(web_app, "Web Application", "React/Vue.js", "Provides user interface for all roles")
        Container(mobile_app, "Mobile App", "React Native/Flutter", "Mobile access for providers and advisors")
        Container(api_gateway, "API Gateway", "Kong/AWS API Gateway", "Single entry point, authentication, rate limiting")
        
        ContainerDb(primary_db, "Primary Database", "PostgreSQL", "Stores SOAP notes, users, sharing permissions")
        ContainerDb(audit_db, "Audit Log Database", "PostgreSQL", "Immutable audit trail for compliance")
        ContainerDb(cache, "Cache", "Redis", "Session management and caching")
        ContainerDb(search_index, "Search Index", "Elasticsearch", "Full-text search capabilities")
        
        Container(soap_service, "SOAP Note Service", "Node.js/Python", "Core business logic for SOAP notes")
        Container(access_control, "Access Control Service", "Node.js/Python", "Role-based access control and data filtering")
        Container(notification_svc, "Notification Service", "Node.js/Python", "Real-time notifications and alerts")
        Container(task_service, "Task Management Service", "Node.js/Python", "Task assignment and tracking")
    }
    
    System_Ext(auth_provider, "Authentication Provider", "OAuth 2.0 / OIDC")
    System_Ext(email_service, "Email Service", "SendGrid/AWS SES")
    System_Ext(storage, "File Storage", "AWS S3", "Stores attachments and documents")
    
    Rel(medical_provider, web_app, "Uses", "HTTPS")
    Rel(wellness_advisor, web_app, "Uses", "HTTPS")
    Rel(patient, mobile_app, "Uses", "HTTPS")
    
    Rel(web_app, api_gateway, "API calls", "HTTPS")
    Rel(mobile_app, api_gateway, "API calls", "HTTPS")
    
    Rel(api_gateway, auth_provider, "Validates tokens", "OAuth 2.0")
    Rel(api_gateway, soap_service, "Routes requests", "HTTPS")
    Rel(api_gateway, access_control, "Checks permissions", "HTTPS")
    
    Rel(soap_service, primary_db, "Reads from and writes to", "SQL")
    Rel(soap_service, cache, "Reads from and writes to", "Redis Protocol")
    Rel(soap_service, search_index, "Indexes and searches", "HTTP")
    Rel(soap_service, storage, "Stores attachments", "S3 API")
    
    Rel(access_control, primary_db, "Reads permissions", "SQL")
    Rel(access_control, audit_db, "Writes audit logs", "SQL")
    
    Rel(notification_svc, email_service, "Sends emails", "SMTP/API")
    Rel(notification_svc, primary_db, "Reads notifications", "SQL")
    
    Rel(task_service, primary_db, "Reads from and writes to", "SQL")
    
    UpdateElementStyle(soap_service, $bgColor="#4A90E2", $fontColor="#FFFFFF")
    UpdateElementStyle(access_control, $bgColor="#4A90E2", $fontColor="#FFFFFF")
    UpdateElementStyle(primary_db, $bgColor="#50C878", $fontColor="#FFFFFF")
    UpdateElementStyle(audit_db, $bgColor="#50C878", $fontColor="#FFFFFF")
```

---

### Level 3: Component Diagram - SOAP Note Service

Shows the components within the SOAP Note Service container.

```mermaid
C4Component
    title Component Diagram - SOAP Note Service
    
    Container(soap_service, "SOAP Note Service", "Node.js/Python", "Core business logic for SOAP notes")
    
    Component(soap_controller, "SOAP Note Controller", "REST API", "Handles HTTP requests for SOAP note operations")
    Component(soap_service_layer, "SOAP Note Service Layer", "Business Logic", "Implements SOAP note business rules")
    Component(data_filter, "Data Filter", "Business Logic", "Filters sensitive data based on user role")
    Component(version_manager, "Version Manager", "Business Logic", "Manages note versions and history")
    Component(share_manager, "Sharing Manager", "Business Logic", "Manages note sharing and permissions")
    Component(soap_repository, "SOAP Note Repository", "Data Access", "Data access layer for SOAP notes")
    Component(task_extractor, "Task Extractor", "Business Logic", "Extracts and creates tasks from SOAP notes")
    
    Rel(soap_controller, soap_service_layer, "Delegates to")
    Rel(soap_service_layer, data_filter, "Uses")
    Rel(soap_service_layer, version_manager, "Uses")
    Rel(soap_service_layer, share_manager, "Uses")
    Rel(soap_service_layer, task_extractor, "Uses")
    Rel(soap_service_layer, soap_repository, "Uses")
    Rel(version_manager, soap_repository, "Uses")
    Rel(share_manager, soap_repository, "Uses")
    Rel(task_extractor, soap_repository, "Uses")
    
    UpdateElementStyle(soap_service_layer, $bgColor="#4A90E2", $fontColor="#FFFFFF")
    UpdateElementStyle(data_filter, $bgColor="#FF6B6B", $fontColor="#FFFFFF")
```

---

### Level 3: Component Diagram - Access Control Service

Shows the components within the Access Control Service container.

```mermaid
C4Component
    title Component Diagram - Access Control Service
    
    Container(access_control, "Access Control Service", "Node.js/Python", "Role-based access control and data filtering")
    
    Component(auth_middleware, "Authentication Middleware", "Middleware", "Validates JWT tokens and extracts user info")
    Component(permission_checker, "Permission Checker", "Business Logic", "Checks user permissions for resources")
    Component(role_resolver, "Role Resolver", "Business Logic", "Determines user role and capabilities")
    Component(data_filter_service, "Data Filter Service", "Business Logic", "Filters PHI based on role and permissions")
    Component(audit_logger, "Audit Logger", "Business Logic", "Logs all access events for compliance")
    Component(permission_repository, "Permission Repository", "Data Access", "Accesses permission data")
    
    Rel(auth_middleware, role_resolver, "Uses")
    Rel(auth_middleware, permission_checker, "Uses")
    Rel(permission_checker, permission_repository, "Uses")
    Rel(permission_checker, data_filter_service, "Uses")
    Rel(data_filter_service, audit_logger, "Triggers")
    Rel(permission_checker, audit_logger, "Triggers")
    
    UpdateElementStyle(permission_checker, $bgColor="#4A90E2", $fontColor="#FFFFFF")
    UpdateElementStyle(data_filter_service, $bgColor="#FF6B6B", $fontColor="#FFFFFF")
    UpdateElementStyle(audit_logger, $bgColor="#FFA500", $fontColor="#FFFFFF")
```

---

## High-Level System Architecture

### Complete System Architecture

```mermaid
graph TB
    subgraph "Client Layer"
        WEB[Web Portal<br/>React/Vue.js]
        MOBILE[Mobile App<br/>React Native]
        PATIENT[Patient Portal<br/>Web/Mobile]
    end
    
    subgraph "API Gateway Layer"
        GATEWAY[API Gateway<br/>Kong/AWS API Gateway<br/>- Authentication<br/>- Rate Limiting<br/>- Routing]
    end
    
    subgraph "Application Services"
        SOAP_SVC[SOAP Note Service<br/>- CRUD Operations<br/>- Version Control<br/>- Search]
        ACCESS_SVC[Access Control Service<br/>- RBAC<br/>- Data Filtering<br/>- Permissions]
        NOTIFY_SVC[Notification Service<br/>- Push Notifications<br/>- Email Alerts<br/>- WebSocket]
        TASK_SVC[Task Management Service<br/>- Task Assignment<br/>- Status Tracking]
    end
    
    subgraph "Data Layer"
        PRIMARY_DB[(Primary Database<br/>PostgreSQL<br/>- SOAP Notes<br/>- Users<br/>- Sharing)]
        AUDIT_DB[(Audit Log DB<br/>PostgreSQL<br/>- Immutable Logs)]
        CACHE[(Cache<br/>Redis<br/>- Sessions<br/>- Caching)]
        SEARCH[(Search Index<br/>Elasticsearch<br/>- Full-text Search)]
        STORAGE[(File Storage<br/>AWS S3<br/>- Attachments)]
    end
    
    subgraph "External Services"
        AUTH[Authentication Provider<br/>OAuth 2.0/OIDC]
        EMAIL[Email Service<br/>SendGrid/AWS SES]
    end
    
    WEB --> GATEWAY
    MOBILE --> GATEWAY
    PATIENT --> GATEWAY
    
    GATEWAY --> AUTH
    GATEWAY --> SOAP_SVC
    GATEWAY --> ACCESS_SVC
    GATEWAY --> NOTIFY_SVC
    GATEWAY --> TASK_SVC
    
    SOAP_SVC --> PRIMARY_DB
    SOAP_SVC --> CACHE
    SOAP_SVC --> SEARCH
    SOAP_SVC --> STORAGE
    
    ACCESS_SVC --> PRIMARY_DB
    ACCESS_SVC --> AUDIT_DB
    
    NOTIFY_SVC --> EMAIL
    NOTIFY_SVC --> PRIMARY_DB
    
    TASK_SVC --> PRIMARY_DB
    
    style SOAP_SVC fill:#4A90E2,stroke:#333,stroke-width:2px,color:#fff
    style ACCESS_SVC fill:#4A90E2,stroke:#333,stroke-width:2px,color:#fff
    style PRIMARY_DB fill:#50C878,stroke:#333,stroke-width:2px,color:#fff
    style AUDIT_DB fill:#50C878,stroke:#333,stroke-width:2px,color:#fff
```

---

## Data Flow Diagrams

### SOAP Note Creation and Sharing Flow

```mermaid
sequenceDiagram
    participant MP as Medical Provider
    participant WEB as Web Portal
    participant API as API Gateway
    participant SOAP as SOAP Note Service
    participant ACCESS as Access Control
    participant DB as Primary Database
    participant NOTIFY as Notification Service
    participant WA as Wellness Advisor
    
    MP->>WEB: Create SOAP Note
    WEB->>API: POST /soap-notes
    API->>API: Validate JWT Token
    API->>SOAP: Forward Request
    
    SOAP->>DB: Save SOAP Note
    DB-->>SOAP: Note Created
    
    SOAP->>ACCESS: Check Sharing Permissions
    ACCESS->>DB: Create Sharing Record
    DB-->>ACCESS: Sharing Created
    
    SOAP->>NOTIFY: Send Notification
    NOTIFY->>WA: Push Notification
    
    SOAP-->>API: Note Created Response
    API-->>WEB: 201 Created
    WEB-->>MP: Success Message
    
    WA->>WEB: View Shared Note
    WEB->>API: GET /soap-notes/{id}
    API->>SOAP: Get Note Request
    SOAP->>ACCESS: Filter Data by Role
    ACCESS->>ACCESS: Remove Sensitive Data
    ACCESS-->>SOAP: Filtered Note
    SOAP-->>API: Filtered Response
    API-->>WEB: 200 OK
    WEB-->>WA: Display Filtered Note
```

---

### Data Filtering Flow (Wellness Advisor View)

```mermaid
sequenceDiagram
    participant WA as Wellness Advisor
    participant API as API Gateway
    participant ACCESS as Access Control Service
    participant FILTER as Data Filter
    participant DB as Primary Database
    participant AUDIT as Audit Logger
    
    WA->>API: GET /soap-notes/{id}
    API->>API: Extract User Role (wellness_advisor)
    
    API->>ACCESS: Check Access Permissions
    ACCESS->>DB: Verify Note is Shared
    DB-->>ACCESS: Sharing Confirmed
    
    ACCESS->>FILTER: Filter Note Data
    FILTER->>FILTER: Remove Exact Lab Values
    FILTER->>FILTER: Remove Detailed Diagnoses
    FILTER->>FILTER: Remove Sensitive PHI
    FILTER->>FILTER: Keep Status Indicators
    FILTER->>FILTER: Keep General Assessments
    FILTER->>FILTER: Keep Assigned Tasks
    FILTER-->>ACCESS: Filtered Note
    
    ACCESS->>AUDIT: Log Access Event
    AUDIT->>AUDIT: Record: Who, What, When, Where
    
    ACCESS-->>API: Filtered Note Response
    API-->>WA: 200 OK (Filtered Data)
```

---

### Task Assignment and Completion Flow

```mermaid
sequenceDiagram
    participant MP as Medical Provider
    participant SOAP as SOAP Note Service
    participant TASK as Task Service
    participant DB as Database
    participant NOTIFY as Notification Service
    participant WA as Wellness Advisor
    
    MP->>SOAP: Create SOAP Note with Task
    SOAP->>TASK: Extract Task from Plan
    TASK->>DB: Create Task Record
    TASK->>DB: Link Task to SOAP Note
    TASK->>DB: Create Sharing Record
    DB-->>TASK: Task Created
    
    TASK->>NOTIFY: Send Task Assignment Notification
    NOTIFY->>WA: Push Notification + Email
    
    WA->>WA: Reviews Task in Dashboard
    WA->>WA: Completes Task with Patient
    WA->>TASK: Update Task Status
    TASK->>DB: Update Task (Completed)
    TASK->>DB: Add Completion Notes
    
    TASK->>NOTIFY: Send Completion Notification
    NOTIFY->>MP: Push Notification
    
    MP->>SOAP: Review Completed Task
    SOAP->>DB: Retrieve Updated Note
    DB-->>SOAP: Note with Task Updates
    SOAP-->>MP: Display Updated Note
```

---

## Database Schema Diagram

### Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--o{ SOAP_NOTES : creates
    USERS ||--o{ SOAP_NOTE_SHARING : shares
    USERS ||--o{ SOAP_NOTE_TASKS : assigned_to
    USERS ||--o{ AUDIT_LOGS : performs
    
    PATIENTS ||--o{ SOAP_NOTES : has
    
    SOAP_NOTES ||--o{ SOAP_NOTE_SHARING : shared_via
    SOAP_NOTES ||--o{ SOAP_NOTE_TASKS : contains
    SOAP_NOTES ||--o{ SOAP_NOTE_COMMENTS : has
    SOAP_NOTES ||--o{ AUDIT_LOGS : logged_in
    SOAP_NOTES ||--o{ ACCESS_LOGS : accessed_in
    
    SOAP_NOTES {
        uuid id PK
        uuid patient_id FK
        uuid created_by FK
        varchar status
        int version
        uuid parent_note_id FK
        jsonb soap_data
        jsonb sharing_config
        text[] tags
        timestamp created_at
        timestamp updated_at
        timestamp deleted_at
    }
    
    USERS {
        uuid id PK
        varchar email
        varchar role
        varchar first_name
        varchar last_name
        timestamp created_at
    }
    
    PATIENTS {
        uuid id PK
        uuid user_id FK
        date date_of_birth
        timestamp created_at
    }
    
    SOAP_NOTE_SHARING {
        uuid id PK
        uuid soap_note_id FK
        uuid shared_with_user_id FK
        uuid shared_by FK
        text[] permissions
        timestamp shared_at
        timestamp viewed_at
    }
    
    SOAP_NOTE_TASKS {
        uuid id PK
        uuid soap_note_id FK
        text task_description
        uuid assigned_to FK
        uuid assigned_by FK
        varchar status
        varchar priority
        date due_date
        timestamp completed_at
    }
    
    AUDIT_LOGS {
        uuid id PK
        varchar entity_type
        uuid entity_id
        varchar action
        uuid user_id FK
        varchar user_role
        inet ip_address
        jsonb changes
        timestamp timestamp
    }
    
    ACCESS_LOGS {
        uuid id PK
        uuid soap_note_id FK
        uuid user_id FK
        varchar user_role
        varchar access_type
        inet ip_address
        timestamp accessed_at
        int duration_seconds
        jsonb data_accessed
    }
```

---

## Security Architecture

### Authentication and Authorization Flow

```mermaid
sequenceDiagram
    participant User
    participant Client
    participant Gateway as API Gateway
    participant Auth as Auth Provider
    participant Access as Access Control
    participant Service as SOAP Service
    participant DB as Database
    
    User->>Client: Login Request
    Client->>Auth: OAuth 2.0 Request
    Auth->>Auth: Validate Credentials
    Auth-->>Client: JWT Token (with role/permissions)
    Client-->>User: Authenticated
    
    User->>Client: Request SOAP Note
    Client->>Gateway: GET /soap-notes/{id}<br/>Authorization: Bearer {token}
    
    Gateway->>Auth: Validate JWT Token
    Auth-->>Gateway: Token Valid (role: wellness_advisor)
    
    Gateway->>Access: Check Permissions
    Access->>DB: Verify Note Sharing
    DB-->>Access: Sharing Confirmed
    
    Access->>Access: Apply Role-Based Filtering
    Access-->>Gateway: Permission Granted + Filter Rules
    
    Gateway->>Service: Get Note Request
    Service->>DB: Retrieve Note
    DB-->>Service: Full Note Data
    
    Service->>Access: Apply Data Filtering
    Access->>Access: Remove Sensitive Data
    Access-->>Service: Filtered Note
    
    Service->>DB: Log Access (Audit)
    Service-->>Gateway: Filtered Note Response
    Gateway-->>Client: 200 OK
    Client-->>User: Display Filtered Note
```

---

## Deployment Architecture

### Infrastructure Deployment

```mermaid
graph TB
    subgraph "Internet"
        USERS[Users]
    end
    
    subgraph "CDN / WAF"
        CDN[CloudFlare / AWS CloudFront<br/>DDoS Protection<br/>SSL Termination]
    end
    
    subgraph "Load Balancer"
        LB[Application Load Balancer<br/>Health Checks<br/>SSL Termination]
    end
    
    subgraph "API Gateway Tier"
        GATEWAY1[API Gateway Instance 1]
        GATEWAY2[API Gateway Instance 2]
    end
    
    subgraph "Application Tier"
        APP1[App Server 1<br/>SOAP Service]
        APP2[App Server 2<br/>SOAP Service]
        APP3[App Server 3<br/>Access Control]
        APP4[App Server 4<br/>Notification Service]
    end
    
    subgraph "Database Tier"
        DB_PRIMARY[(Primary DB<br/>PostgreSQL<br/>Master)]
        DB_REPLICA[(Replica DB<br/>PostgreSQL<br/>Read Replica)]
        DB_AUDIT[(Audit DB<br/>PostgreSQL<br/>Immutable)]
    end
    
    subgraph "Cache / Queue Tier"
        REDIS[(Redis Cluster<br/>Cache & Sessions)]
        QUEUE[(Message Queue<br/>RabbitMQ/SQS)]
    end
    
    subgraph "Storage Tier"
        S3[(S3 Bucket<br/>Encrypted<br/>Attachments)]
    end
    
    USERS --> CDN
    CDN --> LB
    LB --> GATEWAY1
    LB --> GATEWAY2
    
    GATEWAY1 --> APP1
    GATEWAY1 --> APP2
    GATEWAY2 --> APP3
    GATEWAY2 --> APP4
    
    APP1 --> DB_PRIMARY
    APP2 --> DB_PRIMARY
    APP3 --> DB_REPLICA
    APP4 --> DB_PRIMARY
    
    APP1 --> DB_AUDIT
    APP2 --> DB_AUDIT
    APP3 --> DB_AUDIT
    
    APP1 --> REDIS
    APP2 --> REDIS
    APP3 --> REDIS
    
    APP1 --> QUEUE
    APP4 --> QUEUE
    
    APP1 --> S3
    APP2 --> S3
    
    style DB_PRIMARY fill:#50C878,stroke:#333,stroke-width:2px,color:#fff
    style DB_AUDIT fill:#FF6B6B,stroke:#333,stroke-width:2px,color:#fff
    style REDIS fill:#FFA500,stroke:#333,stroke-width:2px,color:#fff
```

---

## Workflow Diagrams

### Complete SOAP Note Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Draft: Provider Creates Note
    
    Draft --> Reviewing: Provider Completes Sections
    Reviewing --> Draft: Needs Revision
    
    Reviewing --> Finalizing: All Sections Complete
    Finalizing --> Final: Provider Finalizes
    
    Final --> Shared: Task Assigned or Manual Share
    Shared --> Viewed: Wellness Advisor Accesses
    Viewed --> Updated: Advisor Adds Notes
    Updated --> Reviewed: Provider Reviews Updates
    
    Final --> Archived: After Retention Period
    Archived --> [*]
    
    Final --> NewVersion: Provider Updates
    NewVersion --> Final: Update Complete
    
    note right of Draft
        Provider can edit
        all sections freely
    end note
    
    note right of Final
        Immutable version
        created
        Audit log entry
    end note
    
    note right of Shared
        Wellness advisor
        receives notification
        Filtered view available
    end note
```

---

### Task Lifecycle

```mermaid
stateDiagram-v2
    [*] --> Pending: Task Assigned
    
    Pending --> InProgress: Advisor Starts Work
    InProgress --> Pending: Task Paused
    InProgress --> Completed: Task Finished
    
    Pending --> Cancelled: No Longer Needed
    InProgress --> Cancelled: No Longer Needed
    
    Completed --> [*]: Task Closed
    Cancelled --> [*]: Task Closed
    
    note right of Pending
        Assigned by provider
        Notification sent
        Appears in dashboard
    end note
    
    note right of Completed
        Completion notes added
        Provider notified
        Audit log created
    end note
```

---

## Component Interaction Diagram

### Service Communication Pattern

```mermaid
graph LR
    subgraph "Request Flow"
        REQ[Client Request] --> GATEWAY[API Gateway]
        GATEWAY --> AUTH{Authenticated?}
        AUTH -->|Yes| ACCESS{Has Permission?}
        AUTH -->|No| REJECT[401 Unauthorized]
        ACCESS -->|Yes| SERVICE[Service Layer]
        ACCESS -->|No| FORBIDDEN[403 Forbidden]
    end
    
    subgraph "Service Layer"
        SERVICE --> FILTER[Data Filter]
        SERVICE --> REPO[Repository]
        SERVICE --> NOTIFY[Notification]
    end
    
    subgraph "Data Layer"
        REPO --> DB[(Database)]
        REPO --> CACHE[(Cache)]
        FILTER --> AUDIT[Audit Logger]
        AUDIT --> AUDIT_DB[(Audit DB)]
    end
    
    subgraph "Response Flow"
        SERVICE --> RESPONSE[Response]
        FILTER --> FILTERED[Filtered Data]
        FILTERED --> RESPONSE
        RESPONSE --> CLIENT[Client]
    end
    
    style AUTH fill:#FFA500,stroke:#333,stroke-width:2px
    style ACCESS fill:#FF6B6B,stroke:#333,stroke-width:2px
    style FILTER fill:#4A90E2,stroke:#333,stroke-width:2px,color:#fff
    style AUDIT fill:#50C878,stroke:#333,stroke-width:2px,color:#fff
```

---

## Data Filtering Logic

### Role-Based Data Filtering Decision Tree

```mermaid
flowchart TD
    START[SOAP Note Request] --> CHECK_ROLE{User Role?}
    
    CHECK_ROLE -->|Medical Provider| CHECK_OWNER{Note Creator?}
    CHECK_OWNER -->|Yes| FULL_ACCESS[Full Access<br/>All Data]
    CHECK_OWNER -->|No| CHECK_SHARED{Note Shared?}
    CHECK_SHARED -->|Yes| FULL_ACCESS
    CHECK_SHARED -->|No| DENY[403 Forbidden]
    
    CHECK_ROLE -->|Wellness Advisor| CHECK_SHARED2{Note Shared?}
    CHECK_SHARED2 -->|No| DENY
    CHECK_SHARED2 -->|Yes| FILTER[Apply Filters]
    
    FILTER --> REMOVE_LABS[Remove Exact Lab Values]
    REMOVE_LABS --> REMOVE_DIAG[Remove Detailed Diagnoses]
    REMOVE_DIAG --> REMOVE_PHI[Remove Sensitive PHI]
    REMOVE_PHI --> KEEP_STATUS[Keep Status Indicators]
    KEEP_STATUS --> KEEP_TASKS[Keep Assigned Tasks]
    KEEP_TASKS --> FILTERED_ACCESS[Filtered Access<br/>Limited Data]
    
    CHECK_ROLE -->|Patient| CHECK_OWNER2{Own Note?}
    CHECK_OWNER2 -->|Yes| PATIENT_ACCESS[Patient Access<br/>Read-Only, Optional Restrictions]
    CHECK_OWNER2 -->|No| DENY
    
    FULL_ACCESS --> LOG[Log Access Event]
    FILTERED_ACCESS --> LOG
    PATIENT_ACCESS --> LOG
    DENY --> LOG
    
    LOG --> RESPONSE[Return Response]
    
    style FILTER fill:#FF6B6B,stroke:#333,stroke-width:2px,color:#fff
    style FULL_ACCESS fill:#50C878,stroke:#333,stroke-width:2px,color:#fff
    style FILTERED_ACCESS fill:#FFA500,stroke:#333,stroke-width:2px,color:#fff
    style DENY fill:#FF0000,stroke:#333,stroke-width:2px,color:#fff
```

---

## Notes on Mermaid Diagrams

### C4 Model Diagrams
- **Level 1 (Context):** Shows the system and its users/external systems
- **Level 2 (Container):** Shows high-level technical building blocks
- **Level 3 (Component):** Shows components within containers
- Uses `C4Context`, `C4Container`, and `C4Component` diagram types

### Diagram Types Used
1. **C4 Diagrams:** System context, containers, and components
2. **Sequence Diagrams:** Data flows and interactions
3. **State Diagrams:** Lifecycles and state transitions
4. **Flowcharts:** Decision trees and processes
5. **ER Diagrams:** Database schema relationships
6. **Graph Diagrams:** System architecture and deployment

### Rendering
These diagrams can be rendered in:
- GitHub/GitLab (native Mermaid support)
- VS Code (with Mermaid extension)
- Documentation sites (MkDocs, Docusaurus, etc.)
- Online tools (Mermaid Live Editor)
- CI/CD pipelines (for documentation generation)

### Customization
- Colors can be adjusted using `UpdateElementStyle` in C4 diagrams
- Styles can be modified using `style` declarations in graph diagrams
- Labels and descriptions can be updated to match your specific implementation

---

These diagrams provide a comprehensive visual representation of the SOAP Notes Cross-Team Communication System architecture at multiple levels of detail.
