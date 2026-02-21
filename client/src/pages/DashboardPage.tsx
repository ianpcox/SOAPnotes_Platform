import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '../stores/auth-store';
import { apiClient } from '../services/api-client';
import { FileText, Plus } from 'lucide-react';
import { SOAPNote } from '../types';

export function DashboardPage() {
  const { user } = useAuthStore();
  const [notes, setNotes] = useState<SOAPNote[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = async () => {
    try {
      // For providers: get all their notes
      // For advisors: get shared notes
      const endpoint = user?.role === 'medical_provider' 
        ? '/soap-notes/search'
        : '/soap-notes/search';
      
      const response = await apiClient.get(endpoint, {
        params: { limit: 20 }
      });
      
      setNotes(response.data.results || response.data.notes || []);
    } catch (error) {
      console.error('Error loading notes:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          {user?.role === 'medical_provider' ? 'My SOAP Notes' : 'Shared SOAP Notes'}
        </h1>
        {user?.role === 'medical_provider' && (
          <Link
            to="/soap-notes/new"
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="h-5 w-5 mr-2" />
            New SOAP Note
          </Link>
        )}
      </div>

      <div className="bg-white shadow overflow-hidden sm:rounded-md">
        <ul className="divide-y divide-gray-200">
          {notes.length === 0 ? (
            <li className="px-6 py-4 text-center text-gray-500">
              No notes found
            </li>
          ) : (
            notes.map((note) => (
              <li key={note.id}>
                <Link
                  to={`/soap-notes/${note.id}`}
                  className="block hover:bg-gray-50 px-6 py-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <FileText className="h-5 w-5 text-gray-400 mr-3" />
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {note.soap.subjective.chiefComplaint || 'SOAP Note'}
                        </p>
                        <p className="text-sm text-gray-500">
                          Created {new Date(note.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center">
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        note.status === 'final' 
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}>
                        {note.status}
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
