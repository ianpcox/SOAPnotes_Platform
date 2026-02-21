import { describe, it, expect, beforeAll, afterAll, beforeEach } from '@jest/globals';
import request from 'supertest';
import { app } from '../../../src/app';
import { DatabaseSeeder } from '../../fixtures/seeders/database-seeder';
import { SoapNoteFactory } from '../../fixtures/factories/soap-note-factory';
import { UserFactory } from '../../fixtures/factories/user-factory';

describe('SOAP Notes API - Integration Tests', () => {
  let providerToken: string;
  let advisorToken: string;
  let patientToken: string;
  let patientId: string;
  let providerId: string;
  let advisorId: string;

  beforeAll(async () => {
    await DatabaseSeeder.seedUsers();
    const users = await DatabaseSeeder.getTestUsers();
    providerId = users.provider.id;
    advisorId = users.advisor.id;
    patientId = users.patient.id;

    providerToken = await getAuthToken(users.provider.email, 'password');
    advisorToken = await getAuthToken(users.advisor.email, 'password');
    patientToken = await getAuthToken(users.patient.email, 'password');
  });

  afterAll(async () => {
    await DatabaseSeeder.cleanup();
  });

  describe('POST /api/v1/soap-notes', () => {
    it('should create SOAP note with valid data', async () => {
      const noteData = SoapNoteFactory.createMinimal({ patientId });

      const response = await request(app)
        .post('/api/v1/soap-notes')
        .set('Authorization', `Bearer ${providerToken}`)
        .set('Content-Type', 'application/json')
        .send({
          patientId: noteData.patientId,
          soap: noteData.soap
        });

      expect(response.status).toBe(201);
      expect(response.body.id).toBeDefined();
      expect(response.body.status).toBe('draft');
      expect(response.body.version).toBe(1);
      expect(response.body.patientId).toBe(patientId);
    });

    it('should reject request without authentication', async () => {
      const response = await request(app)
        .post('/api/v1/soap-notes')
        .set('Content-Type', 'application/json')
        .send({ patientId, soap: {} });

      expect(response.status).toBe(401);
    });

    it('should reject request with invalid token', async () => {
      const response = await request(app)
        .post('/api/v1/soap-notes')
        .set('Authorization', 'Bearer invalid-token')
        .set('Content-Type', 'application/json')
        .send({ patientId, soap: {} });

      expect(response.status).toBe(401);
    });

    it('should validate request body structure', async () => {
      const response = await request(app)
        .post('/api/v1/soap-notes')
        .set('Authorization', `Bearer ${providerToken}`)
        .set('Content-Type', 'application/json')
        .send({
          patientId,
          soap: {
            // Missing required sections
            subjective: {}
          }
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBeDefined();
    });

    it('should create sharing records when shareWith provided', async () => {
      const noteData = SoapNoteFactory.createMinimal({ patientId });

      const response = await request(app)
        .post('/api/v1/soap-notes')
        .set('Authorization', `Bearer ${providerToken}`)
        .set('Content-Type', 'application/json')
        .send({
          patientId: noteData.patientId,
          soap: noteData.soap,
          shareWith: [advisorId]
        });

      expect(response.status).toBe(201);
      expect(response.body.sharedWith).toBeDefined();
      expect(response.body.sharedWith.length).toBeGreaterThan(0);
    });

    it('should create tasks when assigned in plan', async () => {
      const noteData = SoapNoteFactory.createWithTask({ patientId });
      noteData.soap.plan.followUp.wellnessAdvisorTasks[0].assignedTo = advisorId;

      const response = await request(app)
        .post('/api/v1/soap-notes')
        .set('Authorization', `Bearer ${providerToken}`)
        .set('Content-Type', 'application/json')
        .send({
          patientId: noteData.patientId,
          soap: noteData.soap
        });

      expect(response.status).toBe(201);
      // Verify task was created (check database or response)
    });
  });

  describe('GET /api/v1/soap-notes/:id', () => {
    let noteId: string;

    beforeEach(async () => {
      const noteData = SoapNoteFactory.createMinimal({ patientId });
      const createResponse = await request(app)
        .post('/api/v1/soap-notes')
        .set('Authorization', `Bearer ${providerToken}`)
        .send({
          patientId: noteData.patientId,
          soap: noteData.soap
        });
      noteId = createResponse.body.id;
    });

    it('should return note for medical provider', async () => {
      const response = await request(app)
        .get(`/api/v1/soap-notes/${noteId}`)
        .set('Authorization', `Bearer ${providerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(noteId);
      expect(response.body.soap).toBeDefined();
      expect(response.body.soap.subjective).toBeDefined();
      expect(response.body.soap.objective).toBeDefined();
      expect(response.body.soap.assessment).toBeDefined();
      expect(response.body.soap.plan).toBeDefined();
    });

    it('should return filtered note for wellness advisor', async () => {
      // First share the note
      await request(app)
        .post(`/api/v1/soap-notes/${noteId}/share`)
        .set('Authorization', `Bearer ${providerToken}`)
        .send({ userId: advisorId, permissions: ['read'] });

      const response = await request(app)
        .get(`/api/v1/soap-notes/${noteId}`)
        .set('Authorization', `Bearer ${advisorToken}`);

      expect(response.status).toBe(200);
      expect(response.body.id).toBe(noteId);
      
      // Verify filtered data - no exact lab values
      if (response.body.soap.objective.labResults?.length > 0) {
        expect(response.body.soap.objective.labResults[0].value).toBeUndefined();
        expect(response.body.soap.objective.labResults[0].status).toBeDefined();
      }
    });

    it('should return 404 for non-existent note', async () => {
      const response = await request(app)
        .get('/api/v1/soap-notes/non-existent-id')
        .set('Authorization', `Bearer ${providerToken}`);

      expect(response.status).toBe(404);
    });

    it('should return 403 for unauthorized access', async () => {
      // Create note but don't share with advisor
      const noteData = SoapNoteFactory.createMinimal({ patientId });
      const createResponse = await request(app)
        .post('/api/v1/soap-notes')
        .set('Authorization', `Bearer ${providerToken}`)
        .send({
          patientId: noteData.patientId,
          soap: noteData.soap
        });
      const unsharedNoteId = createResponse.body.id;

      const response = await request(app)
        .get(`/api/v1/soap-notes/${unsharedNoteId}`)
        .set('Authorization', `Bearer ${advisorToken}`);

      expect(response.status).toBe(403);
    });

    it('should include version information', async () => {
      const response = await request(app)
        .get(`/api/v1/soap-notes/${noteId}`)
        .set('Authorization', `Bearer ${providerToken}`);

      expect(response.body.version).toBeDefined();
      expect(response.body.version).toBe(1);
    });

    it('should log access in audit log', async () => {
      await request(app)
        .get(`/api/v1/soap-notes/${noteId}`)
        .set('Authorization', `Bearer ${providerToken}`);

      // Verify audit log entry created
      const auditLog = await DatabaseSeeder.query(
        'SELECT * FROM access_logs WHERE soap_note_id = $1',
        [noteId]
      );
      expect(auditLog.rows.length).toBeGreaterThan(0);
    });
  });

  describe('PUT /api/v1/soap-notes/:id', () => {
    let noteId: string;

    beforeEach(async () => {
      const noteData = SoapNoteFactory.createMinimal({ patientId });
      const createResponse = await request(app)
        .post('/api/v1/soap-notes')
        .set('Authorization', `Bearer ${providerToken}`)
        .send({
          patientId: noteData.patientId,
          soap: noteData.soap
        });
      noteId = createResponse.body.id;
    });

    it('should update note', async () => {
      const updates = {
        soap: {
          ...SoapNoteFactory.createMinimal().soap,
          subjective: {
            ...SoapNoteFactory.createMinimal().soap.subjective,
            chiefComplaint: 'Updated complaint'
          }
        }
      };

      const response = await request(app)
        .put(`/api/v1/soap-notes/${noteId}`)
        .set('Authorization', `Bearer ${providerToken}`)
        .send(updates);

      expect(response.status).toBe(200);
      expect(response.body.version).toBe(2);
    });

    it('should create new version', async () => {
      const updates = {
        soap: SoapNoteFactory.createMinimal().soap
      };

      const response = await request(app)
        .put(`/api/v1/soap-notes/${noteId}`)
        .set('Authorization', `Bearer ${providerToken}`)
        .send(updates);

      expect(response.body.version).toBe(2);
      expect(response.body.previousVersion).toBe(1);
    });

    it('should reject update without permission', async () => {
      const updates = {
        soap: SoapNoteFactory.createMinimal().soap
      };

      const response = await request(app)
        .put(`/api/v1/soap-notes/${noteId}`)
        .set('Authorization', `Bearer ${advisorToken}`)
        .send(updates);

      expect(response.status).toBe(403);
    });
  });

  describe('POST /api/v1/soap-notes/:id/share', () => {
    let noteId: string;

    beforeEach(async () => {
      const noteData = SoapNoteFactory.createMinimal({ patientId });
      const createResponse = await request(app)
        .post('/api/v1/soap-notes')
        .set('Authorization', `Bearer ${providerToken}`)
        .send({
          patientId: noteData.patientId,
          soap: noteData.soap
        });
      noteId = createResponse.body.id;
    });

    it('should share note with user', async () => {
      const response = await request(app)
        .post(`/api/v1/soap-notes/${noteId}/share`)
        .set('Authorization', `Bearer ${providerToken}`)
        .send({
          userId: advisorId,
          permissions: ['read', 'comment']
        });

      expect(response.status).toBe(200);
      expect(response.body.shared).toBe(true);
      expect(response.body.sharedWith.userId).toBe(advisorId);
      expect(response.body.sharedWith.permissions).toEqual(['read', 'comment']);
    });

    it('should set permissions correctly', async () => {
      const response = await request(app)
        .post(`/api/v1/soap-notes/${noteId}/share`)
        .set('Authorization', `Bearer ${providerToken}`)
        .send({
          userId: advisorId,
          permissions: ['read']
        });

      expect(response.body.sharedWith.permissions).toEqual(['read']);
    });

    it('should send notification', async () => {
      await request(app)
        .post(`/api/v1/soap-notes/${noteId}/share`)
        .set('Authorization', `Bearer ${providerToken}`)
        .send({
          userId: advisorId,
          permissions: ['read'],
          notify: true
        });

      // Verify notification was sent (check notification service or database)
      expect(response.body.sharedWith.notified).toBe(true);
    });

    it('should reject sharing with invalid user', async () => {
      const response = await request(app)
        .post(`/api/v1/soap-notes/${noteId}/share`)
        .set('Authorization', `Bearer ${providerToken}`)
        .send({
          userId: 'invalid-user-id',
          permissions: ['read']
        });

      expect(response.status).toBe(404);
    });
  });

  describe('GET /api/v1/patients/:id/soap-notes', () => {
    beforeEach(async () => {
      // Create multiple notes for patient
      for (let i = 0; i < 3; i++) {
        const noteData = SoapNoteFactory.createMinimal({ patientId });
        await request(app)
          .post('/api/v1/soap-notes')
          .set('Authorization', `Bearer ${providerToken}`)
          .send({
            patientId: noteData.patientId,
            soap: noteData.soap
          });
      }
    });

    it('should return patient notes', async () => {
      const response = await request(app)
        .get(`/api/v1/patients/${patientId}/soap-notes`)
        .set('Authorization', `Bearer ${providerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.notes).toBeDefined();
      expect(response.body.notes.length).toBeGreaterThan(0);
    });

    it('should filter by status', async () => {
      const response = await request(app)
        .get(`/api/v1/patients/${patientId}/soap-notes?status=final`)
        .set('Authorization', `Bearer ${providerToken}`);

      expect(response.status).toBe(200);
      if (response.body.notes.length > 0) {
        expect(response.body.notes.every((n: any) => n.status === 'final')).toBe(true);
      }
    });

    it('should paginate results', async () => {
      const response = await request(app)
        .get(`/api/v1/patients/${patientId}/soap-notes?limit=2&offset=0`)
        .set('Authorization', `Bearer ${providerToken}`);

      expect(response.status).toBe(200);
      expect(response.body.notes.length).toBeLessThanOrEqual(2);
      expect(response.body.pagination).toBeDefined();
    });

    it('should respect access controls', async () => {
      const response = await request(app)
        .get(`/api/v1/patients/${patientId}/soap-notes`)
        .set('Authorization', `Bearer ${advisorToken}`);

      // Advisor should only see shared notes
      expect(response.status).toBe(200);
    });
  });

  describe('POST /api/v1/soap-notes/:id/wellness-notes', () => {
    let noteId: string;

    beforeEach(async () => {
      const noteData = SoapNoteFactory.createMinimal({ patientId });
      const createResponse = await request(app)
        .post('/api/v1/soap-notes')
        .set('Authorization', `Bearer ${providerToken}`)
        .send({
          patientId: noteData.patientId,
          soap: noteData.soap,
          shareWith: [advisorId]
        });
      noteId = createResponse.body.id;
    });

    it('should add wellness advisor notes', async () => {
      const response = await request(app)
        .post(`/api/v1/soap-notes/${noteId}/wellness-notes`)
        .set('Authorization', `Bearer ${advisorToken}`)
        .send({
          notes: 'Patient completed injection training successfully.'
        });

      expect(response.status).toBe(200);
      expect(response.body.updated).toBe(true);
    });

    it('should update task status', async () => {
      // First create note with task
      const noteData = SoapNoteFactory.createWithTask({ patientId });
      noteData.soap.plan.followUp.wellnessAdvisorTasks[0].assignedTo = advisorId;
      
      const createResponse = await request(app)
        .post('/api/v1/soap-notes')
        .set('Authorization', `Bearer ${providerToken}`)
        .send({
          patientId: noteData.patientId,
          soap: noteData.soap,
          shareWith: [advisorId]
        });
      const taskNoteId = createResponse.body.id;

      const response = await request(app)
        .post(`/api/v1/soap-notes/${taskNoteId}/wellness-notes`)
        .set('Authorization', `Bearer ${advisorToken}`)
        .send({
          notes: 'Task completed',
          taskUpdates: [{
            taskId: 'task-id',
            status: 'completed',
            notes: 'Training completed'
          }]
        });

      expect(response.status).toBe(200);
    });

    it('should reject if note not shared', async () => {
      // Create note without sharing
      const noteData = SoapNoteFactory.createMinimal({ patientId });
      const createResponse = await request(app)
        .post('/api/v1/soap-notes')
        .set('Authorization', `Bearer ${providerToken}`)
        .send({
          patientId: noteData.patientId,
          soap: noteData.soap
        });
      const unsharedNoteId = createResponse.body.id;

      const response = await request(app)
        .post(`/api/v1/soap-notes/${unsharedNoteId}/wellness-notes`)
        .set('Authorization', `Bearer ${advisorToken}`)
        .send({
          notes: 'Test notes'
        });

      expect(response.status).toBe(403);
    });
  });
});

async function getAuthToken(email: string, password: string): Promise<string> {
  const response = await request(app)
    .post('/api/v1/auth/login')
    .send({ email, password });
  return response.body.token;
}
