# Agentic Ordering System - Architecture Diagrams

## C4 Architecture Diagrams

### Level 1: System Context

```mermaid
C4Context
    title System Context - Agentic Product Ordering System
    
    Person(medical_provider, "Medical Provider", "Creates SOAP notes with prescriptions")
    Person(patient, "Patient", "Receives ordered products")
    Person(admin, "System Administrator", "Manages ordering system")
    
    System(soap_system, "SOAP Notes System", "Existing system that provides prescription data")
    System(ordering_system, "Agentic Ordering System", "Automates product ordering from pharmacy websites")
    
    System_Ext(cvs, "CVS Pharmacy", "Online pharmacy website")
    System_Ext(walgreens, "Walgreens", "Online pharmacy website")
    System_Ext(amazon_pharmacy, "Amazon Pharmacy", "Online pharmacy website")
    System_Ext(captcha_service, "CAPTCHA Solving Service", "Third-party CAPTCHA solving")
    System_Ext(notification_service, "Notification Service", "Sends order updates")
    
    Rel(medical_provider, soap_system, "Creates SOAP notes")
    Rel(soap_system, ordering_system, "Provides prescription data")
    Rel(ordering_system, cvs, "Places orders via browser automation")
    Rel(ordering_system, walgreens, "Places orders via browser automation")
    Rel(ordering_system, amazon_pharmacy, "Places orders via browser automation")
    Rel(ordering_system, captcha_service, "Solves CAPTCHAs")
    Rel(ordering_system, notification_service, "Sends order confirmations")
    Rel(ordering_system, patient, "Notifies of order status")
    
    UpdateElementStyle(ordering_system, $bgColor="#4A90E2", $fontColor="#FFFFFF")
```

---

### Level 2: Container Diagram

```mermaid
C4Container
    title Container Diagram - Agentic Ordering System
    
    System_Boundary(soap_system, "SOAP Notes System") {
        Container(soap_api, "SOAP Notes API", "REST API", "Provides SOAP note data")
    }
    
    System_Boundary(ordering_system, "Agentic Ordering System") {
        Container(web_app, "Web Dashboard", "React", "Order management interface")
        Container(order_api, "Order Management API", "Node.js/Python", "Manages order lifecycle")
        Container(agent_engine, "Agentic Ordering Engine", "Node.js/Python", "Orchestrates ordering agents")
        Container(cvs_agent, "CVS Agent", "Node.js/Python", "CVS-specific ordering agent")
        Container(walgreens_agent, "Walgreens Agent", "Node.js/Python", "Walgreens-specific agent")
        Container(browser_automation, "Browser Automation", "Puppeteer/Playwright", "Web automation layer")
        
        ContainerDb(order_db, "Order Database", "PostgreSQL", "Stores orders and status")
        ContainerDb(credential_store, "Credential Store", "Vault/KMS", "Secure credential storage")
        ContainerDb(audit_db, "Audit Database", "PostgreSQL", "Immutable audit logs")
        ContainerDb(cache, "Cache", "Redis", "Session and state management")
    }
    
    System_Ext(pharmacy_websites, "Pharmacy Websites", "CVS, Walgreens, Amazon Pharmacy")
    System_Ext(captcha_service, "CAPTCHA Service", "2Captcha, AntiCaptcha")
    
    Rel(soap_api, order_api, "Sends SOAP note updates", "HTTPS")
    Rel(web_app, order_api, "Manages orders", "HTTPS")
    Rel(order_api, agent_engine, "Submits order requests", "Internal")
    Rel(agent_engine, cvs_agent, "Delegates to", "Internal")
    Rel(agent_engine, walgreens_agent, "Delegates to", "Internal")
    Rel(cvs_agent, browser_automation, "Uses", "Internal")
    Rel(walgreens_agent, browser_automation, "Uses", "Internal")
    Rel(browser_automation, pharmacy_websites, "Navigates and interacts", "HTTPS")
    Rel(cvs_agent, captcha_service, "Solves CAPTCHAs", "API")
    Rel(order_api, order_db, "Reads from and writes to", "SQL")
    Rel(agent_engine, credential_store, "Retrieves credentials", "API")
    Rel(agent_engine, audit_db, "Logs actions", "SQL")
    Rel(agent_engine, cache, "Stores sessions", "Redis")
    
    UpdateElementStyle(agent_engine, $bgColor="#4A90E2", $fontColor="#FFFFFF")
    UpdateElementStyle(browser_automation, $bgColor="#FF6B6B", $fontColor="#FFFFFF")
```

---

## Complete System Architecture

