import { Pool } from 'pg';
import { UserFactory } from '../factories/user-factory';
import { SoapNoteFactory } from '../factories/soap-note-factory';

export class DatabaseSeeder {
  private static pool: Pool;
  private static testUsers: any = {};

  static async initialize() {
    this.pool = new Pool({
      host: process.env.TEST_DB_HOST || 'localhost',
      port: parseInt(process.env.TEST_DB_PORT || '5432'),
      database: process.env.TEST_DB_NAME || 'lifepact_test',
      user: process.env.TEST_DB_USER || 'test_user',
      password: process.env.TEST_DB_PASSWORD || 'test_password'
    });
  }

  static async seedUsers() {
    await this.initialize();

    // Create test provider
    const provider = UserFactory.createProvider();
    const providerResult = await this.pool.query(
      'INSERT INTO users (id, email, role, first_name, last_name) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [provider.id, provider.email, provider.role, provider.firstName, provider.lastName]
    );
    this.testUsers.provider = providerResult.rows[0];

    // Create test advisor
    const advisor = UserFactory.createWellnessAdvisor();
    const advisorResult = await this.pool.query(
      'INSERT INTO users (id, email, role, first_name, last_name) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [advisor.id, advisor.email, advisor.role, advisor.firstName, advisor.lastName]
    );
    this.testUsers.advisor = advisorResult.rows[0];

    // Create test patient
    const patient = UserFactory.createPatient();
    const patientResult = await this.pool.query(
      'INSERT INTO users (id, email, role, first_name, last_name) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [patient.id, patient.email, patient.role, patient.firstName, patient.lastName]
    );
    this.testUsers.patient = patientResult.rows[0];

    // Create patient record
    await this.pool.query(
      'INSERT INTO patients (id, user_id) VALUES ($1, $2)',
      [patient.id, patient.id]
    );
  }

  static async seedSoapNotes() {
    await this.initialize();
    // Seed test SOAP notes if needed
  }

  static async getTestUsers() {
    return this.testUsers;
  }

  static async query(text: string, params?: any[]) {
    await this.initialize();
    return await this.pool.query(text, params);
  }

  static async cleanup() {
    if (this.pool) {
      // Clean up test data
      await this.pool.query('DELETE FROM soap_notes WHERE patient_id IN (SELECT id FROM users WHERE email LIKE %@lifepact.com% OR email LIKE %@example.com%)');
      await this.pool.query('DELETE FROM patients WHERE user_id IN (SELECT id FROM users WHERE email LIKE %@example.com%)');
      await this.pool.query('DELETE FROM users WHERE email LIKE %@lifepact.com% OR email LIKE %@example.com%');
      await this.pool.end();
    }
  }
}
