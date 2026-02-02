'use client';

import { useState } from 'react';
import type { EventAttempt } from '@/lib/types';
import { StatusBadge } from './StatusBadge';
import { JsonViewer } from './JsonViewer';

interface EventTimelineProps {
  attempts: EventAttempt[];
}

export function EventTimeline({ attempts }: EventTimelineProps) {
  const [expandedAttempt, setExpandedAttempt] = useState<string | null>(
    attempts[0]?.id || null
  );

  if (attempts.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No processing attempts yet
      </div>
    );
  }

  return (
    <div className="flow-root">
      <ul className="-mb-8">
        {attempts.map((attempt, idx) => (
          <li key={attempt.id}>
            <div className="relative pb-8">
              {idx !== attempts.length - 1 && (
                <span
                  className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200"
                  aria-hidden="true"
                />
              )}
              <div className="relative flex space-x-3">
                <div>
                  <span
                    className={`h-8 w-8 rounded-full flex items-center justify-center ring-8 ring-white ${
                      attempt.status === 'success'
                        ? 'bg-green-500'
                        : attempt.status === 'failed'
                        ? 'bg-red-500'
                        : 'bg-blue-500'
                    }`}
                  >
                    <span className="text-white text-sm font-medium">
                      {attempt.attempt_number}
                    </span>
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <StatusBadge status={attempt.status} type="attempt" />
                      {attempt.is_replay && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-800">
                          Replay
                        </span>
                      )}
                      {attempt.duration_ms && (
                        <span className="text-sm text-gray-500">
                          {attempt.duration_ms}ms
                        </span>
                      )}
                    </div>
                    <button
                      onClick={() =>
                        setExpandedAttempt(
                          expandedAttempt === attempt.id ? null : attempt.id
                        )
                      }
                      className="text-sm text-gray-500 hover:text-gray-700"
                    >
                      {expandedAttempt === attempt.id ? 'Hide' : 'Show'} Details
                    </button>
                  </div>
                  <p className="mt-1 text-sm text-gray-500">
                    Started: {new Date(attempt.started_at).toLocaleString()}
                    {attempt.completed_at && (
                      <> | Completed: {new Date(attempt.completed_at).toLocaleString()}</>
                    )}
                  </p>

                  {expandedAttempt === attempt.id && (
                    <div className="mt-4 space-y-4">
                      {attempt.error_message && (
                        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                          <h4 className="text-sm font-medium text-red-800 mb-2">
                            Error
                          </h4>
                          <p className="text-sm text-red-700">
                            {attempt.error_message}
                          </p>
                          {attempt.error_stack && (
                            <pre className="mt-2 text-xs text-red-600 overflow-x-auto">
                              {attempt.error_stack}
                            </pre>
                          )}
                        </div>
                      )}

                      {attempt.rules_results && attempt.rules_results.length > 0 && (
                        <div>
                          <h4 className="text-sm font-medium text-gray-900 mb-2">
                            Rules Executed ({attempt.rules_results.length})
                          </h4>
                          <div className="space-y-2">
                            {attempt.rules_results.map((result, i) => {
                              const snapshot = attempt.rules_snapshot?.find(
                                (s) => s.id === result.rule_id
                              );
                              return (
                                <div
                                  key={i}
                                  className={`p-3 rounded-lg border ${
                                    result.success
                                      ? 'border-green-200 bg-green-50'
                                      : 'border-red-200 bg-red-50'
                                  }`}
                                >
                                  <div className="flex items-center justify-between">
                                    <span className="text-sm font-medium">
                                      {snapshot?.name || result.rule_id}
                                    </span>
                                    <span
                                      className={`text-xs ${
                                        result.success
                                          ? 'text-green-600'
                                          : 'text-red-600'
                                      }`}
                                    >
                                      {result.success
                                        ? result.executed
                                          ? 'Executed'
                                          : 'Skipped'
                                        : 'Failed'}
                                    </span>
                                  </div>
                                  {result.reason && (
                                    <p className="text-xs text-gray-500 mt-1">
                                      Reason: {result.reason}
                                    </p>
                                  )}
                                  {result.error && (
                                    <p className="text-xs text-red-600 mt-1">
                                      Error: {result.error}
                                    </p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {attempt.rules_snapshot && (
                        <div>
                          <h4 className="text-sm font-medium text-gray-900 mb-2">
                            Rules Snapshot
                          </h4>
                          <JsonViewer data={attempt.rules_snapshot} initialExpanded={false} />
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
