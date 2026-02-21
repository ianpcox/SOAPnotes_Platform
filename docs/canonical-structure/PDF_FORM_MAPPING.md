# PDF Form Mapping Guide

**Version:** 1.0.0  
**Last Updated:** 2026-01-23

## Overview

This document defines how PDF form fields map to the canonical data structure. When PDF forms are uploaded, the system extracts form field values and maps them to the standard SOAP note format.

## Form Templates

### Standard SOAP Note Form (Template ID: `soap-standard-v1`)

| PDF Field Name | Canonical Path | Type | Required | Notes |
|----------------|---------------|------|----------|-------|
| `patient_id` | `patientId` | string (UUID) | Yes | Must exist in patients table |
| `chief_complaint` | `soap.subjective.chiefComplaint` | string | Yes | |
| `history_present_illness` | `soap.subjective.historyOfPresentIllness` | string | No | |
| `patient_symptoms` | `soap.subjective.patientReportedSymptoms[]` | array | No | Comma-separated in PDF |
| `patient_concerns` | `soap.subjective.patientConcerns` | string | No | |
| `bp_systolic` | `soap.objective.vitalSigns.bloodPressure` | string | No | Combined with `bp_diastolic` |
| `bp_diastolic` | `soap.objective.vitalSigns.bloodPressure` | string | No | Combined with `bp_systolic` |
| `heart_rate` | `soap.objective.vitalSigns.heartRate` | number | No | |
| `temperature` | `soap.objective.vitalSigns.temperature` | number | No | |
| `weight` | `soap.objective.vitalSigns.weight` | number | No | |
| `height` | `soap.objective.vitalSigns.height` | number | No | |
| `physical_exam` | `soap.objective.physicalExamination` | string | No | |
| `diagnosis_primary` | `soap.assessment.diagnosis[]` | array | Yes | Primary diagnosis |
| `diagnosis_secondary` | `soap.assessment.diagnosis[]` | array | No | Additional diagnoses |
| `clinical_impression` | `soap.assessment.clinicalImpression` | string | No | |
| `medication_name_1` | `soap.plan.treatmentPlan.medications[]` | array | No | See medication mapping below |
| `medication_dosage_1` | `soap.plan.treatmentPlan.medications[]` | array | No | |
| `medication_frequency_1` | `soap.plan.treatmentPlan.medications[]` | array | No | |
| `next_appointment` | `soap.plan.followUp.nextAppointment` | string (ISO date) | No | |
| `labs_required` | `soap.plan.followUp.labsRequired[]` | array | No | Comma-separated in PDF |

### Lab Results Form (Template ID: `lab-results-v1`)

| PDF Field Name | Canonical Path | Type | Notes |
|----------------|---------------|------|-------|
| `patient_id` | `patientId` | string (UUID) | |
| `lab_date` | `soap.objective.labResults[].date` | string (ISO date) | |
| `test_name` | `soap.objective.labResults[].testName` | string | Can be multiple tests |
| `test_value` | `soap.objective.labResults[].value` | number | |
| `test_unit` | `soap.objective.labResults[].unit` | string | |
| `reference_range` | `soap.objective.labResults[].referenceRange` | string | |
| `lab_name` | `soap.objective.labResults[].labName` | string | |

### Medication Form (Template ID: `medication-v1`)

| PDF Field Name | Canonical Path | Type | Notes |
|----------------|---------------|------|-------|
| `patient_id` | `patientId` | string (UUID) | |
| `medication_name` | `soap.plan.treatmentPlan.medications[].name` | string | |
| `dosage` | `soap.plan.treatmentPlan.medications[].dosage` | string | |
| `frequency` | `soap.plan.treatmentPlan.medications[].frequency` | string | |
| `route` | `soap.plan.treatmentPlan.medications[].route` | string | |
| `start_date` | `soap.plan.treatmentPlan.medications[].startDate` | string (ISO date) | |
| `instructions` | `soap.plan.treatmentPlan.medications[].instructions` | string | |

## Field Transformation Rules

### Blood Pressure

**Input:** `bp_systolic` = "120", `bp_diastolic` = "80"  
**Output:** `soap.objective.vitalSigns.bloodPressure` = "120/80"

### Array Fields

**Input:** Comma-separated string in PDF  
**Output:** Array in canonical structure

Example:
- PDF: `patient_symptoms` = "fatigue, headache, nausea"
- Canonical: `soap.subjective.patientReportedSymptoms` = ["fatigue", "headache", "nausea"]

### Date Fields

**Input:** Various formats (MM/DD/YYYY, YYYY-MM-DD, etc.)  
**Output:** ISO 8601 format (YYYY-MM-DD)

### Medication Arrays

When multiple medications are present (e.g., `medication_name_1`, `medication_name_2`), combine into single array:

```json
{
  "medications": [
    {
      "name": "value from medication_name_1",
      "dosage": "value from medication_dosage_1",
      "frequency": "value from medication_frequency_1"
    },
    {
      "name": "value from medication_name_2",
      "dosage": "value from medication_dosage_2",
      "frequency": "value from medication_frequency_2"
    }
  ]
}
```

## Custom Form Templates

To add support for a new PDF form template:

1. **Register Template**: Add template ID and description to `form_templates` table
2. **Define Mapping**: Create mapping configuration in `PDF_FORM_MAPPING.md`
3. **Implement Parser**: Add parser logic in `src/services/pdf-form-parser.ts`
4. **Test**: Verify mapping with sample PDF

## Validation

All mapped data must pass canonical structure validation before storage. See `CANONICAL_DATA_STRUCTURE.md` for validation rules.

## Error Handling

- **Missing Required Fields**: Log warning, mark note as draft
- **Invalid Format**: Log error, attempt correction if possible
- **Unknown Fields**: Log info, ignore field
- **Mapping Conflicts**: Log error, require manual review
