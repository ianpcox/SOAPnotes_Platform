import { Router, Request, Response, NextFunction } from 'express';
import { authenticate } from '../middleware/auth';
import { SoapNoteService } from '../services/soap-note-service';

export const patientsRouter = Router();
const soapNoteService = new SoapNoteService();

patientsRouter.use(authenticate);

// Get patient's SOAP notes
patientsRouter.get(
  '/:patientId/soap-notes',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filters = {
        status: req.query.status as string,
        limit: req.query.limit ? parseInt(req.query.limit as string) : 20,
        offset: req.query.offset ? parseInt(req.query.offset as string) : 0
      };

      const notes = await soapNoteService.getPatientSoapNotes(
        req.params.patientId,
        req.user!.id,
        req.user!.role,
        filters
      );

      res.json({
        notes,
        pagination: {
          total: notes.length,
          limit: filters.limit,
          offset: filters.offset,
          hasMore: notes.length === filters.limit
        }
      });
    } catch (error) {
      next(error);
    }
  }
);
