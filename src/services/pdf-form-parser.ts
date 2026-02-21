import pdfParse from 'pdf-parse';
import { logger } from '../utils/logger';
import { AppError } from '../middleware/error-handler';
import { SOAPData, CreateSoapNoteRequest } from '../types';
import { getDatabase } from '../database/connection';
import fs from 'fs/promises';

export interface PDFFormField {
  fieldName: string;
  value: string | number | boolean;
  type?: string;
}

export interface FormTemplate {
  id: string;
  name: string;
  fieldMappings: Record<string, string>; // PDF field -> canonical path
  validationRules?: Record<string, any>;
}

export class PDFFormParser {
  private templates: Map<string, FormTemplate> = new Map();

  constructor() {
    this.loadTemplates();
  }

  /**
   * Load form templates from database
   */
  private async loadTemplates(): Promise<void> {
    try {
      const db = getDatabase();
      const result = await db.query(
        `SELECT id, name, field_mappings, validation_rules
         FROM form_templates
         WHERE active = true`
      );

      for (const row of result.rows) {
        this.templates.set(row.id, {
          id: row.id,
          name: row.name,
          fieldMappings: row.field_mappings || {},
          validationRules: row.validation_rules || {}
        });
      }

      logger.info('Form templates loaded', { count: this.templates.size });
    } catch (error) {
      logger.warn('Failed to load form templates from database, using defaults', { error });
      this.loadDefaultTemplates();
    }
  }

  /**
   * Load default templates if database is not available
   */
  private loadDefaultTemplates(): void {
    // Standard SOAP Note Form
    this.templates.set('soap-standard-v1', {
      id: 'soap-standard-v1',
      name: 'Standard SOAP Note Form',
      fieldMappings: {
        'patient_id': 'patientId',
        'chief_complaint': 'soap.subjective.chiefComplaint',
        'history_present_illness': 'soap.subjective.historyOfPresentIllness',
        'patient_symptoms': 'soap.subjective.patientReportedSymptoms',
        'patient_concerns': 'soap.subjective.patientConcerns',
        'bp_systolic': 'soap.objective.vitalSigns.bloodPressure.systolic',
        'bp_diastolic': 'soap.objective.vitalSigns.bloodPressure.diastolic',
        'heart_rate': 'soap.objective.vitalSigns.heartRate',
        'temperature': 'soap.objective.vitalSigns.temperature',
        'weight': 'soap.objective.vitalSigns.weight',
        'height': 'soap.objective.vitalSigns.height',
        'physical_exam': 'soap.objective.physicalExamination',
        'diagnosis_primary': 'soap.assessment.diagnosis',
        'diagnosis_secondary': 'soap.assessment.diagnosis',
        'clinical_impression': 'soap.assessment.clinicalImpression',
        'medication_name': 'soap.plan.treatmentPlan.medications[].name',
        'medication_dosage': 'soap.plan.treatmentPlan.medications[].dosage',
        'medication_frequency': 'soap.plan.treatmentPlan.medications[].frequency',
        'medication_route': 'soap.plan.treatmentPlan.medications[].route',
        'next_appointment': 'soap.plan.followUp.nextAppointment',
        'labs_required': 'soap.plan.followUp.labsRequired'
      }
    });
  }

  /**
   * Parse PDF file and extract form fields
   * 
   * NOTE: This is a basic implementation using pdf-parse which extracts text only.
   * For full PDF form field (AcroForm/XFA) support, consider using:
   * - pdf-lib (https://pdf-lib.js.org/) - Supports reading/writing form fields
   * - pdfjs-dist (https://mozilla.github.io/pdf.js/) - Mozilla's PDF.js library
   * 
   * Current implementation extracts text and attempts pattern matching.
   * Production systems should use a library that supports actual PDF form fields.
   */
  async parsePDF(filePath: string): Promise<PDFFormField[]> {
    try {
      const dataBuffer = await fs.readFile(filePath);
      const pdfData = await pdfParse(dataBuffer);

      const fields: PDFFormField[] = [];
      const text = pdfData.text;
      
      // Pattern matching for common form fields in text-based PDFs
      // This works for PDFs that contain text but not actual form fields
      const fieldPatterns: Array<{ pattern: RegExp; name: string }> = [
        { pattern: /(?:patient[_\s]?id|patient_id|patient\s+id)[:\s]+([^\n\r]+)/i, name: 'patient_id' },
        { pattern: /(?:chief[_\s]?complaint|cc|chief\s+complaint)[:\s]+([^\n\r]+)/i, name: 'chief_complaint' },
        { pattern: /(?:diagnosis|dx|diagnosis\s*:)[:\s]+([^\n\r]+)/i, name: 'diagnosis_primary' },
        { pattern: /(?:blood[_\s]?pressure|bp|blood\s+pressure)[:\s]+([^\n\r]+)/i, name: 'blood_pressure' },
        { pattern: /(?:heart[_\s]?rate|hr|pulse|heart\s+rate)[:\s]+([^\n\r]+)/i, name: 'heart_rate' },
        { pattern: /(?:temperature|temp|temperature\s*:)[:\s]+([^\n\r]+)/i, name: 'temperature' },
        { pattern: /(?:weight|wt|weight\s*:)[:\s]+([^\n\r]+)/i, name: 'weight' },
        { pattern: /(?:height|ht|height\s*:)[:\s]+([^\n\r]+)/i, name: 'height' },
      ];

      for (const { pattern, name } of fieldPatterns) {
        const match = text.match(pattern);
        if (match && match[1]) {
          fields.push({
            fieldName: name,
            value: match[1].trim(),
            type: 'text'
          });
        }
      }

      logger.info('PDF parsed', { 
        pages: pdfData.numpages,
        textLength: text.length,
        fieldsFound: fields.length
      });

      // TODO: Implement proper PDF form field extraction using pdf-lib or pdfjs-dist
      // This would extract actual AcroForm fields from the PDF
      
      return fields;
    } catch (error) {
      logger.error('Failed to parse PDF', { error, filePath });
      throw new AppError('Failed to parse PDF file', 500, 'PARSE_ERROR', { error: error.message });
    }
  }

