import { describe, it, expect, beforeEach } from '@jest/globals';
import { SoapNoteValidator } from '../../../src/validators/soap-note-validator';
import { SoapNoteFactory } from '../../fixtures/factories/soap-note-factory';

describe('SOAP Note Validator - Unit Tests', () => {
  let validator: SoapNoteValidator;

  beforeEach(() => {
    validator = new SoapNoteValidator();
  });

  describe('validateSoapStructure', () => {
    it('should validate all four sections present', () => {
      const note = SoapNoteFactory.createMinimal();
      const result = validator.validateSoapStructure(note.soap);
      expect(result.valid).toBe(true);
    });

    it('should validate subjective section structure', () => {
      const note = SoapNoteFactory.createMinimal();
      const result = validator.validateSoapStructure(note.soap);
      expect(result.valid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should reject missing sections', () => {
      const invalidSoap = {
        subjective: {},
        objective: {}
        // Missing assessment and plan
      };

      const result = validator.validateSoapStructure(invalidSoap as any);
      expect(result.valid).toBe(false);
      expect(result.errors.length).toBeGreaterThan(0);
    });

    it('should reject invalid data types', () => {
      const invalidSoap = {
        subjective: {
          chiefComplaint: 123 // Should be string
        },
        objective: {},
        assessment: {},
        plan: {}
      };

      const result = validator.validateSoapStructure(invalidSoap as any);
      expect(result.valid).toBe(false);
    });
  });

  describe('validateLabResults', () => {
    it('should validate lab result structure', () => {
      const labResult = {
        testName: 'Total Testosterone',
        value: 350,
        unit: 'ng/dL',
        referenceRange: '300-1000',
        date: '2026-01-20'
      };

      const result = validator.validateLabResults([labResult]);
      expect(result.valid).toBe(true);
    });

    it('should validate numeric values', () => {
      const labResult = {
        testName: 'Test',
        value: 'not-a-number', // Invalid
        unit: 'ng/dL',
        referenceRange: '300-1000',
        date: '2026-01-20'
      };

      const result = validator.validateLabResults([labResult]);
      expect(result.valid).toBe(false);
    });

    it('should validate units', () => {
      const labResult = {
        testName: 'Test',
        value: 350,
        unit: '', // Invalid - empty
        referenceRange: '300-1000',
        date: '2026-01-20'
      };

      const result = validator.validateLabResults([labResult]);
      expect(result.valid).toBe(false);
    });

    it('should validate dates', () => {
      const labResult = {
        testName: 'Test',
        value: 350,
        unit: 'ng/dL',
        referenceRange: '300-1000',
        date: 'invalid-date'
      };

      const result = validator.validateLabResults([labResult]);
      expect(result.valid).toBe(false);
    });
  });

  describe('validateMedications', () => {
    it('should validate medication structure', () => {
      const medication = {
        name: 'Testosterone Cypionate',
        dosage: '100mg',
        frequency: 'weekly',
        route: 'IM injection'
      };

      const result = validator.validateMedications([medication]);
      expect(result.valid).toBe(true);
    });

    it('should validate dosage format', () => {
      const medication = {
        name: 'Test',
        dosage: '', // Invalid - empty
        frequency: 'weekly',
        route: 'IM injection'
      };

      const result = validator.validateMedications([medication]);
      expect(result.valid).toBe(false);
    });

    it('should validate frequency', () => {
      const medication = {
        name: 'Test',
        dosage: '100mg',
        frequency: 'invalid-frequency',
        route: 'IM injection'
      };

      const result = validator.validateMedications([medication]);
      expect(result.valid).toBe(false);
    });

    it('should validate route', () => {
      const medication = {
        name: 'Test',
        dosage: '100mg',
        frequency: 'weekly',
        route: '' // Invalid - empty
      };

      const result = validator.validateMedications([medication]);
      expect(result.valid).toBe(false);
    });
  });

  describe('validateSharing', () => {
    it('should validate user IDs', () => {
      const sharing = {
        userId: 'valid-user-id',
        permissions: ['read']
      };

      const result = validator.validateSharing(sharing);
      expect(result.valid).toBe(true);
    });

    it('should validate permissions array', () => {
      const sharing = {
        userId: 'user-123',
        permissions: ['read', 'comment']
      };

      const result = validator.validateSharing(sharing);
      expect(result.valid).toBe(true);
    });

    it('should reject invalid permissions', () => {
      const sharing = {
        userId: 'user-123',
        permissions: ['invalid-permission']
      };

      const result = validator.validateSharing(sharing);
      expect(result.valid).toBe(false);
    });

    it('should reject empty permissions array', () => {
      const sharing = {
        userId: 'user-123',
        permissions: []
      };

      const result = validator.validateSharing(sharing);
      expect(result.valid).toBe(false);
    });
  });
});
