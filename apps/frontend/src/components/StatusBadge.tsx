'use client';

import type { EventStatus, AttemptStatus } from '@/lib/types';

const eventStatusConfig: Record<EventStatus, { label: string; className: string }> = {
  received: {
    label: 'Received',
    className: 'bg-gray-100 text-gray-800',
  },
  processing: {
    label: 'Processing',
    className: 'bg-blue-100 text-blue-800 animate-pulse',
  },
  processed: {
    label: 'Processed',
    className: 'bg-green-100 text-green-800',
  },
  failed: {
    label: 'Failed',
    className: 'bg-red-100 text-red-800',
  },
  dead_letter: {
    label: 'Dead Letter',
    className: 'bg-gray-800 text-white',
  },
};

const attemptStatusConfig: Record<AttemptStatus, { label: string; className: string }> = {
  processing: {
    label: 'Processing',
    className: 'bg-blue-100 text-blue-800 animate-pulse',
  },
  success: {
    label: 'Success',
    className: 'bg-green-100 text-green-800',
  },
  failed: {
    label: 'Failed',
    className: 'bg-red-100 text-red-800',
  },
};

interface StatusBadgeProps {
  status: EventStatus | AttemptStatus;
  type?: 'event' | 'attempt';
}

export function StatusBadge({ status, type = 'event' }: StatusBadgeProps) {
  const config =
    type === 'event'
      ? eventStatusConfig[status as EventStatus]
      : attemptStatusConfig[status as AttemptStatus];

  if (!config) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
        {status}
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${config.className}`}
    >
      {config.label}
    </span>
  );
}
