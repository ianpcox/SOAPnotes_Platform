import { SOAPNote, Product, Task } from '../../../src/types';

export class SoapNoteFactory {
  /**
   * Creates a minimal valid SOAP note
   */
  static createMinimal(overrides: Partial<SOAPNote> = {}): SOAPNote {
    return {
      id: this.generateId(),
      patientId: 'patient-123',
      createdBy: {
        userId: 'provider-123',
        role: 'medical_provider',
        name: 'Dr. Test Provider'
      },
      createdAt: new Date(),
      updatedAt: new Date(),
      version: 1,
      status: 'draft',
      soap: {
        subjective: {
          chiefComplaint: 'Low energy and decreased libido',
          historyOfPresentIllness: 'Patient reports 6 months of progressive fatigue...',
          patientReportedSymptoms: ['fatigue', 'low libido'],
          patientConcerns: 'Concerned about hormone levels',
          wellnessAdvisorNotes: null
        },
        objective: {
          vitalSigns: {
            bloodPressure: '120/80',
            heartRate: 72,
            temperature: 98.6,
            weight: 180,
            height: 70
          },
          physicalExamination: 'General appearance: Well-appearing male...',
          labResults: [],
          diagnosticTests: []
        },
        assessment: {
          diagnosis: ['Hypogonadism'],
          clinicalImpression: 'Low testosterone consistent with symptoms',
          differentialDiagnosis: [],
          riskFactors: ['Age-related decline']
        },
        plan: {
          treatmentPlan: {
            medications: [],
            peptideProtocols: [],
            lifestyleModifications: [],
            supplements: []
          },
          followUp: {
            nextAppointment: null,
            labsRequired: [],
            wellnessAdvisorTasks: []
          },
          patientEducation: '',
          referrals: []
        }
      },
      sharing: {
        sharedWith: [],
        visibility: 'private'
      },
      tags: [],
      attachments: [],
      metadata: {
        encounterType: 'initial',
        encounterDate: new Date().toISOString().split('T')[0],
        duration: 30,
        location: 'telehealth'
      },
      ...overrides
    };
  }

  /**
   * Creates a SOAP note with medication in treatment plan
   */
  static createWithMedication(medication: Partial<Product> = {}): SOAPNote {
    const note = this.createMinimal();
    note.soap.plan.treatmentPlan.medications = [{
      name: 'Testosterone Cypionate',
      dosage: '100mg',
      frequency: 'weekly',
      route: 'IM injection',
      ...medication
    }];
    return note;
  }

  /**
   * Creates a SOAP note with assigned task
   */
  static createWithTask(task: Partial<Task> = {}): SOAPNote {
    const note = this.createMinimal();
    note.soap.plan.followUp.wellnessAdvisorTasks = [{
      task: 'Provide injection training',
      assignedTo: 'advisor-456',
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      priority: 'high',
      ...task
    }];
    return note;
  }

  /**
   * Creates a finalized SOAP note
   */
  static createFinalized(overrides: Partial<SOAPNote> = {}): SOAPNote {
    return this.createMinimal({
      status: 'final',
      ...overrides
    });
  }

  /**
   * Creates a shared SOAP note
   */
  static createShared(sharedWithUserId: string, permissions: string[] = ['read']): SOAPNote {
    const note = this.createMinimal();
    note.sharing.sharedWith = [{
      userId: sharedWithUserId,
      role: 'wellness_advisor',
      name: 'Test Advisor',
      sharedAt: new Date(),
      permissions,
      viewedAt: null
    }];
    note.sharing.visibility = 'team';
    return note;
  }

  /**
   * Creates a SOAP note with lab results
   */
  static createWithLabResults(): SOAPNote {
    const note = this.createMinimal();
    note.soap.objective.labResults = [
      {
        testName: 'Total Testosterone',
        value: 350,
        unit: 'ng/dL',
        referenceRange: '300-1000',
        date: new Date().toISOString().split('T')[0],
        status: 'below_optimal'
      }
    ];
    return note;
  }

  private static generateId(): string {
    return `note-${Math.random().toString(36).substr(2, 9)}`;
  }
}