```mermaid
graph TB
    subgraph "SOAP Notes System"
        SOAP_API[SOAP Notes API]
    end
    
    subgraph "Order Management Layer"
        OMS[Order Management Service]
        MONITOR[SOAP Note Monitor]
        EXTRACT[Product Extractor]
    end
    
    subgraph "Agentic Ordering Engine"
        ORCH[Order Orchestrator]
        VALIDATOR[Order Validator]
        SELECTOR[Pharmacy Selector]
    end
    
    subgraph "Pharmacy Agent Pool"
        CVS_AGENT[CVS Agent]
        WAL_AGENT[Walgreens Agent]
        AMZ_AGENT[Amazon Agent]
    end
    
    subgraph "Browser Automation Layer"
        BROWSER[Browser Instance]
        SESSION[Session Manager]
        SCREENSHOT[Screenshot Service]
    end
    
    subgraph "External Services"
        CVS_WEB[CVS Website]
        WAL_WEB[Walgreens Website]
        AMZ_WEB[Amazon Pharmacy]
        CAPTCHA[CAPTCHA Solver]
    end
    
    subgraph "Data Layer"
        ORDER_DB[(Order Database)]
        CRED_DB[(Credential Store)]
        AUDIT_DB[(Audit Database)]
        CACHE[(Cache)]
    end
    
    SOAP_API --> MONITOR
    MONITOR --> EXTRACT
    EXTRACT --> OMS
    OMS --> ORCH
    ORCH --> VALIDATOR
    VALIDATOR --> SELECTOR
    SELECTOR --> CVS_AGENT
    SELECTOR --> WAL_AGENT
    SELECTOR --> AMZ_AGENT
    
    CVS_AGENT --> BROWSER
    WAL_AGENT --> BROWSER
    AMZ_AGENT --> BROWSER
    
    BROWSER --> SESSION
    BROWSER --> SCREENSHOT
    BROWSER --> CVS_WEB
    BROWSER --> WAL_WEB
    BROWSER --> AMZ_WEB
    
    CVS_AGENT --> CAPTCHA
    WAL_AGENT --> CAPTCHA
    
    OMS --> ORDER_DB
    ORCH --> CRED_DB
    ORCH --> AUDIT_DB
    BROWSER --> CACHE
    
    style ORCH fill:#4A90E2,stroke:#333,stroke-width:2px,color:#fff
    style BROWSER fill:#FF6B6B,stroke:#333,stroke-width:2px,color:#fff
    style CVS_AGENT fill:#50C878,stroke:#333,stroke-width:2px,color:#fff
    style WAL_AGENT fill:#50C878,stroke:#333,stroke-width:2px,color:#fff
```

---

## Ordering Workflow Sequence

```mermaid
sequenceDiagram
    participant SOAP as SOAP Notes System
    participant MON as Monitor
    participant OMS as Order Management
    participant ORCH as Orchestrator
    participant AGENT as Pharmacy Agent
    participant BROWSER as Browser
    participant PHARMACY as Pharmacy Website
    participant CAPTCHA as CAPTCHA Service
    
    SOAP->>MON: SOAP Note Updated
    MON->>MON: Extract Products
    MON->>OMS: Create Order Request
    OMS->>ORCH: Submit Order
    
    ORCH->>ORCH: Validate Order
    ORCH->>ORCH: Select Pharmacy
    ORCH->>AGENT: Initialize Agent
    
    AGENT->>BROWSER: Launch Browser
    BROWSER->>PHARMACY: Navigate to Site
    AGENT->>BROWSER: Login
    BROWSER->>PHARMACY: Submit Credentials
    PHARMACY-->>BROWSER: Login Success
    
    loop For Each Product
        AGENT->>BROWSER: Search Product
        BROWSER->>PHARMACY: Search Request
        PHARMACY-->>BROWSER: Results
        AGENT->>AGENT: Match Product
        AGENT->>BROWSER: Add to Cart
        BROWSER->>PHARMACY: Add Product
    end
    
    AGENT->>BROWSER: Checkout
    BROWSER->>PHARMACY: Checkout Page
    
    alt CAPTCHA Present
        PHARMACY-->>BROWSER: CAPTCHA Challenge
        AGENT->>CAPTCHA: Solve CAPTCHA
        CAPTCHA-->>AGENT: Solution
        AGENT->>BROWSER: Submit Solution
    end
    
    AGENT->>BROWSER: Fill Shipping
    AGENT->>BROWSER: Fill Payment
    AGENT->>BROWSER: Submit Order
    BROWSER->>PHARMACY: Order Request
    PHARMACY-->>BROWSER: Order Confirmation
    BROWSER-->>AGENT: Confirmation Details
    
    AGENT->>ORCH: Order Complete
    ORCH->>OMS: Update Status
    OMS->>SOAP: Link Order to Note
```

---

## Error Handling Flow

