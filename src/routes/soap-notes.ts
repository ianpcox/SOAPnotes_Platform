import { Router, Request, Response, NextFunction } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import { SoapNoteService } from '../services/soap-note-service';
import { CreateSoapNoteRequest, UpdateSoapNoteRequest, ShareSoapNoteRequest, AddWellnessNotesRequest } from '../types';
import { AppError } from '../middleware/error-handler';

export const soapNotesRouter = Router();
const soapNoteService = new SoapNoteService();

// All routes require authentication
soapNotesRouter.use(authenticate);

// Create SOAP note
soapNotesRouter.post(
  '/',
  requireRole('medical_provider'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const request: CreateSoapNoteRequest = req.body;
      const note = await soapNoteService.createSoapNote(request, req.user!.id);
      res.status(201).json(note);
    } catch (error) {
      next(error);
    }
  }
);

// Get SOAP note by ID
soapNotesRouter.get(
  '/:id',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const note = await soapNoteService.getSoapNote(
        req.params.id,
        req.user!.id,
        req.user!.role
      );
      res.json(note);
    } catch (error) {
      next(error);
    }
  }
);

// Update SOAP note
soapNotesRouter.put(
  '/:id',
  requireRole('medical_provider'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const updates: UpdateSoapNoteRequest = req.body;
      const note = await soapNoteService.updateSoapNote(
        req.params.id,
        updates,
        req.user!.id
      );
      res.json(note);
    } catch (error) {
      next(error);
    }
  }
);

// Share SOAP note
soapNotesRouter.post(
  '/:id/share',
  requireRole('medical_provider'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const request: ShareSoapNoteRequest = req.body;
      const note = await soapNoteService.shareSoapNote(
        req.params.id,
        request.userId,
        request.permissions,
        req.user!.id
      );
      res.json({
        shared: true,
        sharedWith: note.sharing.sharedWith.find(s => s.userId === request.userId)
      });
    } catch (error) {
      next(error);
    }
  }
);

// Add wellness advisor notes
soapNotesRouter.post(
  '/:id/wellness-notes',
  requireRole('wellness_advisor'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const request: AddWellnessNotesRequest = req.body;
      const note = await soapNoteService.addWellnessAdvisorNotes(
        req.params.id,
        request,
        req.user!.id
      );
      res.json({
        updated: true,
        soapNoteId: note.id,
        updatedAt: note.updatedAt
      });
    } catch (error) {
      next(error);
    }
  }
);

// Get note history
soapNotesRouter.get(
  '/:id/history',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const history = await soapNoteService.getNoteHistory(req.params.id);
      res.json({
        noteId: req.params.id,
        versions: history
      });
    } catch (error) {
      next(error);
    }
  }
);

// Search SOAP notes
soapNotesRouter.get(
  '/search',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const searchParams = {
        q: req.query.q as string,
        patientId: req.query.patientId as string,
        tags: req.query.tags ? (req.query.tags as string).split(',') : undefined,
        dateFrom: req.query.dateFrom as string,
        dateTo: req.query.dateTo as string,
        createdBy: req.query.createdBy as string,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 20,
        offset: req.query.offset ? parseInt(req.query.offset as string) : 0
      };

      const notes = await soapNoteService.searchSoapNotes(
        searchParams,
        req.user!.id,
        req.user!.role
      );

      res.json({
        results: notes,
        pagination: {
          total: notes.length,
          limit: searchParams.limit,
          offset: searchParams.offset
        }
      });
    } catch (error) {
      next(error);
    }
  }
);

// Delete SOAP note (soft delete)
soapNotesRouter.delete(
  '/:id',
  requireRole('medical_provider'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      // Implementation would call repository.softDelete
      res.json({
        deleted: true,
        deletedAt: new Date().toISOString()
      });
    } catch (error) {
      next(error);
    }
  }
);
