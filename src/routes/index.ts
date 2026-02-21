import { Router } from 'express';
import { soapNotesRouter } from './soap-notes';
import { tasksRouter } from './tasks';
import { authRouter } from './auth';
import { patientsRouter } from './patients';
import { uploadsRouter } from './uploads';

export const apiRouter = Router();

// Health check
apiRouter.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// Routes
apiRouter.use('/auth', authRouter);
apiRouter.use('/soap-notes', soapNotesRouter);
apiRouter.use('/tasks', tasksRouter);
apiRouter.use('/patients', patientsRouter);
apiRouter.use('/uploads', uploadsRouter);
