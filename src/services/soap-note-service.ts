import { SoapNoteRepository } from '../repositories/soap-note-repository';
import { AccessControlService } from './access-control-service';
import { NotificationService } from './notification-service';
import { TaskService } from './task-service';
import { SoapNoteValidator } from '../validators/soap-note-validator';
import { 
  SOAPNote, 
  CreateSoapNoteRequest, 
  UpdateSoapNoteRequest,
  UserRole,
  SearchSoapNotesRequest,
  AddWellnessNotesRequest
} from '../types';
import { AppError } from '../middleware/error-handler';
import { logger } from '../utils/logger';

export class SoapNoteService {
  private repository: SoapNoteRepository;
  private accessControl: AccessControlService;
  private notification: NotificationService;
  private taskService: TaskService;
  private validator: SoapNoteValidator;

  constructor(
    repository?: SoapNoteRepository,
    accessControl?: AccessControlService,
    notification?: NotificationService,
    taskService?: TaskService
  ) {
    this.repository = repository || new SoapNoteRepository();
    this.accessControl = accessControl || new AccessControlService();
    this.notification = notification || new NotificationService();
    this.taskService = taskService || new TaskService();
    this.validator = new SoapNoteValidator();
  }

  async createSoapNote(
    request: CreateSoapNoteRequest,
    userId: string
  ): Promise<SOAPNote> {
    // Validate SOAP structure
    const validation = this.validator.validateSoapStructure(request.soap);
    if (!validation.valid) {
      throw new AppError(
        'Invalid SOAP note structure',
        400,
        'VALIDATION_ERROR',
        { errors: validation.errors }
      );
    }

    // Create note
    const note: Partial<SOAPNote> = {
      id: this.generateId(),
      patientId: request.patientId,
      createdBy: {
        userId,
        role: 'medical_provider',
        name: '' // Would fetch from users table
      },
      status: request.status || 'draft',
      version: 1,
      soap: request.soap,
      sharing: {
        sharedWith: [],
        visibility: 'private'
      },
      tags: request.tags || [],
      metadata: {}
    };

    const savedNote = await this.repository.save(note);

    // Share with users if specified
    if (request.shareWith && request.shareWith.length > 0) {
      for (const shareUserId of request.shareWith) {
        await this.shareSoapNote(savedNote.id, shareUserId, ['read'], userId);
      }
    }

    // Extract and create tasks
    if (request.soap.plan.followUp.wellnessAdvisorTasks.length > 0) {
      for (const taskData of request.soap.plan.followUp.wellnessAdvisorTasks) {
        await this.taskService.createTask(savedNote.id, taskData, userId);
      }
    }

    logger.info('SOAP note created', { noteId: savedNote.id, userId });
    return savedNote;
  }

  async getSoapNote(
    noteId: string,
    userId: string,
    userRole: UserRole
  ): Promise<SOAPNote> {
    const note = await this.repository.findById(noteId);

    if (!note) {
      throw new AppError('Note not found', 404, 'NOT_FOUND');
    }

    // Check permissions
    const hasPermission = await this.accessControl.checkPermission(
      note,
      userId,
      'read'
    );

    if (!hasPermission) {
      throw new AppError('Access denied', 403, 'FORBIDDEN');
    }

    // Filter data based on role
    const filteredNote = this.accessControl.filterDataByRole(note, userRole);

    // Log access
    await this.accessControl.logAccess(noteId, userId, userRole, 'view');

    return filteredNote;
  }

  async updateSoapNote(
    noteId: string,
    updates: UpdateSoapNoteRequest,
    userId: string
  ): Promise<SOAPNote> {
    const existingNote = await this.repository.findById(noteId);

    if (!existingNote) {
      throw new AppError('Note not found', 404, 'NOT_FOUND');
    }

    // Check permissions
    const hasPermission = await this.accessControl.checkPermission(
      existingNote,
      userId,
      'write'
    );

    if (!hasPermission) {
      throw new AppError('Insufficient permissions', 403, 'FORBIDDEN');
    }

    // Validate if SOAP data is being updated
    if (updates.soap) {
      const validation = this.validator.validateSoapStructure(updates.soap as any);
      if (!validation.valid) {
        throw new AppError(
          'Invalid SOAP note structure',
          400,
          'VALIDATION_ERROR',
          { errors: validation.errors }
        );
      }
    }

    // Create new version
    const updatedNote = await this.repository.update(noteId, {
      ...updates,
      version: existingNote.version + 1,
      parentNoteId: existingNote.id
    });

    // Notify shared users
    if (existingNote.sharing.sharedWith.length > 0) {
      await this.notification.notifyNoteUpdated(updatedNote.id, userId);
    }

    logger.info('SOAP note updated', { noteId, userId, version: updatedNote.version });
    return updatedNote;
  }

