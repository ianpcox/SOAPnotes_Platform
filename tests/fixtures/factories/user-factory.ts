import { User, UserRole } from '../../../src/types';

export class UserFactory {
  static createProvider(overrides: Partial<User> = {}): User {
    return {
      id: this.generateId('provider'),
      email: 'provider@lifepact.com',
      role: 'medical_provider' as UserRole,
      firstName: 'Test',
      lastName: 'Provider',
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides
    };
  }

  static createWellnessAdvisor(overrides: Partial<User> = {}): User {
    return {
      id: this.generateId('advisor'),
      email: 'advisor@lifepact.com',
      role: 'wellness_advisor' as UserRole,
      firstName: 'Test',
      lastName: 'Advisor',
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides
    };
  }

  static createPatient(overrides: Partial<User> = {}): User {
    return {
      id: this.generateId('patient'),
      email: 'patient@example.com',
      role: 'patient' as UserRole,
      firstName: 'Test',
      lastName: 'Patient',
      active: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      ...overrides
    };
  }

  private static generateId(prefix: string): string {
    return `${prefix}-${Math.random().toString(36).substr(2, 9)}`;
  }
}
