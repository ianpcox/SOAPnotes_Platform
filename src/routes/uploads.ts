import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { authenticate, requireRole } from '../middleware/auth';
import { FileUploadService } from '../services/file-upload-service';
import { PDFFormParser } from '../services/pdf-form-parser';
import { SoapNoteService } from '../services/soap-note-service';
import { AppError } from '../middleware/error-handler';
import { logger } from '../utils/logger';

export const uploadsRouter = Router();
const uploadService = new FileUploadService();
const pdfParser = new PDFFormParser();
const soapNoteService = new SoapNoteService();

// Initialize upload service
uploadService.initialize().catch(err => {
  logger.error('Failed to initialize upload service', { error: err });
});

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10) // 10MB
  }
});

uploadsRouter.use(authenticate);

// Upload file
uploadsRouter.post(
  '/',
  requireRole('medical_provider', 'wellness_advisor'),
  upload.single('file'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.file) {
        throw new AppError('No file provided', 400, 'VALIDATION_ERROR');
      }

      const category = req.body.category || 'other';
      const description = req.body.description;

      const uploadedFile = await uploadService.saveFile(
        req.file,
        req.user!.id,
        category
      );

      // If PDF form, attempt to parse and extract data
      let extractedData = null;
      if (req.file.mimetype === 'application/pdf' && category === 'form') {
        try {
          // Save temporary file for parsing
          const fs = require('fs').promises;
          const tempPath = `./temp/${uploadedFile.id}.pdf`;
          await fs.mkdir('./temp', { recursive: true });
          await fs.writeFile(tempPath, req.file.buffer);

          // Parse PDF
          const fields = await pdfParser.parsePDF(tempPath);
          const templateId = await pdfParser.detectTemplate(tempPath) || 'soap-standard-v1';
          const mappedData = await pdfParser.mapToCanonical(fields, templateId);

          extractedData = {
            templateId,
            fields,
            mappedData
          };

          // Update file record with extracted data
          const db = require('../database/connection').getDatabase();
          await db.query(
            `UPDATE file_attachments
             SET extracted_data = $1, form_template_id = $2
             WHERE id = $3`,
            [JSON.stringify(extractedData), templateId, uploadedFile.id]
          );

          // Clean up temp file
          await fs.unlink(tempPath).catch(() => {});

          logger.info('PDF form parsed successfully', {
            fileId: uploadedFile.id,
            templateId,
            fieldsCount: fields.length
          });
        } catch (parseError) {
          logger.warn('Failed to parse PDF form', {
            fileId: uploadedFile.id,
            error: parseError
          });
          // Don't fail the upload if parsing fails
        }
      }

      res.status(201).json({
        file: {
          id: uploadedFile.id,
          filename: uploadedFile.originalFilename,
          mimeType: uploadedFile.mimeType,
          size: uploadedFile.size,
          category: uploadedFile.category,
          uploadedAt: uploadedFile.uploadedAt,
          extractedData
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// Create SOAP note from uploaded PDF form
uploadsRouter.post(
  '/:fileId/create-note',
  requireRole('medical_provider'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const file = await uploadService.getFile(req.params.fileId);
      if (!file) {
        throw new AppError('File not found', 404, 'NOT_FOUND');
      }

      if (file.mimeType !== 'application/pdf' || file.category !== 'form') {
        throw new AppError('File is not a PDF form', 400, 'VALIDATION_ERROR');
      }

      // Get extracted data
      const db = require('../database/connection').getDatabase();
      const fileResult = await db.query(
        `SELECT extracted_data, form_template_id
         FROM file_attachments
         WHERE id = $1`,
        [req.params.fileId]
      );

      if (!fileResult.rows[0]?.extracted_data) {
        throw new AppError('No extracted data found. Please parse the PDF first.', 400, 'VALIDATION_ERROR');
      }

      const extractedData = fileResult.rows[0].extracted_data;
      const mappedData = extractedData.mappedData;

      // Merge with request body (allows override of extracted values)
      const createRequest = {
        patientId: req.body.patientId || mappedData.patientId,
        soap: {
          ...mappedData.soap,
          ...(req.body.soap || {})
        },
        tags: req.body.tags || [],
        status: req.body.status || 'draft'
      };

      // Create SOAP note
      const note = await soapNoteService.create(createRequest, req.user!.id);

      // Link file to note
      await db.query(
        `INSERT INTO soap_note_attachments (soap_note_id, file_attachment_id)
         VALUES ($1, $2)
         ON CONFLICT DO NOTHING`,
        [note.id, file.id]
      );

      res.status(201).json({
        note,
        sourceFile: {
          id: file.id,
          filename: file.originalFilename
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// Get file
uploadsRouter.get(
  '/:fileId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const file = await uploadService.getFile(req.params.fileId);
      if (!file) {
        throw new AppError('File not found', 404, 'NOT_FOUND');
      }

      res.json({ file });
    } catch (error) {
      next(error);
    }
  }
);

// Download file
uploadsRouter.get(
  '/:fileId/download',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const { stream, file } = await uploadService.getFileStream(req.params.fileId);

      res.setHeader('Content-Type', file.mimeType);
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="${file.originalFilename}"`
      );
      res.setHeader('Content-Length', file.size);

      stream.pipe(res);
    } catch (error) {
      next(error);
    }
  }
);

// Delete file
uploadsRouter.delete(
  '/:fileId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      await uploadService.deleteFile(req.params.fileId, req.user!.id);
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
);
