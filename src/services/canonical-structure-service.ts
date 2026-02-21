import { getDatabase } from '../database/connection';
import { logger } from '../utils/logger';
import { AppError } from '../middleware/error-handler';
import { validateCanonicalStructure } from '../validators/canonical-structure-validator';
import fs from 'fs/promises';
import path from 'path';

export interface CanonicalStructureVersion {
  version: string;
  date: string;
  changes: string;
  updatedBy: string;
  status: 'active' | 'deprecated' | 'draft';
}

export class CanonicalStructureService {
  private structureDocPath: string;

  constructor() {
    this.structureDocPath = path.join(process.cwd(), 'docs/canonical-structure/CANONICAL_DATA_STRUCTURE.md');
  }

  /**
   * Get current canonical structure version
   */
  async getCurrentVersion(): Promise<string> {
    try {
      const content = await fs.readFile(this.structureDocPath, 'utf-8');
      const versionMatch = content.match(/\*\*Version:\*\*\s+([\d.]+)/);
      return versionMatch ? versionMatch[1] : '1.0.0';
    } catch (error) {
      logger.error('Failed to read canonical structure version', { error });
      return '1.0.0';
    }
  }

  /**
   * Record a new version of the canonical structure
   */
  async recordVersion(
    version: string,
    changes: string,
    updatedBy: string
  ): Promise<void> {
    try {
      const db = getDatabase();
      await db.query(
        `INSERT INTO canonical_structure_versions (
          version, changes, updated_by, status, created_at
        ) VALUES ($1, $2, $3, 'active', NOW())`,
        [version, changes, updatedBy]
      );

      // Mark previous version as deprecated if not already
      await db.query(
        `UPDATE canonical_structure_versions
         SET status = 'deprecated', updated_at = NOW()
         WHERE version != $1 AND status = 'active'`,
        [version]
      );

      logger.info('Canonical structure version recorded', { version, updatedBy });
    } catch (error) {
      logger.error('Failed to record canonical structure version', { error });
      throw new AppError('Failed to record version', 500, 'INTERNAL_ERROR');
    }
  }

  /**
   * Get version history
   */
  async getVersionHistory(): Promise<CanonicalStructureVersion[]> {
    try {
      const db = getDatabase();
      const result = await db.query(
        `SELECT version, changes, updated_by, status, created_at
         FROM canonical_structure_versions
         ORDER BY created_at DESC`
      );

      return result.rows.map(row => ({
        version: row.version,
        date: row.created_at.toISOString(),
        changes: row.changes,
        updatedBy: row.updated_by,
        status: row.status
      }));
    } catch (error) {
      logger.error('Failed to get version history', { error });
      return [];
    }
  }

  /**
   * Update canonical structure document
   */
  async updateStructureDocument(
    newContent: string,
    version: string,
    changes: string,
    updatedBy: string
  ): Promise<void> {
    try {
      // Backup current version
      const backupPath = `${this.structureDocPath}.backup.${Date.now()}`;
      try {
        const currentContent = await fs.readFile(this.structureDocPath, 'utf-8');
        await fs.writeFile(backupPath, currentContent);
        logger.info('Backed up canonical structure document', { backupPath });
      } catch (error) {
        logger.warn('Failed to create backup', { error });
      }

      // Update document
      await fs.writeFile(this.structureDocPath, newContent, 'utf-8');

      // Record version
      await this.recordVersion(version, changes, updatedBy);

      logger.info('Canonical structure document updated', { version, updatedBy });
    } catch (error) {
      logger.error('Failed to update canonical structure document', { error });
      throw new AppError('Failed to update structure document', 500, 'INTERNAL_ERROR');
    }
  }

  /**
   * Validate data against canonical structure
   * Uses JSON Schema validation for comprehensive checking
   */
  async validateAgainstCanonical(data: any): Promise<{ valid: boolean; errors: string[] }> {
    try {
      // Use JSON Schema validator
      const result = validateCanonicalStructure(data);
      return result;
    } catch (error) {
      logger.error('Error validating against canonical structure', { error });
      return {
        valid: false,
        errors: ['Validation error: ' + (error as Error).message]
      };
    }
  }
}
