# Canonical Data Structure

**Version:** 1.0.0  
**Last Updated:** 2026-01-23  
**Status:** Active

## Overview

This document defines the canonical (standard) data structure for SOAP notes and related medical documentation in the LifePact system. This structure serves as the single source of truth for data format, ensuring consistency across all data sources including manual entry, PDF form uploads, API integrations, and future data imports.

## Version History

| Version | Date | Changes | Updated By |
|---------|------|---------|------------|
| 1.0.0 | 2026-01-23 | Initial canonical structure | System |

## Core Principles

1. **Immutability**: Once published, versions are immutable
2. **Backward Compatibility**: New versions must maintain backward compatibility where possible
3. **Extensibility**: Structure allows for optional fields and future expansion
4. **Validation**: All data must conform to this structure before storage
5. **Documentation**: All changes must be documented with examples

## SOAP Note Canonical Structure

### Root Level

```typescript
{
  // Identity
  id: string;                    // UUID v4
  patientId: string;            // UUID v4, references patients table
  version: number;                // Integer, starts at 1, increments on updates
  
  // Metadata
  createdBy: {
    userId: string;              // UUID v4
    role: "medical_provider" | "wellness_advisor" | "patient" | "admin";
    name: string;                // Full name: "First Last"
  };
  createdAt: string;             // ISO 8601 datetime: "2026-01-23T10:30:00Z"
  updatedAt: string;             // ISO 8601 datetime
  parentNoteId?: string | null;  // UUID v4, for versioning
  
  // Status
  status: "draft" | "final" | "archived";
  
  // Core SOAP Data
  soap: SOAPData;                // See SOAPData structure below
  
  // Sharing
  sharing: {
    visibility: "private" | "team" | "patient";
    sharedWith: SharingInfo[];   // See SharingInfo below
  };
  
  // Organization
  tags: string[];                // Array of tag strings, lowercase, no spaces
  
  // Attachments
  attachments?: Attachment[];   // See Attachment below
  
  // Additional Metadata
  metadata?: {
    encounterType?: string;      // e.g., "initial", "follow-up", "emergency"
    encounterDate?: string;      // ISO 8601 date: "2026-01-23"
    duration?: number;            // Minutes
    location?: string;            // e.g., "Clinic A", "Telehealth"
    source?: string;              // "manual", "pdf_upload", "api", "import"
    sourceId?: string;            // Reference to original source
    pdfFormTemplate?: string;     // Template ID if from PDF form
  };
  
  // Soft Delete
  deletedAt?: string | null;     // ISO 8601 datetime
}
```

### SOAPData Structure

