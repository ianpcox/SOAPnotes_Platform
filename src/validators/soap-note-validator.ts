import { SOAPData, Medication, LabResult } from '../types';

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export class SoapNoteValidator {
  validateSoapStructure(soap: SOAPData): ValidationResult {
    const errors: string[] = [];

    // Check all four sections exist
    if (!soap.subjective) {
      errors.push('Subjective section is required');
    }

    if (!soap.objective) {
      errors.push('Objective section is required');
    }

    if (!soap.assessment) {
      errors.push('Assessment section is required');
    }

    if (!soap.plan) {
      errors.push('Plan section is required');
    }

    // Validate subjective structure
    if (soap.subjective) {
      if (soap.subjective.chiefComplaint && typeof soap.subjective.chiefComplaint !== 'string') {
        errors.push('Chief complaint must be a string');
      }
    }

    // Validate objective structure
    if (soap.objective) {
      if (soap.objective.labResults && !Array.isArray(soap.objective.labResults)) {
        errors.push('Lab results must be an array');
      }
    }

    // Validate plan structure
    if (soap.plan) {
      if (!soap.plan.treatmentPlan) {
        errors.push('Treatment plan is required');
      }

      if (soap.plan.treatmentPlan) {
        if (!Array.isArray(soap.plan.treatmentPlan.medications)) {
          errors.push('Medications must be an array');
        }

        if (!soap.plan.followUp) {
          errors.push('Follow-up section is required');
        }

        if (soap.plan.followUp && !Array.isArray(soap.plan.followUp.wellnessAdvisorTasks)) {
          errors.push('Wellness advisor tasks must be an array');
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  validateLabResults(labResults: LabResult[]): ValidationResult {
    const errors: string[] = [];

    for (const result of labResults) {
      if (!result.testName || typeof result.testName !== 'string') {
        errors.push('Test name is required and must be a string');
      }

      if (result.value !== undefined) {
        if (typeof result.value !== 'number') {
          errors.push('Lab value must be a number');
        }
      }

      if (result.unit && typeof result.unit !== 'string') {
        errors.push('Unit must be a string');
      }

      if (result.date) {
        if (!this.isValidDate(result.date)) {
          errors.push('Date must be a valid date string (YYYY-MM-DD)');
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  validateMedications(medications: Medication[]): ValidationResult {
    const errors: string[] = [];

    const validFrequencies = ['daily', 'weekly', 'bi-weekly', 'monthly', 'as-needed'];
    const validRoutes = ['oral', 'IM injection', 'SubQ injection', 'topical', 'other'];

    for (const med of medications) {
      if (!med.name || typeof med.name !== 'string') {
        errors.push('Medication name is required and must be a string');
      }

      if (med.dosage && typeof med.dosage !== 'string') {
        errors.push('Dosage must be a string');
      }

      if (!med.frequency || typeof med.frequency !== 'string') {
        errors.push('Frequency is required and must be a string');
      } else if (!validFrequencies.includes(med.frequency.toLowerCase())) {
        errors.push(`Frequency must be one of: ${validFrequencies.join(', ')}`);
      }

      if (!med.route || typeof med.route !== 'string') {
        errors.push('Route is required and must be a string');
      } else if (!validRoutes.includes(med.route)) {
        errors.push(`Route must be one of: ${validRoutes.join(', ')}`);
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  validateSharing(sharing: { userId: string; permissions: string[] }): ValidationResult {
    const errors: string[] = [];

    if (!sharing.userId || typeof sharing.userId !== 'string') {
      errors.push('User ID is required and must be a string');
    }

    if (!Array.isArray(sharing.permissions)) {
      errors.push('Permissions must be an array');
    } else {
      if (sharing.permissions.length === 0) {
        errors.push('At least one permission is required');
      }

      const validPermissions = ['read', 'comment', 'view_history'];
      for (const perm of sharing.permissions) {
        if (!validPermissions.includes(perm)) {
          errors.push(`Invalid permission: ${perm}. Must be one of: ${validPermissions.join(', ')}`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  private isValidDate(dateString: string): boolean {
    const regex = /^\d{4}-\d{2}-\d{2}$/;
    if (!regex.test(dateString)) {
      return false;
    }

    const date = new Date(dateString);
    return date instanceof Date && !isNaN(date.getTime());
  }
}
