# SOAP Notes API Specification

## Base URL
```
https://api.lifepacthealth.com/v1
```

## Authentication
All endpoints require JWT authentication via Bearer token:
```
Authorization: Bearer <jwt_token>
```

## Common Headers
```
Content-Type: application/json
X-User-Role: medical_provider | wellness_advisor | patient
X-Request-ID: <uuid> (for tracing)
```

---

## Endpoints

### 1. Create SOAP Note

**POST** `/soap-notes`

**Request Body:**
```json
{
  "patientId": "550e8400-e29b-41d4-a716-446655440000",
  "soap": {
    "subjective": {
      "chiefComplaint": "Low energy and decreased libido",
      "historyOfPresentIllness": "Patient reports 6 months of progressive fatigue...",
      "patientReportedSymptoms": ["fatigue", "low libido", "poor sleep"],
      "patientConcerns": "Concerned about hormone levels",
      "wellnessAdvisorNotes": null
    },
    "objective": {
      "vitalSigns": {
        "bloodPressure": "120/80",
        "heartRate": 72,
        "temperature": 98.6,
        "weight": 180,
        "height": 70
      },
      "physicalExamination": "General appearance: Well-appearing male...",
      "labResults": [
        {
          "testName": "Total Testosterone",
          "value": 350,
          "unit": "ng/dL",
          "referenceRange": "300-1000",
          "date": "2026-01-20",
          "status": "below_optimal"
        }
      ]
    },
    "assessment": {
      "diagnosis": ["Hypogonadism"],
      "clinicalImpression": "Low testosterone consistent with symptoms",
      "differentialDiagnosis": ["Primary hypogonadism", "Secondary hypogonadism"],
      "riskFactors": ["Age-related decline"]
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
        "peptideProtocols": [],
        "lifestyleModifications": ["Increase sleep to 8 hours", "Strength training 3x/week"],
        "supplements": ["Vitamin D3 5000 IU daily"]
      },
      "followUp": {
        "nextAppointment": "2026-02-23",
        "labsRequired": ["Total Testosterone", "Free Testosterone", "PSA"],
        "wellnessAdvisorTasks": [
          {
            "task": "Provide injection training",
            "assignedTo": "660e8400-e29b-41d4-a716-446655440001",
            "dueDate": "2026-01-30",
            "priority": "high"
          }
        ]
      },
      "patientEducation": "Injection technique, expected timeline for improvement",
      "referrals": []
    }
  },
  "tags": ["hormone_optimization", "initial_consultation"],
  "shareWith": ["660e8400-e29b-41d4-a716-446655440001"],
  "status": "final"
}
```

**Response:** `201 Created`
```json
{
  "id": "770e8400-e29b-41d4-a716-446655440002",
  "patientId": "550e8400-e29b-41d4-a716-446655440000",
  "createdBy": {
    "userId": "880e8400-e29b-41d4-a716-446655440003",
    "role": "medical_provider",
    "name": "Dr. Jane Smith"
  },
  "status": "final",
  "version": 1,
  "createdAt": "2026-01-23T10:30:00Z",
  "updatedAt": "2026-01-23T10:30:00Z",
  "sharedWith": [
    {
      "userId": "660e8400-e29b-41d4-a716-446655440001",
      "name": "John Doe",
      "role": "wellness_advisor",
      "notified": true,
      "permissions": ["read"]
    }
  ]
}
```

**Error Responses:**
- `400 Bad Request` - Invalid input data
- `401 Unauthorized` - Missing or invalid token
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Patient not found

---

### 2. Get SOAP Note

**GET** `/soap-notes/{id}`

**Response (Medical Provider):** `200 OK`
```json
{
  "id": "770e8400-e29b-41d4-a716-446655440002",
  "patientId": "550e8400-e29b-41d4-a716-446655440000",
  "createdBy": {
    "userId": "880e8400-e29b-41d4-a716-446655440003",
    "role": "medical_provider",
    "name": "Dr. Jane Smith"
  },
  "status": "final",
  "version": 1,
  "soap": {
    // Full SOAP note data
  },
  "createdAt": "2026-01-23T10:30:00Z",
  "updatedAt": "2026-01-23T10:30:00Z"
}
```

