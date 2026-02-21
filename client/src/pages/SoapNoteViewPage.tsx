import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiClient } from '../services/api-client';
import { useAuthStore } from '../stores/auth-store';
import { SOAPNote } from '../types';

export function SoapNoteViewPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [note, setNote] = useState<SOAPNote | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (id) {
      loadNote();
    }
  }, [id]);

  const loadNote = async () => {
    try {
      const response = await apiClient.get(`/soap-notes/${id}`);
      setNote(response.data);
    } catch (err: any) {
      setError(err.response?.data?.error?.message || 'Failed to load note');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  if (error || !note) {
    return (
      <div className="bg-red-50 border border-red-400 text-red-700 px-4 py-3 rounded">
        {error || 'Note not found'}
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="bg-white shadow rounded-lg p-6">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">SOAP Note</h1>
          <span className={`px-3 py-1 text-sm font-medium rounded-full ${
            note.status === 'final' 
              ? 'bg-green-100 text-green-800'
              : 'bg-yellow-100 text-yellow-800'
          }`}>
            {note.status}
          </span>
        </div>

        <div className="space-y-6">
          {/* Subjective */}
          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Subjective</h2>
            <div className="bg-gray-50 rounded-lg p-4">
              <p className="text-sm text-gray-700">
                <strong>Chief Complaint:</strong> {note.soap.subjective.chiefComplaint || 'N/A'}
              </p>
              {note.soap.subjective.historyOfPresentIllness && (
                <p className="text-sm text-gray-700 mt-2">
                  <strong>History:</strong> {note.soap.subjective.historyOfPresentIllness}
                </p>
              )}
            </div>
          </section>

          {/* Objective */}
          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Objective</h2>
            <div className="bg-gray-50 rounded-lg p-4">
              {note.soap.objective.labResults && note.soap.objective.labResults.length > 0 && (
                <div className="mb-4">
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Lab Results</h3>
                  {note.soap.objective.labResults.map((lab, idx) => (
                    <div key={idx} className="text-sm text-gray-600">
                      <strong>{lab.testName}:</strong>{' '}
                      {lab.value !== undefined ? `${lab.value} ${lab.unit || ''}` : lab.status}
                      {lab.date && ` (${lab.date})`}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Assessment */}
          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Assessment</h2>
            <div className="bg-gray-50 rounded-lg p-4">
              {note.soap.assessment.diagnosis && (
                <p className="text-sm text-gray-700">
                  <strong>Diagnosis:</strong> {note.soap.assessment.diagnosis.join(', ')}
                </p>
              )}
              {note.soap.assessment.clinicalImpression && (
                <p className="text-sm text-gray-700 mt-2">
                  <strong>Clinical Impression:</strong> {note.soap.assessment.clinicalImpression}
                </p>
              )}
            </div>
          </section>

          {/* Plan */}
          <section>
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Plan</h2>
            <div className="bg-gray-50 rounded-lg p-4">
              {note.soap.plan.treatmentPlan.medications.length > 0 && (
                <div className="mb-4">
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Medications</h3>
                  {note.soap.plan.treatmentPlan.medications.map((med, idx) => (
                    <div key={idx} className="text-sm text-gray-600">
                      <strong>{med.name}</strong>
                      {med.dosage && ` - ${med.dosage}`}
                      {med.frequency && ` (${med.frequency})`}
                    </div>
                  ))}
                </div>
              )}

              {note.soap.plan.followUp.wellnessAdvisorTasks.length > 0 && (
                <div>
                  <h3 className="text-sm font-medium text-gray-700 mb-2">Tasks</h3>
                  {note.soap.plan.followUp.wellnessAdvisorTasks.map((task, idx) => (
                    <div key={idx} className="text-sm text-gray-600 mb-2">
                      <strong>{task.task}</strong>
                      {task.dueDate && ` - Due: ${task.dueDate}`}
                      {task.priority && ` (${task.priority} priority)`}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>

        <div className="mt-6 flex justify-end">
          <button
            onClick={() => navigate('/dashboard')}
            className="px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    </div>
  );
}
