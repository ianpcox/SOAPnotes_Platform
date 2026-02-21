import { describe, it, expect, beforeEach } from '@jest/globals';
import { DataFilterService } from '../../../src/services/data-filter-service';
import { SoapNoteFactory } from '../../fixtures/factories/soap-note-factory';

describe('Data Filter Service - Unit Tests', () => {
  let service: DataFilterService;

  beforeEach(() => {
    service = new DataFilterService();
  });

  describe('filterForWellnessAdvisor', () => {
    it('should remove exact lab values', () => {
      const note = SoapNoteFactory.createWithLabResults();
      const filtered = service.filterForWellnessAdvisor(note);

      expect(filtered.soap.objective.labResults[0].value).toBeUndefined();
      expect(filtered.soap.objective.labResults[0].unit).toBeUndefined();
    });

    it('should replace with status indicators', () => {
      const note = SoapNoteFactory.createWithLabResults();
      const filtered = service.filterForWellnessAdvisor(note);

      expect(filtered.soap.objective.labResults[0].status).toBeDefined();
      expect(filtered.soap.objective.labResults[0].status).toBe('below_optimal');
    });

    it('should remove detailed diagnosis codes', () => {
      const note = SoapNoteFactory.createMinimal();
      const filtered = service.filterForWellnessAdvisor(note);

      expect(filtered.soap.assessment.diagnosis).toBeUndefined();
      expect(filtered.soap.assessment.differentialDiagnosis).toBeUndefined();
    });

    it('should keep general assessment', () => {
      const note = SoapNoteFactory.createMinimal();
      const filtered = service.filterForWellnessAdvisor(note);

      expect(filtered.soap.assessment.generalStatus).toBeDefined();
      expect(filtered.soap.assessment.clinicalImpression).toBeDefined();
    });

    it('should keep treatment plan overview', () => {
      const note = SoapNoteFactory.createWithMedication();
      const filtered = service.filterForWellnessAdvisor(note);

      expect(filtered.soap.plan.treatmentPlan).toBeDefined();
      expect(filtered.soap.plan.treatmentPlan.medications).toBeDefined();
    });

    it('should remove medication dosages for advisors', () => {
      const note = SoapNoteFactory.createWithMedication();
      const filtered = service.filterForWellnessAdvisor(note);

      if (filtered.soap.plan.treatmentPlan.medications.length > 0) {
        expect(filtered.soap.plan.treatmentPlan.medications[0].dosage).toBeUndefined();
        expect(filtered.soap.plan.treatmentPlan.medications[0].name).toBeDefined();
      }
    });

    it('should keep assigned tasks', () => {
      const note = SoapNoteFactory.createWithTask();
      const filtered = service.filterForWellnessAdvisor(note);

      expect(filtered.soap.plan.followUp.wellnessAdvisorTasks).toBeDefined();
      expect(filtered.soap.plan.followUp.wellnessAdvisorTasks.length).toBeGreaterThan(0);
    });

    it('should preserve patient concerns', () => {
      const note = SoapNoteFactory.createMinimal();
      const filtered = service.filterForWellnessAdvisor(note);

      expect(filtered.soap.subjective.patientConcerns).toBeDefined();
    });

    it('should preserve wellness advisor notes section', () => {
      const note = SoapNoteFactory.createMinimal();
      note.soap.subjective.wellnessAdvisorNotes = 'Previous notes from advisor';
      const filtered = service.filterForWellnessAdvisor(note);

      expect(filtered.soap.subjective.wellnessAdvisorNotes).toBeDefined();
    });
  });

  describe('filterLabResults', () => {
    it('should convert exact values to status', () => {
      const labResult = {
        testName: 'Total Testosterone',
        value: 350,
        unit: 'ng/dL',
        referenceRange: '300-1000',
        date: '2026-01-20'
      };

      const filtered = service.filterLabResults([labResult]);

      expect(filtered[0].value).toBeUndefined();
      expect(filtered[0].status).toBe('below_optimal');
      expect(filtered[0].testName).toBe('Total Testosterone');
    });

    it('should preserve test names', () => {
      const labResult = {
        testName: 'Total Testosterone',
        value: 350,
        unit: 'ng/dL',
        referenceRange: '300-1000',
        date: '2026-01-20'
      };

      const filtered = service.filterLabResults([labResult]);

      expect(filtered[0].testName).toBe('Total Testosterone');
    });

    it('should preserve dates', () => {
      const labResult = {
        testName: 'Total Testosterone',
        value: 350,
        unit: 'ng/dL',
        referenceRange: '300-1000',
        date: '2026-01-20'
      };

      const filtered = service.filterLabResults([labResult]);

      expect(filtered[0].date).toBe('2026-01-20');
    });

    it('should calculate status correctly for below range', () => {
      const labResult = {
        testName: 'Test',
        value: 250,
        unit: 'ng/dL',
        referenceRange: '300-1000',
        date: '2026-01-20'
      };

      const filtered = service.filterLabResults([labResult]);

      expect(filtered[0].status).toBe('below_optimal');
    });

    it('should calculate status correctly for within range', () => {
      const labResult = {
        testName: 'Test',
        value: 600,
        unit: 'ng/dL',
        referenceRange: '300-1000',
        date: '2026-01-20'
      };

      const filtered = service.filterLabResults([labResult]);

      expect(filtered[0].status).toBe('optimal');
    });

    it('should calculate status correctly for above range', () => {
      const labResult = {
        testName: 'Test',
        value: 1200,
        unit: 'ng/dL',
        referenceRange: '300-1000',
        date: '2026-01-20'
      };

      const filtered = service.filterLabResults([labResult]);

      expect(filtered[0].status).toBe('above_optimal');
    });
  });

  describe('filterDiagnosis', () => {
    it('should remove ICD codes', () => {
      const assessment = {
        diagnosis: ['E29.1 - Testicular hypofunction'],
        clinicalImpression: 'Low testosterone',
        differentialDiagnosis: ['E29.0 - Testicular hypofunction'],
        riskFactors: ['Age-related decline']
      };

      const filtered = service.filterDiagnosis(assessment);

      expect(filtered.diagnosis).toBeUndefined();
      expect(filtered.differentialDiagnosis).toBeUndefined();
    });

    it('should keep general descriptions', () => {
      const assessment = {
        diagnosis: ['Hypogonadism'],
        clinicalImpression: 'Low testosterone consistent with symptoms',
        riskFactors: ['Age-related decline']
      };

      const filtered = service.filterDiagnosis(assessment);

      expect(filtered.clinicalImpression).toBe('Low testosterone consistent with symptoms');
    });

    it('should preserve risk factors', () => {
      const assessment = {
        diagnosis: ['Hypogonadism'],
        riskFactors: ['Age-related decline', 'Sedentary lifestyle']
      };

      const filtered = service.filterDiagnosis(assessment);

      expect(filtered.riskFactors).toEqual(['Age-related decline', 'Sedentary lifestyle']);
    });
  });
});