  /**
   * Map PDF form fields to canonical SOAP note structure
   */
  async mapToCanonical(
    fields: PDFFormField[],
    templateId: string = 'soap-standard-v1'
  ): Promise<Partial<CreateSoapNoteRequest>> {
    const template = this.templates.get(templateId);
    if (!template) {
      throw new AppError(`Form template not found: ${templateId}`, 400, 'VALIDATION_ERROR');
    }

    const mapped: any = {
      soap: {
        subjective: {},
        objective: {
          labResults: []
        },
        assessment: {},
        plan: {
          treatmentPlan: {
            medications: []
          },
          followUp: {
            wellnessAdvisorTasks: []
          }
        }
      }
    };

    // Map each field
    for (const field of fields) {
      const canonicalPath = template.fieldMappings[field.fieldName];
      if (!canonicalPath) {
        logger.debug('Unknown PDF field, skipping', { fieldName: field.fieldName });
        continue;
      }

      this.setNestedValue(mapped, canonicalPath, field.value);
    }

    // Apply transformations
    this.applyTransformations(mapped);

    return mapped;
  }

  /**
   * Set nested value using dot notation path
   */
  private setNestedValue(obj: any, path: string, value: any): void {
    const keys = path.split('.');
    let current = obj;

    for (let i = 0; i < keys.length - 1; i++) {
      const key = keys[i];
      
      // Handle array notation like "medications[]"
      if (key.endsWith('[]')) {
        const arrayKey = key.slice(0, -2);
        if (!current[arrayKey]) {
          current[arrayKey] = [];
        }
        // For arrays, we'll need special handling
        // This is simplified - full implementation would handle array indices
        continue;
      }

      if (!current[key]) {
        current[key] = {};
      }
      current = current[key];
    }

    const finalKey = keys[keys.length - 1];
    current[finalKey] = value;
  }

  /**
   * Apply field transformations (e.g., combine blood pressure fields)
   */
  private applyTransformations(mapped: any): void {
    // Combine blood pressure fields
    if (mapped.soap?.objective?.vitalSigns?.bloodPressure) {
      const bp = mapped.soap.objective.vitalSigns.bloodPressure;
      if (bp.systolic && bp.diastolic) {
        mapped.soap.objective.vitalSigns.bloodPressure = `${bp.systolic}/${bp.diastolic}`;
      } else {
        delete mapped.soap.objective.vitalSigns.bloodPressure;
      }
    }

    // Convert comma-separated strings to arrays
    if (typeof mapped.soap?.subjective?.patientReportedSymptoms === 'string') {
      mapped.soap.subjective.patientReportedSymptoms = 
        mapped.soap.subjective.patientReportedSymptoms
          .split(',')
          .map((s: string) => s.trim())
          .filter((s: string) => s.length > 0);
    }

    if (typeof mapped.soap?.assessment?.diagnosis === 'string') {
      mapped.soap.assessment.diagnosis = 
        mapped.soap.assessment.diagnosis
          .split(',')
          .map((s: string) => s.trim())
          .filter((s: string) => s.length > 0);
    }
  }

  /**
   * Detect form template from PDF
   */
  async detectTemplate(filePath: string): Promise<string | null> {
    try {
      const dataBuffer = await fs.readFile(filePath);
      const pdfData = await pdfParse(dataBuffer);
      const text = pdfData.text.toLowerCase();

      // Simple template detection based on keywords
      if (text.includes('soap note') || text.includes('subjective objective assessment plan')) {
        return 'soap-standard-v1';
      }

      if (text.includes('lab results') || text.includes('laboratory results')) {
        return 'lab-results-v1';
      }

      return null;
    } catch (error) {
      logger.error('Failed to detect template', { error, filePath });
      return null;
    }
  }
}
