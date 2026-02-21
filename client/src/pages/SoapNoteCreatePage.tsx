import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { apiClient } from '../services/api-client';
import { CreateSoapNoteRequest } from '../types';

interface FormData {
  patientId: string;
  chiefComplaint: string;
  historyOfPresentIllness: string;
  diagnosis: string;
  treatmentPlan: string;
}

export function SoapNoteCreatePage() {
  const navigate = useNavigate();
  const { register, handleSubmit, formState: { errors } } = useForm<FormData>();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const onSubmit = async (data: FormData) => {
    setLoading(true);
    setError('');

    try {
      const request: CreateSoapNoteRequest = {
        patientId: data.patientId,
        soap: {
          subjective: {
            chiefComplaint: data.chiefComplaint,
            historyOfPresentIllness: data.historyOfPresentIllness,
            patientReportedSymptoms: [],
            patientConcerns: '',
            wellnessAdvisorNotes: null
          },
          objective: {
            vitalSigns: {},
            physicalExamination: '',
            labResults: [],
            diagnosticTests: []
          },
          assessment: {
            diagnosis: [data.diagnosis],
            clinicalImpression: '',
            differentialDiagnosis: [],
            riskFactors: []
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
        status: 'draft'
      };

      const response = await apiClient.post('/soap-notes', request);
      navigate(`/soap-notes/${response.data.id}`);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to create note');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Create SOAP Note</h1>

      {error && (
        <div className="bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="bg-white shadow rounded-lg p-6">
        <div className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700">
              Patient ID
            </label>
            <input
              {...register('patientId', { required: 'Patient ID is required' })}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
            {errors.patientId && (
              <p className="mt-1 text-sm text-red-600">{errors.patientId.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Chief Complaint
            </label>
            <textarea
              {...register('chiefComplaint', { required: 'Chief complaint is required' })}
              rows={3}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
            {errors.chiefComplaint && (
              <p className="mt-1 text-sm text-red-600">{errors.chiefComplaint.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              History of Present Illness
            </label>
            <textarea
              {...register('historyOfPresentIllness')}
              rows={5}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Diagnosis
            </label>
            <input
              {...register('diagnosis', { required: 'Diagnosis is required' })}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
            {errors.diagnosis && (
              <p className="mt-1 text-sm text-red-600">{errors.diagnosis.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">
              Treatment Plan
            </label>
            <textarea
              {...register('treatmentPlan')}
              rows={5}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={() => navigate('/dashboard')}
              className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Note'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
