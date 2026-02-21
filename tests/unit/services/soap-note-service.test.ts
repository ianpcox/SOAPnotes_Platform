import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { SoapNoteService } from '../../../src/services/soap-note-service';
import { SoapNoteRepository } from '../../../src/repositories/soap-note-repository';
import { AccessControlService } from '../../../src/services/access-control-service';
import { NotificationService } from '../../../src/services/notification-service';
import { SoapNoteFactory } from '../../fixtures/factories/soap-note-factory';
import { UserFactory } from '../../fixtures/factories/user-factory';

describe('SOAP Note Service - Unit Tests', () => {
  let service: SoapNoteService;
  let mockRepository: jest.Mocked<SoapNoteRepository>;
  let mockAccessControl: jest.Mocked<AccessControlService>;
  let mockNotification: jest.Mocked<NotificationService>;

  beforeEach(() => {
    mockRepository = {
      save: jest.fn(),
      findById: jest.fn(),
      findByPatientId: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      search: jest.fn(),
      findHistory: jest.fn()
    } as any;

    mockAccessControl = {
      checkPermission: jest.fn(),
      filterDataByRole: jest.fn(),
      validateSharing: jest.fn()
    } as any;

    mockNotification = {
      sendNotification: jest.fn(),
      notifyNoteShared: jest.fn(),
      notifyTaskAssigned: jest.fn()
    } as any;

    service = new SoapNoteService(
      mockRepository,
      mockAccessControl,
      mockNotification
    );
  });

  describe('createSoapNote', () => {
    it('should create a new SOAP note with all required fields', async () => {
      const noteData = SoapNoteFactory.createMinimal();
      const savedNote = { ...noteData, id: 'note-123' };
      mockRepository.save.mockResolvedValue(savedNote);

      const result = await service.createSoapNote(noteData, 'provider-123');

      expect(result).toBeDefined();
      expect(result.id).toBe('note-123');
      expect(result.status).toBe('draft');
      expect(result.version).toBe(1);
      expect(mockRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          patientId: noteData.patientId,
          createdBy: 'provider-123',
          status: 'draft',
          version: 1
        })
      );
    });

    it('should validate SOAP note structure', async () => {
      const invalidNote = {
        patientId: 'patient-123',
        soap: {} // Missing required sections
      };

      await expect(service.createSoapNote(invalidNote as any, 'provider-123'))
        .rejects
        .toThrow('Invalid SOAP note structure');
    });

    it('should reject note with missing required fields', async () => {
      const incompleteNote = {
        patientId: 'patient-123'
        // Missing soap field
      };

      await expect(service.createSoapNote(incompleteNote as any, 'provider-123'))
        .rejects
        .toThrow('Missing required fields');
    });

    it('should set default status to draft', async () => {
      const noteData = SoapNoteFactory.createMinimal({ status: undefined });
      mockRepository.save.mockResolvedValue({ ...noteData, id: 'note-123' });

      const result = await service.createSoapNote(noteData, 'provider-123');

      expect(result.status).toBe('draft');
    });

    it('should assign version 1 to new notes', async () => {
      const noteData = SoapNoteFactory.createMinimal();
      mockRepository.save.mockResolvedValue({ ...noteData, id: 'note-123' });

      const result = await service.createSoapNote(noteData, 'provider-123');

      expect(result.version).toBe(1);
    });

    it('should link note to patient', async () => {
      const noteData = SoapNoteFactory.createMinimal({ patientId: 'patient-456' });
      mockRepository.save.mockResolvedValue({ ...noteData, id: 'note-123' });

      const result = await service.createSoapNote(noteData, 'provider-123');

      expect(result.patientId).toBe('patient-456');
      expect(mockRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ patientId: 'patient-456' })
      );
    });

    it('should record creator information', async () => {
      const noteData = SoapNoteFactory.createMinimal();
      const providerId = 'provider-789';
      mockRepository.save.mockResolvedValue({ ...noteData, id: 'note-123' });

      await service.createSoapNote(noteData, providerId);

      expect(mockRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({ createdBy: providerId })
      );
    });
  });

  describe('getSoapNote', () => {
    it('should retrieve note by ID', async () => {
      const noteId = 'note-123';
      const expectedNote = SoapNoteFactory.createMinimal({ id: noteId });
      mockRepository.findById.mockResolvedValue(expectedNote);
      mockAccessControl.checkPermission.mockResolvedValue(true);
      mockAccessControl.filterDataByRole.mockReturnValue(expectedNote);

      const result = await service.getSoapNote(noteId, 'provider-123', 'medical_provider');

      expect(result).toEqual(expectedNote);
      expect(mockRepository.findById).toHaveBeenCalledWith(noteId);
      expect(mockAccessControl.checkPermission).toHaveBeenCalled();
    });

    it('should return 404 for non-existent note', async () => {
      mockRepository.findById.mockResolvedValue(null);

      await expect(service.getSoapNote('non-existent', 'provider-123', 'medical_provider'))
        .rejects
        .toThrow('Note not found');
    });

    it('should include version information', async () => {
      const note = SoapNoteFactory.createMinimal({ id: 'note-123', version: 2 });
      mockRepository.findById.mockResolvedValue(note);
      mockAccessControl.checkPermission.mockResolvedValue(true);
      mockAccessControl.filterDataByRole.mockReturnValue(note);

      const result = await service.getSoapNote('note-123', 'provider-123', 'medical_provider');

      expect(result.version).toBe(2);
    });

    it('should filter data for wellness advisor role', async () => {
      const fullNote = SoapNoteFactory.createWithLabResults();
      const filteredNote = SoapNoteFactory.createMinimal(); // Filtered version
      mockRepository.findById.mockResolvedValue(fullNote);
      mockAccessControl.checkPermission.mockResolvedValue(true);
      mockAccessControl.filterDataByRole.mockReturnValue(filteredNote);

      const result = await service.getSoapNote('note-123', 'advisor-456', 'wellness_advisor');

      expect(mockAccessControl.filterDataByRole).toHaveBeenCalledWith(
        fullNote,
        'wellness_advisor'
      );
      expect(result).toEqual(filteredNote);
    });
  });

  describe('updateSoapNote', () => {
    it('should update existing note', async () => {
      const existingNote = SoapNoteFactory.createMinimal({ id: 'note-123' });
      const updates = { status: 'final' as const };
      const updatedNote = { ...existingNote, ...updates, version: 2 };

      mockRepository.findById.mockResolvedValue(existingNote);
      mockAccessControl.checkPermission.mockResolvedValue(true);
      mockRepository.update.mockResolvedValue(updatedNote);

      const result = await service.updateSoapNote('note-123', updates, 'provider-123');

      expect(result.version).toBe(2);
      expect(result.status).toBe('final');
      expect(mockRepository.update).toHaveBeenCalled();
    });

    it('should increment version number', async () => {
      const existingNote = SoapNoteFactory.createMinimal({ id: 'note-123', version: 1 });
      mockRepository.findById.mockResolvedValue(existingNote);
      mockAccessControl.checkPermission.mockResolvedValue(true);
      mockRepository.update.mockResolvedValue({ ...existingNote, version: 2 });

      const result = await service.updateSoapNote('note-123', {}, 'provider-123');

      expect(result.version).toBe(2);
    });

    it('should preserve previous version', async () => {
      const existingNote = SoapNoteFactory.createMinimal({ id: 'note-123', version: 1 });
      mockRepository.findById.mockResolvedValue(existingNote);
      mockAccessControl.checkPermission.mockResolvedValue(true);
      mockRepository.update.mockResolvedValue({ ...existingNote, version: 2, parentNoteId: 'note-123' });

      const result = await service.updateSoapNote('note-123', {}, 'provider-123');

      expect(result.parentNoteId).toBe('note-123');
    });

    it('should reject updates to finalized notes without permission', async () => {
      const finalizedNote = SoapNoteFactory.createFinalized({ id: 'note-123' });
      mockRepository.findById.mockResolvedValue(finalizedNote);
      mockAccessControl.checkPermission.mockResolvedValue(false);

      await expect(service.updateSoapNote('note-123', {}, 'provider-123'))
        .rejects
        .toThrow('Insufficient permissions');
    });
  });

  describe('shareSoapNote', () => {
    it('should share note with specified user', async () => {
      const note = SoapNoteFactory.createMinimal({ id: 'note-123' });
      const userId = 'advisor-456';
      const permissions = ['read', 'comment'];

      mockRepository.findById.mockResolvedValue(note);
      mockAccessControl.checkPermission.mockResolvedValue(true);
      mockRepository.update.mockResolvedValue({
        ...note,
        sharing: {
          ...note.sharing,
          sharedWith: [{
            userId,
            role: 'wellness_advisor',
            name: 'Test Advisor',
            sharedAt: new Date(),
            permissions,
            viewedAt: null
          }]
        }
      });

      const result = await service.shareSoapNote('note-123', userId, permissions, 'provider-123');

      expect(result.sharing.sharedWith).toHaveLength(1);
      expect(result.sharing.sharedWith[0].userId).toBe(userId);
      expect(result.sharing.sharedWith[0].permissions).toEqual(permissions);
      expect(mockNotification.notifyNoteShared).toHaveBeenCalled();
    });

    it('should set appropriate permissions', async () => {
      const note = SoapNoteFactory.createMinimal({ id: 'note-123' });
      const permissions = ['read'];

      mockRepository.findById.mockResolvedValue(note);
      mockAccessControl.checkPermission.mockResolvedValue(true);
      mockRepository.update.mockResolvedValue({
        ...note,
        sharing: {
          ...note.sharing,
          sharedWith: [{
            userId: 'advisor-456',
            role: 'wellness_advisor',
            name: 'Test Advisor',
            sharedAt: new Date(),
            permissions,
            viewedAt: null
          }]
        }
      });

      const result = await service.shareSoapNote('note-123', 'advisor-456', permissions, 'provider-123');

      expect(result.sharing.sharedWith[0].permissions).toEqual(['read']);
    });

    it('should create sharing record', async () => {
      const note = SoapNoteFactory.createMinimal({ id: 'note-123' });
      mockRepository.findById.mockResolvedValue(note);
      mockAccessControl.checkPermission.mockResolvedValue(true);
      mockRepository.update.mockResolvedValue(note);

      await service.shareSoapNote('note-123', 'advisor-456', ['read'], 'provider-123');

      expect(mockRepository.update).toHaveBeenCalledWith(
        'note-123',
        expect.objectContaining({
          sharing: expect.objectContaining({
            sharedWith: expect.arrayContaining([
              expect.objectContaining({ userId: 'advisor-456' })
            ])
          })
        })
      );
    });
  });

  describe('getPatientSoapNotes', () => {
    it('should retrieve all notes for patient', async () => {
      const patientId = 'patient-123';
      const notes = [
        SoapNoteFactory.createMinimal({ id: 'note-1', patientId }),
        SoapNoteFactory.createMinimal({ id: 'note-2', patientId })
      ];

      mockRepository.findByPatientId.mockResolvedValue(notes);
      mockAccessControl.filterDataByRole.mockImplementation((note) => note);

      const result = await service.getPatientSoapNotes(patientId, 'provider-123', 'medical_provider');

      expect(result).toHaveLength(2);
      expect(mockRepository.findByPatientId).toHaveBeenCalledWith(patientId);
    });

    it('should filter by status', async () => {
      const patientId = 'patient-123';
      const notes = [
        SoapNoteFactory.createFinalized({ id: 'note-1', patientId }),
        SoapNoteFactory.createMinimal({ id: 'note-2', patientId, status: 'draft' })
      ];

      mockRepository.findByPatientId.mockResolvedValue(notes);
      mockAccessControl.filterDataByRole.mockImplementation((note) => note);

      const result = await service.getPatientSoapNotes(patientId, 'provider-123', 'medical_provider', { status: 'final' });

      expect(result.every(note => note.status === 'final')).toBe(true);
    });

    it('should paginate results', async () => {
      const patientId = 'patient-123';
      const allNotes = Array.from({ length: 25 }, (_, i) =>
        SoapNoteFactory.createMinimal({ id: `note-${i}`, patientId })
      );

      mockRepository.findByPatientId.mockResolvedValue(allNotes);
      mockAccessControl.filterDataByRole.mockImplementation((note) => note);

      const result = await service.getPatientSoapNotes(
        patientId,
        'provider-123',
        'medical_provider',
        { limit: 10, offset: 0 }
      );

      expect(result).toHaveLength(10);
    });

    it('should exclude deleted notes', async () => {
      const patientId = 'patient-123';
      const notes = [
        SoapNoteFactory.createMinimal({ id: 'note-1', patientId }),
        SoapNoteFactory.createMinimal({ id: 'note-2', patientId, deletedAt: new Date() })
      ];

      mockRepository.findByPatientId.mockResolvedValue(notes.filter(n => !n.deletedAt));
      mockAccessControl.filterDataByRole.mockImplementation((note) => note);

      const result = await service.getPatientSoapNotes(patientId, 'provider-123', 'medical_provider');

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('note-1');
    });
  });

  describe('searchSoapNotes', () => {
    it('should search by patient name', async () => {
      const query = 'John Doe';
      const results = [SoapNoteFactory.createMinimal({ id: 'note-1' })];

      mockRepository.search.mockResolvedValue(results);
      mockAccessControl.filterDataByRole.mockImplementation((note) => note);

      const result = await service.searchSoapNotes(query, 'provider-123', 'medical_provider');

      expect(result).toHaveLength(1);
      expect(mockRepository.search).toHaveBeenCalledWith(
        expect.objectContaining({ q: query })
      );
    });

    it('should search by diagnosis', async () => {
      const query = 'Hypogonadism';
      const results = [SoapNoteFactory.createMinimal({ id: 'note-1' })];

      mockRepository.search.mockResolvedValue(results);
      mockAccessControl.filterDataByRole.mockImplementation((note) => note);

      const result = await service.searchSoapNotes(query, 'provider-123', 'medical_provider');

      expect(result.length).toBeGreaterThan(0);
    });

    it('should return relevance scores', async () => {
      const query = 'testosterone';
      const results = [
        { note: SoapNoteFactory.createMinimal({ id: 'note-1' }), score: 0.95 },
        { note: SoapNoteFactory.createMinimal({ id: 'note-2' }), score: 0.75 }
      ];

      mockRepository.search.mockResolvedValue(results);
      mockAccessControl.filterDataByRole.mockImplementation((item) => item);

      const result = await service.searchSoapNotes(query, 'provider-123', 'medical_provider');

      expect(result[0].relevanceScore).toBe(0.95);
    });
  });

  describe('getNoteHistory', () => {
    it('should return all versions of note', async () => {
      const noteId = 'note-123';
      const history = [
        { version: 2, updatedAt: new Date(), updatedBy: 'provider-123' },
        { version: 1, createdAt: new Date(), createdBy: 'provider-123' }
      ];

      mockRepository.findHistory.mockResolvedValue(history);

      const result = await service.getNoteHistory(noteId);

      expect(result).toHaveLength(2);
      expect(result[0].version).toBe(2);
      expect(result[1].version).toBe(1);
    });

    it('should order versions chronologically', async () => {
      const noteId = 'note-123';
      const history = [
        { version: 1, createdAt: new Date('2026-01-01') },
        { version: 2, updatedAt: new Date('2026-01-02') },
        { version: 3, updatedAt: new Date('2026-01-03') }
      ];

      mockRepository.findHistory.mockResolvedValue(history);

      const result = await service.getNoteHistory(noteId);

      expect(result[0].version).toBe(3); // Most recent first
      expect(result[2].version).toBe(1); // Oldest last
    });
  });
});
