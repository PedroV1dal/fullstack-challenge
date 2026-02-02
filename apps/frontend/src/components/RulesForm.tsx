'use client';

import { useState } from 'react';

interface RulesFormProps {
  onSubmit: (data: {
    event_type: string;
    name: string;
    description?: string;
    condition: string;
    action: string;
    priority?: number;
    timeout_ms?: number;
  }) => Promise<void>;
  onCancel: () => void;
  initialData?: {
    event_type?: string;
    name?: string;
    description?: string;
    condition?: string;
    action?: string;
    priority?: number;
    timeout_ms?: number;
  };
  isEdit?: boolean;
}

export function RulesForm({ onSubmit, onCancel, initialData, isEdit = false }: RulesFormProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    event_type: initialData?.event_type || '',
    name: initialData?.name || '',
    description: initialData?.description || '',
    condition: initialData?.condition || 'payload.type === "example"',
    action: initialData?.action || 'console.log("Rule executed:", payload)',
    priority: initialData?.priority || 0,
    timeout_ms: initialData?.timeout_ms || 5000,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      await onSubmit({
        ...formData,
        description: formData.description || undefined,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save rule');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="event_type" className="block text-sm font-medium text-gray-700">
            Event Type *
          </label>
          <input
            type="text"
            id="event_type"
            value={formData.event_type}
            onChange={(e) => setFormData({ ...formData, event_type: e.target.value })}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            placeholder="user.created"
            required
            disabled={isEdit}
          />
        </div>

        <div>
          <label htmlFor="name" className="block text-sm font-medium text-gray-700">
            Rule Name *
          </label>
          <input
            type="text"
            id="name"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            placeholder="Notify on premium user"
            required
          />
        </div>
      </div>

      <div>
        <label htmlFor="description" className="block text-sm font-medium text-gray-700">
          Description
        </label>
        <textarea
          id="description"
          value={formData.description}
          onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          rows={2}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
          placeholder="What does this rule do?"
        />
      </div>

      <div>
        <label htmlFor="condition" className="block text-sm font-medium text-gray-700">
          Condition (JavaScript expression) *
        </label>
        <textarea
          id="condition"
          value={formData.condition}
          onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
          rows={3}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm font-mono text-sm"
          placeholder='payload.plan === "premium"'
          required
        />
        <p className="mt-1 text-xs text-gray-500">
          Must return a boolean. Access event payload via `payload` variable.
        </p>
      </div>

      <div>
        <label htmlFor="action" className="block text-sm font-medium text-gray-700">
          Action (JavaScript code) *
        </label>
        <textarea
          id="action"
          value={formData.action}
          onChange={(e) => setFormData({ ...formData, action: e.target.value })}
          rows={5}
          className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm font-mono text-sm"
          placeholder="console.log('Premium user:', payload.email)"
          required
        />
        <p className="mt-1 text-xs text-yellow-600">
          Warning: Code executes without sandbox. Avoid infinite loops.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="priority" className="block text-sm font-medium text-gray-700">
            Priority
          </label>
          <input
            type="number"
            id="priority"
            value={formData.priority}
            onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) || 0 })}
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            min="0"
          />
          <p className="mt-1 text-xs text-gray-500">Lower numbers run first</p>
        </div>

        <div>
          <label htmlFor="timeout_ms" className="block text-sm font-medium text-gray-700">
            Timeout (ms)
          </label>
          <input
            type="number"
            id="timeout_ms"
            value={formData.timeout_ms}
            onChange={(e) =>
              setFormData({ ...formData, timeout_ms: parseInt(e.target.value) || 5000 })
            }
            className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            min="100"
            max="30000"
          />
          <p className="mt-1 text-xs text-gray-500">Max execution time (100-30000ms)</p>
        </div>
      </div>

      <div className="flex justify-end space-x-3">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 disabled:opacity-50"
        >
          {loading ? 'Saving...' : isEdit ? 'Update Rule' : 'Create Rule'}
        </button>
      </div>
    </form>
  );
}
