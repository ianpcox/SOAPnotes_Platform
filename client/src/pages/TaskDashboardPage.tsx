import { useEffect, useState } from 'react';
import { apiClient } from '../services/api-client';
import { CheckSquare, Clock, CheckCircle } from 'lucide-react';

interface Task {
  id: string;
  taskDescription: string;
  status: string;
  priority: string;
  dueDate: string;
  notes?: string;
}

export function TaskDashboardPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTasks();
  }, []);

  const loadTasks = async () => {
    try {
      const response = await apiClient.get('/tasks');
      setTasks(response.data.tasks || []);
    } catch (error) {
      console.error('Error loading tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const updateTaskStatus = async (taskId: string, status: string) => {
    try {
      await apiClient.put(`/tasks/${taskId}`, { status });
      loadTasks();
    } catch (error) {
      console.error('Error updating task:', error);
    }
  };

  if (loading) {
    return <div className="text-center py-12">Loading...</div>;
  }

  const pendingTasks = tasks.filter(t => t.status === 'pending');
  const inProgressTasks = tasks.filter(t => t.status === 'in_progress');
  const completedTasks = tasks.filter(t => t.status === 'completed');

  return (
    <div>
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Task Dashboard</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Pending Tasks */}
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center mb-4">
            <Clock className="h-5 w-5 text-yellow-500 mr-2" />
            <h2 className="text-lg font-semibold text-gray-900">Pending</h2>
            <span className="ml-auto bg-yellow-100 text-yellow-800 text-xs font-medium px-2 py-1 rounded-full">
              {pendingTasks.length}
            </span>
          </div>
          <div className="space-y-3">
            {pendingTasks.map((task) => (
              <div key={task.id} className="border border-gray-200 rounded p-3">
                <p className="text-sm font-medium text-gray-900">{task.taskDescription}</p>
                <p className="text-xs text-gray-500 mt-1">Due: {new Date(task.dueDate).toLocaleDateString()}</p>
                <button
                  onClick={() => updateTaskStatus(task.id, 'in_progress')}
                  className="mt-2 text-xs text-blue-600 hover:text-blue-800"
                >
                  Start Task
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* In Progress Tasks */}
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center mb-4">
            <CheckSquare className="h-5 w-5 text-blue-500 mr-2" />
            <h2 className="text-lg font-semibold text-gray-900">In Progress</h2>
            <span className="ml-auto bg-blue-100 text-blue-800 text-xs font-medium px-2 py-1 rounded-full">
              {inProgressTasks.length}
            </span>
          </div>
          <div className="space-y-3">
            {inProgressTasks.map((task) => (
              <div key={task.id} className="border border-gray-200 rounded p-3">
                <p className="text-sm font-medium text-gray-900">{task.taskDescription}</p>
                <button
                  onClick={() => updateTaskStatus(task.id, 'completed')}
                  className="mt-2 text-xs text-green-600 hover:text-green-800"
                >
                  Mark Complete
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Completed Tasks */}
        <div className="bg-white shadow rounded-lg p-6">
          <div className="flex items-center mb-4">
            <CheckCircle className="h-5 w-5 text-green-500 mr-2" />
            <h2 className="text-lg font-semibold text-gray-900">Completed</h2>
            <span className="ml-auto bg-green-100 text-green-800 text-xs font-medium px-2 py-1 rounded-full">
              {completedTasks.length}
            </span>
          </div>
          <div className="space-y-3">
            {completedTasks.map((task) => (
              <div key={task.id} className="border border-gray-200 rounded p-3 opacity-75">
                <p className="text-sm font-medium text-gray-900 line-through">{task.taskDescription}</p>
                {task.notes && (
                  <p className="text-xs text-gray-500 mt-1">{task.notes}</p>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