```mermaid
stateDiagram-v2
    [*] --> OrderRequest
    
    OrderRequest --> Validating: Submit
    Validating --> Approved: Valid
    Validating --> Rejected: Invalid
    
    Approved --> SelectingPharmacy: Select Agent
    SelectingPharmacy --> Initializing: Agent Selected
    
    Initializing --> LoggingIn: Browser Ready
    LoggingIn --> Searching: Login Success
    LoggingIn --> LoginRetry: Login Failed
    LoginRetry --> LoggingIn: Retry < 3
    LoginRetry --> HumanEscalation: Retry >= 3
    
    Searching --> AddingToCart: Product Found
    Searching --> ProductNotFound: Not Found
    ProductNotFound --> AlternativeSearch: Try Alternative
    AlternativeSearch --> AddingToCart: Found
    AlternativeSearch --> HumanEscalation: Not Found
    
    AddingToCart --> CheckingOut: Added
    CheckingOut --> FillingForm: Checkout Ready
    
    FillingForm --> Submitting: Form Complete
    Submitting --> OrderConfirmed: Success
    Submitting --> CaptchaChallenge: CAPTCHA
    Submitting --> OrderError: Error
    
    CaptchaChallenge --> SolvingCaptcha: Detect
    SolvingCaptcha --> Submitting: Solved
    SolvingCaptcha --> HumanEscalation: Failed
    
    OrderError --> Retrying: Retry < 3
    Retrying --> Submitting: Retry
    OrderError --> HumanEscalation: Retry >= 3
    
    HumanEscalation --> Resolved: Human Action
    HumanEscalation --> Cancelled: Cancelled
    Resolved --> SelectingPharmacy: Retry
    
    OrderConfirmed --> [*]
    Rejected --> [*]
    Cancelled --> [*]
```

---

## Agent Decision Tree

```mermaid
flowchart TD
    START[Order Request] --> VALIDATE{Valid Order?}
    VALIDATE -->|No| REJECT[Reject Order]
    VALIDATE -->|Yes| CHECK_APPROVAL{Approval Required?}
    
    CHECK_APPROVAL -->|Yes| REQUEST_APPROVAL[Request Human Approval]
    REQUEST_APPROVAL --> APPROVED{Approved?}
    APPROVED -->|No| REJECT
    APPROVED -->|Yes| SELECT_PHARMACY
    
    CHECK_APPROVAL -->|No| SELECT_PHARMACY[Select Pharmacy]
    SELECT_PHARMACY --> INIT_AGENT[Initialize Agent]
    
    INIT_AGENT --> LOGIN[Login to Pharmacy]
    LOGIN --> LOGIN_SUCCESS{Success?}
    LOGIN_SUCCESS -->|No| RETRY_LOGIN{Retries < 3?}
    RETRY_LOGIN -->|Yes| LOGIN
    RETRY_LOGIN -->|No| ESCALATE[Escalate to Human]
    
    LOGIN_SUCCESS -->|Yes| SEARCH[Search Products]
    SEARCH --> PRODUCT_FOUND{Found?}
    
    PRODUCT_FOUND -->|No| TRY_ALTERNATIVE{Try Alternative?}
    TRY_ALTERNATIVE -->|Yes| SEARCH
    TRY_ALTERNATIVE -->|No| ESCALATE
    
    PRODUCT_FOUND -->|Yes| VERIFY[Verify Match]
    VERIFY --> MATCH{Correct Product?}
    MATCH -->|No| TRY_ALTERNATIVE
    MATCH -->|Yes| ADD_CART[Add to Cart]
    
    ADD_CART --> CHECKOUT[Proceed to Checkout]
    CHECKOUT --> FILL_FORM[Fill Checkout Form]
    FILL_FORM --> SUBMIT[Submit Order]
    
    SUBMIT --> CAPTCHA{CAPTCHA?}
    CAPTCHA -->|Yes| SOLVE[Solve CAPTCHA]
    SOLVE --> SOLVED{Success?}
    SOLVED -->|No| ESCALATE
    SOLVED -->|Yes| SUBMIT
    
    CAPTCHA -->|No| ORDER_SUCCESS{Success?}
    ORDER_SUCCESS -->|No| RETRY_ORDER{Retries < 3?}
    RETRY_ORDER -->|Yes| SUBMIT
    RETRY_ORDER -->|No| ESCALATE
    
    ORDER_SUCCESS -->|Yes| CONFIRM[Order Confirmed]
    CONFIRM --> COMPLETE[Order Complete]
    
    ESCALATE --> HUMAN_REVIEW[Human Review]
    HUMAN_REVIEW --> RESOLVED{Resolved?}
    RESOLVED -->|Yes| SELECT_PHARMACY
    RESOLVED -->|No| REJECT
    
    REJECT --> [*]
    COMPLETE --> [*]
    
    style ESCALATE fill:#FF6B6B,stroke:#333,stroke-width:2px,color:#fff
    style CONFIRM fill:#50C878,stroke:#333,stroke-width:2px,color:#fff
    style REJECT fill:#FF0000,stroke:#333,stroke-width:2px,color:#fff
```