```typescript
{
  subjective: {
    chiefComplaint?: string;                    // Required for final notes
    historyOfPresentIllness?: string;           // HPI narrative
    patientReportedSymptoms?: string[];          // Array of symptom strings
    patientConcerns?: string;                   // Patient's expressed concerns
    wellnessAdvisorNotes?: string | null;       // Notes added by wellness advisor
    socialHistory?: {                            // Optional social context
      smoking?: "never" | "former" | "current";
      alcohol?: "none" | "occasional" | "moderate" | "heavy";
      exercise?: string;
      diet?: string;
    };
    familyHistory?: string[];                    // Array of family medical history items
    allergies?: Array<{                          // Known allergies
      allergen: string;
      reaction: string;
      severity?: "mild" | "moderate" | "severe";
    }>;
  };
  
  objective: {
    vitalSigns?: {
      bloodPressure?: string;                    // Format: "120/80" or "120/80 mmHg"
      heartRate?: number;                        // BPM
      temperature?: number;                      // Fahrenheit or Celsius (specify in unit)
      temperatureUnit?: "F" | "C";
      weight?: number;                           // Pounds or kg (specify in unit)
      weightUnit?: "lbs" | "kg";
      height?: number;                           // Inches or cm (specify in unit)
      heightUnit?: "in" | "cm";
      bmi?: number;                              // Calculated or measured
      respiratoryRate?: number;                  // Breaths per minute
      oxygenSaturation?: number;                 // Percentage
      painScale?: number;                        // 0-10 scale
    };
    physicalExamination?: string;                // Narrative of physical exam findings
    labResults: LabResult[];                     // Array, see LabResult below
    diagnosticTests?: Array<{                    // Imaging, EKG, etc.
      testName: string;
      testDate: string;                          // ISO 8601 date
      results?: string;
      findings?: string;
      provider?: string;
    }>;
    imaging?: Array<{                            // Specific imaging studies
      type: string;                              // "X-ray", "MRI", "CT", "Ultrasound"
      bodyPart: string;
      date: string;                              // ISO 8601 date
      findings?: string;
      impression?: string;
    }>;
  };
  
  assessment: {
    diagnosis?: string[];                        // Array of diagnosis codes or descriptions
    clinicalImpression?: string;                  // Clinical assessment narrative
    differentialDiagnosis?: string[];           // Alternative diagnoses considered
    riskFactors?: string[];                      // Identified risk factors
    generalStatus?: string;                      // For filtered views: "improving" | "stable" | "needs_attention"
    icd10Codes?: string[];                       // ICD-10 diagnosis codes
    severity?: "mild" | "moderate" | "severe";  // Overall condition severity
  };
  
  plan: {
    treatmentPlan: {
      medications: Medication[];                 // See Medication below
      peptideProtocols?: Array<{                 // Peptide treatment protocols
        peptideName: string;
        dosage?: string;
        frequency?: string;
        route?: string;
        duration?: string;
      }>;
      lifestyleModifications?: string[];         // Recommended lifestyle changes
      supplements?: Array<{                      // Supplements
        name: string;
        dosage?: string;
        frequency?: string;
        purpose?: string;
      }>;
      procedures?: Array<{                       // Planned procedures
        procedureName: string;
        scheduledDate?: string;                  // ISO 8601 date
        provider?: string;
      }>;
    };
    followUp: {
      nextAppointment?: string | null;            // ISO 8601 datetime
      labsRequired?: Array<{                     // Required lab work
        testName: string;
        dueDate?: string;                        // ISO 8601 date
        priority?: "routine" | "urgent";
      }>;
      wellnessAdvisorTasks: Task[];               // See Task below
      referrals?: Array<{                        // Referrals to specialists
        specialty: string;
        providerName?: string;
        reason: string;
        priority?: "routine" | "urgent";
      }>;
    };
    patientEducation?: string;                    // Education provided to patient
    goals?: Array<{                              // Treatment goals
      goal: string;
      targetDate?: string;                       // ISO 8601 date
      measurable?: boolean;
    }>;
  };
}
```

### Supporting Types

#### LabResult

```typescript
{
  testName: string;                              // e.g., "Testosterone", "CBC", "Lipid Panel"
  value?: number;                                // Numeric value (if applicable)
  unit?: string;                                 // e.g., "ng/dL", "mg/dL", "mmol/L"
  referenceRange?: string;                       // e.g., "300-1000", "< 100"
  date: string;                                  // ISO 8601 date: "2026-01-20"
  status?: "below_optimal" | "optimal" | "above_optimal" | "critical";
  labName?: string;                              // Lab facility name
  orderNumber?: string;                          // Lab order/report number
  notes?: string;                                // Additional notes about result
}
```

#### Medication

```typescript
{
  name: string;                                  // Medication name (generic or brand)
  dosage?: string;                               // e.g., "200mg", "10 units"
  frequency: string;                            // e.g., "daily", "BID", "weekly", "as needed"
  route: string;                                // e.g., "oral", "injection", "topical"
  form?: string;                                // e.g., "tablet", "capsule", "injection"
  prescriptionId?: string;                      // Prescription reference ID
  startDate?: string;                           // ISO 8601 date
  endDate?: string;                            // ISO 8601 date (if discontinued)
  instructions?: string;                       // Special instructions
  prescriber?: string;                          // Prescribing provider name
}
```

#### Task

```typescript
{
  task: string;                                 // Task description
  assignedTo: string;                          // User ID (UUID)
  dueDate: string;                              // ISO 8601 date
  priority: "low" | "medium" | "high" | "urgent";
  status?: "pending" | "in_progress" | "completed" | "cancelled";
  notes?: string;                               // Task completion notes
  category?: string;                            // e.g., "labs", "follow-up", "education"
}
```

#### SharingInfo

```typescript
{
  userId: string;                               // UUID v4
  role: "medical_provider" | "wellness_advisor" | "patient" | "admin";
  name: string;                                 // Full name
  sharedAt: string;                             // ISO 8601 datetime
  permissions: string[];                        // Array of: "read", "comment", "view_history"
  viewedAt?: string | null;                     // ISO 8601 datetime
}
```

#### Attachment

```typescript
{
  id: string;                                   // UUID v4
  type: string;                                 // MIME type: "application/pdf", "image/jpeg", etc.
  url: string;                                  // Storage URL or path
  filename: string;                             // Original filename
  size: number;                                 // Bytes
  uploadedAt: string;                           // ISO 8601 datetime
  uploadedBy: string;                           // User ID (UUID)
  description?: string;                         // Optional description
  category?: "form" | "lab_result" | "imaging" | "other";
  extractedData?: any;                          // Data extracted from PDF forms
}
```

