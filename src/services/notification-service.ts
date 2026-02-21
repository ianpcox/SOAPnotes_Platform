import { getDatabase } from '../database/connection';
import { logger } from '../utils/logger';
import { getRedis, setCache } from './redis-service';

export class NotificationService {
  private db = getDatabase();

  async notifyNoteShared(
    noteId: string,
    shareUserId: string,
    sharedBy: string
  ): Promise<void> {
    try {
      // Create in-app notification
      await this.db.query(
        `INSERT INTO notifications (
          user_id, type, title, message, data, created_at
        ) VALUES ($1, $2, $3, $4, $5, NOW())`,
        [
          shareUserId,
          'note_shared',
          'New SOAP Note Shared',
          'A SOAP note has been shared with you',
          JSON.stringify({ noteId, sharedBy })
        ]
      );

      // Send real-time notification via WebSocket (would be handled by socket handler)
      // For now, we'll use Redis pub/sub
      const redis = getRedis();
      await redis.publish('notifications', JSON.stringify({
        userId: shareUserId,
        type: 'note_shared',
        data: { noteId, sharedBy }
      }));

      logger.info('Notification sent: note shared', { noteId, shareUserId });
    } catch (error) {
      logger.error('Error sending notification:', error);
      // Don't throw - notification failure shouldn't break the request
    }
  }

  async notifyTaskAssigned(taskId: string, assignedTo: string): Promise<void> {
    try {
      await this.db.query(
        `INSERT INTO notifications (
          user_id, type, title, message, data, created_at
        ) VALUES ($1, $2, $3, $4, $5, NOW())`,
        [
          assignedTo,
          'task_assigned',
          'New Task Assigned',
          'A new task has been assigned to you',
          JSON.stringify({ taskId })
        ]
      );

      const redis = getRedis();
      await redis.publish('notifications', JSON.stringify({
        userId: assignedTo,
        type: 'task_assigned',
        data: { taskId }
      }));

      logger.info('Notification sent: task assigned', { taskId, assignedTo });
    } catch (error) {
      logger.error('Error sending notification:', error);
    }
  }

  async notifyTaskCompleted(taskId: string, notifyUserId: string): Promise<void> {
    try {
      await this.db.query(
        `INSERT INTO notifications (
          user_id, type, title, message, data, created_at
        ) VALUES ($1, $2, $3, $4, $5, NOW())`,
        [
          notifyUserId,
          'task_completed',
          'Task Completed',
          'A task has been completed',
          JSON.stringify({ taskId })
        ]
      );

      const redis = getRedis();
      await redis.publish('notifications', JSON.stringify({
        userId: notifyUserId,
        type: 'task_completed',
        data: { taskId }
      }));

      logger.info('Notification sent: task completed', { taskId, notifyUserId });
    } catch (error) {
      logger.error('Error sending notification:', error);
    }
  }

  async notifyNoteUpdated(noteId: string, updatedBy: string): Promise<void> {
    // Notify all users who have access to the note
    const noteResult = await this.db.query(
      'SELECT sharing_config FROM soap_notes WHERE id = $1',
      [noteId]
    );

    if (noteResult.rows.length > 0) {
      const sharing = noteResult.rows[0].sharing_config;
      const sharedWith = sharing?.sharedWith || [];

      for (const share of sharedWith) {
        if (share.userId !== updatedBy) {
          await this.db.query(
            `INSERT INTO notifications (
              user_id, type, title, message, data, created_at
            ) VALUES ($1, $2, $3, $4, $5, NOW())`,
            [
              share.userId,
              'note_updated',
              'SOAP Note Updated',
              'A SOAP note you have access to has been updated',
              JSON.stringify({ noteId, updatedBy })
            ]
          );
        }
      }
    }
  }

  async notifyWellnessAdvisorNotesAdded(noteId: string, advisorId: string): Promise<void> {
    // Notify the provider who created the note
    const noteResult = await this.db.query(
      'SELECT created_by FROM soap_notes WHERE id = $1',
      [noteId]
    );

    if (noteResult.rows.length > 0) {
      const providerId = noteResult.rows[0].created_by;

      await this.db.query(
        `INSERT INTO notifications (
          user_id, type, title, message, data, created_at
        ) VALUES ($1, $2, $3, $4, $5, NOW())`,
        [
          providerId,
          'wellness_notes_added',
          'Wellness Advisor Notes Added',
          'A wellness advisor has added notes to a SOAP note',
          JSON.stringify({ noteId, advisorId })
        ]
      );

      const redis = getRedis();
      await redis.publish('notifications', JSON.stringify({
        userId: providerId,
        type: 'wellness_notes_added',
        data: { noteId, advisorId }
      }));
    }
  }
}
