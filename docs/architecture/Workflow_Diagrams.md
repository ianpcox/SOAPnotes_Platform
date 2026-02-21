# SOAP Notes Cross-Team Workflow Diagrams

## 1. Provider Creates and Shares SOAP Note

```
┌─────────────────┐
│ Medical Provider │
└────────┬────────┘
         │
         │ 1. Creates SOAP Note
         │    (via Web Portal)
         ▼
┌─────────────────────┐
│  SOAP Note Service  │
│  - Validates input  │
│  - Creates note     │
│  - Sets status      │
└────────┬────────────┘
         │
         │ 2. Saves to Database
         │    (encrypted)
         ▼
┌─────────────────────┐
│   Database (PostgreSQL)│
│  - Stores note      │
│  - Creates version  │
│  - Logs audit       │
└────────┬────────────┘
         │
         │ 3. Check for sharing
         │    requirements
         ▼
┌─────────────────────┐
│ Access Control Svc  │
│  - Validates share  │
│  - Creates sharing  │
│    permissions      │
└────────┬────────────┘
         │
         │ 4. Share with
         │    Wellness Advisor
         ▼
┌─────────────────────┐
│ Notification Service│
│  - Sends notification│
│  - Creates task     │
│    (if assigned)    │
└────────┬────────────┘
         │
         │ 5. Real-time update
         ▼
┌─────────────────────┐
│ Wellness Advisor    │
│  - Receives notification│
│  - Sees new note    │
│    in dashboard     │
└─────────────────────┘
```

---

## 2. Wellness Advisor Views Shared Note

```
┌─────────────────────┐
│ Wellness Advisor    │
│  - Logs in          │
│  - Sees notification│
└────────┬────────────┘
         │
         │ 1. Requests SOAP Note
         │    GET /soap-notes/{id}
         ▼
┌─────────────────────┐
│   API Gateway       │
│  - Validates token  │
│  - Checks role      │
└────────┬────────────┘
         │
         │ 2. Forward request
         ▼
┌─────────────────────┐
│ Access Control Svc  │
│  - Verifies sharing │
│  - Checks permissions│
└────────┬────────────┘
         │
         │ 3. Request filtered data
         ▼
┌─────────────────────┐
│  SOAP Note Service  │
│  - Retrieves note   │
│  - Applies filters  │
│    (role-based)     │
└────────┬────────────┘
         │
         │ 4. Filter sensitive data:
         │    - Exact lab values → Status only
         │    - Detailed diagnoses → General status
         │    - Full history → Relevant context
         ▼
┌─────────────────────┐
│   Database          │
│  - Returns filtered │
│    JSON data        │
└────────┬────────────┘
         │
         │ 5. Log access
         ▼
┌─────────────────────┐
│  Audit Log Service  │
│  - Logs:            │
│    * Who: Advisor ID│
│    * What: Note ID  │
│    * When: Timestamp│
│    * Sections viewed│
└────────┬────────────┘
         │
         │ 6. Return filtered note
         ▼
┌─────────────────────┐
│ Wellness Advisor    │
│  - Views filtered   │
│    SOAP note        │
│  - Sees assigned    │
│    tasks            │
└─────────────────────┘
```

---

## 3. Wellness Advisor Adds Notes

```
┌─────────────────────┐
│ Wellness Advisor    │
│  - Speaks with      │
│    patient          │
│  - Gathers info     │
└────────┬────────────┘
         │
         │ 1. Adds notes to
         │    subjective section
         │    POST /soap-notes/{id}/wellness-notes
         ▼
┌─────────────────────┐
│   API Gateway       │
│  - Validates token  │
│  - Checks permissions│
└────────┬────────────┘
         │
         │ 2. Validate permissions
         ▼
┌─────────────────────┐
│ Access Control Svc  │
│  - Verify:          │
│    * Note shared    │
│    * Has 'comment'  │
│      permission     │
└────────┬────────────┘
         │
         │ 3. Update note
         ▼
┌─────────────────────┐
│  SOAP Note Service  │
│  - Appends to:      │
│    subjective.      │
│    wellnessAdvisor  │
│    Notes            │
│  - Creates new      │
│    version          │
└────────┬────────────┘
         │
         │ 4. Save update
         ▼
┌─────────────────────┐
│   Database          │
│  - Updates note     │
│  - Increments version│
│  - Preserves history│
└────────┬────────────┘
         │
         │ 5. Log change
         ▼
┌─────────────────────┐
│  Audit Log Service  │
│  - Logs update      │
│  - Records changes  │
└────────┬────────────┘
         │
         │ 6. Notify provider
         ▼
┌─────────────────────┐
│ Notification Service│
│  - Sends notification│
│    to provider      │
│  - "Wellness advisor│
│    added notes"     │
└────────┬────────────┘
         │
         │ 7. Real-time update
         ▼
┌─────────────────────┐
│ Medical Provider    │
│  - Receives notification│
│  - Reviews advisor  │
│    notes            │
└─────────────────────┘
```

