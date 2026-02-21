-- File attachments table for PDF forms and other uploads
CREATE TABLE IF NOT EXISTS file_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    filename VARCHAR(255) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,
    size BIGINT NOT NULL,
    file_path TEXT NOT NULL,
    uploaded_by UUID NOT NULL REFERENCES users(id),
    category VARCHAR(50) CHECK (category IN ('form', 'lab_result', 'imaging', 'other')),
    description TEXT,
    extracted_data JSONB, -- Data extracted from PDF forms
    form_template_id VARCHAR(100), -- Template ID if from PDF form
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deleted_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_file_attachments_uploaded_by ON file_attachments(uploaded_by);
CREATE INDEX idx_file_attachments_category ON file_attachments(category) WHERE deleted_at IS NULL;
CREATE INDEX idx_file_attachments_form_template ON file_attachments(form_template_id) WHERE form_template_id IS NOT NULL;

-- Form templates table for PDF form mappings
CREATE TABLE IF NOT EXISTS form_templates (
    id VARCHAR(100) PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    field_mappings JSONB NOT NULL, -- Maps PDF field names to canonical paths
    validation_rules JSONB,
    active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert default templates
INSERT INTO form_templates (id, name, description, field_mappings, active)
VALUES (
    'soap-standard-v1',
    'Standard SOAP Note Form',
    'Standard SOAP note PDF form template',
    '{
        "patient_id": "patientId",
        "chief_complaint": "soap.subjective.chiefComplaint",
        "history_present_illness": "soap.subjective.historyOfPresentIllness",
        "patient_symptoms": "soap.subjective.patientReportedSymptoms",
        "patient_concerns": "soap.subjective.patientConcerns",
        "bp_systolic": "soap.objective.vitalSigns.bloodPressure.systolic",
        "bp_diastolic": "soap.objective.vitalSigns.bloodPressure.diastolic",
        "heart_rate": "soap.objective.vitalSigns.heartRate",
        "temperature": "soap.objective.vitalSigns.temperature",
        "weight": "soap.objective.vitalSigns.weight",
        "height": "soap.objective.vitalSigns.height",
        "physical_exam": "soap.objective.physicalExamination",
        "diagnosis_primary": "soap.assessment.diagnosis",
        "diagnosis_secondary": "soap.assessment.diagnosis",
        "clinical_impression": "soap.assessment.clinicalImpression",
        "medication_name": "soap.plan.treatmentPlan.medications[].name",
        "medication_dosage": "soap.plan.treatmentPlan.medications[].dosage",
        "medication_frequency": "soap.plan.treatmentPlan.medications[].frequency",
        "medication_route": "soap.plan.treatmentPlan.medications[].route",
        "next_appointment": "soap.plan.followUp.nextAppointment",
        "labs_required": "soap.plan.followUp.labsRequired"
    }'::jsonb,
    true
) ON CONFLICT (id) DO NOTHING;

-- Link file attachments to SOAP notes
CREATE TABLE IF NOT EXISTS soap_note_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    soap_note_id UUID NOT NULL REFERENCES soap_notes(id) ON DELETE CASCADE,
    file_attachment_id UUID NOT NULL REFERENCES file_attachments(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(soap_note_id, file_attachment_id)
);

CREATE INDEX idx_soap_note_attachments_note ON soap_note_attachments(soap_note_id);
CREATE INDEX idx_soap_note_attachments_file ON soap_note_attachments(file_attachment_id);