---

## Database Schema

```mermaid
erDiagram
    ORDERS ||--o{ ORDER_ITEMS : contains
    ORDERS ||--o{ ORDER_STATUS_HISTORY : has
    ORDERS ||--o{ AGENT_ACTIONS : logs
    ORDERS ||--o{ SCREENSHOTS : captures
    
    SOAP_NOTES ||--o{ ORDERS : generates
    PATIENTS ||--o{ ORDERS : receives
    PROVIDERS ||--o{ ORDERS : creates
    
    PHARMACY_PROVIDERS ||--o{ ORDERS : fulfills
    PHARMACY_PROVIDERS ||--o{ PHARMACY_CREDENTIALS : has
    
    ORDERS {
        uuid id PK
        uuid soap_note_id FK
        uuid patient_id FK
        uuid provider_id FK
        uuid pharmacy_provider_id FK
        varchar status
        decimal total_amount
        varchar currency
        jsonb shipping_address
        jsonb payment_info
        varchar tracking_number
        varchar confirmation_number
        timestamp estimated_delivery
        timestamp created_at
        timestamp updated_at
    }
    
    ORDER_ITEMS {
        uuid id PK
        uuid order_id FK
        varchar product_name
        varchar dosage
        int quantity
        decimal unit_price
        decimal total_price
        varchar ndc
        boolean prescription_required
        uuid prescription_id
    }
    
    ORDER_STATUS_HISTORY {
        uuid id PK
        uuid order_id FK
        varchar status
        varchar previous_status
        text notes
        timestamp changed_at
    }
    
    AGENT_ACTIONS {
        uuid id PK
        uuid order_id FK
        varchar agent_type
        varchar action_type
        text action_description
        jsonb action_details
        boolean success
        text error_message
        timestamp action_time
    }
    
    SCREENSHOTS {
        uuid id PK
        uuid order_id FK
        varchar step_name
        varchar file_path
        text description
        timestamp captured_at
    }
    
    PHARMACY_PROVIDERS {
        uuid id PK
        varchar name
        varchar website_url
        boolean supports_automation
        boolean api_available
        jsonb configuration
    }
    
    PHARMACY_CREDENTIALS {
        uuid id PK
        uuid pharmacy_provider_id FK
        varchar username_encrypted
        varchar password_encrypted
        varchar two_factor_secret_encrypted
        timestamp last_used
        timestamp expires_at
        boolean active
    }
```

---

## Component Interaction

```mermaid
graph LR
    subgraph "Order Request Flow"
        REQ[Order Request] --> VALIDATE{Validate}
        VALIDATE -->|Valid| APPROVE{Approval Needed?}
        VALIDATE -->|Invalid| REJECT[Reject]
        APPROVE -->|Yes| HUMAN[Human Approval]
        APPROVE -->|No| PROCESS
        HUMAN -->|Approved| PROCESS
        HUMAN -->|Rejected| REJECT
    end
    
    subgraph "Processing"
        PROCESS[Process Order] --> SELECT[Select Pharmacy]
        SELECT --> AGENT[Initialize Agent]
        AGENT --> AUTOMATE[Browser Automation]
    end
    
    subgraph "Browser Automation"
        AUTOMATE --> NAVIGATE[Navigate]
        NAVIGATE --> LOGIN[Login]
        LOGIN --> SEARCH[Search Products]
        SEARCH --> CART[Add to Cart]
        CART --> CHECKOUT[Checkout]
        CHECKOUT --> SUBMIT[Submit Order]
    end
    
    subgraph "Error Handling"
        SUBMIT --> SUCCESS{Success?}
        SUCCESS -->|Yes| CONFIRM[Confirm]
        SUCCESS -->|No| ERROR[Error Handler]
        ERROR --> RETRY{Retry?}
        RETRY -->|Yes| SUBMIT
        RETRY -->|No| ESCALATE[Escalate]
    end
    
    CONFIRM --> COMPLETE[Order Complete]
    REJECT --> END[End]
    ESCALATE --> END
    COMPLETE --> END
    
    style VALIDATE fill:#FFA500,stroke:#333,stroke-width:2px
    style SUCCESS fill:#50C878,stroke:#333,stroke-width:2px,color:#fff
    style ERROR fill:#FF6B6B,stroke:#333,stroke-width:2px,color:#fff
```

---

These diagrams provide comprehensive visual documentation of the agentic ordering system architecture and workflows.