## Data Validation Rules

### Required Fields (for final notes)

- `patientId`
- `createdBy.userId`
- `createdBy.role`
- `createdBy.name`
- `soap.subjective.chiefComplaint`
- `soap.assessment.diagnosis` (at least one)
- `status` = "final"

### Format Validation

- **UUIDs**: Must be valid UUID v4 format
- **Dates**: Must be ISO 8601 format (YYYY-MM-DD for dates, YYYY-MM-DDTHH:mm:ssZ for datetimes)
- **Numbers**: Must be valid numbers (integers or floats as appropriate)
- **Enums**: Must match one of the defined enum values
- **Arrays**: Must be arrays (can be empty)

### Business Rules

1. **Versioning**: When updating a note, increment version and set `parentNoteId` to previous version's ID
2. **Status Transitions**: 
   - `draft` → `final` (allowed)
   - `final` → `archived` (allowed)
   - `archived` → `final` (not allowed)
3. **Sharing**: Notes with status `draft` cannot be shared
4. **Deletion**: Only soft delete allowed (set `deletedAt`)

## PDF Form Mapping

When PDF forms are uploaded, they must be mapped to this canonical structure. See `PDF_FORM_MAPPING.md` for form-specific mappings.

### Common PDF Form Fields

| PDF Field | Canonical Path | Notes |
|-----------|---------------|-------|
| `patient_name` | `patientId` (lookup) | Must match existing patient |
| `chief_complaint` | `soap.subjective.chiefComplaint` | |
| `history_present_illness` | `soap.subjective.historyOfPresentIllness` | |
| `blood_pressure` | `soap.objective.vitalSigns.bloodPressure` | Format: "120/80" |
| `heart_rate` | `soap.objective.vitalSigns.heartRate` | Number |
| `diagnosis` | `soap.assessment.diagnosis[]` | Array |
| `medications` | `soap.plan.treatmentPlan.medications[]` | Array of objects |
| `lab_results` | `soap.objective.labResults[]` | Array of objects |

## Migration and Updates

### Updating the Canonical Structure

1. **Create new version**: Increment version number
2. **Document changes**: Add entry to version history
3. **Maintain compatibility**: Ensure backward compatibility where possible
4. **Update validators**: Update validation logic to support new structure
5. **Update mappers**: Update PDF form mappers if needed
6. **Test**: Verify all data sources can map to new structure

### Deprecation Policy

- Deprecated fields remain in structure for 2 major versions
- Deprecated fields marked with `@deprecated` in documentation
- Migration scripts provided for data transformation

## Examples

### Minimal Valid Note

```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "patientId": "660e8400-e29b-41d4-a716-446655440001",
  "version": 1,
  "createdBy": {
    "userId": "770e8400-e29b-41d4-a716-446655440002",
    "role": "medical_provider",
    "name": "Dr. Jane Smith"
  },
  "createdAt": "2026-01-23T10:30:00Z",
  "updatedAt": "2026-01-23T10:30:00Z",
  "status": "draft",
  "soap": {
    "subjective": {
      "chiefComplaint": "Fatigue and low energy"
    },
    "objective": {
      "labResults": []
    },
    "assessment": {
      "diagnosis": ["Fatigue, unspecified"]
    },
    "plan": {
      "treatmentPlan": {
        "medications": []
      },
      "followUp": {
        "wellnessAdvisorTasks": []
      }
    }
  },
  "sharing": {
    "visibility": "private",
    "sharedWith": []
  },
  "tags": []
}
```

### Complete Note Example

See `examples/canonical-note-complete.json` for a full example.

## Machine-Readable Schema

The canonical structure is also defined as a JSON Schema for programmatic validation:

- **JSON Schema:** [canonical-structure-schema.json](./canonical-structure-schema.json) - JSON Schema v7 definition
- **TypeScript Types:** [src/types/index.ts](./src/types/index.ts) - TypeScript type definitions
- **Example:** [examples/canonical-note-complete.json](./examples/canonical-note-complete.json) - Complete example

The JSON Schema can be used for:
- Runtime validation (using Ajv or similar)
- API documentation generation (OpenAPI/Swagger)
- Client SDK generation
- IDE autocomplete and validation
- Data transformation and migration

## Related Documents

- [PDF_FORM_MAPPING.md](./PDF_FORM_MAPPING.md) - PDF form field mappings
- [API_Specification.md](./API_Specification.md) - API endpoints and formats
- [database_migrations.sql](./database_migrations.sql) - Database schema
