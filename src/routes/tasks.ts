import { Router, Request, Response, NextFunction } from 'express';
import { authenticate, requireRole } from '../middleware/auth';
import { TaskService } from '../services/task-service';

export const tasksRouter = Router();
const taskService = new TaskService();

tasksRouter.use(authenticate);

// Get tasks for current user (advisor)
tasksRouter.get(
  '/',
  requireRole('wellness_advisor'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const filters = {
        status: req.query.status as string,
        sortBy: req.query.sortBy as string || 'due_date'
      };

      const tasks = await taskService.getTasksForAdvisor(req.user!.id, filters);
      res.json({ tasks });
    } catch (error) {
      next(error);
    }
  }
);

// Get tasks for a SOAP note
tasksRouter.get(
  '/note/:noteId',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tasks = await taskService.getTasksForNote(req.params.noteId);
      res.json({ tasks });
    } catch (error) {
      next(error);
    }
  }
);

// Update task status
tasksRouter.put(
  '/:id',
  requireRole('wellness_advisor'),
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const updates = {
        status: req.body.status,
        notes: req.body.notes
      };

      const task = await taskService.updateTaskStatus(
        req.params.id,
        updates,
        req.user!.id
      );
      res.json(task);
    } catch (error) {
      next(error);
    }
  }
);
