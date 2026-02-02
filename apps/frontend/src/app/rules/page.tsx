'use client';

import { useState, useEffect, useCallback } from 'react';
import { getRules, createRule, updateRule, deleteRule } from '@/lib/api';
import { RulesForm } from '@/components/RulesForm';
import type { Rule } from '@/lib/types';

export default function RulesPage() {
  const [rules, setRules] = useState<Rule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [typeFilter, setTypeFilter] = useState('');
  const [activeFilter, setActiveFilter] = useState<boolean | ''>('');

  const fetchRules = useCallback(async () => {
    try {
      const response = await getRules({
        event_type: typeFilter || undefined,
        is_active: activeFilter === '' ? undefined : activeFilter,
      });
      setRules(response.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch rules');
    } finally {
      setLoading(false);
    }
  }, [typeFilter, activeFilter]);

  useEffect(() => {
    fetchRules();
  }, [fetchRules]);

  const handleCreate = async (data: {
    event_type: string;
    name: string;
    description?: string;
    condition: string;
    action: string;
    priority?: number;
    timeout_ms?: number;
  }) => {
    await createRule(data);
    setShowForm(false);
    fetchRules();
  };

  const handleToggleActive = async (rule: Rule) => {
    try {
      await updateRule(rule.id, { is_active: !rule.is_active });
      fetchRules();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update rule');
    }
  };

  const handleDelete = async (rule: Rule) => {
    if (!confirm(`Are you sure you want to delete "${rule.name}"?`)) {
      return;
    }

    try {
      await deleteRule(rule.id);
      fetchRules();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete rule');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Rules</h1>
          <p className="text-sm text-gray-500">
            Dynamic rules for event processing
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700"
        >
          Create Rule
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Create New Rule</h2>
            <RulesForm onSubmit={handleCreate} onCancel={() => setShowForm(false)} />
          </div>
        </div>
      )}

      <div className="bg-white p-4 rounded-lg shadow-sm border">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="event_type" className="block text-sm font-medium text-gray-700">
              Event Type
            </label>
            <input
              type="text"
              id="event_type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              placeholder="Filter by type..."
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            />
          </div>
          <div>
            <label htmlFor="active" className="block text-sm font-medium text-gray-700">
              Status
            </label>
            <select
              id="active"
              value={activeFilter === '' ? '' : activeFilter.toString()}
              onChange={(e) => {
                const val = e.target.value;
                setActiveFilter(val === '' ? '' : val === 'true');
              }}
              className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm"
            >
              <option value="">All</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm border">
        {loading ? (
          <div className="text-center py-12 text-gray-500">Loading...</div>
        ) : rules.length === 0 ? (
          <div className="text-center py-12 text-gray-500">
            No rules found
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {rules.map((rule) => (
              <div key={rule.id} className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3">
                      <h3 className="text-lg font-medium text-gray-900">{rule.name}</h3>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          rule.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {rule.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-gray-500">
                      Event type: <code className="font-mono bg-gray-100 px-1 rounded">{rule.event_type}</code>
                      {' | '}Priority: {rule.priority}
                      {' | '}Timeout: {rule.timeout_ms}ms
                    </p>
                    {rule.description && (
                      <p className="mt-2 text-sm text-gray-600">{rule.description}</p>
                    )}
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-xs font-medium text-gray-500 uppercase">Condition</p>
                        <pre className="mt-1 text-sm bg-gray-50 p-2 rounded overflow-x-auto">
                          <code>{rule.condition}</code>
                        </pre>
                      </div>
                      <div>
                        <p className="text-xs font-medium text-gray-500 uppercase">Action</p>
                        <pre className="mt-1 text-sm bg-gray-50 p-2 rounded overflow-x-auto max-h-24">
                          <code>{rule.action}</code>
                        </pre>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2 ml-4">
                    <button
                      onClick={() => handleToggleActive(rule)}
                      className={`px-3 py-1 text-sm font-medium rounded-md ${
                        rule.is_active
                          ? 'text-yellow-700 bg-yellow-100 hover:bg-yellow-200'
                          : 'text-green-700 bg-green-100 hover:bg-green-200'
                      }`}
                    >
                      {rule.is_active ? 'Disable' : 'Enable'}
                    </button>
                    <button
                      onClick={() => handleDelete(rule)}
                      className="px-3 py-1 text-sm font-medium text-red-700 bg-red-100 rounded-md hover:bg-red-200"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
