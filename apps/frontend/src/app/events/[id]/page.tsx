'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { getEvent, replayEvent } from '@/lib/api';
import { StatusBadge } from '@/components/StatusBadge';
import { JsonViewer } from '@/components/JsonViewer';
import { EventTimeline } from '@/components/EventTimeline';
import type { Event, EventAttempt } from '@/lib/types';

export default function EventDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [event, setEvent] = useState<Event | null>(null);
  const [attempts, setAttempts] = useState<EventAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [replaying, setReplaying] = useState(false);
  const [replaySuccess, setReplaySuccess] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const fetchEvent = useCallback(async () => {
    try {
      const response = await getEvent(id);
      setEvent(response.event);
      setAttempts(response.attempts);
      setLastUpdated(new Date());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch event');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchEvent();
  }, [fetchEvent]);

  useEffect(() => {
    const interval = setInterval(fetchEvent, 3000);
    return () => clearInterval(interval);
  }, [fetchEvent]);

  const handleReplay = async () => {
    if (!confirm('Are you sure you want to replay this event? This may re-execute rules with side effects.')) {
      return;
    }

    setReplaying(true);
    setReplaySuccess(false);
    setError(null);

    try {
      await replayEvent(id);
      setReplaySuccess(true);
      setTimeout(() => {
        setReplaySuccess(false);
        fetchEvent();
      }, 2000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to replay event');
    } finally {
      setReplaying(false);
    }
  };

  if (loading) {
    return (
      <div className="text-center py-12 text-gray-500">Loading...</div>
    );
  }

  if (error && !event) {
    return (
      <div className="space-y-4">
        <Link href="/events" className="text-blue-600 hover:text-blue-800">
          &larr; Back to Events
        </Link>
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="space-y-4">
        <Link href="/events" className="text-blue-600 hover:text-blue-800">
          &larr; Back to Events
        </Link>
        <div className="text-center py-12 text-gray-500">Event not found</div>
      </div>
    );
  }

  const canReplay = event.current_status !== 'processing' && event.current_status !== 'dead_letter';

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <Link href="/events" className="text-blue-600 hover:text-blue-800 text-sm">
            &larr; Back to Events
          </Link>
          <h1 className="mt-2 text-2xl font-bold text-gray-900">
            Event Details
          </h1>
          {lastUpdated && (
            <p className="text-sm text-gray-500">
              Last updated: {lastUpdated.toLocaleTimeString()}
            </p>
          )}
        </div>
        <div className="flex items-center space-x-3">
          {replaySuccess && (
            <span className="text-sm text-green-600">Replay scheduled!</span>
          )}
          <button
            onClick={handleReplay}
            disabled={!canReplay || replaying}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            title={
              event.current_status === 'processing'
                ? 'Cannot replay while processing'
                : event.current_status === 'dead_letter'
                ? 'Event has exceeded max attempts'
                : undefined
            }
          >
            {replaying ? 'Scheduling...' : 'Replay Event'}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
          {error}
        </div>
      )}

      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Event Information</h2>
            <dl className="space-y-3">
              <div>
                <dt className="text-sm font-medium text-gray-500">External ID</dt>
                <dd className="mt-1 text-sm text-gray-900 font-mono">{event.external_id}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Internal ID</dt>
                <dd className="mt-1 text-sm text-gray-900 font-mono text-xs">{event.id}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Type</dt>
                <dd className="mt-1 text-sm text-gray-900">{event.event_type}</dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd className="mt-1">
                  <StatusBadge status={event.current_status} type="event" />
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Attempts</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {event.attempt_count} / {event.max_attempts}
                  {event.current_status === 'dead_letter' && (
                    <span className="ml-2 text-red-600">(max reached)</span>
                  )}
                </dd>
              </div>
            </dl>
          </div>
          <div>
            <dl className="space-y-3">
              <div>
                <dt className="text-sm font-medium text-gray-500">Created At</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {new Date(event.created_at).toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Updated At</dt>
                <dd className="mt-1 text-sm text-gray-900">
                  {new Date(event.updated_at).toLocaleString()}
                </dd>
              </div>
              <div>
                <dt className="text-sm font-medium text-gray-500">Version</dt>
                <dd className="mt-1 text-sm text-gray-900">{event.version}</dd>
              </div>
            </dl>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Payload</h2>
        <JsonViewer data={event.payload} />
      </div>

      <div className="bg-white rounded-lg shadow-sm border p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Processing History ({attempts.length} attempt{attempts.length !== 1 ? 's' : ''})
        </h2>
        <EventTimeline attempts={attempts} />
      </div>
    </div>
  );
}