---

## 4. Task Assignment and Completion

```
┌─────────────────────┐
│ Medical Provider    │
│  - Creates SOAP note│
│  - Assigns task:    │
│    "Injection       │
│     training"       │
└────────┬────────────┘
         │
         │ 1. Create note with task
         ▼
┌─────────────────────┐
│  SOAP Note Service  │
│  - Extracts tasks   │
│  - Creates task     │
│    records          │
└────────┬────────────┘
         │
         │ 2. Save task
         ▼
┌─────────────────────┐
│   Database          │
│  - Creates task     │
│    record           │
│  - Links to note    │
└────────┬────────────┘
         │
         │ 3. Notify assignee
         ▼
┌─────────────────────┐
│ Notification Service│
│  - Creates task     │
│    notification     │
│  - Sends email/push │
└────────┬────────────┘
         │
         │ 4. Task appears in
         │    advisor dashboard
         ▼
┌─────────────────────┐
│ Wellness Advisor    │
│  - Sees task        │
│  - Completes task   │
│  - Updates status   │
└────────┬────────────┘
         │
         │ 5. Update task
         │    PUT /tasks/{id}
         ▼
┌─────────────────────┐
│  Task Service       │
│  - Updates status   │
│  - Records completion│
└────────┬────────────┘
         │
         │ 6. Save update
         ▼
┌─────────────────────┐
│   Database          │
│  - Updates task     │
│  - Records timestamp│
└────────┬────────────┘
         │
         │ 7. Notify provider
         ▼
┌─────────────────────┐
│ Notification Service│
│  - "Task completed" │
│    notification     │
└────────┬────────────┘
         │
         │ 8. Provider sees
         │    completion
         ▼
┌─────────────────────┐
│ Medical Provider    │
│  - Task marked      │
│    complete         │
│  - Can review notes │
└─────────────────────┘
```

---

## 5. Real-Time Collaboration Flow

```
┌─────────────────────┐      ┌─────────────────────┐
│ Medical Provider    │      │ Wellness Advisor    │
└────────┬────────────┘      └────────┬────────────┘
         │                            │
         │                            │
         │ 1. Both connect to         │
         │    WebSocket               │
         │                            │
         ▼                            ▼
┌─────────────────────────────────────────────┐
│         WebSocket Server                     │
│  - Maintains connections                    │
│  - Manages subscriptions                   │
└────────┬────────────────────────────────────┘
         │
         │
┌────────▼────────────────────────────────────┐
│      Event Bus (Redis Pub/Sub)              │
│  - Note created                             │
│  - Note updated                             │
│  - Note shared                              │
│  - Task assigned                            │
│  - Task completed                           │
└─────────────────────────────────────────────┘
         │
         │
         │ 2. Provider creates note
         │    and shares it
         │
         ▼
┌─────────────────────┐
│  SOAP Note Service  │
│  - Publishes event: │
│    "note.shared"    │
└────────┬────────────┘
         │
         │ 3. Event published
         │
         ▼
┌─────────────────────┐
│   Event Bus         │
│  - Broadcasts event │
└────────┬────────────┘
         │
         │ 4. WebSocket receives
         │    event
         │
         ▼
┌─────────────────────┐
│  WebSocket Server   │
│  - Sends to         │
│    subscribed       │
│    advisor          │
└────────┬────────────┘
         │
         │ 5. Real-time notification
         │
         ▼
┌─────────────────────┐
│ Wellness Advisor    │
│  - Receives instant │
│    notification     │
│  - Sees new note    │
│    in UI            │
└─────────────────────┘
```

---

## 6. Search and Discovery Flow

```
┌─────────────────────┐
│ User (Any Role)     │
│  - Searches for     │
│    notes            │
└────────┬────────────┘
         │
         │ 1. Search query
         │    GET /soap-notes/search?q=testosterone
         ▼
┌─────────────────────┐
│   API Gateway       │
│  - Validates        │
└────────┬────────────┘
         │
         │ 2. Forward to service
         ▼
┌─────────────────────┐
│ Access Control Svc  │
│  - Determines user  │
│    role             │
│  - Applies filters  │
└────────┬────────────┘
         │
         │ 3. Build search query
         │    with access filters
         ▼
┌─────────────────────┐
│  Search Service     │
│  - Full-text search │
│  - Role-based       │
│    filtering        │
└────────┬────────────┘
         │
         │ 4. Query search index
         │
         ▼
┌─────────────────────┐
│  Elasticsearch /    │
│  PostgreSQL FTS     │
│  - Searches content │
│  - Returns matches  │
└────────┬────────────┘
         │
         │ 5. Filter results by
         │    access permissions
         ▼
┌─────────────────────┐
│ Access Control Svc  │
│  - Removes notes    │
│    user can't access│
└────────┬────────────┘
         │
         │ 6. Return filtered
         │    results
         ▼
┌─────────────────────┐
│ User                │
│  - Sees search      │
│    results          │
│  - Only notes they  │
│    can access       │
└─────────────────────┘
```