**Response (Wellness Advisor):** `200 OK`
```json
{
  "id": "770e8400-e29b-41d4-a716-446655440002",
  "patientId": "550e8400-e29b-41d4-a716-446655440000",
  "createdBy": {
    "name": "Dr. Jane Smith"
  },
  "status": "final",
  "soap": {
    // Filtered SOAP note data (sensitive info removed)
    "subjective": {
      "wellnessAdvisorNotes": null,
      "patientConcerns": "Concerned about hormone levels"
    },
    "objective": {
      "labResults": [
        {
          "testName": "Total Testosterone",
          "status": "below_optimal",
          "date": "2026-01-20"
        }
      ]
    },
    "plan": {
      "followUp": {
        "wellnessAdvisorTasks": [
          {
            "task": "Provide injection training",
            "assignedTo": "660e8400-e29b-41d4-a716-446655440001",
            "dueDate": "2026-01-30",
            "status": "pending",
            "priority": "high"
          }
        ]
      }
    }
  },
  "createdAt": "2026-01-23T10:30:00Z"
}
```

**Error Responses:**
- `401 Unauthorized`
- `403 Forbidden` - Note not shared with user
- `404 Not Found`

---

### 3. Update SOAP Note

**PUT** `/soap-notes/{id}`

**Request Body:** (Same structure as create, partial updates supported)

**Response:** `200 OK`
```json
{
  "id": "770e8400-e29b-41d4-a716-446655440002",
  "version": 2,
  "updatedAt": "2026-01-23T14:30:00Z",
  "previousVersion": 1
}
```

**Note:** Creates new version, preserves history

---

### 4. Share SOAP Note

**POST** `/soap-notes/{id}/share`

**Request Body:**
```json
{
  "userId": "660e8400-e29b-41d4-a716-446655440001",
  "permissions": ["read", "comment"],
  "notify": true
}
```

**Response:** `200 OK`
```json
{
  "shared": true,
  "sharedWith": {
    "userId": "660e8400-e29b-41d4-a716-446655440001",
    "name": "John Doe",
    "role": "wellness_advisor",
    "permissions": ["read", "comment"],
    "sharedAt": "2026-01-23T10:35:00Z",
    "notified": true
  }
}
```

---

### 5. Get Patient's SOAP Notes

**GET** `/patients/{patientId}/soap-notes`

**Query Parameters:**
- `status`: `draft|final|archived` (optional)
- `limit`: `number` (default: 20, max: 100)
- `offset`: `number` (default: 0)
- `sort`: `created_at|updated_at` (default: `created_at`)
- `order`: `asc|desc` (default: `desc`)
- `tags`: `comma-separated` (optional filter)

**Response:** `200 OK`
```json
{
  "notes": [
    {
      "id": "770e8400-e29b-41d4-a716-446655440002",
      "createdAt": "2026-01-23T10:30:00Z",
      "createdBy": {
        "name": "Dr. Jane Smith"
      },
      "status": "final",
      "version": 1,
      "summary": "Initial consultation for hormone optimization",
      "tags": ["hormone_optimization"],
      "hasTasks": true
    }
  ],
  "pagination": {
    "total": 15,
    "limit": 20,
    "offset": 0,
    "hasMore": false
  }
}
```

---

### 6. Get SOAP Note History

**GET** `/soap-notes/{id}/history`

**Response:** `200 OK`
```json
{
  "noteId": "770e8400-e29b-41d4-a716-446655440002",
  "versions": [
    {
      "version": 2,
      "updatedAt": "2026-01-23T14:30:00Z",
      "updatedBy": {
        "name": "Dr. Jane Smith"
      },
      "changes": ["Updated treatment plan", "Added lab results"]
    },
    {
      "version": 1,
      "createdAt": "2026-01-23T10:30:00Z",
      "createdBy": {
        "name": "Dr. Jane Smith"
      }
    }
  ]
}
```

