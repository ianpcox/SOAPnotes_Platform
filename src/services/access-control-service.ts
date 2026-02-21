import { DataFilterService } from './data-filter-service';
import { getDatabase } from '../database/connection';
import { SOAPNote, UserRole } from '../types';
import { AppError } from '../middleware/error-handler';
import { logger } from '../utils/logger';

export class AccessControlService {
  private dataFilter: DataFilterService;
  private db = getDatabase();

  constructor(dataFilter?: DataFilterService) {
    this.dataFilter = dataFilter || new DataFilterService();
  }

  async checkPermission(
    note: SOAPNote,
    userId: string,
    action: 'read' | 'write' | 'share' | 'comment'
  ): Promise<boolean> {
    // Medical providers can access their own notes
    if (note.createdBy.userId === userId) {
      return true;
    }

    // Check if note is shared with user
    const isShared = note.sharing.sharedWith.some(s => s.userId === userId);

    if (!isShared) {
      // Get user role to check if they're a provider accessing another provider's note
      const userResult = await this.db.query(
        'SELECT role FROM users WHERE id = $1',
        [userId]
      );

      if (userResult.rows.length === 0) {
        return false;
      }

      const userRole = userResult.rows[0].role;

      // Providers can access notes shared with them
      if (userRole === 'medical_provider' && isShared) {
        return true;
      }

      // Wellness advisors can only access shared notes
      if (userRole === 'wellness_advisor') {
        return false;
      }

      // Patients can only access their own notes
      if (userRole === 'patient') {
        return note.patientId === userId;
      }

      return false;
    }

    // Check specific permissions for shared notes
    const sharing = note.sharing.sharedWith.find(s => s.userId === userId);
    if (!sharing) {
      return false;
    }

    switch (action) {
      case 'read':
        return sharing.permissions.includes('read');
      case 'comment':
        return sharing.permissions.includes('comment');
      case 'write':
        // Only creators can write
        return note.createdBy.userId === userId;
      case 'share':
        // Only creators can share
        return note.createdBy.userId === userId;
      default:
        return false;
    }
  }

  filterDataByRole(note: SOAPNote, role: UserRole): SOAPNote {
    if (role === 'medical_provider') {
      // Providers see full data
      return note;
    }

    if (role === 'wellness_advisor') {
      // Advisors see filtered data
      return this.dataFilter.filterForWellnessAdvisor(note);
    }

    if (role === 'patient') {
      // Patients see filtered data
      return this.dataFilter.filterForPatient(note);
    }

    // Default: return filtered
    return this.dataFilter.filterForWellnessAdvisor(note);
  }

  async validateSharing(
    noteId: string,
    userId: string,
    permission?: string
  ): Promise<boolean> {
    const note = await this.db.query(
      'SELECT sharing_config FROM soap_notes WHERE id = $1',
      [noteId]
    );

    if (note.rows.length === 0) {
      return false;
    }

    const sharing = note.rows[0].sharing_config;
    const sharedWith = sharing?.sharedWith || [];

    const userSharing = sharedWith.find((s: any) => s.userId === userId);
    if (!userSharing) {
      return false;
    }

    if (permission) {
      return userSharing.permissions.includes(permission);
    }

    return true;
  }

  async logAccess(
    noteId: string,
    userId: string,
    userRole: UserRole,
    accessType: string
  ): Promise<void> {
    try {
      await this.db.query(
        `INSERT INTO access_logs (
          soap_note_id, user_id, user_role, access_type, accessed_at
        ) VALUES ($1, $2, $3, $4, NOW())`,
        [noteId, userId, userRole, accessType]
      );
    } catch (error) {
      logger.error('Error logging access:', error);
      // Don't throw - access logging failure shouldn't break the request
    }
  }
}