  async shareSoapNote(
    noteId: string,
    shareUserId: string,
    permissions: string[],
    userId: string
  ): Promise<SOAPNote> {
    const note = await this.repository.findById(noteId);

    if (!note) {
      throw new AppError('Note not found', 404, 'NOT_FOUND');
    }

    // Check if user has permission to share
    const hasPermission = await this.accessControl.checkPermission(
      note,
      userId,
      'share'
    );

    if (!hasPermission) {
      throw new AppError('Insufficient permissions to share', 403, 'FORBIDDEN');
    }

    // Validate sharing request
    const sharingValidation = this.validator.validateSharing({
      userId: shareUserId,
      permissions
    });

    if (!sharingValidation.valid) {
      throw new AppError(
        'Invalid sharing request',
        400,
        'VALIDATION_ERROR',
        { errors: sharingValidation.errors }
      );
    }

    // Add to sharedWith array
    const updatedSharing = {
      ...note.sharing,
      sharedWith: [
        ...note.sharing.sharedWith.filter(s => s.userId !== shareUserId),
        {
          userId: shareUserId,
          role: 'wellness_advisor', // Would fetch from users table
          name: '', // Would fetch from users table
          sharedAt: new Date(),
          permissions,
          viewedAt: null
        }
      ],
      visibility: 'team'
    };

    const updatedNote = await this.repository.update(noteId, {
      sharing: updatedSharing
    });

    // Send notification
    await this.notification.notifyNoteShared(noteId, shareUserId, userId);

    logger.info('SOAP note shared', { noteId, shareUserId, userId });
    return updatedNote;
  }

  async getPatientSoapNotes(
    patientId: string,
    userId: string,
    userRole: UserRole,
    filters?: {
      status?: string;
      limit?: number;
      offset?: number;
    }
  ): Promise<SOAPNote[]> {
    const notes = await this.repository.findByPatientId(patientId, filters);

    // Filter by access permissions
    const accessibleNotes = [];
    for (const note of notes) {
      const hasPermission = await this.accessControl.checkPermission(
        note,
        userId,
        'read'
      );

      if (hasPermission) {
        const filteredNote = this.accessControl.filterDataByRole(note, userRole);
        accessibleNotes.push(filteredNote);
      }
    }

    return accessibleNotes;
  }

  async searchSoapNotes(
    searchParams: SearchSoapNotesRequest,
    userId: string,
    userRole: UserRole
  ): Promise<SOAPNote[]> {
    const notes = await this.repository.search(searchParams);

    // Filter by access permissions and apply role-based filtering
    const accessibleNotes = [];
    for (const note of notes) {
      const hasPermission = await this.accessControl.checkPermission(
        note,
        userId,
        'read'
      );

      if (hasPermission) {
        const filteredNote = this.accessControl.filterDataByRole(note, userRole);
        accessibleNotes.push(filteredNote);
      }
    }

    return accessibleNotes;
  }

  async getNoteHistory(noteId: string): Promise<any[]> {
    return await this.repository.findHistory(noteId);
  }

  async addWellnessAdvisorNotes(
    noteId: string,
    request: AddWellnessNotesRequest,
    userId: string
  ): Promise<SOAPNote> {
    const note = await this.repository.findById(noteId);

    if (!note) {
      throw new AppError('Note not found', 404, 'NOT_FOUND');
    }

    // Check if note is shared with user
    const isShared = note.sharing.sharedWith.some(s => s.userId === userId);
    if (!isShared) {
      throw new AppError('Note not shared with you', 403, 'FORBIDDEN');
    }

    // Check if user has comment permission
    const sharing = note.sharing.sharedWith.find(s => s.userId === userId);
    if (!sharing?.permissions.includes('comment')) {
      throw new AppError('No permission to add notes', 403, 'FORBIDDEN');
    }

    // Update wellness advisor notes
    const updatedSoap = {
      ...note.soap,
      subjective: {
        ...note.soap.subjective,
        wellnessAdvisorNotes: note.soap.subjective.wellnessAdvisorNotes
          ? `${note.soap.subjective.wellnessAdvisorNotes}\n\n${new Date().toISOString()}: ${request.notes}`
          : `${new Date().toISOString()}: ${request.notes}`
      }
    };

    const updatedNote = await this.repository.update(noteId, {
      soap: updatedSoap
    });

    // Update tasks if provided
    if (request.taskUpdates) {
      for (const taskUpdate of request.taskUpdates) {
        await this.taskService.updateTaskStatus(
          taskUpdate.taskId,
          { status: taskUpdate.status as any, notes: taskUpdate.notes },
          userId
        );
      }
    }

    // Notify provider
    await this.notification.notifyWellnessAdvisorNotesAdded(noteId, userId);

    logger.info('Wellness advisor notes added', { noteId, userId });
    return updatedNote;
  }

  private generateId(): string {
    return `note-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}
