import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database/connection';
import { logger } from '../utils/logger';
import { AppError } from '../middleware/error-handler';
import path from 'path';
import fs from 'fs/promises';
import { promisify } from 'util';
import { exec } from 'child_process';

const execAsync = promisify(exec);

export interface UploadedFile {
  id: string;
  filename: string;
  originalFilename: string;
  mimeType: string;
  size: number;
  path: string;
  uploadedBy: string;
  uploadedAt: Date;
  category?: 'form' | 'lab_result' | 'imaging' | 'other';
  description?: string;
}

export class FileUploadService {
  private uploadDir: string;
  private maxFileSize: number;
  private allowedMimeTypes: string[];

  constructor() {
    this.uploadDir = process.env.UPLOAD_DIR || './uploads';
    this.maxFileSize = parseInt(process.env.MAX_FILE_SIZE || '10485760', 10); // 10MB default
    this.allowedMimeTypes = [
      'application/pdf',
      'image/jpeg',
      'image/png',
      'image/gif'
    ];
  }

  /**
   * Initialize upload directory
   */
  async initialize(): Promise<void> {
    try {
      await fs.mkdir(this.uploadDir, { recursive: true });
      await fs.mkdir(path.join(this.uploadDir, 'pdfs'), { recursive: true });
      await fs.mkdir(path.join(this.uploadDir, 'images'), { recursive: true });
      logger.info('Upload directories initialized', { uploadDir: this.uploadDir });
    } catch (error) {
      logger.error('Failed to initialize upload directories', { error });
      throw new AppError('Failed to initialize file storage', 500, 'INTERNAL_ERROR');
    }
  }

  /**
   * Validate uploaded file
   */
  validateFile(file: Express.Multer.File): void {
    if (!file) {
      throw new AppError('No file provided', 400, 'VALIDATION_ERROR');
    }

    if (file.size > this.maxFileSize) {
      throw new AppError(
        `File size exceeds maximum allowed size of ${this.maxFileSize / 1024 / 1024}MB`,
        400,
        'VALIDATION_ERROR'
      );
    }

    if (!this.allowedMimeTypes.includes(file.mimetype)) {
      throw new AppError(
        `File type ${file.mimetype} not allowed. Allowed types: ${this.allowedMimeTypes.join(', ')}`,
        400,
        'VALIDATION_ERROR'
      );
    }
  }

  /**
   * Save uploaded file to disk
   */
  async saveFile(
    file: Express.Multer.File,
    userId: string,
    category?: string
  ): Promise<UploadedFile> {
    this.validateFile(file);

    const fileId = uuidv4();
    const fileExt = path.extname(file.originalname);
    const filename = `${fileId}${fileExt}`;
    
    // Determine subdirectory based on file type
    const subDir = file.mimetype === 'application/pdf' ? 'pdfs' : 'images';
    const filePath = path.join(this.uploadDir, subDir, filename);

    try {
      // Save file
      await fs.writeFile(filePath, file.buffer);

      // Record in database
      const db = getDatabase();
      await db.query(
        `INSERT INTO file_attachments (
          id, filename, original_filename, mime_type, size, file_path,
          uploaded_by, category, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())`,
        [
          fileId,
          filename,
          file.originalname,
          file.mimetype,
          file.size,
          filePath,
          userId,
          category || 'other'
        ]
      );

      logger.info('File uploaded successfully', {
        fileId,
        filename: file.originalname,
        userId,
        size: file.size
      });

      return {
        id: fileId,
        filename,
        originalFilename: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        path: filePath,
        uploadedBy: userId,
        uploadedAt: new Date(),
        category: category as any
      };
    } catch (error) {
      // Clean up file if database insert fails
      try {
        await fs.unlink(filePath);
      } catch (unlinkError) {
        logger.error('Failed to clean up file after error', { filePath, error: unlinkError });
      }

      logger.error('Failed to save file', { error, fileId });
      throw new AppError('Failed to save file', 500, 'INTERNAL_ERROR');
    }
  }

  /**
   * Get file by ID
   */
  async getFile(fileId: string): Promise<UploadedFile | null> {
    const db = getDatabase();
    const result = await db.query(
      `SELECT id, filename, original_filename, mime_type, size, file_path,
              uploaded_by, category, description, created_at
       FROM file_attachments
       WHERE id = $1 AND deleted_at IS NULL`,
      [fileId]
    );

    if (result.rows.length === 0) {
      return null;
    }

    const row = result.rows[0];
    return {
      id: row.id,
      filename: row.filename,
      originalFilename: row.original_filename,
      mimeType: row.mime_type,
      size: row.size,
      path: row.file_path,
      uploadedBy: row.uploaded_by,
      uploadedAt: row.created_at,
      category: row.category,
      description: row.description
    };
  }

  /**
   * Delete file (soft delete)
   */
  async deleteFile(fileId: string, userId: string): Promise<void> {
    const db = getDatabase();
    
    // Verify file exists and user has permission
    const file = await this.getFile(fileId);
    if (!file) {
      throw new AppError('File not found', 404, 'NOT_FOUND');
    }

    if (file.uploadedBy !== userId) {
      throw new AppError('Permission denied', 403, 'FORBIDDEN');
    }

    // Soft delete
    await db.query(
      `UPDATE file_attachments
       SET deleted_at = NOW()
       WHERE id = $1`,
      [fileId]
    );

    logger.info('File deleted', { fileId, userId });
  }

  /**
   * Get file stream for download
   */
  async getFileStream(fileId: string): Promise<{ stream: NodeJS.ReadableStream; file: UploadedFile }> {
    const file = await this.getFile(fileId);
    if (!file) {
      throw new AppError('File not found', 404, 'NOT_FOUND');
    }

    const stream = fs.createReadStream(file.path);
    return { stream, file };
  }
}
