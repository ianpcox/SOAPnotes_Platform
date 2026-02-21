import { describe, it, expect, beforeEach, jest } from '@jest/globals';
import { TaskService } from '../../../src/services/task-service';
import { SoapNoteFactory } from '../../fixtures/factories/soap-note-factory';
import { UserFactory } from '../../fixtures/factories/user-factory';

describe('Task Management Service - Unit Tests', () => {
  let service: TaskService;
  let mockRepository: any;
  let mockNotification: any;

  beforeEach(() => {
    mockRepository = {
      createTask: jest.fn(),
      updateTask: jest.fn(),
      findTasksForAdvisor: jest.fn(),
      findTasksForNote: jest.fn()
    };

    mockNotification = {
      notifyTaskAssigned: jest.fn(),
      notifyTaskCompleted: jest.fn()
    };

    service = new TaskService(mockRepository, mockNotification);
  });

  describe('createTask', () => {
    it('should create task from SOAP note plan', async () => {
      const note = SoapNoteFactory.createWithTask();
      const taskData = note.soap.plan.followUp.wellnessAdvisorTasks[0];
      
      mockRepository.createTask.mockResolvedValue({
        id: 'task-123',
        ...taskData,
        status: 'pending'
      });

      const result = await service.createTask(note.id, taskData, 'provider-123');

      expect(result).toBeDefined();
      expect(result.status).toBe('pending');
      expect(mockRepository.createTask).toHaveBeenCalled();
    });

    it('should extract task from wellnessAdvisorTasks', async () => {
      const note = SoapNoteFactory.createWithTask();
      const tasks = note.soap.plan.followUp.wellnessAdvisorTasks;

      for (const taskData of tasks) {
        await service.createTask(note.id, taskData, 'provider-123');
      }

      expect(mockRepository.createTask).toHaveBeenCalledTimes(tasks.length);
    });

    it('should assign task to specified advisor', async () => {
      const note = SoapNoteFactory.createWithTask();
      const taskData = note.soap.plan.followUp.wellnessAdvisorTasks[0];

      mockRepository.createTask.mockResolvedValue({
        id: 'task-123',
        ...taskData
      });

      const result = await service.createTask(note.id, taskData, 'provider-123');

      expect(result.assignedTo).toBe(taskData.assignedTo);
    });

    it('should set default status to pending', async () => {
      const note = SoapNoteFactory.createWithTask();
      const taskData = note.soap.plan.followUp.wellnessAdvisorTasks[0];

      mockRepository.createTask.mockResolvedValue({
        id: 'task-123',
        ...taskData,
        status: 'pending'
      });

      const result = await service.createTask(note.id, taskData, 'provider-123');

      expect(result.status).toBe('pending');
    });

    it('should validate assigned user is wellness advisor', async () => {
      const note = SoapNoteFactory.createWithTask();
      const taskData = {
        ...note.soap.plan.followUp.wellnessAdvisorTasks[0],
        assignedTo: 'provider-123' // Invalid - provider is not advisor
      };

      await expect(service.createTask(note.id, taskData, 'provider-123'))
        .rejects
        .toThrow('Assigned user must be a wellness advisor');
    });
  });

  describe('updateTaskStatus', () => {
    it('should update task status', async () => {
      const taskId = 'task-123';
      const updates = { status: 'in_progress' as const };

      mockRepository.updateTask.mockResolvedValue({
        id: taskId,
        status: 'in_progress'
      });

      const result = await service.updateTaskStatus(taskId, updates, 'advisor-456');

      expect(result.status).toBe('in_progress');
      expect(mockRepository.updateTask).toHaveBeenCalledWith(taskId, updates);
    });

    it('should validate status transitions', async () => {
      const taskId = 'task-123';
      const invalidTransition = { status: 'completed' as const }; // Can't go from pending to completed directly

      mockRepository.updateTask.mockResolvedValue({ id: taskId, status: 'pending' });

      await expect(service.updateTaskStatus(taskId, invalidTransition, 'advisor-456'))
        .rejects
        .toThrow('Invalid status transition');
    });

    it('should record completion timestamp', async () => {
      const taskId = 'task-123';
      const updates = { status: 'completed' as const };

      mockRepository.updateTask.mockResolvedValue({
        id: taskId,
        status: 'completed',
        completedAt: new Date()
      });

      const result = await service.updateTaskStatus(taskId, updates, 'advisor-456');

      expect(result.completedAt).toBeDefined();
    });

    it('should allow adding completion notes', async () => {
      const taskId = 'task-123';
      const updates = {
        status: 'completed' as const,
        notes: 'Task completed successfully'
      };

      mockRepository.updateTask.mockResolvedValue({
        id: taskId,
        ...updates
      });

      const result = await service.updateTaskStatus(taskId, updates, 'advisor-456');

      expect(result.notes).toBe('Task completed successfully');
    });
  });

  describe('getTasksForAdvisor', () => {
    it('should return all tasks for advisor', async () => {
      const advisorId = 'advisor-456';
      const tasks = [
        { id: 'task-1', assignedTo: advisorId, status: 'pending' },
        { id: 'task-2', assignedTo: advisorId, status: 'in_progress' }
      ];

      mockRepository.findTasksForAdvisor.mockResolvedValue(tasks);

      const result = await service.getTasksForAdvisor(advisorId);

      expect(result).toHaveLength(2);
      expect(mockRepository.findTasksForAdvisor).toHaveBeenCalledWith(advisorId);
    });

    it('should filter by status', async () => {
      const advisorId = 'advisor-456';
      const tasks = [
        { id: 'task-1', assignedTo: advisorId, status: 'pending' },
        { id: 'task-2', assignedTo: advisorId, status: 'completed' }
      ];

      mockRepository.findTasksForAdvisor.mockResolvedValue(
        tasks.filter(t => t.status === 'pending')
      );

      const result = await service.getTasksForAdvisor(advisorId, { status: 'pending' });

      expect(result.every(t => t.status === 'pending')).toBe(true);
    });

    it('should sort by due date', async () => {
      const advisorId = 'advisor-456';
      const tasks = [
        { id: 'task-1', assignedTo: advisorId, dueDate: '2026-02-01' },
        { id: 'task-2', assignedTo: advisorId, dueDate: '2026-01-15' }
      ];

      mockRepository.findTasksForAdvisor.mockResolvedValue(tasks);

      const result = await service.getTasksForAdvisor(advisorId, { sortBy: 'dueDate' });

      expect(result[0].dueDate).toBe('2026-01-15'); // Earlier date first
    });

    it('should identify overdue tasks', async () => {
      const advisorId = 'advisor-456';
      const pastDate = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const tasks = [
        { id: 'task-1', assignedTo: advisorId, dueDate: pastDate, status: 'pending' }
      ];

      mockRepository.findTasksForAdvisor.mockResolvedValue(tasks);

      const result = await service.getTasksForAdvisor(advisorId);

      expect(result[0].overdue).toBe(true);
    });
  });

  describe('getTasksForNote', () => {
    it('should return all tasks for SOAP note', async () => {
      const noteId = 'note-123';
      const tasks = [
        { id: 'task-1', soapNoteId: noteId },
        { id: 'task-2', soapNoteId: noteId }
      ];

      mockRepository.findTasksForNote.mockResolvedValue(tasks);

      const result = await service.getTasksForNote(noteId);

      expect(result).toHaveLength(2);
      expect(mockRepository.findTasksForNote).toHaveBeenCalledWith(noteId);
    });

    it('should include task status', async () => {
      const noteId = 'note-123';
      const tasks = [
        { id: 'task-1', soapNoteId: noteId, status: 'pending' },
        { id: 'task-2', soapNoteId: noteId, status: 'completed' }
      ];

      mockRepository.findTasksForNote.mockResolvedValue(tasks);

      const result = await service.getTasksForNote(noteId);

      expect(result[0].status).toBe('pending');
      expect(result[1].status).toBe('completed');
    });
  });
});
