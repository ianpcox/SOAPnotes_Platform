import { getDatabase } from '../database/connection';
import { Task, TaskRecord } from '../types';
import { NotificationService } from './notification-service';
import { AppError } from '../middleware/error-handler';
import { logger } from '../utils/logger';

export class TaskService {
  private db = getDatabase();
  private notification: NotificationService;

  constructor(notification?: NotificationService) {
    this.notification = notification || new NotificationService();
  }

  async createTask(
    soapNoteId: string,
    taskData: Task,
    assignedBy: string
  ): Promise<TaskRecord> {
    // Validate assigned user is wellness advisor
    const userResult = await this.db.query(
      'SELECT role FROM users WHERE id = $1',
      [taskData.assignedTo]
    );

    if (userResult.rows.length === 0) {
      throw new AppError('Assigned user not found', 404, 'NOT_FOUND');
    }

    if (userResult.rows[0].role !== 'wellness_advisor') {
      throw new AppError(
        'Assigned user must be a wellness advisor',
        400,
        'VALIDATION_ERROR'
      );
    }

    const query = `
      INSERT INTO soap_note_tasks (
        id, soap_note_id, task_description, assigned_to, assigned_by,
        status, priority, due_date
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
      RETURNING *
    `;

    const values = [
      this.generateId(),
      soapNoteId,
      taskData.task,
      taskData.assignedTo,
      assignedBy,
      'pending',
      taskData.priority || 'medium',
      taskData.dueDate
    ];

    try {
      const result = await this.db.query(query, values);
      const task = this.mapRowToTask(result.rows[0]);

      // Send notification
      await this.notification.notifyTaskAssigned(task.id, taskData.assignedTo);

      logger.info('Task created', { taskId: task.id, soapNoteId, assignedTo: taskData.assignedTo });
      return task;
    } catch (error) {
      logger.error('Error creating task:', error);
      throw error;
    }
  }

  async updateTaskStatus(
    taskId: string,
    updates: {
      status?: 'pending' | 'in_progress' | 'completed' | 'cancelled';
      notes?: string;
    },
    userId: string
  ): Promise<TaskRecord> {
    const existingTask = await this.findById(taskId);

    if (!existingTask) {
      throw new AppError('Task not found', 404, 'NOT_FOUND');
    }

    // Validate status transition
    if (updates.status && !this.isValidStatusTransition(existingTask.status, updates.status)) {
      throw new AppError('Invalid status transition', 400, 'VALIDATION_ERROR');
    }

    const updateFields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.status) {
      updateFields.push(`status = $${paramIndex++}`);
      values.push(updates.status);

      if (updates.status === 'completed') {
        updateFields.push(`completed_at = NOW()`);
      }
    }

    if (updates.notes) {
      updateFields.push(`notes = $${paramIndex++}`);
      values.push(updates.notes);
    }

    updateFields.push(`updated_at = NOW()`);
    values.push(taskId);

    const query = `
      UPDATE soap_note_tasks
      SET ${updateFields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    try {
      const result = await this.db.query(query, values);
      const task = this.mapRowToTask(result.rows[0]);

      // Notify if completed
      if (updates.status === 'completed') {
        await this.notification.notifyTaskCompleted(task.id, existingTask.assignedBy);
      }

      logger.info('Task updated', { taskId, status: updates.status, userId });
      return task;
    } catch (error) {
      logger.error('Error updating task:', error);
      throw error;
    }
  }

  async getTasksForAdvisor(
    advisorId: string,
    filters?: {
      status?: string;
      sortBy?: string;
    }
  ): Promise<TaskRecord[]> {
    let query = `
      SELECT * FROM soap_note_tasks
      WHERE assigned_to = $1
    `;

    const values: any[] = [advisorId];

    if (filters?.status) {
      query += ` AND status = $${values.length + 1}`;
      values.push(filters.status);
    }

    query += ` ORDER BY ${filters?.sortBy || 'due_date'} ASC`;

    try {
      const result = await this.db.query(query, values);
      return result.rows.map(row => ({
        ...this.mapRowToTask(row),
        overdue: this.isOverdue(row.due_date, row.status)
      }));
    } catch (error) {
      logger.error('Error finding tasks for advisor:', error);
      throw error;
    }
  }

  async getTasksForNote(soapNoteId: string): Promise<TaskRecord[]> {
    const query = `
      SELECT * FROM soap_note_tasks
      WHERE soap_note_id = $1
      ORDER BY created_at ASC
    `;

    try {
      const result = await this.db.query(query, [soapNoteId]);
      return result.rows.map(row => this.mapRowToTask(row));
    } catch (error) {
      logger.error('Error finding tasks for note:', error);
      throw error;
    }
  }

  private async findById(taskId: string): Promise<TaskRecord | null> {
    const query = 'SELECT * FROM soap_note_tasks WHERE id = $1';

    try {
      const result = await this.db.query(query, [taskId]);
      if (result.rows.length === 0) {
        return null;
      }
      return this.mapRowToTask(result.rows[0]);
    } catch (error) {
      logger.error('Error finding task:', error);
      throw error;
    }
  }

  private isValidStatusTransition(
    current: string,
    next: string
  ): boolean {
    const validTransitions: Record<string, string[]> = {
      pending: ['in_progress', 'cancelled'],
      in_progress: ['completed', 'pending', 'cancelled'],
      completed: [], // Terminal state
      cancelled: [] // Terminal state
    };

    return validTransitions[current]?.includes(next) || false;
  }

  private isOverdue(dueDate: Date, status: string): boolean {
    if (status === 'completed' || status === 'cancelled') {
      return false;
    }

    const due = new Date(dueDate);
    const now = new Date();
    return due < now;
  }

  private mapRowToTask(row: any): TaskRecord {
    return {
      id: row.id,
      soapNoteId: row.soap_note_id,
      taskDescription: row.task_description,
      assignedTo: row.assigned_to,
      assignedBy: row.assigned_by,
      status: row.status,
      priority: row.priority,
      dueDate: row.due_date,
      completedAt: row.completed_at,
      notes: row.notes,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  private generateId(): string {
    return `task-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}