---

### 7. Add Wellness Advisor Notes

**POST** `/soap-notes/{id}/wellness-notes`

**Request Body:**
```json
{
  "notes": "Patient completed injection training successfully. Reported feeling more confident with self-administration.",
  "taskUpdates": [
    {
      "taskId": "task-uuid",
      "status": "completed",
      "notes": "Training completed on 2026-01-25"
    }
  ]
}
```

**Response:** `200 OK`
```json
{
  "updated": true,
  "soapNoteId": "770e8400-e29b-41d4-a716-446655440002",
  "updatedAt": "2026-01-25T15:00:00Z"
}
```

---

### 8. Search SOAP Notes

**GET** `/soap-notes/search`

**Query Parameters:**
- `q`: `string` (search query)
- `patientId`: `uuid` (optional)
- `tags`: `comma-separated` (optional)
- `dateFrom`: `ISO date` (optional)
- `dateTo`: `ISO date` (optional)
- `createdBy`: `uuid` (optional)
- `limit`: `number` (default: 20)
- `offset`: `number` (default: 0)

**Response:** `200 OK`
```json
{
  "results": [
    {
      "id": "770e8400-e29b-41d4-a716-446655440002",
      "patientId": "550e8400-e29b-41d4-a716-446655440000",
      "createdAt": "2026-01-23T10:30:00Z",
      "summary": "Initial consultation for hormone optimization",
      "relevanceScore": 0.95
    }
  ],
  "pagination": {
    "total": 5,
    "limit": 20,
    "offset": 0
  }
}
```

---

### 9. Delete SOAP Note (Soft Delete)

**DELETE** `/soap-notes/{id}`

**Response:** `200 OK`
```json
{
  "deleted": true,
  "deletedAt": "2026-01-23T16:00:00Z"
}
```

**Note:** Soft delete - note is marked as deleted but retained for audit purposes

---

## Error Response Format

All errors follow this format:

```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human-readable error message",
    "details": {
      "field": "Additional error details"
    },
    "requestId": "uuid",
    "timestamp": "2026-01-23T10:30:00Z"
  }
}
```

**Common Error Codes:**
- `INVALID_INPUT` - Validation error
- `UNAUTHORIZED` - Authentication required
- `FORBIDDEN` - Insufficient permissions
- `NOT_FOUND` - Resource not found
- `CONFLICT` - Resource conflict
- `RATE_LIMIT_EXCEEDED` - Too many requests
- `INTERNAL_ERROR` - Server error

---

## Rate Limiting

- **Medical Providers:** 1000 requests/hour
- **Wellness Advisors:** 500 requests/hour
- **Patients:** 100 requests/hour

Rate limit headers:
```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1642939200
```

---

## Webhooks

### SOAP Note Created
```json
{
  "event": "soap_note.created",
  "timestamp": "2026-01-23T10:30:00Z",
  "data": {
    "soapNoteId": "770e8400-e29b-41d4-a716-446655440002",
    "patientId": "550e8400-e29b-41d4-a716-446655440000",
    "createdBy": "880e8400-e29b-41d4-a716-446655440003"
  }
}
```

### SOAP Note Shared
```json
{
  "event": "soap_note.shared",
  "timestamp": "2026-01-23T10:35:00Z",
  "data": {
    "soapNoteId": "770e8400-e29b-41d4-a716-446655440002",
    "sharedWith": "660e8400-e29b-41d4-a716-446655440001",
    "sharedBy": "880e8400-e29b-41d4-a716-446655440003"
  }
}
```

### Task Assigned
```json
{
  "event": "task.assigned",
  "timestamp": "2026-01-23T10:30:00Z",
  "data": {
    "taskId": "task-uuid",
    "soapNoteId": "770e8400-e29b-41d4-a716-446655440002",
    "assignedTo": "660e8400-e29b-41d4-a716-446655440001",
    "task": "Provide injection training",
    "dueDate": "2026-01-30"
  }
}
```
