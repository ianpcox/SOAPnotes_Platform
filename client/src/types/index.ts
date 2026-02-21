export interface SOAPNote {
  id: string;
  patientId: string;
  createdBy: {
    userId: string;
    role: string;
    name: string;
  };
  createdAt: string;
  updatedAt: string;
  version: number;
  status: 'draft' | 'final' | 'archived';
  soap: {
    subjective: {
      chiefComplaint?: string;
      historyOfPresentIllness?: string;
      patientReportedSymptoms?: string[];
      patientConcerns?: string;
      wellnessAdvisorNotes?: string | null;
    };
    objective: {
      vitalSigns?: any;
      physicalExamination?: string;
      labResults: Array<{
        testName: string;
        value?: number;
        unit?: string;
        date: string;
        status?: string;
      }>;
      diagnosticTests?: string[];
    };
    assessment: {
      diagnosis?: string[];
      clinicalImpression?: string;
      differentialDiagnosis?: string[];
      riskFactors?: string[];
    };
    plan: {
      treatmentPlan: {
        medications: Array<{
          name: string;
          dosage?: string;
          frequency: string;
          route: string;
        }>;
        peptideProtocols?: string[];
        lifestyleModifications?: string[];
        supplements?: string[];
      };
      followUp: {
        nextAppointment?: string | null;
        labsRequired?: string[];
        wellnessAdvisorTasks: Array<{
          task: string;
          assignedTo: string;
          dueDate: string;
          priority: string;
          status?: string;
        }>;
      };
      patientEducation?: string;
      referrals?: string[];
    };
  };
  sharing: {
    sharedWith: Array<{
      userId: string;
      role: string;
      name: string;
      sharedAt: string;
      permissions: string[];
      viewedAt?: string | null;
    }>;
    visibility: string;
  };
  tags: string[];
  attachments?: any[];
  metadata?: any;
}

export interface CreateSoapNoteRequest {
  patientId: string;
  soap: SOAPNote['soap'];
  tags?: string[];
  shareWith?: string[];
  status?: 'draft' | 'final';
}
