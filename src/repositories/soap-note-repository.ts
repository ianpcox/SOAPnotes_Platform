import { Pool } from 'pg';
import { getDatabase } from '../database/connection';
import { SOAPNote, CreateSoapNoteRequest, UpdateSoapNoteRequest, SearchSoapNotesRequest } from '../types';
import { logger } from '../utils/logger';

export class SoapNoteRepository {
  private db: Pool;

  constructor() {
    this.db = getDatabase();
  }

  async save(note: Partial<SOAPNote>): Promise<SOAPNote> {
    const query = `
      INSERT INTO soap_notes (
        id, patient_id, created_by, status, version, parent_note_id,
        soap_data, sharing_config, tags, metadata
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *
    `;

    const values = [
      note.id,
      note.patientId,
      note.createdBy?.userId,
      note.status || 'draft',
      note.version || 1,
      note.parentNoteId || null,
      JSON.stringify(note.soap),
      JSON.stringify(note.sharing || { visibility: 'private', sharedWith: [] }),
      note.tags || [],
      JSON.stringify(note.metadata || {})
    ];

    try {
      const result = await this.db.query(query, values);
      return this.mapRowToNote(result.rows[0]);
    } catch (error) {
      logger.error('Error saving SOAP note:', error);
      throw error;
    }
  }

  async findById(id: string, includeDeleted: boolean = false): Promise<SOAPNote | null> {
    const query = `
      SELECT * FROM soap_notes
      WHERE id = $1
      ${includeDeleted ? '' : 'AND deleted_at IS NULL'}
    `;

    try {
      const result = await this.db.query(query, [id]);
      if (result.rows.length === 0) {
        return null;
      }
      return this.mapRowToNote(result.rows[0]);
    } catch (error) {
      logger.error('Error finding SOAP note:', error);
      throw error;
    }
  }

  async findByPatientId(
    patientId: string,
    filters?: {
      status?: string;
      limit?: number;
      offset?: number;
      sort?: string;
      order?: 'asc' | 'desc';
    }
  ): Promise<SOAPNote[]> {
    let query = `
      SELECT * FROM soap_notes
      WHERE patient_id = $1 AND deleted_at IS NULL
    `;

    const values: any[] = [patientId];

    if (filters?.status) {
      query += ` AND status = $${values.length + 1}`;
      values.push(filters.status);
    }

    query += ` ORDER BY ${filters?.sort || 'created_at'} ${filters?.order || 'DESC'}`;

    if (filters?.limit) {
      query += ` LIMIT $${values.length + 1}`;
      values.push(filters.limit);
    }

    if (filters?.offset) {
      query += ` OFFSET $${values.length + 1}`;
      values.push(filters.offset);
    }

    try {
      const result = await this.db.query(query, values);
      return result.rows.map(row => this.mapRowToNote(row));
    } catch (error) {
      logger.error('Error finding patient SOAP notes:', error);
      throw error;
    }
  }

  async update(id: string, updates: Partial<SOAPNote>): Promise<SOAPNote> {
    const updateFields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (updates.soap) {
      updateFields.push(`soap_data = $${paramIndex++}`);
      values.push(JSON.stringify(updates.soap));
    }

    if (updates.status) {
      updateFields.push(`status = $${paramIndex++}`);
      values.push(updates.status);
    }

    if (updates.version) {
      updateFields.push(`version = $${paramIndex++}`);
      values.push(updates.version);
    }

    if (updates.sharing) {
      updateFields.push(`sharing_config = $${paramIndex++}`);
      values.push(JSON.stringify(updates.sharing));
    }

    if (updates.tags) {
      updateFields.push(`tags = $${paramIndex++}`);
      values.push(updates.tags);
    }

    updateFields.push(`updated_at = NOW()`);
    values.push(id);

    const query = `
      UPDATE soap_notes
      SET ${updateFields.join(', ')}
      WHERE id = $${paramIndex}
      RETURNING *
    `;

    try {
      const result = await this.db.query(query, values);
      if (result.rows.length === 0) {
        throw new Error('Note not found');
      }
      return this.mapRowToNote(result.rows[0]);
    } catch (error) {
      logger.error('Error updating SOAP note:', error);
      throw error;
    }
  }

  async softDelete(id: string): Promise<void> {
    const query = `
      UPDATE soap_notes
      SET deleted_at = NOW()
      WHERE id = $1
    `;

    try {
      await this.db.query(query, [id]);
    } catch (error) {
      logger.error('Error deleting SOAP note:', error);
      throw error;
    }
  }

  async search(searchParams: SearchSoapNotesRequest): Promise<SOAPNote[]> {
    let query = `
      SELECT * FROM soap_notes
      WHERE deleted_at IS NULL
    `;

    const values: any[] = [];
    let paramIndex = 1;

    if (searchParams.patientId) {
      query += ` AND patient_id = $${paramIndex++}`;
      values.push(searchParams.patientId);
    }

    if (searchParams.createdBy) {
      query += ` AND created_by = $${paramIndex++}`;
      values.push(searchParams.createdBy);
    }

    if (searchParams.tags && searchParams.tags.length > 0) {
      query += ` AND tags && $${paramIndex++}`;
      values.push(searchParams.tags);
    }

    if (searchParams.dateFrom) {
      query += ` AND created_at >= $${paramIndex++}`;
      values.push(searchParams.dateFrom);
    }

    if (searchParams.dateTo) {
      query += ` AND created_at <= $${paramIndex++}`;
      values.push(searchParams.dateTo);
    }

    if (searchParams.q) {
      // Full-text search on SOAP data
      query += ` AND to_tsvector('english', 
        COALESCE(soap_data->>'subjective', '') || ' ' ||
        COALESCE(soap_data->>'objective', '') || ' ' ||
        COALESCE(soap_data->>'assessment', '') || ' ' ||
        COALESCE(soap_data->>'plan', '')
      ) @@ plainto_tsquery('english', $${paramIndex++})`;
      values.push(searchParams.q);
    }

    query += ` ORDER BY created_at DESC`;

    if (searchParams.limit) {
      query += ` LIMIT $${paramIndex++}`;
      values.push(searchParams.limit);
    }

    if (searchParams.offset) {
      query += ` OFFSET $${paramIndex++}`;
      values.push(searchParams.offset);
    }

    try {
      const result = await this.db.query(query, values);
      return result.rows.map(row => this.mapRowToNote(row));
    } catch (error) {
      logger.error('Error searching SOAP notes:', error);
      throw error;
    }
  }

  async findHistory(noteId: string): Promise<any[]> {
    const query = `
      SELECT * FROM soap_notes
      WHERE id = $1 OR parent_note_id = $1
      ORDER BY version ASC
    `;

    try {
      const result = await this.db.query(query, [noteId]);
      return result.rows.map(row => ({
        version: row.version,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        createdBy: row.created_by,
        changes: [] // Would need to compute diff
      }));
    } catch (error) {
      logger.error('Error finding note history:', error);
      throw error;
    }
  }

  private mapRowToNote(row: any): SOAPNote {
    return {
      id: row.id,
      patientId: row.patient_id,
      createdBy: {
        userId: row.created_by,
        role: 'medical_provider', // Would fetch from users table
        name: '' // Would fetch from users table
      },
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      version: row.version,
      parentNoteId: row.parent_note_id,
      status: row.status,
      soap: row.soap_data,
      sharing: row.sharing_config || { sharedWith: [], visibility: 'private' },
      tags: row.tags || [],
      attachments: [],
      metadata: row.metadata || {},
      deletedAt: row.deleted_at
    };
  }
}