---

## 7. Audit and Compliance Flow

```
┌─────────────────────┐
│ User Action         │
│  - Any access to    │
│    SOAP note        │
└────────┬────────────┘
         │
         │ 1. Action performed
         │
         ▼
┌─────────────────────┐
│  Application Layer  │
│  - Captures action  │
│  - Collects context │
└────────┬────────────┘
         │
         │ 2. Create audit entry
         │
         ▼
┌─────────────────────┐
│  Audit Log Service  │
│  - Formats log entry│
│  - Adds metadata    │
└────────┬────────────┘
         │
         │ 3. Write to audit log
         │
         ▼
┌─────────────────────┐
│  Audit Log Database │
│  (Immutable)        │
│  - Stores:          │
│    * Who            │
│    * What           │
│    * When           │
│    * Where          │
│    * Why            │
│    * Changes        │
└────────┬────────────┘
         │
         │ 4. Real-time monitoring
         │
         ▼
┌─────────────────────┐
│  Monitoring System  │
│  - Detects anomalies│
│  - Alerts on        │
│    suspicious       │
│    activity         │
└────────┬────────────┘
         │
         │ 5. Regular reviews
         │
         ▼
┌─────────────────────┐
│  Compliance Team    │
│  - Monthly reviews  │
│  - Quarterly audits │
│  - Annual reports   │
└─────────────────────┘
```

---

## 8. Error Handling and Recovery

```
┌─────────────────────┐
│ User Request        │
└────────┬────────────┘
         │
         │ 1. Request sent
         ▼
┌─────────────────────┐
│  Application        │
│  - Processes request│
└────────┬────────────┘
         │
         │ 2. Error occurs
         │
         ▼
┌─────────────────────┐
│  Error Handler      │
│  - Catches error    │
│  - Logs details     │
│    (server-side)    │
└────────┬────────────┘
         │
         │ 3. Determine error type
         │
    ┌────┴────┐
    │         │
    ▼         ▼
┌────────┐ ┌──────────────┐
│ Client │ │ Server Error │
│ Error  │ │              │
└───┬────┘ └──────┬───────┘
    │             │
    │             │ 4. Log to error
    │             │    tracking system
    │             │
    │             ▼
    │      ┌──────────────┐
    │      │ Error Tracker│
    │      │ (Sentry, etc)│
    │      └──────────────┘
    │
    │ 5. Return generic
    │    error to user
    │
    ▼
┌─────────────────────┐
│ User                │
│  - Receives generic │
│    error message    │
│  - No PHI exposed   │
└─────────────────────┘
```

---

## 9. Data Backup and Recovery

```
┌─────────────────────┐
│  Primary Database   │
│  - Active data      │
│  - Transaction logs │
└────────┬────────────┘
         │
         │ 1. Continuous backup
         │
         ▼
┌─────────────────────┐
│  Backup Service     │
│  - Daily full backup│
│  - Hourly increment │
│  - Encrypted        │
└────────┬────────────┘
         │
         │ 2. Store backups
         │
         ▼
┌─────────────────────┐
│  Backup Storage     │
│  (Separate region)  │
│  - Encrypted        │
│  - Versioned        │
│  - Tested regularly │
└────────┬────────────┘
         │
         │ 3. Recovery process
         │    (if needed)
         │
         ▼
┌─────────────────────┐
│  Recovery Service   │
│  - Restore from     │
│    backup           │
│  - Verify integrity │
│  - Resume operations│
└─────────────────────┘
```

---

## 10. User Onboarding and Access Provisioning

```
┌─────────────────────┐
│  New User           │
│  - Hired/Onboarded  │
└────────┬────────────┘
         │
         │ 1. Admin creates user
         │
         ▼
┌─────────────────────┐
│  User Management    │
│  - Creates account  │
│  - Assigns role     │
│  - Sets permissions │
└────────┬────────────┘
         │
         │ 2. User receives
         │    credentials
         │
         ▼
┌─────────────────────┐
│  New User           │
│  - Sets up MFA      │
│  - Completes training│
└────────┬────────────┘
         │
         │ 3. Access granted
         │
         ▼
┌─────────────────────┐
│  Access Control     │
│  - Enforces role    │
│    permissions      │
│  - Filters data     │
└────────┬────────────┘
         │
         │ 4. User can access
         │    system
         │
         ▼
┌─────────────────────┐
│  New User           │
│  - Can view notes   │
│    (based on role)  │
│  - Can perform      │
│    assigned tasks   │
└─────────────────────┘
```

---

These workflow diagrams illustrate the key processes in the SOAP notes cross-team communication system, showing how data flows between components while maintaining security and compliance.
