import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { AccessControlService } from '../../../src/services/access-control-service';
import { DataFilterService } from '../../../src/services/data-filter-service';
import { SoapNoteFactory } from '../../fixtures/factories/soap-note-factory';
import { UserFactory } from '../../fixtures/factories/user-factory';

describe('Access Control Service - Unit Tests', () => {
  let service: AccessControlService;
  let mockDataFilter: jest.Mocked<DataFilterService>;
  let mockRepository: any;

  beforeEach(() => {
    mockDataFilter = {
      filterForWellnessAdvisor: jest.fn(),
      filterForPatient: jest.fn(),
      filterLabResults: jest.fn(),
      filterDiagnosis: jest.fn()
    } as any;

    mockRepository = {
      findSharing: jest.fn(),
      getUserRole: jest.fn()
    };

    service = new AccessControlService(mockDataFilter, mockRepository);
  });

  describe('checkPermission', () => {
    it('should allow medical provider to read own notes', async () => {
      const note = SoapNoteFactory.createMinimal({ createdBy: { userId: 'provider-123' } });
      const user = UserFactory.createProvider({ id: 'provider-123' });

      mockRepository.getUserRole.mockResolvedValue('medical_provider');

      const result = await service.checkPermission(note, user.id, 'read');

      expect(result).toBe(true);
    });

    it('should allow medical provider to read shared notes', async () => {
      const note = SoapNoteFactory.createShared('provider-456');
      const user = UserFactory.createProvider({ id: 'provider-456' });

      mockRepository.getUserRole.mockResolvedValue('medical_provider');
      mockRepository.findSharing.mockResolvedValue({
        userId: 'provider-456',
        permissions: ['read']
      });

      const result = await service.checkPermission(note, user.id, 'read');

      expect(result).toBe(true);
    });

    it('should allow wellness advisor to read shared notes', async () => {
      const note = SoapNoteFactory.createShared('advisor-456');
      const user = UserFactory.createWellnessAdvisor({ id: 'advisor-456' });

      mockRepository.getUserRole.mockResolvedValue('wellness_advisor');
      mockRepository.findSharing.mockResolvedValue({
        userId: 'advisor-456',
        permissions: ['read']
      });

      const result = await service.checkPermission(note, user.id, 'read');

      expect(result).toBe(true);
    });

    it('should deny wellness advisor access to unshared notes', async () => {
      const note = SoapNoteFactory.createMinimal();
      const user = UserFactory.createWellnessAdvisor({ id: 'advisor-456' });

      mockRepository.getUserRole.mockResolvedValue('wellness_advisor');
      mockRepository.findSharing.mockResolvedValue(null);

      const result = await service.checkPermission(note, user.id, 'read');

      expect(result).toBe(false);
    });

    it('should allow patient to read own notes', async () => {
      const note = SoapNoteFactory.createMinimal({ patientId: 'patient-123' });
      const user = UserFactory.createPatient({ id: 'patient-123' });

      mockRepository.getUserRole.mockResolvedValue('patient');

      const result = await service.checkPermission(note, user.id, 'read');

      expect(result).toBe(true);
    });

    it('should deny patient access to other patients notes', async () => {
      const note = SoapNoteFactory.createMinimal({ patientId: 'patient-999' });
      const user = UserFactory.createPatient({ id: 'patient-123' });

      mockRepository.getUserRole.mockResolvedValue('patient');

      const result = await service.checkPermission(note, user.id, 'read');

      expect(result).toBe(false);
    });

    it('should validate JWT token', async () => {
      const note = SoapNoteFactory.createMinimal();
      const invalidToken = 'invalid-token';

      await expect(service.checkPermission(note, invalidToken, 'read'))
        .rejects
        .toThrow('Invalid token');
    });

    it('should reject expired tokens', async () => {
      const note = SoapNoteFactory.createMinimal();
      const expiredToken = 'expired-token';

      await expect(service.checkPermission(note, expiredToken, 'read'))
        .rejects
        .toThrow('Token expired');
    });
  });

  describe('filterDataByRole', () => {
    it('should return full data for medical providers', () => {
      const note = SoapNoteFactory.createWithLabResults();
      const role = 'medical_provider';

      const result = service.filterDataByRole(note, role);

      expect(result).toEqual(note);
      expect(result.soap.objective.labResults[0].value).toBeDefined();
    });

    it('should filter sensitive data for wellness advisors', () => {
      const note = SoapNoteFactory.createWithLabResults();
      const role = 'wellness_advisor';
      const filteredNote = SoapNoteFactory.createMinimal();

      mockDataFilter.filterForWellnessAdvisor.mockReturnValue(filteredNote);

      const result = service.filterDataByRole(note, role);

      expect(mockDataFilter.filterForWellnessAdvisor).toHaveBeenCalledWith(note);
      expect(result).toEqual(filteredNote);
    });

    it('should remove exact lab values for advisors', () => {
      const note = SoapNoteFactory.createWithLabResults();
      const filteredNote = {
        ...note,
        soap: {
          ...note.soap,
          objective: {
            ...note.soap.objective,
            labResults: [{
              testName: 'Total Testosterone',
              status: 'below_optimal',
              date: '2026-01-20'
              // value removed
            }]
          }
        }
      };

      mockDataFilter.filterForWellnessAdvisor.mockReturnValue(filteredNote);

      const result = service.filterDataByRole(note, 'wellness_advisor');

      expect(result.soap.objective.labResults[0].value).toBeUndefined();
      expect(result.soap.objective.labResults[0].status).toBeDefined();
    });

    it('should remove detailed diagnoses for advisors', () => {
      const note = SoapNoteFactory.createMinimal();
      const filteredNote = {
        ...note,
        soap: {
          ...note.soap,
          assessment: {
            generalStatus: 'needs_attention'
            // diagnosis codes removed
          }
        }
      };

      mockDataFilter.filterForWellnessAdvisor.mockReturnValue(filteredNote);

      const result = service.filterDataByRole(note, 'wellness_advisor');

      expect(result.soap.assessment.diagnosis).toBeUndefined();
      expect(result.soap.assessment.generalStatus).toBeDefined();
    });

    it('should keep status indicators for advisors', () => {
      const note = SoapNoteFactory.createWithLabResults();
      const filteredNote = {
        ...note,
        soap: {
          ...note.soap,
          objective: {
            ...note.soap.objective,
            labResults: [{
              testName: 'Total Testosterone',
              status: 'below_optimal',
              date: '2026-01-20'
            }]
          }
        }
      };

      mockDataFilter.filterForWellnessAdvisor.mockReturnValue(filteredNote);

      const result = service.filterDataByRole(note, 'wellness_advisor');

      expect(result.soap.objective.labResults[0].status).toBe('below_optimal');
    });

    it('should keep assigned tasks for advisors', () => {
      const note = SoapNoteFactory.createWithTask();
      const filteredNote = note; // Tasks should be kept

      mockDataFilter.filterForWellnessAdvisor.mockReturnValue(filteredNote);

      const result = service.filterDataByRole(note, 'wellness_advisor');

      expect(result.soap.plan.followUp.wellnessAdvisorTasks).toBeDefined();
      expect(result.soap.plan.followUp.wellnessAdvisorTasks.length).toBeGreaterThan(0);
    });
  });

  describe('validateSharing', () => {
    it('should validate note is shared with user', async () => {
      const note = SoapNoteFactory.createShared('advisor-456');
      const userId = 'advisor-456';

      mockRepository.findSharing.mockResolvedValue({
        userId,
        permissions: ['read']
      });

      const result = await service.validateSharing(note.id, userId);

      expect(result).toBe(true);
      expect(mockRepository.findSharing).toHaveBeenCalledWith(note.id, userId);
    });

    it('should check sharing permissions', async () => {
      const note = SoapNoteFactory.createShared('advisor-456');
      const userId = 'advisor-456';

      mockRepository.findSharing.mockResolvedValue({
        userId,
        permissions: ['read', 'comment']
      });

      const result = await service.validateSharing(note.id, userId, 'comment');

      expect(result).toBe(true);
    });

    it('should validate sharing expiration', async () => {
      const note = SoapNoteFactory.createShared('advisor-456');
      const expiredSharing = {
        userId: 'advisor-456',
        permissions: ['read'],
        expiresAt: new Date(Date.now() - 1000) // Expired
      };

      mockRepository.findSharing.mockResolvedValue(expiredSharing);

      const result = await service.validateSharing(note.id, 'advisor-456');

      expect(result).toBe(false);
    });

    it('should handle revoked sharing', async () => {
      const note = SoapNoteFactory.createMinimal();
      const userId = 'advisor-456';

      mockRepository.findSharing.mockResolvedValue(null);

      const result = await service.validateSharing(note.id, userId);

      expect(result).toBe(false);
    });
  });
});
