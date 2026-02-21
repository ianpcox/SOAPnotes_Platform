// User and Authentication Types
export type UserRole = 'medical_provider' | 'wellness_advisor' | 'patient' | 'admin';

export interface User {
  id: string;
  email: string;
  role: UserRole;
  firstName: string;
  lastName: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface JWTPayload {
  sub: string; // user ID
  email: string;
  role: UserRole;
  permissions: string[];
  exp: number;
  iat: number;
}

// SOAP Note Types
export interface LabResult {
  testName: string;
  value?: number;
  unit?: string;
  referenceRange?: string;
  date: string;
  status?: 'below_optimal' | 'optimal' | 'above_optimal';
}

export interface Medication {
  name: string;
  dosage?: string;
  frequency: string;
  route: string;
  form?: string;
  prescriptionId?: string;
}

export interface Task {
  task: string;
  assignedTo: string;
  dueDate: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status?: 'pending' | 'in_progress' | 'completed' | 'cancelled';
}

export interface SOAPData {
  subjective: {
    chiefComplaint?: string;
    historyOfPresentIllness?: string;
    patientReportedSymptoms?: string[];
    patientConcerns?: string;
    wellnessAdvisorNotes?: string | null;
  };
  objective: {
    vitalSigns?: {
      bloodPressure?: string;
      heartRate?: number;
      temperature?: number;
      weight?: number;
      height?: number;
    };
    physicalExamination?: string;
    labResults: LabResult[];
    diagnosticTests?: string[];
  };
  assessment: {
    diagnosis?: string[];
    clinicalImpression?: string;
    differentialDiagnosis?: string[];
    riskFactors?: string[];
    generalStatus?: string; // For filtered views
  };
  plan: {
    treatmentPlan: {
      medications: Medication[];
      peptideProtocols?: string[];
      lifestyleModifications?: string[];
      supplements?: string[];
    };
    followUp: {
      nextAppointment?: string | null;
      labsRequired?: string[];
      wellnessAdvisorTasks: Task[];
    };
    patientEducation?: string;
    referrals?: string[];
  };
}

export interface SharingInfo {
  userId: string;
  role: UserRole;
  name: string;
  sharedAt: Date;
  permissions: string[];
  viewedAt?: Date | null;
}

export interface SOAPNote {
  id: string;
  patientId: string;
  createdBy: {
    userId: string;
    role: UserRole;
    name: string;
  };
  createdAt: Date;
  updatedAt: Date;
  version: number;
  parentNoteId?: string | null;
  status: 'draft' | 'final' | 'archived';
  soap: SOAPData;
  sharing: {
    sharedWith: SharingInfo[];
    visibility: 'private' | 'team' | 'patient';
  };
  tags: string[];
  attachments?: Array<{
    id: string;
    type: string;
    url: string;
    uploadedAt: Date;
  }>;
  metadata?: {
    encounterType?: string;
    encounterDate?: string;
    duration?: number;
    location?: string;
  };
  deletedAt?: Date | null;
}

// API Request/Response Types
export interface CreateSoapNoteRequest {
  patientId: string;
  soap: SOAPData;
  tags?: string[];
  shareWith?: string[];
  status?: 'draft' | 'final';
}

export interface UpdateSoapNoteRequest {
  soap?: Partial<SOAPData>;
  tags?: string[];
  status?: 'draft' | 'final' | 'archived';
}

export interface ShareSoapNoteRequest {
  userId: string;
  permissions: string[];
  notify?: boolean;
}

export interface AddWellnessNotesRequest {
  notes: string;
  taskUpdates?: Array<{
    taskId: string;
    status: string;
    notes?: string;
  }>;
}

export interface SearchSoapNotesRequest {
  q?: string;
  patientId?: string;
  tags?: string;
  dateFrom?: string;
  dateTo?: string;
  createdBy?: string;
  limit?: number;
  offset?: number;
}

// Task Types
export interface TaskRecord {
  id: string;
  soapNoteId: string;
  taskDescription: string;
  assignedTo: string;
  assignedBy: string;
  status: 'pending' | 'in_progress' | 'completed' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  dueDate: Date;
  completedAt?: Date | null;
  notes?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

// Error Types
export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, any>;
  requestId?: string;
  timestamp: string;
}

// Pagination Types
export interface PaginationParams {
  limit?: number;
  offset?: number;
  sort?: string;
  order?: 'asc' | 'desc';
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    total: number;
    limit: number;
    offset: number;
    hasMore: boolean;
  };
}
